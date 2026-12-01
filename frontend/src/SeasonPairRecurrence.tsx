import { useEffect, useId, useState } from 'react';
import { formatSeparation, loadSeasonPairRecurrence, SEASON_PAIR_THRESHOLDS, type Bird, type SeasonPairRecurrence as Recurrence } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, seasonPairUrl } from './comparisonLinks';
import type { SeasonPairLink, SharedPairHistory } from './seasonPairLinks';
import { SeasonPairHistory } from './SeasonPairHistory';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const INITIAL_ROWS = 6;
type Filters = Omit<SeasonPairLink, 'history'> & {
  tracks: ReadonlyMap<string, Bird>; initial?: SharedPairHistory; replayReady: boolean;
};
const pairKey = (pair: Pick<SharedPairHistory, 'left' | 'right'>) => pair.left + ':' + pair.right;

function CloseDayRanking({ season, bird, dates, tracks, withinKm, showMatrix, initial, replayReady }: Filters & { withinKm: number }) {
  const [ranking, setRanking] = useState<Recurrence | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState<boolean>();
  const [expanded, setExpanded] = useState(initial ? pairKey(initial) : undefined);
  const [linked, setLinked] = useState(initial);
  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairRecurrence(season, bird, dates, withinKm, controller.signal).then(
      ({ data }) => { if (!controller.signal.aborted) setRanking(data); },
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
  const linkedIndex = linked ? pairs.findIndex(({ closest }) => pairKey(closest) === pairKey(linked)) : -1;
  const showingAll = showAll ?? (linkedIndex >= INITIAL_ROWS);

  return <>
    {linked && linkedIndex < 0 && <p className="comparison-note" role="status">The linked pair has no qualifying days in this range.</p>}
    <p className="comparison-note"><strong>{pairs.length} of {ranking.pairCount} possible pairs reached {ranking.withinKm} km or less.</strong>{' '}
      Each pair counts once per UTC date. Open a row to see its closest sample.</p>
    <ol className="season-pair-list season-close-list">
      {(showingAll ? pairs : pairs.slice(0, INITIAL_ROWS)).map(({ closest, closeDays, sampledDays }) => {
        const key = pairKey(closest);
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
            aria-label={`${open ? 'Hide' : 'Show'} dates for ${name}`} onClick={() => {
              setShowAll(showingAll);
              setLinked(undefined);
              setExpanded(open ? undefined : key);
            }}>
            {open ? 'Hide dates' : 'Show dates'}
          </button>
          {open && <SeasonPairHistory season={season} pair={closest} name={name} bird={bird} dates={dates} withinKm={withinKm}
            showMatrix={showMatrix} initialDate={linked?.date} replayReady={replayReady} />}
        </li>;
      })}
    </ol>
    {pairs.length > INITIAL_ROWS && <button className="atlas-action" type="button" aria-expanded={showingAll}
      onClick={() => {
        setShowAll(!showingAll);
        if (showingAll && !pairs.slice(0, INITIAL_ROWS).some(({ closest }) => pairKey(closest) === expanded)) {
          setExpanded(undefined);
          setLinked(undefined);
        }
      }}>{showingAll ? 'Show fewer pairs' : `Show all ${pairs.length} pairs`}</button>}
  </>;
}

export function SeasonPairRecurrence(props: Filters) {
  const [open, setOpen] = useState(Boolean(props.initial));
  const [restoreLink, setRestoreLink] = useState(Boolean(props.initial));
  const [withinKm, setWithinKm] = useState<number>(props.initial?.withinKm ?? SEASON_PAIR_THRESHOLDS.within10Km);
  const thresholdId = useId();
  const { bird, dates } = props;
  return <details className="season-pair-recurrence" open={open} onToggle={event => {
    if (event.target !== event.currentTarget) return;
    setOpen(event.currentTarget.open);
    if (!event.currentTarget.open) setRestoreLink(false);
  }}>
    <summary>Rank pairs by close days</summary>
    {open && <div className="season-day-body">
      <div className="compare-field">
        <label htmlFor={thresholdId}>Close-day distance threshold</label>
        <select id={thresholdId} value={withinKm} onChange={event => {
          setRestoreLink(false);
          setWithinKm(Number(event.target.value));
        }}>
          {Object.values(SEASON_PAIR_THRESHOLDS).map(km => <option key={km} value={km}>{km} km or less</option>)}
        </select>
      </div>
      <CloseDayRanking key={`${bird}:${dates.from}:${dates.through}:${withinKm}`} {...props} withinKm={withinKm}
        initial={restoreLink ? props.initial : undefined} />
    </div>}
  </details>;
}
