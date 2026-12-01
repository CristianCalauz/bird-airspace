import { Play, Ruler } from 'lucide-react';
import { memo } from 'react';
import type { CrossingGap } from './archive';
import { calendarReplayLabel, type ReplaySide } from './comparisonLinks';
import { elapsedLabel, latitudeLabel, sampledDistanceAt, type CrossingReplay, type GapFixSelection } from './crossingSamples';
import { LegPrintButton, type LegPrintTracks } from './LegPrint';
import { LegSummaryDownload } from './LegSummaryDownload';

const SIDES = ['left', 'right'] as const;
const BOUNDARIES = [{ key: 'from', label: 'Before gap' }, { key: 'to', label: 'After gap' }] as const;
const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
type InspectGapFix = (side: ReplaySide, time: number) => void;

const LegGapTimes = memo(function LegGapTimes({ name, side, gaps, onInspect, selectedTime }: {
  name: string; side: ReplaySide; gaps?: CrossingGap[]; onInspect?: InspectGapFix; selectedTime?: number;
}) {
  return <div>
    <h4>{name}</h4>
    {gaps?.length ? <ol>
      {gaps.map(gap => <li key={gap.from}>
        <strong>{elapsedLabel(gap.to - gap.from)} gap</strong>
        <div className="shared-leg-gap-fixes">
          {BOUNDARIES.map(({ key, label }) => {
            const time = gap[key];
            const date = calendarReplayLabel(time);
            return <button className="atlas-action shared-leg-gap-fix" type="button" key={key}
              aria-label={`${label} · ${name} · ${date}`}
              aria-current={selectedTime === time || undefined}
              disabled={!onInspect} onClick={() => onInspect?.(side, time)}>
              <span>{label}</span>
              <time dateTime={new Date(time).toISOString()}>{date}</time>
            </button>;
          })}
        </div>
      </li>)}
    </ol> : <p>{gaps ? 'No gaps longer than six hours' : 'Gap times unavailable'}</p>}
  </div>;
});

export function CrossingLegProgress({ crossing, tracks, times, onInspect, onResume, gapFix, scaleFit }: {
  crossing: CrossingReplay;
  tracks: LegPrintTracks;
  times: Record<ReplaySide, number | undefined>;
  onInspect?: InspectGapFix;
  onResume?: () => void;
  gapFix?: GapFixSelection;
  scaleFit?: { fit?: () => void; matched?: boolean };
}) {
  const { from, to, measurements } = crossing;
  if (!to) return null;
  const names = { left: tracks[0].name, right: tracks[1].name };
  const maximum = Math.max(to.times.left - from.times.left, to.times.right - from.times.right);
  const hasGap = SIDES.some(side => measurements?.[side]?.gaps?.length);
  const coverageKnown = SIDES.every(side => measurements?.[side]?.gaps !== undefined);
  const longestDistance = Math.max(measurements?.left?.km ?? 0, measurements?.right?.km ?? 0) || 1;

  return <section className="shared-leg" aria-label="Leg progress">
    <div className="shared-leg-heading">
      <h3>{latitudeLabel(from.latitude)} to {latitudeLabel(to.latitude)} leg</h3>
      <div className="shared-leg-actions">
        <button className="atlas-action" type="button" disabled={!onResume} onClick={onResume}>
          <Play size={14} aria-hidden="true" /> Resume legs
        </button>
        {scaleFit && <button className="atlas-action" type="button" disabled={!scaleFit.fit} onClick={scaleFit.fit}>
          <Ruler size={14} aria-hidden="true" /> Fit legs at same scale
        </button>}
        <LegSummaryDownload crossing={crossing} tracks={tracks} />
        <LegPrintButton crossing={crossing} tracks={tracks} />
      </div>
    </div>
    {scaleFit && <p className="shared-leg-scale-status" role="status">{scaleFit.matched === undefined ? ''
      : scaleFit.matched ? 'Both legs fitted at the same scale.' : 'Couldn’t match the map scales in this view. Try fitting the legs again.'}</p>}
    <div className="shared-leg-timeline-key">
      <span>Elapsed since each start crossing</span>
      <span><i className="shared-leg-key-cursor" aria-hidden="true" /> Confirmed replay time</span>
      {hasGap && <span><i className="shared-leg-gap" aria-hidden="true" /> GPS gap over 6 h</span>}
    </div>
    <div className="shared-leg-timeline-axis" aria-hidden="true"><span>0 h</span><span>{elapsedLabel(maximum)}</span></div>
    <div className="shared-leg-progress">
      {SIDES.map(side => {
        const start = from.times[side];
        const duration = to.times[side] - start;
        const time = times[side];
        const progress = time === undefined ? undefined : Math.max(0, Math.min(1, (time - start) / duration));
        const percent = progress === undefined ? undefined : `${Math.floor(progress * 100)}%`;
        const measurement = measurements?.[side];
        const intervals = measurement?.gaps;
        const distance = time !== undefined && measurement?.distancePoints
          ? sampledDistanceAt(measurement.distancePoints, time) : undefined;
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
          {measurement && distance !== undefined && <div className="shared-leg-distance" role="group" aria-label={`${names[side]} sampled distance`}>
            <span>Sampled distance</span>
            <strong>{kilometres.format(distance)} of {kilometres.format(measurement.km)} km</strong>
            <div className="shared-leg-distance-track" aria-hidden="true">
              <span className="shared-leg-distance-range" style={{ width: `${100 * measurement.km / longestDistance}%` }}>
                {measurement.km > 0 && <i style={{ width: `${100 * distance / measurement.km}%` }} />}
              </span>
            </div>
          </div>}
        </div>;
      })}
    </div>
    {hasGap || !coverageKnown ? <details className="shared-leg-gap-times">
      <summary>GPS gap times</summary>
      {hasGap && <p className="shared-leg-gap-instructions">Choose a fix to pause both replays at the same elapsed time. A shorter leg stays at its finish.</p>}
      <p className="shared-leg-gap-selection" role="status">{gapFix
        ? `${names[gapFix.side]} at the GPS fix on ${calendarReplayLabel(gapFix.times[gapFix.side])}` : ''}</p>
      <div className="shared-leg-gap-lists">
        {SIDES.map(side => <LegGapTimes key={side} name={names[side]} side={side} gaps={measurements?.[side]?.gaps} onInspect={onInspect}
          selectedTime={gapFix?.side === side ? gapFix.times[side] : undefined} />)}
      </div>
    </details> : <p className="shared-leg-coverage-note">Both legs have GPS coverage throughout.</p>}
  </section>;
}
