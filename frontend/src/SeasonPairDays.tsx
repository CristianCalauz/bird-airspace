import { useEffect, useId, useState } from 'react';
import { loadSeasonPairDays, type SeasonPairDaySeries } from './archive';
import { reopenComparison } from './AtlasTour';
import { seasonPairRankingUrl, type SeasonPairDates } from './seasonPairLinks';

const THRESHOLDS = { within1Km: 1, within10Km: 10, within100Km: 100 } as const;
type Threshold = keyof typeof THRESHOLDS;
const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dateName = (date: string) => dayLabel.format(Date.parse(date));
type Query = { season: string; bird: string; dates: SeasonPairDates };

function DailyPairChart({ season, bird, series }: Omit<Query, 'dates'> & { series: SeasonPairDaySeries }) {
  const [threshold, setThreshold] = useState<Threshold>('within10Km');
  const [date, setDate] = useState(series.days[0].date);
  const thresholdId = useId();
  const dayId = useId();
  const selected = series.days.find(day => day.date === date) ?? series.days[0];
  const maximum = Math.max(1, series.pairCount);
  const limit = THRESHOLDS[threshold];
  const matrixUrl = seasonPairRankingUrl({ season, bird, dates: { from: date, through: date }, showMatrix: true });

  return <>
    <div className="season-day-controls">
      <div className="compare-field">
        <label htmlFor={thresholdId}>Distance threshold</label>
        <select id={thresholdId} value={threshold} onChange={event => setThreshold(event.target.value as Threshold)}>
          {Object.entries(THRESHOLDS).map(([key, km]) => <option key={key} value={key}>{km} km or less</option>)}
        </select>
      </div>
      <div className="compare-field">
        <label htmlFor={dayId}>UTC date</label>
        <select id={dayId} value={date} onChange={event => setDate(event.target.value)}>
          {series.days.map(day => <option key={day.date} value={day.date}>{dateName(day.date)}</option>)}
        </select>
      </div>
    </div>
    <div className="season-day-legend">
      <span><i aria-hidden="true" /> Pairs with shared samples</span>
      <span><i aria-hidden="true" /> {limit} km or less</span>
    </div>
    <div className="season-day-plot">
      <div className="season-day-axis" aria-hidden="true"><span>{series.pairCount}</span><span>0</span></div>
      <div className="season-day-bars" role="group" aria-label="Daily sampled distances">
        {series.days.map(day => {
          const label = `${dateName(day.date)}, ${day.sampledPairs} sampled pairs, ${day[threshold]} separated by ${limit} km or less`;
          return <button key={day.date} type="button" tabIndex={-1} aria-pressed={date === day.date}
            aria-label={label} title={label} onClick={() => setDate(day.date)}>
            <span className="season-day-sampled" style={{ height: `${day.sampledPairs / maximum * 100}%` }} />
            <span className="season-day-close" style={{ height: `${day[threshold] / maximum * 100}%` }} />
          </button>;
        })}
      </div>
      <div className="season-day-dates" aria-hidden="true">
        <span>{dateName(series.days[0].date)}</span>
        {series.days.length > 1 && <span>{dateName(series.days.at(-1)!.date)}</span>}
      </div>
    </div>
    <p className="comparison-note" role="status">
      <strong>{dateName(date)} UTC.</strong> {selected.sampledPairs} of {series.pairCount} possible pairs had shared samples.
      {selected.sampledPairs > 0 && ` Of those, ${selected[threshold]} were ${limit} km or less apart.`}
    </p>
    <a className="atlas-action" href={matrixUrl.href} onClick={reopenComparison}>Open matrix for {dateName(date)}</a>
  </>;
}

function LoadDailyCounts({ season, bird, dates }: Query) {
  const [series, setSeries] = useState<SeasonPairDaySeries | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairDays(season, bird, dates, controller.signal).then(
      result => { if (!controller.signal.aborted) setSeries(result); },
      () => { if (!controller.signal.aborted) setSeries('failed'); },
    );
    return () => controller.abort();
  }, [attempt, season, bird, dates]);

  if (series === undefined) return <p className="comparison-note" role="status">Counting pairs by UTC date…</p>;
  if (series === 'failed') return <p className="comparison-note" role="status">The daily counts couldn’t load.{' '}
    <button type="button" className="atlas-action" onClick={() => {
      setSeries(undefined);
      setAttempt(current => current + 1);
    }}>Try again</button>
  </p>;
  if (!series.days.length) return <p className="comparison-note" role="status">The date range is outside this archive.</p>;
  return <DailyPairChart season={season} bird={bird} series={series} />;
}

export function SeasonPairDays({ season, bird, dates }: Query) {
  const [open, setOpen] = useState(false);
  return <details className="season-pair-days" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Daily pair counts</summary>
    {open && <div className="season-day-body">
      <LoadDailyCounts key={`${bird}:${dates.from}:${dates.through}`} season={season} bird={bird} dates={dates} />
    </div>}
  </details>;
}
