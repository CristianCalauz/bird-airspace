import { useEffect, useId, useState } from 'react';
import { formatSeparation, loadSeasonPairHistory, type SeasonPair, type SeasonPairHistory as History,
  type SeasonPairHistoryDay } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, seasonPairUrl } from './comparisonLinks';
import type { SeasonPairDates } from './seasonPairLinks';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dateName = (date: string) => dayFormat.format(Date.parse(date));

function historyState(day: SeasonPairHistoryDay) {
  if (day.close) return 'close';
  return day.sample ? 'farther' : 'gap';
}

function PairDayStrip({ history, pair }: { history: History; pair: SeasonPair }) {
  const dateId = useId();
  const [date, setDate] = useState(() => new Date(pair.time).toISOString().slice(0, 10));
  const selected = history.days.find(day => day.date === date) ?? history.days[0];
  const states = { close: `${history.withinKm} km or less`, farther: 'Farther sample', gap: 'No shared sample' };
  const sample = selected.sample;

  return <>
    <div className="season-history-controls">
      <div className="compare-field">
        <label htmlFor={dateId}>Pair sample date (UTC)</label>
        <select id={dateId} value={selected.date} onChange={event => setDate(event.target.value)}>
          {history.days.map(day => <option key={day.date} value={day.date}>{dateName(day.date)}</option>)}
        </select>
      </div>
      <p className="comparison-note">Longest run <strong>{history.longestRun} consecutive close {history.longestRun === 1 ? 'day' : 'days'}</strong></p>
    </div>
    <ul className="season-history-legend" aria-label="Pair timeline legend">
      {Object.entries(states).map(([state, label]) => <li key={state}><i data-state={state} aria-hidden="true" />{label}</li>)}
    </ul>
    <div className="season-history-tiles" role="group" aria-label="Pair sampling by date">
      {history.days.map(day => {
        const state = historyState(day);
        const label = `${dateName(day.date)}, ${states[state]}`;
        return <button key={day.date} type="button" tabIndex={-1} data-state={state}
          aria-pressed={day.date === selected.date} aria-label={label} title={label} onClick={() => setDate(day.date)} />;
      })}
    </div>
    <div className="season-day-dates" aria-hidden="true">
      <span>{dateName(history.days[0].date)}</span>
      {history.days.length > 1 && <span>{dateName(history.days.at(-1)!.date)}</span>}
    </div>
    <p className="comparison-note" role="status">{sample ? <>
      <strong>{formatSeparation(sample.km, kilometres)}</strong> at {calendarReplayLabel(sample.time)}.{' '}
      {sample.estimated ? 'Includes an estimated position.' : 'Both positions are GPS fixes.'}
    </> : <><strong>{dateName(selected.date)} UTC.</strong> No shared GPS sample.</>}</p>
    {sample && <a className="atlas-action" href={seasonPairUrl(sample).href} onClick={reopenComparison}>Replay {dateName(selected.date)} sample</a>}
  </>;
}

export function SeasonPairHistory({ season, pair, dates, withinKm, name }: {
  season: string; pair: SeasonPair; dates: SeasonPairDates; withinKm: number; name: string;
}) {
  const [history, setHistory] = useState<History | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairHistory(season, pair, dates, withinKm, controller.signal).then(
      result => { if (!controller.signal.aborted) setHistory(result); },
      () => { if (!controller.signal.aborted) setHistory('failed'); },
    );
    return () => controller.abort();
  }, [attempt, season, pair, dates, withinKm]);

  return <div className="season-pair-history" role="region" aria-label={`Sample dates for ${name}`}>
    {history === undefined ? <p className="comparison-note" role="status">Loading pair dates…</p>
      : history === 'failed' ? <p className="comparison-note" role="status">The pair dates couldn’t load.{' '}
        <button type="button" className="atlas-action" onClick={() => {
          setHistory(undefined);
          setAttempt(current => current + 1);
        }}>Try again</button>
      </p> : history.days.length ? <PairDayStrip history={history} pair={pair} />
        : <p className="comparison-note" role="status">The date range is outside this archive.</p>}
  </div>;
}
