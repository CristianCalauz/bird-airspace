import { Download } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useState, type CSSProperties } from 'react';
import { loadSeasonCrossings, type CrossingDirection, type MigrationSeason, type SeasonCrossingTrack } from './archive';
import type { ComparisonRouteInspection } from './comparisonLinks';
import { latitudeLabel, seasonLegIndex, seasonLegReading, type CrossingReference } from './crossingSamples';
import { seasonCoverageChangesDownload, seasonCoverageComparisonDownload } from './legSummary';
import { SeasonCoverageBreakdown } from './SeasonCoverageBreakdown';
import { SeasonCoverageChanges } from './SeasonCoverageChanges';
import type { CompareSeasonCrossings } from './SeasonCrossingLegs';
import { SEASON_HEATMAP_BANDS, seasonLegCoverageBandIndex, seasonLegCoverageChanges, seasonLegCoverageCounts } from './seasonLegCoverage';

const ComparisonMap = lazy(() => import('./SeasonComparisonMap').then(
  module => ({ default: module.SeasonComparisonMap }),
  () => ({ default: () => <p className="comparison-note" role="status">The comparison map couldn’t load.</p> }),
));

type Leg = { from: number; to: number };
type ComparisonInspection = ComparisonRouteInspection & { pending?: true; deferredComparedTrack?: string };
export type ComparisonInspectionProps = {
  inspection?: ComparisonInspection;
  onInspect: (inspection?: ComparisonInspection) => void;
};
type CoverageComparison = ComparisonInspectionProps & {
  primary: MigrationSeason;
  tracks: SeasonCrossingTrack[];
  legs: Leg[];
  direction: CrossingDirection;
  customLatitudes?: CrossingReference;
  activeLeg: number;
  onViewLeg: (position: number, hasMap: boolean) => void;
  onCompare: CompareSeasonCrossings;
  routeSourceUrl: (inspection: ComparisonRouteInspection) => URL;
  showChanges: boolean;
  onChangeView: (show: boolean) => void;
  showMap: boolean;
  onToggleMap: () => void;
};

function legCoverage(season: MigrationSeason, tracks: SeasonCrossingTrack[], { from, to }: Leg) {
  const index = seasonLegIndex(tracks[0]?.crossings, from, to);
  const total = tracks.length;
  if (index < 0) return { season, total };
  const counts = seasonLegCoverageCounts(tracks.map(track => seasonLegReading(track.crossings, index)?.coverage));
  return { season, total, summary: { measured: total - counts[seasonLegCoverageBandIndex(undefined)].count, counts } };
}

function ComparisonResults({ primary, comparison, tracks, legs, direction, customLatitudes,
  showChanges, onChangeView, showMap, onToggleMap, inspection, onInspect, activeLeg, onViewLeg, onCompare, routeSourceUrl }:
  CoverageComparison & { comparison: MigrationSeason }) {
  const mapId = useId();
  const [comparedTracks, setComparedTracks] = useState<SeasonCrossingTrack[] | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const seasonId = comparison.id;
  useEffect(() => {
    const controller = new AbortController();
    loadSeasonCrossings(seasonId, direction, customLatitudes, true, controller.signal).then(result => {
      if (!controller.signal.aborted) setComparedTracks(result);
    }, () => {
      if (!controller.signal.aborted) setComparedTracks('failed');
    });
    return () => controller.abort();
  }, [attempt, customLatitudes, direction, seasonId]);

  if (comparedTracks === undefined) return <p role="status" className="comparison-note">Loading comparison measurements…</p>;
  if (comparedTracks === 'failed') return <p role="status" className="comparison-note">
    Comparison measurements couldn’t load.{' '}
    <button className="atlas-action" type="button" onClick={() => {
      setComparedTracks(undefined);
      setAttempt(current => current + 1);
    }}>Retry comparison</button>
  </p>;

  const rows = legs.map(leg => ({
    ...leg,
    seasons: [legCoverage(primary, tracks, leg), legCoverage(comparison, comparedTracks, leg)] as const,
  }));
  const download = seasonCoverageComparisonDownload(direction, rows);
  const changesDownload = showChanges ? seasonCoverageChangesDownload(direction, rows) : undefined;
  const leg = legs[activeLeg];
  return <>
    <div className="season-coverage-comparison-actions">
      {download && <a className="atlas-action" href={download.href} download={download.filename}>
        <Download size={14} aria-hidden="true" /> Download comparison CSV
      </a>}
      <button className="atlas-action" type="button" aria-pressed={showChanges} onClick={() => onChangeView(!showChanges)}>
        Percentage-point change
      </button>
      {changesDownload && <a className="atlas-action" href={changesDownload.href} download={changesDownload.filename}>
        <Download size={14} aria-hidden="true" /> Download changes CSV
      </a>}
      {leg && <button className="atlas-action" type="button" aria-expanded={showMap} aria-controls={mapId} onClick={onToggleMap}>
        {showMap ? 'Hide' : 'Show'} comparison map
      </button>}
    </div>
    {leg && <div id={mapId} hidden={!showMap}>
      {showMap && <Suspense fallback={<p className="comparison-note" role="status">Loading comparison map…</p>}>
        <ComparisonMap key={`${primary.id}:${comparison.id}:${direction}:${leg.from}:${leg.to}`}
          primary={primary} comparison={comparison} primaryTracks={tracks} comparisonTracks={comparedTracks}
          direction={direction} from={leg.from} to={leg.to} inspection={inspection} onInspect={onInspect} onCompare={onCompare}
          routeSourceUrl={routeSourceUrl} />
      </Suspense>}
    </div>}
    {showChanges ? <div className="season-coverage-changes" role="region" aria-label="Coverage change by latitude leg">
      <p className="comparison-note">
        {comparison.species.name} · {comparison.label} minus {primary.species.name} · {primary.label}.
        {' '}Shares use all birds in each season. Values are in percentage points (pp).
      </p>
      <div className="season-coverage-change-scale" aria-hidden="true">
        <span>−100 pp</span><span>0</span><span>+100 pp</span>
      </div>
      {rows.map(({ from, to, seasons: [left, right] }, position) => {
        const label = `${latitudeLabel(from)} to ${latitudeLabel(to)}`;
        const hasMap = (left.summary?.measured ?? 0) > 0;
        return <SeasonCoverageChanges key={label} label={label} changes={seasonLegCoverageChanges(left, right)}
          current={position === activeLeg} hasMap={hasMap} onView={() => onViewLeg(position, hasMap)} />;
      })}
    </div> : <>
      <ul className="season-matrix-key" aria-label="Coverage comparison legend">
        {SEASON_HEATMAP_BANDS.map(({ id, label, colour }) => <li key={id}>
          <span className="season-matrix-swatch" style={{ '--band-bg': colour } as CSSProperties} aria-hidden="true" />{label}
        </li>)}
      </ul>
      <table className="season-coverage-comparison-table" aria-label="Coverage by season and latitude leg">
        <thead>
          <tr>{[primary, comparison].map(season => <th scope="col" key={season.id}>
            <small>{season.species.name}</small>{season.label}
          </th>)}</tr>
        </thead>
        {rows.map(({ from, to, seasons }) => {
          const label = `${latitudeLabel(from)} to ${latitudeLabel(to)}`;
          return <tbody key={label}>
            <tr><th colSpan={2} scope="rowgroup">{label}</th></tr>
            <tr>{seasons.map(({ season, total, summary }) => <td key={season.id}>
                {summary ? <>
                  <div className="season-coverage-comparison-measured">
                    {summary.measured} of {total} measured
                  </div>
                  <SeasonCoverageBreakdown label={`${season.species.name} · ${season.label}. ${label}`} counts={summary.counts} />
                </> : <span className="season-coverage-comparison-measured">No matching latitude leg</span>}
              </td>)}</tr>
          </tbody>;
        })}
      </table>
    </>}
  </>;
}

export function SeasonCoverageComparison({ seasons, open, seasonId, onOpenChange, onSeasonChange, ...props }:
  CoverageComparison & {
    seasons: MigrationSeason[];
    open: boolean;
    seasonId: string;
    onOpenChange: (open: boolean) => void;
    onSeasonChange: (season: string) => void;
  }) {
  const field = useId();
  const options = seasons.filter(season => season.id !== props.primary.id);
  const comparison = options.find(season => season.id === seasonId);
  if (!options.length) return null;

  return <details className="season-coverage-comparison" open={open} onToggle={event => onOpenChange(event.currentTarget.open)}>
    <summary>Compare season coverage</summary>
    {open && <div className="season-coverage-comparison-body">
      <div className="compare-field">
        <label htmlFor={field}>Comparison season</label>
        <select id={field} value={seasonId} onChange={event => onSeasonChange(event.target.value)}>
          <option value="">Choose a season</option>
          {options.map(season => <option key={season.id} value={season.id}>{season.species.name} · {season.label}</option>)}
        </select>
      </div>
      {comparison && <ComparisonResults key={comparison.id} {...props} comparison={comparison} />}
    </div>}
  </details>;
}
