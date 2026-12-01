import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const [origin, sourceCommit, java] = process.argv.slice(2);
assert.ok(origin && java, 'Provide the atlas origin, source commit, and Java version');
assert.match(sourceCommit ?? '', /^[a-f0-9]{40}$/, 'Provide the full source commit');
const capturedAt = new Date().toISOString();
const reports = [];

for (const platformWorkers of [1, 3]) {
  const query = new URLSearchParams({ workload: 'season', platformWorkers: String(platformWorkers) });
  const response = await fetch(new URL(`/api/replays/writer-comparison?${query}`, origin), {
    method: 'POST', signal: AbortSignal.timeout(12_000),
  });
  assert.equal(response.status, 200, `Writer comparison with ${platformWorkers} platform workers`);
  const report = await response.json();
  assert.equal(report.platformWorkers, platformWorkers);
  assert.equal(report.framesPerBird, 5);
  assert.equal(new Set(report.virtual.map(task => task.track)).size, 15);
  assert.deepEqual(report.virtual.map(task => task.track), report.platform.map(task => task.track));
  assert.ok(report.virtual.every(task => task.virtual));
  assert.ok(report.platform.every(task => !task.virtual));
  reports.push(report);
}

const capture = { capturedAt, sourceCommit, java, reports };
await writeFile(new URL('../frontend/src/writer-scheduling-capture.json', import.meta.url), JSON.stringify(capture, null, 2) + '\n');
console.log(`Captured ${reports.length} Java scheduling runs on ${capturedAt}.`);
