import { useEffect, useId, useRef, useState } from 'react';
import { formatSeparation, loadSeasonPairs, type Bird, type Cohort, type SeasonAnalysis, type SeasonPairResponse } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, seasonPairUrl } from './comparisonLinks';
import { SeasonPairMatrix } from './SeasonPairMatrix';
import { SeasonPairDays } from './SeasonPairDays';
import { SeasonPairRecurrence } from './SeasonPairRecurrence';
import { ALL_PAIR_DATES, PAIR_HISTORY_ID, SEASON_PAIRS_ANCHOR, readSeasonPairLink, seasonPairDateBounds, seasonPairRankingUrl,
  type SeasonPairDates, type SeasonPairLink } from './seasonPairLinks';
import { ShareLink } from './ShareLink';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const milliseconds = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 });
const INITIAL_ROWS = 6;

const INDEX_ACCESS = {
  built: 'Started a new index build',
  shared: 'Shared an in-flight build',
  cached: 'Reused the finished index',
};

function SeasonAnalysisTiming({ access, buildMs, queryMs }: SeasonAnalysis) {
  return <aside className="season-analysis" aria-label="Java season analysis">
    <p><strong>Java season analysis</strong> <span>{INDEX_ACCESS[access]}</span></p>
    <dl>
      <div><dt>Original index build</dt><dd>{milliseconds.format(buildMs)} ms</dd></div>
      <div><dt>This ranking</dt><dd>{milliseconds.format(queryMs)} ms</dd></div>
    </dl>
  </aside>;
}

function SeasonPairResults({ season, tracks, bird, dates, showMatrix }: {
  season: string; tracks: ReadonlyMap<string, Bird>; bird: string; dates: SeasonPairDates; showMatrix: boolean;
}) {
  const [result, setResult] = useState<SeasonPairResponse | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairs(season, bird, dates, controller.signal).then(response => {
      if (!controller.signal.aborted) setResult(response);
    }, () => {
      if (!controller.signal.aborted) setResult('failed');
    });
    return () => controller.abort();
  }, [attempt, bird, dates, season]);

  if (result === undefined) return <p className="comparison-note" role="status">Checking sampled distances…</p>;
  if (result === 'failed') {
    return <p className="comparison-note" role="status">The closest pairs couldn’t load.{' '}
      <button className="atlas-action" type="button" onClick={() => {
        setResult(undefined);
        setAttempt(current => current + 1);
      }}>Try again</button>
    </p>;
  }
  const { ranking, analysis } = result;
  const timing = analysis && <SeasonAnalysisTiming {...analysis} />;
  const pairs = ranking.pairs.filter(pair => tracks.has(pair.left) && tracks.has(pair.right));
  const selectedName = tracks.get(bird)?.name;
  const pairCount = tracks.size === ranking.birdCount ? ranking.pairCount
    : bird ? tracks.size - 1 : tracks.size * (tracks.size - 1) / 2;

  return <>
    {timing}
    {pairs.length > 0
      ? <p className="comparison-note"><strong>{pairs.length} of {pairCount} pairs have a shared sample.</strong>{' '}
        Each pair uses its shortest distance at a whole hour or GPS coverage boundary.</p>
      : <p className="comparison-note" role="status">
        No pairs{selectedName ? ` with ${selectedName}` : ''} have shared GPS samples {dates.from || dates.through
          ? 'in the selected dates.' : 'in this season.'}
      </p>}
    {showMatrix && tracks.size > 1 && <SeasonPairMatrix tracks={tracks} pairs={pairs} bird={bird} />}
    {!showMatrix && pairs.length > 0 && <>
      <ol className="season-pair-list">
        {(showAll ? pairs : pairs.slice(0, INITIAL_ROWS)).map(pair => <li key={pair.left + ':' + pair.right}>
          <a href={seasonPairUrl(pair).href} onClick={reopenComparison}>
            <span className="season-pair-name">{tracks.get(pair.left)?.name} and {tracks.get(pair.right)?.name}</span>
            <strong className="season-pair-distance">{formatSeparation(pair.km, kilometres)}</strong>
            <span className="season-pair-time">
              <time dateTime={new Date(pair.time).toISOString()}>{calendarReplayLabel(pair.time)}</time>
              <span>{pair.estimated ? 'Includes an estimated position' : 'Both positions are GPS fixes'}</span>
            </span>
          </a>
        </li>)}
      </ol>
      {pairs.length > INITIAL_ROWS && <button className="atlas-action" type="button" aria-expanded={showAll}
        onClick={() => setShowAll(current => !current)}>{showAll ? 'Show fewer pairs' : `Show all ${pairs.length} pairs`}</button>}
    </>}
  </>;
}

function SeasonPairFilter({ season, cohorts, showMatrix, initial, replayReady }: {
  season: string; cohorts: Cohort[]; showMatrix: boolean; initial?: SeasonPairLink; replayReady: boolean;
}) {
  const birdId = useId();
  const fromId = useId();
  const throughId = useId();
  const [bird, setBird] = useState(initial?.bird ?? '');
  const [draft, setDraft] = useState(initial?.dates ?? ALL_PAIR_DATES);
  const [applied, setApplied] = useState(initial?.dates ?? ALL_PAIR_DATES);
  const [history, setHistory] = useState(initial?.history);
  const [invalid, setInvalid] = useState(false);
  const groups = cohorts.filter(cohort => cohort.season.id === season);
  const tracks = new Map(groups.flatMap(group =>
    group.birds.map(track => [`${group.id}/${track.id}`, track] as const)));
  const { start, end } = seasonPairDateBounds(groups);
  const filtered = applied.from || applied.through;
  const dateLabel = filtered && (applied.from === applied.through ? day.format(Date.parse(applied.from))
    : applied.from && applied.through ? `${day.format(Date.parse(applied.from))} to ${day.format(Date.parse(applied.through))}`
    : applied.from ? `From ${day.format(Date.parse(applied.from))}` : `Through ${day.format(Date.parse(applied.through))}`);

  return <>
    <form className="season-pair-dates" onSubmit={event => {
      event.preventDefault();
      const reversed = Boolean(draft.from && draft.through && draft.from > draft.through);
      setInvalid(reversed);
      if (!reversed && (draft.from !== applied.from || draft.through !== applied.through)) {
        setApplied(draft);
        setHistory(undefined);
      }
    }}>
      <div className="compare-field">
        <label htmlFor={birdId}>Bird in pair</label>
        <select id={birdId} value={bird} onChange={event => {
          setBird(event.target.value);
          setHistory(undefined);
        }}>
          <option value="">All birds</option>
          {groups.map(group => <optgroup key={group.id} label={group.label}>
            {group.birds.map(track => <option key={track.id} value={`${group.id}/${track.id}`}>{track.name}</option>)}
          </optgroup>)}
        </select>
      </div>
      <div className="compare-field">
        <label htmlFor={fromId}>From date (UTC)</label>
        <input id={fromId} type="date" min={start} max={end} value={draft.from} onChange={event => {
          setDraft({ ...draft, from: event.target.value });
          setInvalid(false);
        }} />
      </div>
      <div className="compare-field">
        <label htmlFor={throughId}>Through date (UTC)</label>
        <input id={throughId} type="date" min={start} max={end} value={draft.through} onChange={event => {
          setDraft({ ...draft, through: event.target.value });
          setInvalid(false);
        }} />
      </div>
      <div className="season-pair-date-actions">
        <button className="atlas-action" type="submit">Apply dates</button>
        <button className="atlas-action" type="button" disabled={!draft.from && !draft.through && !filtered} onClick={() => {
          setDraft(ALL_PAIR_DATES);
          setApplied(ALL_PAIR_DATES);
          setHistory(undefined);
          setInvalid(false);
        }}>Clear dates</button>
        <ShareLink title="Share rankings" label="Season rankings link"
          description="Open the same season, bird, applied UTC dates, and view."
          getUrl={() => seasonPairRankingUrl({ season, bird, dates: applied, showMatrix })} />
      </div>
    </form>
    {invalid && <p className="comparison-note" role="alert">The end date must be on or after the start date.</p>}
    {dateLabel && <p className="comparison-note" role="status">{dateLabel} UTC</p>}
    <SeasonPairDays season={season} bird={bird} dates={applied} />
    <SeasonPairRecurrence season={season} bird={bird} dates={applied} tracks={tracks} showMatrix={showMatrix}
      initial={history} replayReady={replayReady} />
    <SeasonPairResults key={`${bird}:${applied.from}:${applied.through}`} season={season}
      tracks={tracks} bird={bird} dates={applied} showMatrix={showMatrix} />
  </>;
}

export function SeasonPairComparison({ cohorts, defaultSeason, replayReady }: {
  cohorts: Cohort[]; defaultSeason: string; replayReady: boolean;
}) {
  const [panel, setPanel] = useState(() => {
    const linked = readSeasonPairLink(window.location.search, cohorts);
    return { linked, season: linked?.season, showMatrix: linked?.showMatrix ?? false, visit: 0 };
  });
  const [open, setOpen] = useState(Boolean(panel.linked));
  const summary = useRef<HTMLElement>(null);
  const focusedVisit = useRef(-1);
  const field = useId();
  const seasons = [...new Map(cohorts.map(cohort => [cohort.season.id, cohort.season])).values()];
  const season = panel.season ?? defaultSeason;
  const { showMatrix } = panel;

  useEffect(() => {
    function restoreRanking() {
      if (window.location.hash !== `#${SEASON_PAIRS_ANCHOR}`) return;
      const linked = readSeasonPairLink(window.location.search, cohorts);
      if (!linked) return;
      setPanel(current => ({ linked, season: linked.season, showMatrix: linked.showMatrix, visit: current.visit + 1 }));
      setOpen(true);
    }
    window.addEventListener('popstate', restoreRanking);
    return () => window.removeEventListener('popstate', restoreRanking);
  }, [cohorts]);

  useEffect(() => {
    if (!panel.linked || !replayReady || panel.visit === focusedVisit.current) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== `#${SEASON_PAIRS_ANCHOR}`) return;
      focusedVisit.current = panel.visit;
      if (panel.linked?.history && document.getElementById(PAIR_HISTORY_ID)) return;
      summary.current?.scrollIntoView({ block: 'start' });
      summary.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [panel.linked, panel.visit, replayReady]);

  return <details className="season-pairs" open={open} onToggle={event => {
    if (event.target === event.currentTarget) setOpen(event.currentTarget.open);
  }}>
    <summary id={SEASON_PAIRS_ANCHOR} ref={summary}>Closest pairs by season</summary>
    {open && <div className="season-pairs-body">
      <div className="season-pair-toolbar">
        <div className="compare-field">
          <label htmlFor={field}>Season for closest pairs</label>
          <select id={field} value={season} onChange={event => {
            const selected = event.target.value;
            setPanel(current => ({ ...current, season: selected, linked: undefined }));
          }}>
            {seasons.map(option => <option key={option.id} value={option.id}>{option.species.name} · {option.label}</option>)}
          </select>
        </div>
        <div className="season-pair-view" role="group" aria-label="Closest pairs view">
          <button className="atlas-action" type="button" aria-pressed={!showMatrix}
            onClick={() => setPanel(current => ({ ...current, showMatrix: false }))}>Ranked list</button>
          <button className="atlas-action" type="button" aria-pressed={showMatrix}
            onClick={() => setPanel(current => ({ ...current, showMatrix: true }))}>Distance matrix</button>
        </div>
      </div>
      <SeasonPairFilter key={`${season}:${panel.visit}`} season={season} cohorts={cohorts} showMatrix={showMatrix}
        initial={panel.linked} replayReady={replayReady} />
    </div>}
  </details>;
}
