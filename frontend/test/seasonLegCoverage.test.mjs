import assert from 'node:assert/strict';
import test from 'node:test';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageColour, seasonLegCoverageCounts } from '../src/seasonLegCoverage.ts';

test('uses the same coverage boundaries for the map and its key', () => {
  const [low, partial, substantial, high] = SEASON_LEG_COVERAGE_BANDS;
  assert.deepEqual(
    [0, 0.499, 0.5, 0.749, 0.75, 0.899, 0.9, 1].map(seasonLegCoverageColour),
    [low.colour, low.colour, partial.colour, partial.colour, substantial.colour, substantial.colour, high.colour, high.colour],
  );
  assert.equal(seasonLegCoverageColour(NaN), undefined);
});

test('counts all heatmap bands using unrounded coverage and includes missing birds', () => {
  const { bands, missing } = seasonLegCoverageCounts([undefined, 0, 0.49999, 0.5, 0.74999, 0.75, 0.89999, 0.9, 1, undefined]);
  assert.deepEqual(bands.map(({ count }) => count), [2, 2, 2, 2]);
  assert.equal(missing, 2);
  assert.deepEqual(seasonLegCoverageCounts([undefined, undefined]), {
    bands: SEASON_LEG_COVERAGE_BANDS.map(band => ({ ...band, count: 0 })), missing: 2,
  });
});
