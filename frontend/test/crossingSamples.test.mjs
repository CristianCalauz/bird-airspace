import assert from 'node:assert/strict';
import test from 'node:test';
import { legRouteWindows, overlappingGapIntervals, sampledDistanceAt, seasonLegDifferenceLabels } from '../src/crossingSamples.ts';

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

test('intersects ordered gap intervals and keeps touching endpoints from adding overlap', () => {
  const gaps = pairs => pairs.map(([from, to]) => ({ from, to }));
  const first = gaps([[0, 10], [10, 14], [20, 25], [40, 50]]);
  const second = gaps([[8, 12], [14, 20], [22, 25], [45, 55]]);
  const expected = gaps([[8, 10], [10, 12], [22, 25], [45, 50]]);
  assert.deepEqual(overlappingGapIntervals(first, second), expected);
  assert.deepEqual(overlappingGapIntervals(second, first), expected);
  assert.deepEqual(overlappingGapIntervals(first, gaps([[14, 20]])), []);
  assert.deepEqual(overlappingGapIntervals(first, []), []);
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

test('subtracts unrounded route readings and reverses signs when the routes swap', () => {
  const autumn2008 = { elapsed: 626769029, coverage: 302769029 / 626769029,
    leg: { km: 2053.316981737194, observedMillis: 302769029, gapCount: 8 } };
  const autumn2009 = { elapsed: 523582446, coverage: 253582446 / 523582446,
    leg: { km: 1890.6447926519352, observedMillis: 253582446, gapCount: 6 } };
  assert.deepEqual(seasonLegDifferenceLabels(autumn2008, autumn2009), {
    coverage: '+0.1 pp', distance: '-162.7 km', elapsed: '-1 d 4 h 40 min', gaps: '-2',
  });
  assert.deepEqual(seasonLegDifferenceLabels(autumn2009, autumn2008), {
    coverage: '-0.1 pp', distance: '+162.7 km', elapsed: '+1 d 4 h 40 min', gaps: '+2',
  });
});

test('distinguishes exact zeroes, small changes and unavailable distances', () => {
  const measured = { elapsed: 100000, coverage: .5, leg: { km: 0, observedMillis: 50000, gapCount: 0 } };
  const slightlyHigher = { elapsed: 100001, coverage: 50001 / 100001, leg: { km: .04, observedMillis: 50001, gapCount: 0 } };
  const noDistance = { elapsed: 100000, coverage: 0, leg: { km: 0, observedMillis: 0, gapCount: 1 } };
  assert.deepEqual(seasonLegDifferenceLabels(measured, measured), { coverage: '0.0 pp', distance: '0 km', elapsed: '0 min', gaps: '0' });
  assert.deepEqual(seasonLegDifferenceLabels(measured, slightlyHigher), {
    coverage: '+<0.1 pp', distance: '+<0.1 km', elapsed: '+<1 min', gaps: '0',
  });
  assert.deepEqual(seasonLegDifferenceLabels(measured, noDistance), {
    coverage: '-50.0 pp', distance: 'Unavailable', elapsed: '0 min', gaps: '+1',
  });
  assert.equal(seasonLegDifferenceLabels(noDistance, measured).distance, 'Unavailable');
});
