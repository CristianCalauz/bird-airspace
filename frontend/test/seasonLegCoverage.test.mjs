import assert from 'node:assert/strict';
import test from 'node:test';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageChanges, seasonLegCoverageColour, seasonLegCoverageCounts } from '../src/seasonLegCoverage.ts';

test('uses the same coverage boundaries for the map and its key', () => {
  const [low, partial, substantial, high] = SEASON_LEG_COVERAGE_BANDS;
  assert.deepEqual(
    [0, 0.499, 0.5, 0.749, 0.75, 0.899, 0.9, 1].map(seasonLegCoverageColour),
    [low.colour, low.colour, partial.colour, partial.colour, substantial.colour, substantial.colour, high.colour, high.colour],
  );
  assert.equal(seasonLegCoverageColour(NaN), undefined);
});

test('subtracts each season’s share of all birds and distinguishes zero change from unavailable data', () => {
  const distribution = coverages => ({ total: coverages.length, summary: { counts: seasonLegCoverageCounts(coverages) } });
  const first = distribution([0.5, 0.6, 0.9, 1, undefined, undefined]);
  const second = distribution([0.8, 0.9, 1, undefined, undefined]);
  const change = seasonLegCoverageChanges(first, second);
  assert.deepEqual(change.map(band => band.id), ['under-50', '50-to-75', '75-to-90', '90-to-100', 'missing']);
  const expected = [0, -100 / 3, 20, 20 / 3, 20 / 3];
  for (const [index, band] of change.entries()) assert.ok(Math.abs(band.percentagePoints - expected[index]) < 1e-10);

  const missing = distribution([undefined, undefined]);
  assert.deepEqual(seasonLegCoverageChanges(missing, distribution([undefined])).map(band => band.percentagePoints), [0, 0, 0, 0, 0]);
  assert.equal(seasonLegCoverageChanges(first, { total: 5 }), undefined);
  assert.equal(seasonLegCoverageChanges(distribution([]), second), undefined);
});

test('counts all heatmap bands using unrounded coverage and includes missing birds', () => {
  const bands = seasonLegCoverageCounts([undefined, 0, 0.49999, 0.5, 0.74999, 0.75, 0.89999, 0.9, 1, undefined]);
  assert.deepEqual(bands.map(({ count }) => count), [2, 2, 2, 2, 2]);
  assert.deepEqual(seasonLegCoverageCounts([undefined, undefined]).map(({ count }) => count), [0, 0, 0, 0, 2]);
});
