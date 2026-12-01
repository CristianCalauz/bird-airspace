import assert from 'node:assert/strict';
import test from 'node:test';
import { legRouteWindows, sampledDistanceAt } from '../src/crossingSamples.ts';

const points = [
  { time: 100, km: 0, gapBefore: false },
  { time: 200, km: 30, gapBefore: false },
  { time: 900, km: 30, gapBefore: true },
  { time: 1000, km: 50, gapBefore: false },
];

test('samples and clamps cumulative distance within the leg', () => {
  assert.equal(sampledDistanceAt([], 100), undefined);
  assert.equal(sampledDistanceAt(points, 99), 0);
  assert.equal(sampledDistanceAt(points, 100), 0);
  assert.equal(sampledDistanceAt(points, 150), 15);
  assert.equal(sampledDistanceAt(points, 950), 40);
  assert.equal(sampledDistanceAt(points, 1000), 50);
  assert.equal(sampledDistanceAt(points, 1200), 50);
});

test('keeps distance flat at and between the GPS gap boundaries', () => {
  assert.equal(sampledDistanceAt(points, 200), 30);
  assert.equal(sampledDistanceAt(points, 550), 30);
  assert.equal(sampledDistanceAt(points, 900), 30);
});

test('keeps the crossing times and coordinates with their own bird', () => {
  const from = { latitude: 0, times: { left: 100, right: 300 }, longitudes: { left: 35, right: 38 } };
  const to = { latitude: -2, times: { left: 200, right: 450 }, longitudes: { left: 37, right: 39 } };
  assert.equal(legRouteWindows({ from }), undefined);
  assert.deepEqual(legRouteWindows({ from, to }), {
    left: { from: { time: 100, longitude: 35, latitude: 0 }, to: { time: 200, longitude: 37, latitude: -2 } },
    right: { from: { time: 300, longitude: 38, latitude: 0 }, to: { time: 450, longitude: 39, latitude: -2 } },
  });
});
