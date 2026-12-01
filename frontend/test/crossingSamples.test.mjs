import assert from 'node:assert/strict';
import test from 'node:test';
import { sampledDistanceAt } from '../src/crossingSamples.ts';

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
