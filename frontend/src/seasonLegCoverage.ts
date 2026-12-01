export const SEASON_LEG_COVERAGE_BANDS = [
  { below: 0.5, label: 'Under 50%', colour: '#e0a7ea' },
  { below: 0.75, label: '50–<75%', colour: '#8cbaff' },
  { below: 0.9, label: '75–<90%', colour: '#72d9c2' },
  { below: Infinity, label: '90–100%', colour: '#f8e28a' },
] as const;

function coverageBandIndex(coverage: number) {
  return SEASON_LEG_COVERAGE_BANDS.findIndex(band => coverage < band.below);
}

export function seasonLegCoverageColour(coverage: number) {
  return SEASON_LEG_COVERAGE_BANDS[coverageBandIndex(coverage)]?.colour;
}

export function seasonLegCoverageCounts(coverages: readonly (number | undefined)[]) {
  const counts = SEASON_LEG_COVERAGE_BANDS.map(() => 0);
  let missing = 0;
  for (const coverage of coverages) {
    const index = coverage === undefined ? -1 : coverageBandIndex(coverage);
    if (index < 0) missing++;
    else counts[index]++;
  }
  return {
    bands: SEASON_LEG_COVERAGE_BANDS.map((band, index) => ({ ...band, count: counts[index] })),
    missing,
  };
}
