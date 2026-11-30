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
  workload: { type: 'string', default: 'original' },
} });
const base = new URL(values.url);
const viewers = integer('viewers', 1, 480);
const seconds = integer('seconds', 1, 120);
const slowEvery = integer('slow-every', 0, 480);
const readDelay = integer('read-delay-ms', 0, 5000);
const seekEvery = integer('seek-every-ms', 0, 60_000);
const workload = values.workload;
if (!['original', 'mixed', 'all-species'].includes(workload)) {
  throw new Error('--workload must be original, mixed, or all-species');
}
const streamGet = base.protocol === 'https:' ? httpsGet : httpGet;
const profiles = await loadProfiles();

const sessions = [];
const commandSamples = [];
let stopped = false;
let seekTimer;
let commandErrors = 0;
let cleanupErrors = 0;
let finalQuarterStart;

function integer(name, min, max) {
  const value = Number(values[name]);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`--${name} must be between ${min} and ${max}`);
  return value;
}

async function catalogue(cohort) {
  const url = new URL('/api/season', base);
  url.searchParams.set('cohort', cohort);
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Catalogue ${cohort} returned HTTP ${response.status}`);
  return response.json();
}

async function loadProfiles() {
  if (workload === 'original') {
    const { start, end, birds } = await catalogue('first');
    return [{ key: 'first', selection: { cohort: 'first' }, start, end, birdIds: birds.map(bird => bird.id) }];
  }
  const targets = [
    ['first', 'linus-b'], ['eastern-2016', 'gili'], ['osprey-2011', 'osprey-52029'],
  ];
  if (workload === 'all-species') targets.push(['crane-2016', 'crane-15015']);
  const groups = await Promise.all(targets.map(async ([cohort, birdId]) => {
    const archive = await catalogue(cohort);
    const bird = archive.birds.find(entry => entry.id === birdId);
    if (!bird) throw new Error(`Missing bird ${birdId} in ${cohort}`);
    return [
      { key: cohort, selection: { cohort }, start: archive.start, end: archive.end, birdIds: archive.birds.map(entry => entry.id) },
      { key: `${cohort}/${birdId}`, selection: { cohort, birdId }, start: bird.start, end: bird.end, birdIds: [birdId] },
    ];
  }));
  return groups.flat();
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
      while ((boundary = /\r?\n\r?\n/.exec(buffer)) !== null) {
        const event = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const data = event.split('\n').find(line => line.startsWith('data: '));
        if (!data) continue;
        try {
          const frame = JSON.parse(data.slice(6));
          if (!Number.isFinite(frame.emittedAt)) throw new Error('Missing frame timestamp');
          const readAt = performance.now();
          if (viewer.firstFrame === undefined && (frame.id !== viewer.id
              || Object.keys(frame.positions).length !== viewer.profile.birdIds.length
              || viewer.profile.birdIds.some(id => !Object.hasOwn(frame.positions, id)))) {
            throw new Error(`Unexpected replay scope for ${viewer.profile.key}`);
          }
          viewer.firstFrame ??= readAt - viewer.requestedAt;
          if (frame.playing) viewer.lastPlayingFrameAt = readAt;
          if (frame.writer) viewer.writers.add(frame.writer);
          viewer.delays.push(Date.now() - frame.emittedAt);
        } catch {
          viewer.errors++;
        }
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
    const profile = profiles[index % profiles.length];
    const { id } = await post('/api/replays', { ...profile.selection, time: profile.start });
    // Stagger repeat viewers of each profile across the four command waves.
    const phase = workload === 'all-species' ? index % profiles.length + Math.floor(index / profiles.length) : index;
    const viewer = { id, index, profile, seekWave: phase % 4, slow: slowEvery > 0 && (index + 1) % slowEvery === 0,
      delays: [], writers: new Set(), errors: 0, reconnects: 0, commandPairs: 0, seeking: false };
    sessions.push(viewer);
    await post(`/api/replays/${id}/commands`, { action: 'play' });
  }));
  const failure = created.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;

  sessions.sort((left, right) => left.index - right.index);
  finalQuarterStart = performance.now() + seconds * 750;
  for (const viewer of sessions) {
    viewer.requestedAt = performance.now();
    openStream(viewer);
  }
  if (seekEvery > 0) {
    let round = 0;
    seekTimer = setInterval(() => {
      const cycle = round++;
      const wave = cycle % 4;
      const destination = workload === 'all-species' ? (wave + Math.floor(cycle / 4)) % 4 : wave;
      for (const viewer of sessions) {
        if (viewer.seeking || viewer.seekWave !== wave) continue;
        viewer.seeking = true;
        const { start, end } = viewer.profile;
        const time = start + Math.round((end - start) * (destination + 1) / 6);
        const path = `/api/replays/${viewer.id}/commands`;
        const commandStartedAt = performance.now();
        viewer.command = post(path, { action: 'seek', time })
          .then(() => post(path, { action: 'play' }))
          .then(() => {
            commandSamples.push(performance.now() - commandStartedAt);
            viewer.commandPairs++;
          })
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
  const removed = await Promise.allSettled(sessions.map(viewer => fetch(new URL(`/api/replays/${viewer.id}`, base), {
    method: 'DELETE', signal: AbortSignal.timeout(5000),
  })));
  cleanupErrors = removed.filter(result => result.status === 'rejected' || !result.value.ok).length;
}

const fast = sessions.filter(viewer => !viewer.slow);
const slow = sessions.filter(viewer => viewer.slow);
const totals = group => ({
  viewers: group.length,
  withFrames: group.filter(viewer => viewer.firstFrame !== undefined).length,
  withPlayingFramesFinalQuarter: group.filter(viewer => viewer.lastPlayingFrameAt >= finalQuarterStart).length,
  frames: group.reduce((count, viewer) => count + viewer.delays.length, 0),
  p95FirstFrameMs: percentile(group.flatMap(viewer => viewer.firstFrame === undefined ? [] : [viewer.firstFrame])),
  p95UpdateDelayMs: percentile(group.flatMap(viewer => viewer.delays)),
});

console.log(JSON.stringify({ workload, viewers, seconds, slowEvery, readDelayMs: readDelay, seekEveryMs: seekEvery,
  all: totals(sessions), normalReaders: totals(fast), slowReaders: totals(slow),
  byProfile: Object.fromEntries(profiles.map(profile => {
    const group = sessions.filter(viewer => viewer.profile === profile);
    return [profile.key, { ...totals(group), commandPairs: group.reduce((sum, viewer) => sum + viewer.commandPairs, 0) }];
  })),
  writers: [...new Set(sessions.flatMap(viewer => [...viewer.writers]))].sort(),
  commandPairs: commandSamples.length, p95CommandPairMs: percentile(commandSamples), commandErrors, cleanupErrors,
  streamErrors: sessions.reduce((count, viewer) => count + viewer.errors, 0),
  reconnects: sessions.reduce((count, viewer) => count + viewer.reconnects, 0),
}, null, 2));
