import type { seasonLegCoverageCounts, SeasonHeatmapBand } from './seasonLegCoverage';

export function SeasonCoverageBreakdown({ label, counts, highlightedBand }: {
  label: string;
  counts: ReturnType<typeof seasonLegCoverageCounts>;
  highlightedBand?: SeasonHeatmapBand;
}) {
  const breakdown = counts.map(band => `${band.label}, ${band.count}`).join('. ');
  return <div className="season-coverage-breakdown" role="img" aria-label={`${label}. Birds in each coverage band. ${breakdown}.`} title={breakdown}>
    <div className="season-coverage-stack" aria-hidden="true">
      {counts.filter(band => band.count > 0).map(band =>
        <span key={band.id} style={{ backgroundColor: band.colour, flexGrow: band.count }} />)}
    </div>
    <div className="season-coverage-counts" aria-hidden="true">
      {counts.map(band => <span key={band.id} data-highlighted={band.id === highlightedBand}
        style={{ backgroundColor: band.colour }}>{band.count}</span>)}
    </div>
  </div>;
}
