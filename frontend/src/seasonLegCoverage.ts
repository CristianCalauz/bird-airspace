export const SEASON_LEG_COVERAGE_BANDS = [
  { id: 'under-50', below: 0.5, label: 'Under 50%', colour: '#e0a7ea' },
  { id: '50-to-75', below: 0.75, label: '50–<75%', colour: '#8cbaff' },
  { id: '75-to-90', below: 0.9, label: '75–<90%', colour: '#72d9c2' },
  { id: '90-to-100', below: Infinity, label: '90–100%', colour: '#f8e28a' },
] as const;

export const MISSING_SEASON_LEG_BAND = { id: 'missing', label: 'No measured leg', colour: 'var(--heatmap-missing)' } as const;
export const SEASON_HEATMAP_BANDS = [...SEASON_LEG_COVERAGE_BANDS, MISSING_SEASON_LEG_BAND] as const;
export type SeasonHeatmapBand = typeof SEASON_HEATMAP_BANDS[number]['id'];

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
