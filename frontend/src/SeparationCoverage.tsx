import { useEffect, useId, useState } from 'react';
import { formatSeparation, loadJourneyCoverage, type DayCoverage, type PositionWindow } from './archive';
import { withinDayLabel } from './comparisonLinks';
import { IntradayDistanceChart } from './IntradayDistanceChart';
import { UTC_DAY_MS } from './replay';

type Props = {
  day: number;
  utcDate?: number;
  left: { key: string; name: string };
  right: { key: string; name: string };
  replayOffset: number;
  onReplay: (offset: number) => void;
};

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function windowLabel(window: PositionWindow): string {
  const from = withinDayLabel(window.from);
  return window.from === window.through ? from : `${from} to ${withinDayLabel(window.through)}`;
}

function CoverageLanes({ day, utcDate, left, right, replayOffset, onReplay }: Props) {
  const selectId = useId();
  const sampleId = useId();
  const [result, setResult] = useState<DayCoverage | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<{ window: number; sample: number; replayOffset: number }>();
  const calendar = utcDate !== undefined;

  useEffect(() => {
    const controller = new AbortController();
    loadJourneyCoverage(left.key, right.key, day, calendar, controller.signal).then(coverage => {
      if (!controller.signal.aborted) setResult(coverage);
    }, () => {
      if (!controller.signal.aborted) setResult('failed');
    });
    return () => controller.abort();
  }, [attempt, calendar, day, left.key, right.key]);

  if (!result || result === 'failed') return <p className="coverage-status" role="status">{result === 'failed' ? <>
    The coverage couldn’t load.{' '}
    <button type="button" onClick={() => { setResult(undefined); setAttempt(value => value + 1); }}>Try again</button>
  </> : 'Loading GPS coverage…'}</p>;

  const series = [
    { key: 'left', label: left.name, windows: result.left },
    { key: 'right', label: right.name, windows: result.right },
    { key: 'shared', label: 'Both birds', windows: result.shared },
  ];
  const restoredWindow = Math.max(0, result.distance.findIndex(samples => samples.some(sample => sample.offset === replayOffset)));
  const restoredSample = result.distance[restoredWindow]?.findIndex(sample => sample.offset === replayOffset) ?? -1;
  const selection = picked?.replayOffset === replayOffset ? picked : { window: restoredWindow, sample: Math.max(0, restoredSample) };
  const select = (window: number, sample: number) => setPicked({ window, sample, replayOffset });
  const window = result.shared[selection.window];
  const samples = result.distance[selection.window];
  const point = samples?.[selection.sample];
  return <div className="separation-coverage-body">
    <div className="separation-coverage-axis" data-utc={calendar || undefined} aria-hidden="true">
      {calendar
        ? <><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></>
        : <><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></>}
    </div>
    {series.map(({ key, label, windows }) => <div className="separation-coverage-lane" key={key}>
      <span aria-hidden="true">{label}</span>
      <div className={`separation-coverage-track coverage-track-${key}`} role="img"
        aria-label={windows.length ? `${label}. ${windows.map(windowLabel).join(', ')}` : `${label}. No usable times.`}>
        {windows.map((window, index) => <i key={window.from} title={windowLabel(window)} aria-hidden="true"
          data-selected={key === 'shared' && index === selection.window ? 'true' : undefined}
          style={{ left: `min(calc(100% - 2px), ${100 * window.from / UTC_DAY_MS}%)`,
            width: `${100 * (window.through - window.from) / UTC_DAY_MS}%` }} />)}
      </div>
    </div>)}
    {window && point ? <>
      <p className="intraday-distance-title"><strong>Within-day distance</strong> <span>Hourly samples and window boundaries</span></p>
      <IntradayDistanceChart series={result.distance} selectedWindow={selection.window} selectedSample={selection.sample}
        onSelect={select} />
      <div className="separation-coverage-actions">
        <div className="compare-field">
          <label htmlFor={selectId}>Shared window</label>
          <select id={selectId} value={selection.window}
            onChange={event => select(Number(event.target.value), 0)}>
            {result.shared.map((window, index) => <option key={window.from} value={index}>{windowLabel(window)}</option>)}
          </select>
        </div>
        <div className="compare-field">
          <label htmlFor={sampleId}>Sample time</label>
          <select id={sampleId} value={selection.sample}
            onChange={event => select(selection.window, Number(event.target.value))}>
            {samples.map((sample, index) => <option key={sample.offset} value={index}>{withinDayLabel(sample.offset)}</option>)}
          </select>
        </div>
        <button type="button" className="atlas-action" onClick={() => onReplay(point.offset)}>
          {point.offset === window.from ? 'Show window start on shared map' : 'Show sample on shared map'}
        </button>
      </div>
      <p className="intraday-distance-result"><strong>{formatSeparation(point.km, kilometres)}</strong>
        <span>{point.estimated ? 'Includes an estimated position' : 'Both positions are GPS fixes'}</span></p>
    </> : <p className="coverage-status">{calendar ? 'No shared GPS coverage on this UTC date.' : 'No overlap on this elapsed day.'}</p>}
  </div>;
}

export function SeparationCoverage({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return <details className="separation-coverage" open={open}>
    <summary onClick={event => {
      event.preventDefault();
      onOpenChange(!open);
    }}>GPS coverage on {props.utcDate === undefined ? `day ${props.day}` : `${date.format(props.utcDate)} UTC`}</summary>
    {open && <CoverageLanes key={`${props.left.key}:${props.right.key}:${props.utcDate ?? 'elapsed'}:${props.day}`} {...props} />}
  </details>;
}
