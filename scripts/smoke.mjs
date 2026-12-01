import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  crane: { type: 'boolean' },
  paired: { type: 'boolean' },
  writer: { type: 'string' },
} });
assert.ok(positionals.length <= 1, 'Provide one base URL');
assert.ok(!(values.crane && values.paired), 'Choose either --crane or --paired');
assert.ok(values.writer === undefined || ['virtual', 'platform'].includes(values.writer), '--writer must be virtual or platform');
const base = new URL(positionals[0] ?? 'http://127.0.0.1:8080');
const featuredCrane = {
  cohort: 'crane-2016', birdId: 'crane-15015', time: Date.parse('2016-11-29T06:30:34.000Z'),
  coordinates: [-1.341053, 43.039597], altitudeM: 1222,
};
const featuredSpringCrane = {
  cohort: 'crane-spring-2017', birdId: 'crane-15015', time: Date.parse('2017-03-01T12:00:35.000Z'),
  coordinates: [9.821363, 50.766823], altitudeM: 524,
};
const linusFirstFix = {
  cohort: 'first', birdId: 'linus-b', time: Date.parse('2018-07-30T02:00:41.000Z'),
  coordinates: [8.572756, 47.910852],
};
const craneFirstFix = {
  ...featuredCrane, time: Date.parse('2016-09-01T02:09:34.000Z'), coordinates: [24.573635, 55.347183], altitudeM: 90,
};
const paqeSouthernFix = {
  cohort: 'kosova-2017', birdId: 'paqe', time: Date.parse('2018-01-31T11:00:06.000Z'),
  coordinates: [36.461723, -6.461472],
};
const centralOsprey = {
  cohort: 'osprey-2008', birdId: 'osprey-74991', time: Date.parse('2008-11-30T15:00:00.000Z'),
  coordinates: [14.53117, 9.686], altitudeM: 240,
};
const atlanticOsprey = {
  cohort: 'osprey-2009', birdId: 'osprey-94757', time: Date.parse('2009-11-30T15:00:00.000Z'),
  coordinates: [-16.62533, 12.98067], altitudeM: 18,
};
const pairedPath = '/?demo=java#paired-replay';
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

async function withReplayStream(path, consume, timeout = 10_000) {
  const lifetime = new AbortController();
  try {
    const stream = await request(`${path}/events`, {
      headers: { Accept: 'text/event-stream' },
      signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(timeout)]),
    });
    assert.equal(stream.status, 200, 'replay stream');
    assert.match(stream.headers.get('content-type') ?? '', /^text\/event-stream\b/);
    return await consume(streamFrames(stream.body));
  } finally {
    lifetime.abort();
  }
}

async function waitForAtlas(path) {
  const deadline = performance.now() + 90_000;
  let lastStatus = 'no response';
  while (performance.now() < deadline) {
    const remaining = Math.max(1, Math.floor(deadline - performance.now()));
    try {
      const page = await request(path, { signal: AbortSignal.timeout(Math.min(20_000, remaining)) });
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
      if (error.name !== 'TimeoutError' && !['ECONNREFUSED', 'ECONNRESET', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET'].includes(error.cause?.code)) {
        throw error;
      }
      lastStatus = 'service did not respond';
    }
    await delay(Math.min(2_000, Math.max(0, deadline - performance.now())));
  }
  throw new Error(`Atlas home did not become ready within 90 seconds (${lastStatus})`);
}

async function checkBrowserAssets() {
  const home = await waitForAtlas(values.paired ? pairedPath : '/');
  const entry = home.match(/<script\b[^>]*\bsrc="(\/assets\/[^"<>]+\.js)"/)?.[1];
  assert.ok(entry, 'home page includes a bundled JavaScript entry');
  const bundle = await request(entry);
  assert.equal(bundle.status, 200, 'browser JavaScript entry');
  assert.match(bundle.headers.get('content-type') ?? '', /^(?:text|application)\/javascript\b/, 'browser JavaScript media type');
  const renderer = (await bundle.text()).match(/\bimport\(["']\.\/(MigrationMap-[\w-]+\.js)["']\)/)?.[1];
  assert.ok(renderer, 'map renderer is loaded from a separate JavaScript bundle');
  const map = await request(`/assets/${renderer}`, { method: 'HEAD' });
  assert.equal(map.status, 200, 'map renderer bundle');
  assert.match(map.headers.get('content-type') ?? '', /^(?:text|application)\/javascript\b/, 'map renderer JavaScript media type');

  const capturedReport = await request('/scheduling-report.html');
  assert.equal(capturedReport.status, 200, 'standalone scheduling report');
  assert.match(capturedReport.headers.get('content-type') ?? '', /^text\/html\b/);
  const capturedHtml = await capturedReport.text();
  assert.match(capturedHtml, /<title>Bird Airspace \| Recorded Java scheduling<\/title>/);
  assert.doesNotMatch(capturedHtml, /<script\b[^>]*\bsrc=/i, 'the report bundles its script');
  assert.match(capturedHtml, /id="third-party-notices"/, 'the report includes its library notices');

  for (const tile of ['0/0/0', '3/3/3']) {
    const relief = await request(`/relief/${tile}.webp`, { method: 'HEAD' });
    assert.equal(relief.status, 200, `bundled relief tile ${tile}`);
    assert.match(relief.headers.get('content-type') ?? '', /^image\/webp\b/, `relief tile ${tile} media type`);
  }
}

async function checkArchiveImports() {
  const [archiveImports, catalogue] = await Promise.all([request('/api/archive-imports'), request('/api/cohorts')]);
  assert.equal(archiveImports.status, 200, 'Java archive import timings');
  assert.equal(catalogue.status, 200, 'archive catalogue');
  assert.equal(archiveImports.headers.get('cache-control'), 'no-store', 'the report belongs to the current server');
  const [report, cohorts] = await Promise.all([archiveImports.json(), catalogue.json()]);
  assert.ok(Number.isFinite(report.elapsedMs) && report.elapsedMs > 0, 'the import batch has a measured duration');
  assert.ok(report.tasks.length > 0, 'the packaged atlas imported GPS archives');
  for (const task of report.tasks) {
    assert.equal(task.virtual, true, `${task.cohort} imported on a Java virtual thread`);
    assert.ok(Number.isFinite(task.startedMs) && Number.isFinite(task.finishedMs) &&
      task.startedMs >= 0 && task.startedMs <= task.finishedMs && task.finishedMs <= report.elapsedMs,
    `${task.cohort} import fits the startup timeline`);
    assert.ok(Number.isInteger(task.invalidRows) && task.invalidRows >= 0);
    assert.ok(Number.isInteger(task.duplicateRows) && task.duplicateRows >= 0);
  }
  assert.deepEqual(report.tasks.map(({ cohort, label, observations, birds }) => ({ cohort, label, observations, birds })),
    cohorts.map(({ id, label, birds }) => ({ cohort: id, label, observations: birds.reduce((sum, bird) => sum + bird.observations, 0),
      birds: birds.length })), 'the import report covers the same birds and fixes as the catalogue');
  return cohorts;
}

async function withReplaySession(selection, check) {
  const created = await send('/api/replays', selection, 201);
  const { id } = created;
  const path = `/api/replays/${id}`;
  try {
    assert.equal(created.writerConnection, undefined, 'the creation response is independent of stream attachment');
    assert.equal(created.writerWaitMs, undefined, 'the creation response has no writer wait');
    assert.equal(created.writerElapsedMs, undefined, 'the writer clock is scoped to the event stream');
    await check(path, id, created);
  } finally {
    const removed = await request(path, { method: 'DELETE' });
    assert.equal(removed.status, 204, 'replay session cleanup');
  }
}

function assertStartingFix(frame, birdId, time, expected) {
  assert.equal(frame.time, time, `${birdId} first frame matches the requested date`);
  assert.equal(frame.playing, false, `${birdId} starts paused`);
  const position = frame.positions[birdId];
  assert.equal(position?.phase, 'recorded', `${birdId} starts at an observed fix`);
  assert.ok(['virtual', 'platform'].includes(frame.writer), `${birdId} stream identifies its Java writer`);
  assert.ok(Number.isFinite(frame.writerWaitMs) && frame.writerWaitMs >= 0, `${birdId} stream reports Java writer wait`);
  assert.ok(Number.isFinite(frame.writerElapsedMs) && frame.writerElapsedMs >= 0, `${birdId} stream reports writer elapsed time`);
  if (values.writer !== undefined) assert.equal(frame.writer, values.writer, `${birdId} configured Java writer`);
  if (expected) {
    assert.deepEqual(Object.keys(frame.positions), [birdId], `${birdId} stream is bird-scoped`);
    assert.deepEqual(position.coordinates, expected.coordinates, `${birdId} starting coordinates`);
    if (expected.altitudeM !== undefined) assert.equal(position.lastFix.altitudeM, expected.altitudeM, `${birdId} starting altitude`);
  }
}

async function checkSingleReplay(expected) {
  const catalogue = await request(expected ? `/api/season?${new URLSearchParams({ cohort: expected.cohort })}` : '/api/season');
  assert.equal(catalogue.status, 200, 'season catalogue');
  const season = await catalogue.json();
  const bird = expected ? season.birds.find(entry => entry.id === expected.birdId) : season.birds[0];
  assert.ok(bird && bird.start <= bird.end, 'catalogue has a tracked bird');
  const time = expected?.time ?? bird.start;
  assert.ok(time >= bird.start && time <= bird.end, 'archived replay includes the requested fix');
  const selection = expected ? { cohort: expected.cohort, birdId: bird.id, time } : { time };

  await withReplaySession(selection, async (path, id) => {
    const sought = await withReplayStream(path, async next => {
      const start = await next(frame => frame.id === id);
      assertStartingFix(start, bird.id, time, expected);
      assert.equal(start.wind, undefined, 'existing replay requests leave wind samples off');
      assert.equal(start.writerConnection, 1, 'the first stream starts at connection 1');
      const seek = await send(`${path}/commands`, { action: 'seek', time: bird.end }, 200);
      assert.equal(seek.writerElapsedMs, undefined, 'the command response does not use the writer clock');
      const frame = await next(update => update.id === id && update.revision >= seek.revision);
      assert.equal(frame.time, bird.end, 'stream reflects a seek');
      assert.ok(frame.sequence > start.sequence, 'frames are ordered');
      assert.equal(frame.writerConnection, start.writerConnection, 'seeking keeps the same connection');
      assert.ok(frame.writerElapsedMs > start.writerElapsedMs, 'the writer clock advances across a seek');
      const released = await request(`${path}/events/${frame.writerConnection}`, { method: 'DELETE' });
      assert.equal(released.status, 204, 'release a writer without deleting the replay');
      await assert.rejects(next(() => false), /replay stream closed before a matching frame/);
      return frame;
    });

    await withReplayStream(path, async next => {
      const resumed = await next(frame => frame.id === id);
      assert.equal(resumed.writer, sought.writer, 'reconnection uses the configured Java writer');
      assert.equal(resumed.writerConnection, sought.writerConnection + 1, 'reconnection attaches a new writer');
      assert.equal(resumed.time, sought.time, 'reconnection preserves the sought time');
      assert.equal(resumed.revision, sought.revision, 'reconnection resumes the current revision');
      assert.equal(resumed.playing, false, 'reconnection preserves the paused state');
      assert.ok(resumed.sequence > sought.sequence, 'reconnection receives a fresh frame');
      const repeated = await request(`${path}/events/${sought.writerConnection}`, { method: 'DELETE' });
      assert.equal(repeated.status, 204, 'a repeated release leaves the new writer attached');
      const heartbeat = await next(frame => frame.id === id && frame.sequence > resumed.sequence);
      assert.equal(heartbeat.time, resumed.time, 'paused heartbeat preserves the time');
      assert.equal(heartbeat.revision, resumed.revision, 'paused heartbeat preserves the revision');
      assert.equal(heartbeat.playing, false, 'heartbeat comes from a paused replay');
      assert.equal(heartbeat.writerConnection, resumed.writerConnection, 'the replacement connection sends the heartbeat');
      assert.equal(heartbeat.writerWaitMs, resumed.writerWaitMs, 'the writer wait belongs to the connection');
      assert.ok(heartbeat.writerElapsedMs > resumed.writerElapsedMs, 'the replacement writer clock advances while paused');
    });
  });
}

async function checkKosovaReplay() {
  const catalogue = await request('/api/season?cohort=kosova-2017');
  assert.equal(catalogue.status, 200, 'the Kosovo archive ships in the atlas');
  const { birds, observations } = await catalogue.json();
  assert.deepEqual(birds.map(({ id, observations }) => [id, observations]), [['ana', 8759], ['paqe', 8801]]);
  assert.equal(observations, 17_560);
  const yearBoundary = [
    { day: '2017-12-31', eastward: -5.675, northward: -1.375 },
    { day: '2018-01-01', eastward: -3.625, northward: -0.950 },
  ];
  await Promise.all(yearBoundary.map(async ({ day, eastward, northward }) => {
    const response = await request(`/api/wind?day=${day}`);
    assert.equal(response.status, 200, 'the Kosovo wind field ships on both sides of the year boundary');
    const field = await response.json();
    assert.deepEqual([field.day, field.pressureHpa, field.gridDegrees, field.vectors.length], [day, 850, 2.5, 312]);
    const sample = field.vectors.find(vector => vector.latitude === 0 && vector.longitude === 37.5);
    assert.deepEqual(sample, { longitude: 37.5, latitude: 0, eastward, northward });
  }));
  const { cohort, birdId, time } = paqeSouthernFix;
  await withReplaySession({ cohort, birdId, time }, async (path, id) => {
    await withReplayStream(path, async next => {
      const first = await next(frame => frame.id === id);
      assertStartingFix(first, birdId, time, paqeSouthernFix);
    });
  });
}

async function checkWriterPool(writer) {
  const response = await request('/api/replays/writer-pool');
  assert.equal(response.status, 200, 'writer pool responds while both replay streams are open');
  assert.equal(response.headers.get('cache-control'), 'no-store', 'writer pool counts come from the current process');
  const pool = await response.json();
  assert.equal(pool.writer, writer);
  assert.ok(Number.isInteger(pool.activeTasks) && pool.activeTasks >= 2, 'both replay writers are active');
  if (writer === 'virtual') {
    assert.equal(pool.queuedTasks, 0);
    assert.equal(pool.workerLimit, null);
    assert.equal(pool.queueLimit, null);
  } else {
    assert.ok(Number.isInteger(pool.workerLimit) && pool.workerLimit >= pool.activeTasks);
    assert.ok(Number.isInteger(pool.queueLimit) && pool.queueLimit > 0);
    assert.ok(Number.isInteger(pool.queuedTasks) && pool.queuedTasks >= 0 && pool.queuedTasks <= pool.queueLimit);
  }
}

async function checkAutumn2008Ospreys() {
  const catalogue = await request('/api/season?cohort=osprey-2008');
  assert.equal(catalogue.status, 200, 'the autumn 2008 osprey tracks ship in the atlas');
  const { birds, observations } = await catalogue.json();
  assert.deepEqual(birds.map(({ id, observations }) => [id, observations]), [
    ['osprey-74990', 1135], ['osprey-74991', 1053], ['osprey-80938', 1575], ['osprey-81339', 1625], ['osprey-81340', 1517],
  ]);
  assert.equal(observations, 6905);
  const windDates = ['2008-08-01', '2008-11-30'];
  const fields = await Promise.all(windDates.map(async day => {
    const response = await request(`/api/wind?day=${day}`);
    assert.equal(response.status, 200, `the osprey wind field ships for ${day}`);
    const field = await response.json();
    assert.deepEqual([field.day, field.pressureHpa, field.gridDegrees, field.vectors.length], [day, 850, 2.5, 414]);
    return field.vectors;
  }));
  assert.deepEqual(fields[0].find(vector => vector.longitude === 12.5 && vector.latitude === 52.5),
    { longitude: 12.5, latitude: 52.5, eastward: 0.3, northward: 4.825 });
  assert.deepEqual(fields[1].find(vector => vector.longitude === 15 && vector.latitude === 10),
    { longitude: 15, latitude: 10, eastward: -2.675, northward: -2.475 });
  assert.deepEqual(fields[1].find(vector => vector.longitude === -17.5 && vector.latitude === 12.5),
    { longitude: -17.5, latitude: 12.5, eastward: -0.725, northward: 1.125 });
  const { cohort, birdId, time } = centralOsprey;
  const rejected = await request('/api/replays', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cohort, includeWind: true }),
  });
  assert.equal(rejected.status, 400, 'wind opt-in requires a bird-scoped replay');
  await withReplaySession({ cohort, birdId, time, includeWind: true }, async (path, id, created) => {
    await withReplayStream(path, async next => {
      const first = await next(frame => frame.id === id);
      assertStartingFix(first, birdId, time, centralOsprey);
      assert.deepEqual(first.wind, created.wind, 'the Java stream and creation response share the same wind sample');
      assertWindSample(first.wind, windDates[1], fields[1].find(vector => vector.longitude === 15 && vector.latitude === 10));

      const early = await send(`${path}/commands`, { action: 'seek', time: Date.parse('2008-08-01T05:30:00Z') }, 200);
      const estimated = await next(frame => frame.revision === early.revision);
      assert.equal(estimated.positions[birdId].phase, 'estimated');
      assert.deepEqual(estimated.wind, early.wind, 'the seek response and stream describe the same estimated position');
      assertWindSample(estimated.wind, windDates[0], fields[0].find(vector => vector.longitude === 12.5 && vector.latitude === 52.5));

      const gap = await send(`${path}/commands`, { action: 'seek', time: Date.parse('2008-08-01T13:00:00Z') }, 200);
      const missing = await next(frame => frame.revision === gap.revision);
      assert.equal(missing.positions[birdId].phase, 'gap');
      assert.equal(gap.wind, undefined);
      assert.equal(missing.wind, undefined, 'a GPS gap does not sample wind at the last known fix');
    });
  });
}

function assertWindSample(sample, day, vector) {
  assert.deepEqual([sample.day, sample.pressureHpa, sample.gridDegrees, sample.vector], [day, 850, 2.5, vector]);
  assert.ok(Math.abs(sample.speedMs - Math.hypot(vector.eastward, vector.northward)) < 1e-9);
  const bearing = (Math.atan2(vector.eastward, vector.northward) * 180 / Math.PI + 360) % 360;
  assert.ok(Math.abs(sample.towardDegrees - bearing) < 1e-9);
}

async function checkAutumn2009Ospreys() {
  const { cohort, birdId, time } = atlanticOsprey;
  const catalogue = await request(`/api/season?cohort=${cohort}`);
  assert.equal(catalogue.status, 200, 'the autumn 2009 osprey tracks ship in the atlas');
  const { birds, observations } = await catalogue.json();
  assert.deepEqual(birds.map(({ id, observations }) => [id, observations]), [
    ['osprey-74991', 1044], ['osprey-80937', 1442], ['osprey-81339', 1542],
    ['osprey-94752', 1977], ['osprey-94753', 1272], ['osprey-94757', 1931],
  ]);
  assert.equal(observations, 9208);
  const days = ['2009-08-01', '2009-11-30'];
  const [firstField, lastField] = await Promise.all(days.map(async day => {
    const response = await request(`/api/wind?day=${day}`);
    assert.equal(response.status, 200, `the 2009 osprey wind field ships for ${day}`);
    const field = await response.json();
    assert.deepEqual([field.day, field.pressureHpa, field.gridDegrees, field.vectors.length], [day, 850, 2.5, 414]);
    return field;
  }));
  assert.deepEqual(firstField.vectors.find(vector => vector.longitude === 12.5 && vector.latitude === 52.5),
    { longitude: 12.5, latitude: 52.5, eastward: -0.475, northward: 4.625 });
  const coastWind = lastField.vectors.find(vector => vector.longitude === -17.5 && vector.latitude === 12.5);
  assert.deepEqual(coastWind, { longitude: -17.5, latitude: 12.5, eastward: -2.375, northward: 0.35 });
  const crossingResponse = await request('/api/birds/osprey-74991/latitude-crossings?cohort=osprey-2009');
  assert.equal(crossingResponse.status, 200);
  const crossings = await crossingResponse.json();
  assert.deepEqual(crossings.map(row => row.latitude), [50, 38, 24.5, 10]);
  assert.equal(crossings[1].crossing, null, 'the Mediterranean row stays open across a GPS gap');
  const sahara = crossings[2].crossing;
  assert.equal(sahara.time, Date.parse('2009-09-10T10:57:58.891Z'));
  assert.equal(sahara.estimated, true);
  assert.ok(Math.abs(sahara.longitude - 6.243104849134533) < 1e-9);
  await withReplaySession({ cohort, birdId, time, includeWind: true }, async (path, id) => {
    await withReplayStream(path, async next => {
      const first = await next(frame => frame.id === id);
      assertStartingFix(first, birdId, time, atlanticOsprey);
      assertWindSample(first.wind, days[1], coastWind);
    });
  });
}

async function checkSpringCranes() {
  const { cohort, birdId, time } = featuredSpringCrane;
  const response = await request(`/api/season?cohort=${cohort}`);
  assert.equal(response.status, 200, 'the spring crane archive ships in the atlas');
  const { birds, observations } = await response.json();
  assert.deepEqual(birds.map(({ id, observations }) => [id, observations]), [
    ['crane-15015', 1066], ['crane-16121', 2808],
  ]);
  assert.equal(observations, 3874);
  const firstDay = '2017-02-01';
  const featuredDay = '2017-03-01';
  const lastDay = '2017-03-31';
  const [firstField, featuredField, lastField] = await Promise.all([firstDay, featuredDay, lastDay].map(async day => {
    const response = await request(`/api/wind?day=${day}`);
    assert.equal(response.status, 200, `the spring crane wind field ships for ${day}`);
    const field = await response.json();
    assert.deepEqual([field.day, field.pressureHpa, field.gridDegrees, field.vectors.length], [day, 850, 2.5, 209]);
    return field.vectors;
  }));
  const winter = { longitude: -5, latitude: 40, eastward: 8.125, northward: 6.05 };
  const germany = { longitude: 10, latitude: 50, eastward: 17.325, northward: 4.375 };
  const lithuania = { longitude: 25, latitude: 55, eastward: 12.075, northward: -5.775 };
  assert.deepEqual(firstField.find(vector => vector.longitude === -5 && vector.latitude === 40), winter);
  assert.deepEqual(featuredField.find(vector => vector.longitude === 10 && vector.latitude === 50), germany);
  assert.deepEqual(lastField.find(vector => vector.longitude === 25 && vector.latitude === 55), lithuania);
  await withReplaySession({ cohort, birdId, time, includeWind: true }, async (path, id) => {
    await withReplayStream(path, async next => {
      const first = await next(frame => frame.id === id);
      assertStartingFix(first, birdId, time, featuredSpringCrane);
      assertWindSample(first.wind, featuredDay, germany);
      const finalSeek = await send(`${path}/commands`, { action: 'seek', time: birds[0].end }, 200);
      const frame = await next(update => update.revision === finalSeek.revision);
      assertStartingFix(frame, birdId, Date.parse('2017-03-31T18:28:01.000Z'),
        { coordinates: [25.126953, 54.819389], altitudeM: 150 });
      assertWindSample(frame.wind, lastDay, lithuania);
    });
  });
}

async function checkWriterComparison(tracks, { platformWorkers, workload } = {}) {
  const query = new URLSearchParams();
  if (platformWorkers !== undefined) query.set('platformWorkers', platformWorkers);
  if (workload !== undefined) query.set('workload', workload);
  const response = await request(`/api/replays/writer-comparison?${query}`, { method: 'POST' });
  assert.equal(response.status, 200, 'the comparison responds while both replay streams are open');
  assert.equal(response.headers.get('cache-control'), 'no-store', 'the comparison reports a fresh run');
  const report = await response.json();
  assert.equal(report.framesPerBird, 5);
  assert.equal(report.platformWorkers, platformWorkers ?? 1);
  const expected = tracks.map(({ key, name }) => ({ track: key, bird: name }));
  for (const tasks of [report.virtual, report.platform]) {
    assert.deepEqual(tasks.map(({ track, bird }) => ({ track, bird })), expected, 'each executor receives the expected storks');
  }
  const byKey = new Map(tracks.map(track => [track.key, track]));
  assert.ok(report.virtual.every(task => task.virtual === true), 'virtual tasks observed virtual threads');
  assert.ok(report.platform.every(task => task.virtual === false), 'platform tasks observed platform threads');
  assert.equal(new Set(report.virtual.map(task => task.threadId)).size, report.virtual.length,
    'virtual replay tasks each run on a distinct thread');
  const platformThreads = new Set(report.platform.map(task => task.threadId));
  assert.ok(platformThreads.size <= report.platformWorkers, 'the fixed executor reuses workers within its capacity');
  for (const task of [...report.virtual, ...report.platform]) {
    assert.ok(task.startedMs >= 0 && task.finishedMs > task.startedMs, 'each task reports its elapsed interval');
    assert.ok(task.lastTime > task.firstTime, 'each task reads an advancing replay');
    const track = byKey.get(task.track);
    assert.ok(task.firstTime >= track.start && task.lastTime <= track.end, 'frame times belong to the selected track');
    assert.ok(Number.isSafeInteger(task.threadId) && task.threadId > 0, 'each task identifies its Java thread');
    assert.equal(task.frames.length, report.framesPerBird);
    assert.equal(task.frames[0].replayTime, task.firstTime);
    assert.equal(task.frames.at(-1).replayTime, task.lastTime);
    for (const [index, frame] of task.frames.entries()) {
      assert.ok(frame.elapsedMs >= task.startedMs && frame.elapsedMs <= task.finishedMs,
        'frame generation is recorded inside the task interval');
      if (index > 0) {
        const previous = task.frames[index - 1];
        assert.ok(frame.elapsedMs > previous.elapsedMs && frame.replayTime > previous.replayTime,
          'generation time and replay time advance together');
      }
    }
  }
  for (const { startedMs } of report.platform) {
    const active = report.platform.filter(task => task.startedMs <= startedMs && startedMs < task.finishedMs);
    assert.ok(active.length <= report.platformWorkers, 'platform task overlap stays within the selected worker count');
    assert.equal(new Set(active.map(task => task.threadId)).size, active.length, 'one platform thread runs one task at a time');
  }
  if (report.platformWorkers === 1) {
    assert.equal(platformThreads.size, 1, 'one worker uses the same thread for every bird');
    assert.ok(report.platform.every((task, index) => index === 0 || task.startedMs >= report.platform[index - 1].finishedMs),
      'one platform worker runs the tasks in order');
  }
}

async function checkWriterComparisons(cohorts) {
  const invalid = await Promise.all(['platformWorkers=0', 'platformWorkers=4', 'platformWorkers=invalid', 'workload=invalid']
    .map(query => request(`/api/replays/writer-comparison?${query}`, { method: 'POST' })));
  for (const response of invalid) {
    assert.equal(response.status, 400, 'the comparison rejects invalid writer options');
    await response.arrayBuffer();
  }
  const season = cohorts.filter(cohort => cohort.season.id === 'autumn-2018')
    .flatMap(cohort => cohort.birds.map(bird => ({ ...bird, key: `${cohort.id}/${bird.id}` })));
  assert.equal(season.length, 15, 'the season workload includes the full western autumn archive');
  const sample = season.filter(track => track.key.startsWith('first/')).slice(0, 3);
  await checkWriterComparison(sample);
  await checkWriterComparison(sample, { platformWorkers: 2 });
  await checkWriterComparison(sample, { platformWorkers: 3 });
  await checkWriterComparison(season, { workload: 'season', platformWorkers: 1 });
  await checkWriterComparison(season, { workload: 'season', platformWorkers: 3 });
}

function rankingTiming(response, metric = 'season-rank') {
  const header = response.headers.get('server-timing') ?? '';
  const timing = /^season-index;desc=(built|shared|cached);dur=(\d+\.\d{3}), (season-rank|season-count|season-repeat|season-history);dur=(\d+\.\d{3})$/.exec(header);
  assert.ok(timing, 'season analysis publishes Java timings');
  assert.equal(timing[3], metric);
  assert.equal(response.headers.get('cache-control'), 'no-store', 'each timing belongs to a live request');
  return { access: timing[1], buildMs: Number(timing[2]), rankMs: Number(timing[4]) };
}

async function checkSeasonRanking() {
  const date = '2018-09-08';
  const bird = 'first/linus-b';
  const partner = 'more/redrunner';
  const dateQuery = `season=autumn-2018&from=${date}&through=${date}`;
  const birdQuery = `${dateQuery}&bird=${encodeURIComponent(bird)}`;
  const focusedPath = `/api/season-pairs?${birdQuery}`;
  const historyQuery = `${dateQuery}&left=${encodeURIComponent(bird)}&right=${encodeURIComponent(partner)}&withinKm=1`;
  const csvQuery = new URLSearchParams(historyQuery);
  const gapDate = '2018-09-07';
  csvQuery.set('from', gapDate);
  csvQuery.set('format', 'csv');
  const [response, filtered, focused, counts, recurrence, history, csv] = await Promise.all([
    request('/api/season-pairs?season=autumn-2018'),
    request(`/api/season-pairs?${dateQuery}`),
    request(focusedPath),
    request(`/api/season-pair-days?${birdQuery}`),
    request(`/api/season-pair-recurrence?${birdQuery}&withinKm=10`),
    request(`/api/season-pair-history?${historyQuery}`),
    request(`/api/season-pair-history?${csvQuery}`),
  ]);
  assert.equal(response.status, 200, 'season ranking responds while both streams are open');
  const ranking = await response.json();
  assert.equal(ranking.birdCount, 15, 'season ranking includes all autumn 2018 storks');
  assert.equal(ranking.pairCount, 105, 'season ranking considers all unordered pairs');
  const sample = ranking.pairs.find(pair => pair.left === bird && pair.right === partner);
  assert.ok(sample, 'season ranking includes a cross-group stork pair');
  assert.equal(sample.time, Date.parse('2018-09-08T14:00:00.000Z'), 'the ranking keeps the storks’ exact UTC sample');
  assert.equal(Math.round(sample.km * 1000), 135, 'the ranking keeps the storks’ sampled separation');

  assert.equal(filtered.status, 200, 'season ranking accepts an inclusive UTC date filter');
  const daily = await filtered.json();
  assert.ok(daily.pairs.every(pair => new Date(pair.time).toISOString().slice(0, 10) === date), 'the ranking stays within the selected date');
  assert.deepEqual(daily.pairs.find(pair => pair.left === sample.left && pair.right === sample.right), sample);
  assert.equal(focused.status, 200, 'season ranking accepts a cohort-qualified bird filter');
  const birdRanking = await focused.json();
  assert.deepEqual(birdRanking, { birdCount: 15, pairCount: 14,
    pairs: daily.pairs.filter(pair => pair.left === bird || pair.right === bird) });

  assert.equal(counts.status, 200, 'daily counts respond while both streams are open');
  assert.deepEqual(await counts.json(), { pairCount: birdRanking.pairCount, days: [{
    date, sampledPairs: birdRanking.pairs.length,
    within1Km: birdRanking.pairs.filter(pair => pair.km <= 1).length,
    within10Km: birdRanking.pairs.filter(pair => pair.km <= 10).length,
    within100Km: birdRanking.pairs.filter(pair => pair.km <= 100).length,
  }] });
  assert.equal(recurrence.status, 200, 'close-day rankings respond while both streams are open');
  assert.deepEqual(await recurrence.json(), { withinKm: 10, pairCount: birdRanking.pairCount,
    pairs: birdRanking.pairs.filter(pair => pair.km <= 10).map(closest => ({ closest, closeDays: 1, sampledDays: 1 })) });
  assert.equal(history.status, 200, 'pair history responds while both streams are open');
  assert.deepEqual(await history.json(), { withinKm: 1, longestRun: 1, days: [{ date, sample, close: true }] });
  assert.equal(csv.status, 200, 'pair history downloads while both streams are open');
  assert.match(csv.headers.get('content-type') ?? '', /^text\/csv\b/i);
  assert.equal(csv.headers.get('content-disposition'), 'attachment; filename="bird-airspace-autumn-2018-first-linus-b-more-redrunner.csv"');
  const [header, gap, row, end] = (await csv.text()).split('\r\n');
  assert.equal(header, 'date_utc,threshold_km,status,sample_time_utc,distance_km,includes_estimate');
  assert.equal(gap, `${gapDate},1.0,gap,,,`);
  const [utcDate, threshold, status, time, distance, estimated] = row.split(',');
  assert.deepEqual([utcDate, Number(threshold), status, Date.parse(time), Number(distance), estimated, end],
    [date, 1, 'close', sample.time, sample.km, String(sample.estimated), '']);
  const timings = [rankingTiming(response), rankingTiming(filtered), rankingTiming(focused),
    rankingTiming(counts, 'season-count'), rankingTiming(recurrence, 'season-repeat'), rankingTiming(history, 'season-history'),
    rankingTiming(csv, 'season-history')];
  assert.ok(timings.filter(timing => timing.access === 'built').length <= 1, 'concurrent requests schedule at most one build');
  const cached = await request(focusedPath);
  assert.equal(cached.status, 200);
  const warm = rankingTiming(cached);
  assert.equal(warm.access, 'cached', 'the repeat request reuses the finished index');
  assert.ok(timings.every(timing => timing.buildMs === warm.buildMs), 'all requests report the same original build time');
  assert.deepEqual(await cached.json(), birdRanking);
  console.log(`Java season index ${warm.buildMs} ms (${timings.map(timing => timing.access).join(', ')}), cached bird ranking ${warm.rankMs} ms`);
}

async function checkAutumnStorkCrossings() {
  const response = await request('/api/season-crossings?season=autumn-2018');
  assert.equal(response.status, 200);
  const season = await response.json();
  assert.equal(season.length, 15);
  const autumnLeg = '/api/season-crossings?season=autumn-2018&latitude=40&toLatitude=38';
  const [measuredSeason, crossingSeason] = await Promise.all([
    request(autumnLeg + '&includeLegs=true'), request(autumnLeg),
  ]);
  assert.equal(measuredSeason.status, 200);
  assert.equal(crossingSeason.status, 200);
  const measuredTracks = await measuredSeason.json();
  assert.equal(measuredTracks.filter(track => track.crossings[1].legFromPrevious?.observedMillis > 0).length, 8);
  assert.deepEqual(measuredTracks.map(({ crossings, ...track }) => ({
    ...track, crossings: crossings.map(({ legFromPrevious, ...mark }) => mark),
  })), await crossingSeason.json());
  const samples = season.flatMap(({ track, crossings }) => {
    const crossing = crossings.find(point => point.latitude === 38)?.crossing;
    return crossing ? [{ track, ...crossing }] : [];
  }).sort((first, second) => first.time - second.time);
  assert.equal(samples.length, 8);
  assert.equal(samples[0].track, 'iberia/linus-a');
  assert.equal(samples.at(-1).track, 'more/redrunner');
  assert.equal(samples.at(-1).time, Date.parse('2018-09-11T16:47:04.499Z'));

  const custom = await request('/api/birds/ana/latitude-crossings?cohort=kosova-2017&latitude=0');
  assert.equal(custom.status, 200);
  const [equator] = await custom.json();
  assert.equal(equator.latitude, 0);
  assert.equal(equator.crossing.time, Date.parse('2017-12-26T09:40:04.143Z'));
  const leg = await request('/api/birds/ana/latitude-crossings?cohort=kosova-2017&latitude=0&toLatitude=-2');
  assert.equal(leg.status, 200);
  const [start, finish] = await leg.json();
  assert.deepEqual(start, equator);
  assert.equal(finish.latitude, -2);
  assert.equal(finish.crossing.time, Date.parse('2017-12-27T07:24:49.601Z'));
  assert.equal(finish.legFromPrevious, undefined, 'crossing-only response keeps its original shape');

  const measured = await request('/api/birds/ana/latitude-crossings?cohort=kosova-2017&latitude=0&toLatitude=-2&includeLegs=true');
  assert.equal(measured.status, 200);
  const [sameStart, { legFromPrevious, ...sameFinish }] = await measured.json();
  assert.deepEqual(sameStart, start);
  assert.deepEqual(sameFinish, finish);
  assert.equal(legFromPrevious.observedMillis, 78_285_458);
  assert.ok(Math.abs(legFromPrevious.km - 285.0726276) < 0.0001);
  assert.deepEqual(legFromPrevious.gaps, []);
  const anaDistance = legFromPrevious.distancePoints;
  assert.deepEqual(anaDistance[0], { time: sameStart.crossing.time, km: 0, gapBefore: false });
  assert.deepEqual(anaDistance.at(-1), { time: sameFinish.crossing.time, km: legFromPrevious.km, gapBefore: false });
  assert.ok(anaDistance.slice(1).every((point, index) => point.time > anaDistance[index].time && point.km >= anaDistance[index].km));

  const osprey = await request('/api/birds/osprey-74991/latitude-crossings?cohort=osprey-2008&latitude=24.5&toLatitude=10&includeLegs=true');
  assert.equal(osprey.status, 200);
  const [ospreyStart, ospreyFinish] = await osprey.json();
  assert.equal(ospreyFinish.crossing.time - ospreyStart.crossing.time, 626_769_029);
  assert.equal(ospreyFinish.legFromPrevious.observedMillis, 302_769_029, 'the leg excludes 90 hours of long gaps');
  assert.ok(Math.abs(ospreyFinish.legFromPrevious.km - 2_053.3169817) < 0.0001);
  const gaps = ospreyFinish.legFromPrevious.gaps;
  assert.equal(gaps.length, 8);
  assert.deepEqual(gaps[0], { from: Date.parse('2008-09-17T18:00:00Z'), to: Date.parse('2008-09-18T05:00:00Z') });
  assert.equal(gaps.reduce((total, gap) => total + gap.to - gap.from, 0), 90 * 3_600_000);
  const ospreyDistance = ospreyFinish.legFromPrevious.distancePoints;
  for (const gap of gaps) {
    const before = ospreyDistance.find(point => point.time === gap.from);
    const after = ospreyDistance.find(point => point.time === gap.to);
    assert.equal(after.gapBefore, true);
    assert.equal(after.km, before.km);
  }
  const seasonOspreys = await request('/api/season-crossings?season=osprey-autumn-2008&latitude=24.5&toLatitude=10&includeLegs=true');
  assert.equal(seasonOspreys.status, 200);
  const target = (await seasonOspreys.json()).find(track => track.track === 'osprey-2008/osprey-74991');
  assert.deepEqual(target.crossings, [
    ospreyStart,
    { latitude: 10, crossing: ospreyFinish.crossing, legFromPrevious: {
      km: ospreyFinish.legFromPrevious.km, observedMillis: ospreyFinish.legFromPrevious.observedMillis, gapCount: gaps.length,
    } },
  ]);
  const mappedOspreys = await request('/api/season-leg-routes?season=osprey-autumn-2008&latitude=24.5&toLatitude=10');
  assert.equal(mappedOspreys.status, 200);
  const { route } = (await mappedOspreys.json()).find(track => track.track === 'osprey-2008/osprey-74991');
  assert.deepEqual(route.from, { time: ospreyStart.crossing.time, longitude: ospreyStart.crossing.longitude, latitude: 24.5 });
  assert.deepEqual(route.to, { time: ospreyFinish.crossing.time, longitude: ospreyFinish.crossing.longitude, latitude: 10 });
  assert.deepEqual(route.segments.slice(1).map((segment, index) => ({
    from: route.segments[index].at(-1).time, to: segment[0].time,
  })), gaps);
  assert.ok(route.segments.every(segment => segment.slice(1).every((fix, index) =>
    fix.time > segment[index].time && fix.time - segment[index].time <= 6 * 3_600_000)));
  assert.equal((await request('/api/season-leg-routes?latitude=0&toLatitude=2')).status, 400);
  assert.equal((await request('/api/season-leg-routes?latitude=0')).status, 400);
  assert.equal((await request('/api/season-leg-routes?season=missing&latitude=0&toLatitude=-2')).status, 404);
  assert.equal((await request('/api/season-crossings?latitude=0&toLatitude=2')).status, 400);
  assert.equal((await request('/api/season-crossings?latitude=91')).status, 400);
}

async function checkPairedReplays(cohorts) {
  // A full platform pool can wait for the paused writer to detect the old transport closing.
  const streamTimeout = 25_000;
  const initialSpeed = 0.125;
  await send('/api/replays', { cohort: linusFirstFix.cohort, speed: 0 }, 400);
  await withReplaySession({ cohort: linusFirstFix.cohort, birdId: linusFirstFix.birdId, speed: initialSpeed }, async (leftPath, leftId, leftCreated) => {
    await withReplaySession({ cohort: craneFirstFix.cohort, birdId: craneFirstFix.birdId, speed: initialSpeed }, async (rightPath, rightId, rightCreated) => {
      assert.equal(leftCreated.speed, initialSpeed);
      assert.equal(rightCreated.speed, initialSpeed);
      assert.notEqual(leftId, rightId, 'paired replays have separate sessions');
      await withReplayStream(leftPath, async leftNext => {
        const { left, playing, heartbeat } = await withReplayStream(rightPath, async rightNext => {
          const [left, right] = await Promise.all([leftNext(() => true), rightNext(() => true)]);
          assert.equal(left.id, leftId, 'stork stream matches its session');
          assert.equal(right.id, rightId, 'crane stream matches its session');
          assertStartingFix(left, linusFirstFix.birdId, linusFirstFix.time, linusFirstFix);
          assertStartingFix(right, craneFirstFix.birdId, craneFirstFix.time, craneFirstFix);
          assert.equal(left.writerConnection, 1, 'stork starts on its first connection');
          assert.equal(right.writerConnection, 1, 'crane starts on its first connection');
          await checkWriterPool(left.writer);
          await checkSeasonRanking();

          const started = await send(`${leftPath}/commands`, { action: 'play' }, 200);
          const [playing, heartbeat] = await Promise.all([
            leftNext(frame => frame.revision >= started.revision && frame.time > started.time),
            rightNext(frame => frame.sequence > right.sequence && frame.emittedAt >= started.emittedAt),
            checkWriterComparisons(cohorts),
          ]);
          assert.equal(playing.id, leftId, 'advancing frame comes from the stork session');
          assert.equal(playing.playing, true, 'stork stream advances during playback');
          assert.equal(playing.writer, left.writer, 'stork still uses its configured Java writer');
          assert.equal(heartbeat.id, rightId, 'heartbeat comes from the crane session');
          assert.equal(heartbeat.revision, right.revision, 'crane stays at the original revision alongside the playing stork');
          assert.equal(heartbeat.writer, right.writer, 'crane still uses its configured Java writer');
          assertStartingFix(heartbeat, craneFirstFix.birdId, craneFirstFix.time, craneFirstFix);
          assert.equal(playing.writerConnection, left.writerConnection, 'playback keeps the stork connection');
          assert.equal(heartbeat.writerConnection, right.writerConnection, 'the crane heartbeat keeps its connection');
          assert.ok(playing.writerElapsedMs > left.writerElapsedMs, 'the stork reports advancing writer time');
          return { left, playing, heartbeat };
        }, streamTimeout);

        const during = await leftNext(frame => frame.emittedAt > heartbeat.emittedAt && frame.time > playing.time);
        assert.equal(during.id, leftId, 'stork keeps streaming with the crane connection closed');
        assert.equal(during.playing, true, 'stork keeps playing during the crane disconnect');
        assert.equal(during.writerConnection, left.writerConnection, 'stork keeps its original connection');

        await withReplayStream(rightPath, async rightNext => {
          const resumed = await rightNext(() => true);
          assert.equal(resumed.id, rightId, 'reconnection keeps the crane session');
          assert.equal(resumed.revision, heartbeat.revision, 'reconnection keeps the crane revision');
          assert.equal(resumed.writer, heartbeat.writer, 'reconnection keeps the crane writer type');
          assert.equal(resumed.writerConnection, heartbeat.writerConnection + 1, 'the crane attaches a new writer');
          assert.ok(resumed.sequence > heartbeat.sequence, 'the crane receives a fresh frame');
          assertStartingFix(resumed, craneFirstFix.birdId, craneFirstFix.time, craneFirstFix);

          const reset = await send('/api/replays/paired-commands', {
            action: 'seek', left: { id: leftId, time: left.time }, right: { id: rightId, time: resumed.time },
          }, 200);
          assert.equal(reset.left.id, leftId, 'paired response retains the stork session');
          assert.equal(reset.right.id, rightId, 'paired response retains the crane session');
          const [leftReset, rightReset] = await Promise.all([
            leftNext(frame => frame.revision >= reset.left.revision),
            rightNext(frame => frame.revision >= reset.right.revision),
          ]);
          assertStartingFix(leftReset, linusFirstFix.birdId, linusFirstFix.time, linusFirstFix);
          assertStartingFix(rightReset, craneFirstFix.birdId, craneFirstFix.time, craneFirstFix);
          assert.equal(leftReset.writerConnection, left.writerConnection, 'the paired command reaches the original stork connection');
          assert.equal(rightReset.writerConnection, resumed.writerConnection, 'the paired command reaches the replacement crane connection');
          assert.equal(leftReset.writerWaitMs, left.writerWaitMs, 'the stork keeps its initial writer wait');
          assert.equal(rightReset.writerWaitMs, resumed.writerWaitMs, 'the crane keeps its replacement writer wait');

          const resumeTargets = { action: 'resume', left: { id: leftId }, right: { id: rightId } };
          await send('/api/replays/paired-commands', { ...resumeTargets, left: { id: leftId, time: left.time } }, 400);
          const continued = await send('/api/replays/paired-commands', resumeTargets, 200);
          assert.equal(continued.left.time, leftReset.time, 'resume keeps the stork’s time');
          assert.equal(continued.right.time, rightReset.time, 'resume keeps the crane’s time');
          assert.equal(continued.left.revision, leftReset.revision + 1, 'invalid resume leaves the stork unchanged');
          assert.equal(continued.right.revision, rightReset.revision + 1, 'invalid resume leaves the crane unchanged');
          assert.equal(continued.left.playing, true);
          assert.equal(continued.right.playing, true);
          const [leftContinued, rightContinued] = await Promise.all([
            leftNext(frame => frame.revision === continued.left.revision && frame.time > continued.left.time),
            rightNext(frame => frame.revision === continued.right.revision && frame.time > continued.right.time),
          ]);
          assert.equal(leftContinued.writerConnection, leftReset.writerConnection);
          assert.equal(rightContinued.writerConnection, rightReset.writerConnection);

          const window = { action: 'play', left: { id: leftId, time: left.time, until: left.time + 21_600_000 },
            right: { id: rightId, time: resumed.time, until: resumed.time + 43_200_000 } };
          await send('/api/replays/paired-commands', { ...window, right: { ...window.right, until: Date.UTC(2100, 0, 1) } }, 400);
          const legs = await send('/api/replays/paired-commands', window, 200);
          assert.equal(legs.left.revision, continued.left.revision + 1, 'invalid bounds leave the stork unchanged');
          assert.equal(legs.right.revision, continued.right.revision + 1, 'invalid bounds leave the crane unchanged');
          assert.equal(legs.left.time, window.left.time);
          assert.equal(legs.right.time, window.right.time);
          const pace = { action: 'speed', speed: 0.25, left: { id: leftId }, right: { id: rightId } };
          await send('/api/replays/paired-commands', { ...pace, speed: 5 }, 400);
          await send('/api/replays/paired-commands', { ...pace, left: { ...pace.left, time: left.time } }, 400);
          const changed = await send('/api/replays/paired-commands', pace, 200);
          assert.equal(changed.left.revision, legs.left.revision + 1, 'invalid speed commands leave the stork unchanged');
          assert.equal(changed.right.revision, legs.right.revision + 1, 'invalid speed commands leave the crane unchanged');
          assert.ok(changed.left.time >= legs.left.time && changed.left.playing);
          assert.ok(changed.right.time >= legs.right.time && changed.right.playing);
          const [leftEnd, rightEnd] = await Promise.all([
            leftNext(frame => frame.revision === changed.left.revision && !frame.playing),
            rightNext(frame => frame.revision === changed.right.revision && !frame.playing),
          ]);
          assert.equal(leftEnd.speed, pace.speed);
          assert.equal(rightEnd.speed, pace.speed);
          assert.equal(leftEnd.writerConnection, leftReset.writerConnection);
          assert.equal(rightEnd.writerConnection, rightReset.writerConnection);
          assert.equal(leftEnd.time, window.left.until);
          assert.equal(rightEnd.time, window.right.until);
          console.log(`Crane Java writer wait: ${heartbeat.writerWaitMs.toFixed(1)} ms initially, ${resumed.writerWaitMs.toFixed(1)} ms after reconnect`);
        }, streamTimeout);
      }, streamTimeout);
    });
  });
}

await checkBrowserAssets();
const cohorts = await checkArchiveImports();
if (values.paired) {
  await checkAutumnStorkCrossings();
  await checkKosovaReplay();
  await checkAutumn2008Ospreys();
  await checkAutumn2009Ospreys();
  await checkSpringCranes();
  await checkPairedReplays(cohorts);
  console.log(`Verified independent stork and crane streams and same-session crane recovery for ${new URL(pairedPath, base)}`);
} else {
  await checkSingleReplay(values.crane ? featuredCrane : undefined);
}
console.log(`Bird Airspace smoke check passed at ${base.origin}`);
