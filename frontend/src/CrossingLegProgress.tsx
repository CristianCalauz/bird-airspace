import { memo } from 'react';
import type { CrossingGap } from './archive';
import { calendarReplayLabel, type ReplaySide } from './comparisonLinks';
import { elapsedLabel, latitudeLabel, type CrossingReplay } from './crossingSamples';

const SIDES = ['left', 'right'] as const;

const LegGapTimes = memo(function LegGapTimes({ name, gaps }: { name: string; gaps?: CrossingGap[] }) {
  return <div>
    <h4>{name}</h4>
    {gaps?.length ? <ol>
      {gaps.map(gap => <li key={gap.from}>
        <time dateTime={new Date(gap.from).toISOString()}>{calendarReplayLabel(gap.from)}</time>
        {' to '}
        <time dateTime={new Date(gap.to).toISOString()}>{calendarReplayLabel(gap.to)}</time>
        {' · '}<strong>{elapsedLabel(gap.to - gap.from)}</strong>
      </li>)}
    </ol> : <p>{gaps ? 'No gaps longer than six hours' : 'Gap times unavailable'}</p>}
  </div>;
});

export function CrossingLegProgress({ crossing, names, times }: {
  crossing: CrossingReplay;
  names: Record<ReplaySide, string>;
  times: Record<ReplaySide, number | undefined>;
}) {
  const { from, to, gaps } = crossing;
  if (!to) return null;
  const maximum = Math.max(to.times.left - from.times.left, to.times.right - from.times.right);
  const hasGap = SIDES.some(side => gaps?.[side]?.length);
  const coverageKnown = SIDES.every(side => gaps?.[side] !== undefined);

  return <section className="shared-leg" aria-label="Leg progress">
    <h3>{latitudeLabel(from.latitude)} to {latitudeLabel(to.latitude)} leg</h3>
    <div className="shared-leg-timeline-key">
      <span>Elapsed since each start crossing</span>
      <span><i className="shared-leg-key-cursor" aria-hidden="true" /> Confirmed replay time</span>
      {hasGap && <span><i className="shared-leg-gap" aria-hidden="true" /> GPS gap over 6 h</span>}
    </div>
    <div className="shared-leg-progress">
      {SIDES.map(side => {
        const start = from.times[side];
        const duration = to.times[side] - start;
        const time = times[side];
        const progress = time === undefined ? undefined : Math.max(0, Math.min(1, (time - start) / duration));
        const percent = progress === undefined ? undefined : `${Math.floor(progress * 100)}%`;
        const intervals = gaps?.[side];
        const inGap = time !== undefined && intervals?.some(gap => gap.from < time && time < gap.to);
        const laneWidth = 100 * duration / maximum;
        return <div className="shared-leg-row" key={side} data-side={side}>
          <div className="shared-leg-row-heading">
            <span>{names[side]}</span>
            <span>
              {inGap && <span className="shared-leg-gap-status">In GPS gap · </span>}
              <strong aria-hidden="true">{percent ?? '—'}</strong>
            </span>
          </div>
          <progress aria-label={`${names[side]} leg progress`} max={1} value={progress}
            aria-valuetext={percent && `${percent} of ${elapsedLabel(duration)}`} />
          <div className="shared-leg-track" aria-hidden="true">
            <div className="shared-leg-range" data-known={intervals !== undefined} style={{ width: `${laneWidth}%` }}>
              {intervals?.map(gap => <span className="shared-leg-gap" key={gap.from}
                style={{ left: `${100 * (gap.from - start) / duration}%`, width: `${100 * (gap.to - gap.from) / duration}%` }} />)}
              {progress !== undefined && <span className="shared-leg-cursor" style={{ left: `${100 * progress}%` }} />}
            </div>
          </div>
        </div>;
      })}
    </div>
    <div className="shared-leg-timeline-axis" aria-hidden="true"><span>0 h</span><span>{elapsedLabel(maximum)}</span></div>
    {hasGap || !coverageKnown ? <details className="shared-leg-gap-times">
      <summary>GPS gap times</summary>
      <div className="shared-leg-gap-lists">
        {SIDES.map(side => <LegGapTimes key={side} name={names[side]} gaps={gaps?.[side]} />)}
      </div>
    </details> : <p className="shared-leg-coverage-note">Both legs have GPS coverage throughout.</p>}
  </section>;
}
