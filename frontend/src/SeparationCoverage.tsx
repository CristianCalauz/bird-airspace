import { useEffect, useId, useState } from 'react';
import { loadJourneyCoverage, type DayCoverage, type PositionWindow } from './archive';
import { withinDayLabel } from './comparisonLinks';
import { UTC_DAY_MS } from './replay';

type Props = {
  day: number;
  left: { key: string; name: string };
  right: { key: string; name: string };
  onReplay: (offset: number) => void;
};

function windowLabel(window: PositionWindow): string {
  const from = withinDayLabel(window.from);
  return window.from === window.through ? from : `${from} to ${withinDayLabel(window.through)}`;
}

function CoverageLanes({ day, left, right, onReplay }: Props) {
  const selectId = useId();
  const [result, setResult] = useState<DayCoverage | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadJourneyCoverage(left.key, right.key, day, controller.signal).then(coverage => {
      if (!controller.signal.aborted) setResult(coverage);
    }, () => {
      if (!controller.signal.aborted) setResult('failed');
    });
    return () => controller.abort();
  }, [attempt, day, left.key, right.key]);

  if (!result || result === 'failed') return <p className="coverage-status" role="status">{result === 'failed' ? <>
    The coverage couldn’t load.{' '}
    <button type="button" onClick={() => { setResult(undefined); setAttempt(value => value + 1); }}>Try again</button>
  </> : 'Loading GPS coverage…'}</p>;

  const series = [
    { key: 'left', label: left.name, windows: result.left },
    { key: 'right', label: right.name, windows: result.right },
    { key: 'shared', label: 'Both birds', windows: result.shared },
  ];
  const window = result.shared[selected];
  return <div className="separation-coverage-body">
    <div className="separation-coverage-axis" aria-hidden="true">
      <span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span>
    </div>
    {series.map(({ key, label, windows }) => <div className="separation-coverage-lane" key={key}>
      <span aria-hidden="true">{label}</span>
      <div className={`separation-coverage-track coverage-track-${key}`} role="img"
        aria-label={windows.length ? `${label}. ${windows.map(windowLabel).join(', ')}` : `${label}. No usable times.`}>
        {windows.map((window, index) => <i key={window.from} title={windowLabel(window)} aria-hidden="true"
          data-selected={key === 'shared' && index === selected ? 'true' : undefined}
          style={{ left: `min(calc(100% - 2px), ${100 * window.from / UTC_DAY_MS}%)`,
            width: `${100 * (window.through - window.from) / UTC_DAY_MS}%` }} />)}
      </div>
    </div>)}
    {window ? <div className="separation-coverage-actions">
      <div className="compare-field">
        <label htmlFor={selectId}>Shared window</label>
        <select id={selectId} value={selected} onChange={event => setSelected(Number(event.target.value))}>
          {result.shared.map((window, index) => <option key={window.from} value={index}>{windowLabel(window)}</option>)}
        </select>
      </div>
      <button type="button" className="atlas-action" onClick={() => onReplay(window.from)}>Show window start on shared map</button>
    </div> : <p className="coverage-status">No overlap on this elapsed day.</p>}
  </div>;
}

export function SeparationCoverage(props: Props) {
  const [open, setOpen] = useState(false);
  return <details className="separation-coverage" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>GPS coverage on day {props.day}</summary>
    {open && <CoverageLanes key={`${props.left.key}:${props.right.key}:${props.day}`} {...props} />}
  </details>;
}
