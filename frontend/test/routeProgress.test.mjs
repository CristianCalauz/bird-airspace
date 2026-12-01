import assert from 'node:assert/strict';
import test from 'node:test';
import { chunkRoute, clipRouteToLeg, routeProgressAt } from '../src/routeProgress.ts';

const fix = (time, longitude, latitude) => ({ time, longitude, latitude });
const segments = [
  [fix(0, 0, 4), fix(10, 1, 3), fix(20, 2, 2)],
  [fix(100, 4, 1), fix(110, 5, 0), fix(120, 6, -1)],
];
const from = fix(5, 0.5001, 3.5);
const to = fix(115, 5.4999, -0.5);

test('draws the exact clipped crossing coordinates and preserves the gap', () => {
  assert.deepEqual(clipRouteToLeg(segments, { from, to }), [
    [from, segments[0][1], segments[0][2]],
    [segments[1][0], segments[1][1], to],
  ]);
  assert.deepEqual(clipRouteToLeg(segments, { from: segments[0][1], to: segments[0][2] }), [
    [segments[0][1], segments[0][2]],
  ]);
});

test('uses replay time to cover parts of a leg and holds at a GPS gap', () => {
  const chunks = chunkRoute(clipRouteToLeg(segments, { from, to }));
  assert.deepEqual(routeProgressAt(chunks, 3), { active: [] });
  assert.deepEqual(routeProgressAt(chunks, 15), { finishedThrough: undefined, active: [[from.longitude, from.latitude], [1, 3], [1.5, 2.5]] });
  assert.deepEqual(routeProgressAt(chunks, 55), { finishedThrough: 20, active: [] });
  assert.deepEqual(routeProgressAt(chunks, 100), { finishedThrough: 20, active: [[4, 1]] });
  assert.deepEqual(routeProgressAt(chunks, 120), { finishedThrough: to.time, active: [] });
});
