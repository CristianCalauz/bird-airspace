import { get as httpGet } from 'node:http';
import { get as httpsGet } from 'node:https';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:8080' },
  viewers: { type: 'string', default: '64' },
  seconds: { type: 'string', default: '8' },
  'slow-every': { type: 'string', default: '4' },
  'read-delay-ms': { type: 'string', default: '350' },
  'seek-every-ms': { type: 'string', default: '1800' },
} });
const base = new URL(values.url);
const viewers = integer('viewers', 1, 480);
const seconds = integer('seconds', 1, 120);
const slowEvery = integer('slow-every', 0, 480);
const readDelay = integer('read-delay-ms', 0, 5000);
const seekEvery = integer('seek-every-ms', 0, 60_000);
const streamGet = base.protocol === 'https:' ? httpsGet : httpGet;
const archive = await fetch(new URL('/api/season', base)).then(response => {
  if (!response.ok) throw new Error(`Catalogue returned HTTP ${response.status}`);
  return response.json();
});

const sessions = [];
let stopped = false;
let seekTimer;
let commandErrors = 0;

function integer(name, min, max) {
  const value = Number(values[name]);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`--${name} must be between ${min} and ${max}`);
  return value;
}

async function post(path, value) {
  const response = await fetch(new URL(path, base), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return response.json();
}

function openStream(viewer) {
  let buffer = '';
  const request = streamGet(new URL(`/api/replays/${viewer.id}/events`, base), {
    agent: false, headers: { accept: 'text/event-stream' },
  }, response => {
    if (response.statusCode !== 200) {
      response.resume();
      viewer.errors++;
      return;
    }
    response.setEncoding('utf8');
    response.on('data', chunk => {
      if (stopped) return;
      buffer += chunk;
      let boundary;
      while ((boundary = buffer.indexOf('\n\n')) >= 0) {
        const event = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const data = event.split('\n').find(line => line.startsWith('data: '));
        if (!data) continue;
        const frame = JSON.parse(data.slice(6));
        viewer.firstFrame ??= performance.now() - viewer.requestedAt;
        viewer.delays.push(Date.now() - frame.emittedAt);
      }
      if (viewer.slow && readDelay > 0) {
        response.pause();
        viewer.resume = setTimeout(() => response.resume(), readDelay);
      }
    });
    response.on('error', () => { if (!stopped) viewer.errors++; });
    response.on('close', () => {
      if (!stopped && viewer.reconnects === 0 && viewer.firstFrame !== undefined) {
        viewer.reconnects++;
        openStream(viewer);
      }
    });
  });
  request.on('error', () => { if (!stopped) viewer.errors++; });
  viewer.request = request;
}

function percentile(samples) {
  if (samples.length === 0) return null;
  const ordered = samples.toSorted((left, right) => left - right);
  return Math.round(ordered[Math.ceil(ordered.length * 0.95) - 1] * 10) / 10;
}

try {
  const created = await Promise.allSettled(Array.from({ length: viewers }, async (_, index) => {
    const { id } = await post('/api/replays', { time: archive.start });
    const viewer = { id, index, slow: slowEvery > 0 && (index + 1) % slowEvery === 0,
      delays: [], errors: 0, reconnects: 0, seeking: false };
    sessions.push(viewer);
    await post(`/api/replays/${id}/commands`, { action: 'play' });
  }));
  const failure = created.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;

  for (const viewer of sessions) {
    viewer.requestedAt = performance.now();
    openStream(viewer);
  }
  if (seekEvery > 0) {
    let round = 0;
    seekTimer = setInterval(() => {
      const cycle = round++;
      for (const viewer of sessions) {
        if (viewer.seeking || viewer.index % 4 !== cycle % 4) continue;
        viewer.seeking = true;
        const time = archive.start + Math.round((archive.end - archive.start) * (cycle % 4 + 1) / 6);
        const path = `/api/replays/${viewer.id}/commands`;
        viewer.command = post(path, { action: 'seek', time })
          .then(() => post(path, { action: 'play' }))
          .catch(() => { commandErrors++; })
          .finally(() => { viewer.seeking = false; });
      }
    }, seekEvery);
  }
  await delay(seconds * 1000);
} finally {
  stopped = true;
  clearInterval(seekTimer);
  for (const viewer of sessions) {
    clearTimeout(viewer.resume);
    viewer.request?.destroy();
  }
  await Promise.allSettled(sessions.map(viewer => viewer.command));
  await Promise.allSettled(sessions.map(viewer => fetch(new URL(`/api/replays/${viewer.id}`, base), {
    method: 'DELETE', signal: AbortSignal.timeout(5000),
  })));
}

const fast = sessions.filter(viewer => !viewer.slow);
const slow = sessions.filter(viewer => viewer.slow);
const totals = group => ({
  viewers: group.length,
  withFrames: group.filter(viewer => viewer.firstFrame !== undefined).length,
  frames: group.reduce((count, viewer) => count + viewer.delays.length, 0),
  p95FirstFrameMs: percentile(group.flatMap(viewer => viewer.firstFrame === undefined ? [] : [viewer.firstFrame])),
  p95UpdateDelayMs: percentile(group.flatMap(viewer => viewer.delays)),
});

console.log(JSON.stringify({ viewers, seconds, readDelayMs: readDelay, seekEveryMs: seekEvery,
  all: totals(sessions), normalReaders: totals(fast), slowReaders: totals(slow), commandErrors,
  streamErrors: sessions.reduce((count, viewer) => count + viewer.errors, 0),
  reconnects: sessions.reduce((count, viewer) => count + viewer.reconnects, 0),
}, null, 2));
