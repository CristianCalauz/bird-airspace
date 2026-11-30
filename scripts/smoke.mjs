import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  crane: { type: 'boolean' },
  writer: { type: 'string' },
} });
assert.ok(positionals.length <= 1, 'Provide one base URL');
assert.ok(values.writer === undefined || ['virtual', 'platform'].includes(values.writer), '--writer must be virtual or platform');
const base = new URL(positionals[0] ?? 'http://127.0.0.1:8080');
const crane = values.crane && {
  cohort: 'crane-2016', birdId: 'crane-15015', time: Date.parse('2016-11-29T06:30:34.000Z'),
  coordinates: [-1.341053, 43.039597], altitudeM: 1222,
};
const request = (path, options) => fetch(new URL(path, base), { signal: AbortSignal.timeout(20_000), ...options });

async function send(path, body, expectedStatus) {
  const response = await request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.equal(response.status, expectedStatus, path);
  return response.json();
}

function streamFrames(stream) {
  const reader = stream.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  return async test => {
    while (true) {
      const boundary = buffer.indexOf('\n\n');
      if (boundary >= 0) {
        const event = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const data = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart());
        if (data.length > 0) {
          const frame = JSON.parse(data.join('\n'));
          if (test(frame)) return frame;
        }
      } else {
        const { done, value } = await reader.read();
        assert.equal(done, false, 'replay stream closed before a matching frame');
        buffer = (buffer + value).replaceAll('\r\n', '\n');
      }
    }
  };
}

async function withReplayStream(path, consume) {
  const lifetime = new AbortController();
  try {
    const stream = await request(`${path}/events`, {
      headers: { Accept: 'text/event-stream' },
      signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(10_000)]),
    });
    assert.equal(stream.status, 200, 'replay stream');
    assert.match(stream.headers.get('content-type') ?? '', /^text\/event-stream\b/);
    return await consume(streamFrames(stream.body));
  } finally {
    lifetime.abort();
  }
}

async function waitForAtlas() {
  const deadline = performance.now() + 90_000;
  let lastStatus = 'no response';
  while (performance.now() < deadline) {
    const remaining = Math.max(1, Math.floor(deadline - performance.now()));
    try {
      const page = await request('/', { signal: AbortSignal.timeout(Math.min(20_000, remaining)) });
      if (page.status === 200) {
        const html = await page.text();
        if (/<title>Bird Airspace/.test(html)) return html;
        lastStatus = 'HTTP 200 with a different page';
      } else {
        await page.body?.cancel();
        lastStatus = `HTTP ${page.status}`;
        if (page.status === 404 && page.headers.get('x-render-routing') === 'no-server') {
          throw new Error(`Render has no service assigned to ${base.origin} (${lastStatus})`);
        }
        assert.ok([502, 503, 504].includes(page.status), `atlas home returned ${lastStatus}`);
      }
    } catch (error) {
      if (error.name !== 'TimeoutError' && !['ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT'].includes(error.cause?.code)) throw error;
      lastStatus = 'service did not respond';
    }
    await delay(Math.min(2_000, Math.max(0, deadline - performance.now())));
  }
  throw new Error(`Atlas home did not become ready within 90 seconds (${lastStatus})`);
}

const home = await waitForAtlas();
const entry = home.match(/<script\b[^>]*\bsrc="(\/assets\/[^"<>]+\.js)"/)?.[1];
assert.ok(entry, 'home page includes a bundled JavaScript entry');
const cataloguePath = crane ? `/api/season?${new URLSearchParams({ cohort: crane.cohort })}` : '/api/season';
const [bundle, catalogue] = await Promise.all([request(entry, { method: 'HEAD' }), request(cataloguePath)]);
assert.equal(bundle.status, 200, 'browser JavaScript entry');
assert.match(bundle.headers.get('content-type') ?? '', /^(?:text|application)\/javascript\b/, 'browser JavaScript media type');
assert.equal(catalogue.status, 200, 'season catalogue');
const season = await catalogue.json();
const bird = crane ? season.birds.find(entry => entry.id === crane.birdId) : season.birds[0];
assert.ok(bird && bird.start <= bird.end, 'catalogue has a tracked bird');
const time = crane ? crane.time : bird.start;
assert.ok(time >= bird.start && time <= bird.end, 'archived replay includes the requested fix');

for (const tile of ['0/0/0', '3/3/3']) {
  const relief = await request(`/relief/${tile}.webp`, { method: 'HEAD' });
  assert.equal(relief.status, 200, `bundled relief tile ${tile}`);
  assert.match(relief.headers.get('content-type') ?? '', /^image\/webp\b/, `relief tile ${tile} media type`);
}

const selection = crane ? { cohort: crane.cohort, birdId: crane.birdId, time } : { time };
const created = await send('/api/replays', selection, 201);
const path = `/api/replays/${created.id}`;
try {
  const sought = await withReplayStream(path, async next => {
    const start = await next(frame => frame.id === created.id);
    assert.equal(start.time, time, 'first frame matches the requested date');
    assert.equal(start.playing, false, 'replay starts paused');
    const position = start.positions[bird.id];
    assert.equal(position?.phase, 'recorded', 'starting fix is observed');
    assert.ok(['virtual', 'platform'].includes(start.writer), 'stream frame identifies its Java writer');
    if (values.writer !== undefined) assert.equal(start.writer, values.writer, 'configured Java writer');
    if (crane) {
      assert.deepEqual(Object.keys(start.positions), [bird.id], 'stream is scoped to the featured crane');
      assert.deepEqual(position.coordinates, crane.coordinates, 'featured crane coordinates');
      assert.equal(position.lastFix.altitudeM, crane.altitudeM, 'featured crane altitude');
    }
    const seek = await send(`${path}/commands`, { action: 'seek', time: bird.end }, 200);
    const frame = await next(update => update.id === created.id && update.revision >= seek.revision);
    assert.equal(frame.time, bird.end, 'stream reflects a seek');
    assert.ok(frame.sequence > start.sequence, 'frames are ordered');
    return frame;
  });

  await withReplayStream(path, async next => {
    const resumed = await next(frame => frame.id === created.id);
    assert.equal(resumed.writer, sought.writer, 'reconnection uses the configured Java writer');
    assert.equal(resumed.time, sought.time, 'reconnection preserves the sought time');
    assert.equal(resumed.revision, sought.revision, 'reconnection resumes the current revision');
    assert.equal(resumed.playing, false, 'reconnection preserves the paused state');
    assert.ok(resumed.sequence > sought.sequence, 'reconnection receives a fresh frame');
    const heartbeat = await next(frame => frame.id === created.id && frame.sequence > resumed.sequence);
    assert.equal(heartbeat.time, resumed.time, 'paused heartbeat preserves the time');
    assert.equal(heartbeat.revision, resumed.revision, 'paused heartbeat preserves the revision');
    assert.equal(heartbeat.playing, false, 'heartbeat comes from a paused replay');
  });
} finally {
  const removed = await request(path, { method: 'DELETE' });
  assert.equal(removed.status, 204, 'replay session cleanup');
}

console.log(`Bird Airspace smoke check passed at ${base.origin}`);
