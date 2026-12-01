export const SEASON_LEG_COVERAGE_BANDS = [
  { below: 0.5, label: 'Under 50%', colour: '#e0a7ea' },
  { below: 0.75, label: '50–<75%', colour: '#8cbaff' },
  { below: 0.9, label: '75–<90%', colour: '#72d9c2' },
  { below: Infinity, label: '90–100%', colour: '#f8e28a' },
] as const;

export function seasonLegCoverageBandIndex(coverage: number | undefined) {
  const index = coverage === undefined ? -1 : SEASON_LEG_COVERAGE_BANDS.findIndex(band => coverage < band.below);
  return index < 0 ? SEASON_LEG_COVERAGE_BANDS.length : index;
}

export function seasonLegCoverageColour(coverage: number) {
  return SEASON_LEG_COVERAGE_BANDS[seasonLegCoverageBandIndex(coverage)]?.colour;
}

export function seasonLegCoverageCounts(coverages: readonly (number | undefined)[]) {
  const counts = [...SEASON_LEG_COVERAGE_BANDS.map(() => 0), 0];
  for (const coverage of coverages) counts[seasonLegCoverageBandIndex(coverage)]++;
  return {
    bands: SEASON_LEG_COVERAGE_BANDS.map((band, index) => ({ ...band, count: counts[index] })),
    missing: counts[SEASON_LEG_COVERAGE_BANDS.length],
  };
}
