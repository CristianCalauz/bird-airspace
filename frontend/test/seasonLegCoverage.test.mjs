import assert from 'node:assert/strict';
import test from 'node:test';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageColour } from '../src/seasonLegCoverage.ts';

test('uses the same coverage boundaries for the map and its key', () => {
  const [low, partial, substantial, high] = SEASON_LEG_COVERAGE_BANDS;
  assert.deepEqual(
    [0, 0.499, 0.5, 0.749, 0.75, 0.899, 0.9, 1].map(seasonLegCoverageColour),
    [low.colour, low.colour, partial.colour, partial.colour, substantial.colour, substantial.colour, high.colour, high.colour],
  );
  assert.equal(seasonLegCoverageColour(NaN), undefined);
});
