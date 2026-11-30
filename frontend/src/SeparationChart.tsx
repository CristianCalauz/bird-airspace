import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { formatSeparation, type DailySeparation, type SeparationSampling } from './archive';
import { withinDayLabel } from './comparisonLinks';
import { UTC_DAY_MS } from './replay';
import { SeparationCoverage } from './SeparationCoverage';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const tickNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const dateTick = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
});
const phases: Record<DailySeparation['leftPhase'], string> = {
  recorded: 'GPS fix', estimated: 'Estimated', gap: 'GPS gap', waiting: 'Before first fix', ended: 'Record ended',
};
const PLOT_LEFT = 65;
const PLOT_RIGHT = 22;

export function SeparationChart({ points, day, onDayChange, onReplay, left, right, sampling, calendar, coverageOpen, replayOffset, calendarTime, onCoverageChange }: {
  points: DailySeparation[]; day: number; onDayChange: (day: number) => void;
  onReplay: (sample: Pick<DailySeparation, 'day' | 'leftTime'>) => void;
  left: { key: string; name: string; start: number }; right: { key: string; name: string }; sampling: SeparationSampling;
  calendar: boolean; coverageOpen: boolean; replayOffset: number; calendarTime?: number; onCoverageChange: (open: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const slider = useId();
  const lastDay = points.length - 1;
  const available = points.filter(point => point.km !== null).length;
  const sample = points[Math.min(day, lastDay)];
  const coverageStart = calendar ? Math.floor(sample.leftTime / UTC_DAY_MS) * UTC_DAY_MS : left.start + sample.day * UTC_DAY_MS;
  const offset = sample.leftTime - coverageStart;
  const dayLabel = calendar ? dateTick.format(sample.leftTime)
    : offset ? `Day ${sample.day} + ${withinDayLabel(offset)}` : `Day ${sample.day}`;
  const firstAvailable = sampling === 'first-available';
  const closestMode = sampling === 'closest';
  const closest = closestMode ? points.reduce<DailySeparation | undefined>((nearest, point) => {
    if (point.km === null) return nearest;
    return nearest?.km == null || point.km < nearest.km ? point : nearest;
  }, undefined) : undefined;
  const closestDay = closest?.day;
  const distanceFormat = closestMode ? tickNumbers : numbers;
  const distance = sample.km === null ? 'Distance unavailable' : formatSeparation(sample.km, distanceFormat);
  const calendarOffset = (calendarTime ?? sample.leftTime) - coverageStart;
  const coverageOffset = calendarOffset >= 0 && calendarOffset < UTC_DAY_MS ? calendarOffset : offset;

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const peak = points.reduce((max, point) => Math.max(max, point.km ?? 0), 1);
    const step = 10 ** Math.floor(Math.log10(peak));
    const ceiling = Math.ceil(peak / step) * step;

    function draw() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      if (width < 120 || height < 100) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.round(width * scale);
      canvas!.height = Math.round(height * scale);
      context!.setTransform(scale, 0, 0, scale, 0, 0);
      const top = 17;
      const bottom = height - 32;
      const right = width - PLOT_RIGHT;
      const x = (day: number) => PLOT_LEFT + day / Math.max(lastDay, 1) * (right - PLOT_LEFT);
      const y = (km: number) => bottom - km / ceiling * (bottom - top);

      context!.font = '13px "Segoe UI", system-ui, sans-serif';
      context!.fillStyle = '#4d6258';
      context!.strokeStyle = '#e0e7dd';
      context!.textAlign = 'right';
      for (const km of [0, ceiling / 2, ceiling]) {
        context!.beginPath();
        context!.moveTo(PLOT_LEFT, y(km));
        context!.lineTo(right, y(km));
        context!.stroke();
        context!.fillText(`${tickNumbers.format(km)} km`, PLOT_LEFT - 8, y(km) + 4);
      }
      for (const day of new Set([0, Math.round(lastDay / 2), lastDay])) {
        context!.textAlign = day === 0 ? 'left' : day === lastDay ? 'right' : 'center';
        const label = calendar ? dateTick.format(points[day].leftTime) : `Day ${day}`;
        context!.fillText(label, x(day), bottom + 22);
      }

      context!.strokeStyle = '#728c7f';
      context!.setLineDash([3, 3]);
      context!.beginPath();
      context!.moveTo(x(sample.day), top);
      context!.lineTo(x(sample.day), bottom);
      context!.stroke();
      context!.setLineDash([]);

      context!.strokeStyle = '#27735e';
      context!.lineWidth = 2;
      context!.beginPath();
      let gap = true;
      for (const { day, km } of points) {
        if (km !== null) {
          if (gap) context!.moveTo(x(day), y(km));
          else context!.lineTo(x(day), y(km));
        }
        gap = km === null;
      }
      context!.stroke();
      for (const { day, km } of points) {
        if (km === null) continue;
        const radius = day === sample.day ? 4.5 : day === closestDay ? 4 : 2;
        context!.fillStyle = day === closestDay ? '#a65a43' : '#27735e';
        context!.beginPath();
        context!.arc(x(day), y(km), radius, 0, 2 * Math.PI);
        context!.fill();
      }
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [calendar, closestDay, lastDay, points, sample]);

  const clocks = [
    { name: left.name, time: sample.leftTime, phase: sample.leftPhase },
    { name: right.name, time: sample.rightTime, phase: sample.rightPhase },
  ];
  return <section className="separation-chart" aria-label="Replay separation">
    <canvas ref={ref} className="journey-chart" role="img"
      aria-label={`${closestMode ? 'Closest sampled distance' : 'Distance between replay positions'} by ${calendar ? 'UTC date' : 'elapsed day'}. Breaks indicate days without both positions.`}
      onClick={event => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const fraction = (event.clientX - bounds.left - PLOT_LEFT) / Math.max(1, bounds.width - PLOT_LEFT - PLOT_RIGHT);
        onDayChange(Math.min(lastDay, Math.max(0, Math.round(fraction * lastDay))));
      }} />
    <div className="separation-sample">
      <div className="separation-day">
        <label htmlFor={slider}>{calendar ? 'Sample UTC date' : 'Sample day'}</label>
        <output htmlFor={slider}>{dayLabel}</output>
        <input id={slider} className="replay-range" type="range" min={0} max={lastDay} value={sample.day} disabled={lastDay === 0}
          aria-valuetext={calendar ? `${date.format(sample.leftTime)} UTC` : `${dayLabel} of ${lastDay}`}
          style={{ '--progress': `${100 * sample.day / Math.max(lastDay, 1)}%` } as CSSProperties}
          onChange={event => onDayChange(Number(event.target.value))} />
      </div>
      <div className="separation-result">
        <strong>{distance}</strong>
        <div className="separation-actions">
          {closestDay !== undefined && <button className="atlas-action" type="button" onClick={() => onDayChange(closestDay)}>
            Jump to closest sample
          </button>}
          <button className="atlas-action" type="button" onClick={() => onReplay(sample)}>
            {calendar ? 'Show time on shared map'
              : firstAvailable || closestMode ? (sample.km === null ? 'Show day start on shared map' : 'Show sample on shared map') : 'Show day on shared map'}
          </button>
        </div>
      </div>
      <dl className="separation-times">
        {clocks.map(({ name, time, phase }, index) => <div key={index}>
          <dt>{name}</dt>
          <dd><time dateTime={new Date(time).toISOString()}>{date.format(time)} UTC</time><span>{phases[phase]}</span></dd>
        </div>)}
      </dl>
    </div>
    <p className="comparison-note"><strong>{available} of {points.length} {calendar ? 'UTC dates' : 'elapsed days'} have both positions.</strong>{' '}
      {closestMode ? (calendar ? 'Each date uses the shortest distance at a whole hour or shared window boundary.'
        : 'Each elapsed day uses the shortest distance at a sampled time. The two dates can differ.')
        : calendar ? (firstAvailable ? 'Each date uses the first shared position time within the overlapping recording span.'
        : 'Samples use midnight UTC, or the start of the overlap on the first date.') : firstAvailable
        ? 'Each sample uses the earliest shared elapsed time within the day. Days without a sample show the day start.'
        : 'Each checkpoint uses the same number of days since each bird’s first GPS fix. Their dates can differ.'}</p>
    <SeparationCoverage day={sample.day} utcDate={calendar ? coverageStart : undefined}
      left={left} right={right} open={coverageOpen}
      replayOffset={calendar ? coverageOffset : replayOffset}
      onOpenChange={onCoverageChange}
      onReplay={offset => onReplay({ day: sample.day, leftTime: coverageStart + offset })} />
  </section>;
}
