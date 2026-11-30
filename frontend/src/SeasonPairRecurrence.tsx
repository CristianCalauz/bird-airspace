import { useEffect, useId, useState } from 'react';
import { formatSeparation, loadSeasonPairRecurrence, SEASON_PAIR_THRESHOLDS, type Bird, type SeasonPairRecurrence as Recurrence } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, seasonPairUrl } from './comparisonLinks';
import type { SeasonPairDates } from './seasonPairLinks';
import { SeasonPairHistory } from './SeasonPairHistory';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const INITIAL_ROWS = 6;
type Filters = { season: string; bird: string; dates: SeasonPairDates; tracks: ReadonlyMap<string, Bird> };

function CloseDayRanking({ season, bird, dates, tracks, withinKm }: Filters & { withinKm: number }) {
  const [ranking, setRanking] = useState<Recurrence | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState<string>();
  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairRecurrence(season, bird, dates, withinKm, controller.signal).then(
      result => { if (!controller.signal.aborted) setRanking(result); },
      () => { if (!controller.signal.aborted) setRanking('failed'); },
    );
    return () => controller.abort();
  }, [attempt, season, bird, dates, withinKm]);

  if (ranking === undefined) return <p className="comparison-note" role="status">Counting close days for each pair…</p>;
  if (ranking === 'failed') return <p className="comparison-note" role="status">The close-day rankings couldn’t load.{' '}
    <button type="button" className="atlas-action" onClick={() => {
      setRanking(undefined);
      setAttempt(current => current + 1);
    }}>Try again</button>
  </p>;
  const pairs = ranking.pairs.filter(({ closest }) => tracks.has(closest.left) && tracks.has(closest.right));
  if (!pairs.length) return <p className="comparison-note" role="status">No pairs reached {ranking.withinKm} km or less on the selected dates.</p>;

  return <>
    <p className="comparison-note"><strong>{pairs.length} of {ranking.pairCount} possible pairs reached {ranking.withinKm} km or less.</strong>{' '}
      Each pair counts once per UTC date. Open a row to see its closest sample.</p>
    <ol className="season-pair-list season-close-list">
      {(showAll ? pairs : pairs.slice(0, INITIAL_ROWS)).map(({ closest, closeDays, sampledDays }) => {
        const key = closest.left + ':' + closest.right;
        const name = `${tracks.get(closest.left)?.name} and ${tracks.get(closest.right)?.name}`;
        const open = expanded === key;
        return <li key={key} className="season-close-row">
          <a href={seasonPairUrl(closest).href} onClick={reopenComparison}>
            <span className="season-pair-name">{name}</span>
            <strong className="season-close-count">{closeDays} of {sampledDays} sampled {sampledDays === 1 ? 'day' : 'days'}</strong>
            <span className="season-close-bar" aria-hidden="true"><span style={{ width: `${closeDays / sampledDays * 100}%` }} /></span>
            <span className="season-pair-time">
              <span>Closest {formatSeparation(closest.km, kilometres)}</span>
              <time dateTime={new Date(closest.time).toISOString()}>{calendarReplayLabel(closest.time)}</time>
              <span>{closest.estimated ? 'Includes an estimated position' : 'Both positions are GPS fixes'}</span>
            </span>
          </a>
          <button type="button" className="atlas-action" aria-expanded={open}
            aria-label={`${open ? 'Hide' : 'Show'} dates for ${name}`} onClick={() => setExpanded(open ? undefined : key)}>
            {open ? 'Hide dates' : 'Show dates'}
          </button>
          {open && <SeasonPairHistory season={season} pair={closest} name={name} dates={dates} withinKm={withinKm} />}
        </li>;
      })}
    </ol>
    {pairs.length > INITIAL_ROWS && <button className="atlas-action" type="button" aria-expanded={showAll}
      onClick={() => setShowAll(current => !current)}>{showAll ? 'Show fewer pairs' : `Show all ${pairs.length} pairs`}</button>}
  </>;
}

export function SeasonPairRecurrence(props: Filters) {
  const [open, setOpen] = useState(false);
  const [withinKm, setWithinKm] = useState<number>(SEASON_PAIR_THRESHOLDS.within10Km);
  const thresholdId = useId();
  const { bird, dates } = props;
  return <details className="season-pair-recurrence" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Rank pairs by close days</summary>
    {open && <div className="season-day-body">
      <div className="compare-field">
        <label htmlFor={thresholdId}>Close-day distance threshold</label>
        <select id={thresholdId} value={withinKm} onChange={event => setWithinKm(Number(event.target.value))}>
          {Object.values(SEASON_PAIR_THRESHOLDS).map(km => <option key={km} value={km}>{km} km or less</option>)}
        </select>
      </div>
      <CloseDayRanking key={`${bird}:${dates.from}:${dates.through}:${withinKm}`} {...props} withinKm={withinKm} />
    </div>}
  </details>;
}
