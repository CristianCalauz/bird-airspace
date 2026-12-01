export const SEASON_LEG_COVERAGE_BANDS = [
  { below: 0.5, label: 'Under 50%', colour: '#e0a7ea' },
  { below: 0.75, label: '50–<75%', colour: '#8cbaff' },
  { below: 0.9, label: '75–<90%', colour: '#72d9c2' },
  { below: Infinity, label: '90–100%', colour: '#f8e28a' },
] as const;

export function seasonLegCoverageColour(coverage: number) {
  return SEASON_LEG_COVERAGE_BANDS.find(band => coverage < band.below)?.colour;
}
