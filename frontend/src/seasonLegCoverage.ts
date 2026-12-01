export const SEASON_LEG_COVERAGE_BANDS = [
  { id: 'under-50', below: 0.5, label: 'Under 50%', colour: '#e0a7ea' },
  { id: '50-to-75', below: 0.75, label: '50–<75%', colour: '#8cbaff' },
  { id: '75-to-90', below: 0.9, label: '75–<90%', colour: '#72d9c2' },
  { id: '90-to-100', below: Infinity, label: '90–100%', colour: '#f8e28a' },
] as const;

const MISSING_SEASON_LEG_BAND = { id: 'missing', label: 'No measured leg', colour: 'var(--heatmap-missing)' } as const;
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
  const counts = SEASON_HEATMAP_BANDS.map(() => 0);
  for (const coverage of coverages) counts[seasonLegCoverageBandIndex(coverage)]++;
  return SEASON_HEATMAP_BANDS.map((band, index) => ({ ...band, count: counts[index] }));
}

type CoverageDistribution = { total: number; summary?: { counts: ReturnType<typeof seasonLegCoverageCounts> } };

export function seasonLegCoverageChanges(primary: CoverageDistribution, comparison: CoverageDistribution) {
  const before = primary.summary?.counts;
  const after = comparison.summary?.counts;
  if (!before || !after || primary.total <= 0 || comparison.total <= 0) return;
  return SEASON_HEATMAP_BANDS.map((band, index) => ({
    ...band,
    percentagePoints: 100 * (after[index].count / comparison.total - before[index].count / primary.total),
  }));
}
