import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { altitudeReferenceLabel, type AltitudeReference, type BirdTrack, type Observation, type Position } from './archive';

const PLOT = { top: 12, right: 15, bottom: 27, left: 48 };
const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const chartDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const readingDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
});

function measure(points: Observation[]) {
  let count = 0;
  let minimum = 0;
  let peak: { time: number; altitudeM: number } | undefined;
  for (const { time, altitudeM } of points) {
    if (altitudeM === undefined) continue;
    count++;
    minimum = Math.min(minimum, altitudeM);
    if (!peak || altitudeM > peak.altitudeM) peak = { time, altitudeM };
  }
  return peak && { count, minimum, peak };
}

function reading(position: Position) {
  if (position.phase === 'waiting') return 'Before first fix';
  if (position.phase === 'ended') return 'After last fix';
  if (position.phase === 'gap') return 'GPS gap';
  const { altitudeM } = position.lastFix;
  if (altitudeM === undefined) return 'Altitude unavailable';
  return `${numbers.format(altitudeM)} m · ${position.phase === 'recorded' ? 'GPS fix' : 'Last fix'}`;
}

type ProfileProps = {
  track: BirdTrack;
  time: number;
  position: Position;
  start: number;
  end: number;
  maxGapMillis: number;
  reference?: AltitudeReference;
  canSeek: boolean;
  onSeek: (time: number) => void;
};

function AltitudePlot({ track, start, end, time, maxGapMillis, minimum, maximum, description }: {
  track: BirdTrack; start: number; end: number; time: number; maxGapMillis: number;
  minimum: number; maximum: number; description: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const duration = Math.max(1, end - start);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const rawStep = Math.max(1, maximum - minimum) / 4;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const step = Math.ceil(rawStep / magnitude) * magnitude;
    const low = Math.floor(minimum / step) * step;
    const high = Math.max(low + step, Math.ceil(maximum / step) * step);
    const levels = Math.round((high - low) / step);

    function draw(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const plotWidth = width - PLOT.left - PLOT.right;
      const plotHeight = height - PLOT.top - PLOT.bottom;
      if (plotWidth <= 0 || plotHeight <= 0) return;
      const scale = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const x = (stamp: number) => PLOT.left + (stamp - start) / duration * plotWidth;
      const y = (value: number) => PLOT.top + (high - value) / (high - low) * plotHeight;

      context.font = '11px system-ui, sans-serif';
      context.fillStyle = '#50665b';
      context.strokeStyle = '#dce4da';
      context.textAlign = 'right';
      context.textBaseline = 'middle';
      for (let level = 0; level <= levels; level++) {
        const value = low + level * step;
        const row = y(value);
        context.beginPath();
        context.moveTo(PLOT.left, row);
        context.lineTo(width - PLOT.right, row);
        context.stroke();
        context.fillText(numbers.format(value), PLOT.left - 7, row);
      }

      const intervals = width < 480 ? 2 : 4;
      context.textBaseline = 'top';
      for (let index = 0; index <= intervals; index++) {
        const stamp = start + (end - start) * index / intervals;
        context.textAlign = index === 0 ? 'left' : index === intervals ? 'right' : 'center';
        context.fillText(chartDate.format(stamp), x(stamp), height - PLOT.bottom + 9);
      }

      context.strokeStyle = '#27735e';
      context.fillStyle = '#27735e';
      context.lineWidth = 1.35;
      context.lineJoin = 'round';
      context.beginPath();
      let previousTime: number | undefined;
      for (const point of track.points) {
        if (point.altitudeM === undefined) {
          previousTime = undefined;
          continue;
        }
        const column = x(point.time);
        const row = y(point.altitudeM);
        if (previousTime === undefined || point.time - previousTime > maxGapMillis) context.moveTo(column, row);
        else context.lineTo(column, row);
        context.fillRect(column - 0.65, row - 0.65, 1.3, 1.3);
        previousTime = point.time;
      }
      context.stroke();
    }

    const observer = new ResizeObserver(() => draw(canvas, context));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [duration, end, maxGapMillis, maximum, minimum, start, track]);

  const progress = Math.max(0, Math.min(1, (time - start) / duration));
  return <div className="altitude-plot">
    <canvas ref={ref} role="img" aria-label={`GPS altitude in metres over time for ${track.name}`} aria-describedby={description} />
    <div className="altitude-cursor-track" aria-hidden="true" style={{ inset: `${PLOT.top}px ${PLOT.right}px ${PLOT.bottom}px ${PLOT.left}px` }}>
      <i className="altitude-cursor" style={{ left: `${progress * 100}%` }} />
    </div>
  </div>;
}

export function AltitudeProfile({ track, time, position, start, end, maxGapMillis, reference, canSeek, onSeek }: ProfileProps) {
  const [open, setOpen] = useState(false);
  const description = useId();
  const measurements = useMemo(() => measure(track.points), [track]);
  if (!measurements) return null;
  const { count, minimum, peak } = measurements;

  return <details className="altitude-profile" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>GPS altitude <span className="altitude-reading">{reading(position)}</span></summary>
    {open && <div className="altitude-profile-body">
      <div className="altitude-profile-meta">
        <span>{numbers.format(count)} readings · {track.name}</span>
        <button className="atlas-action" type="button" onClick={() => onSeek(peak.time)} disabled={!canSeek}
          title={`Highest reading on ${readingDate.format(peak.time)} UTC`}>Go to peak · {numbers.format(peak.altitudeM)} m</button>
      </div>
      <AltitudePlot track={track} start={start} end={end} time={time} maxGapMillis={maxGapMillis}
        minimum={minimum} maximum={Math.max(0, peak.altitudeM)} description={description} />
      <p id={description}>{altitudeReferenceLabel(reference)}. The vertical line marks replay time. Breaks mark missing altitude readings or GPS gaps.</p>
    </div>}
  </details>;
}
