import { Download, Play } from 'lucide-react';
import { useId, useState, type CSSProperties } from 'react';
import type { CrossingGap } from './archive';
import { calendarReplayLabel } from './comparisonLinks';
import { elapsedLabel, gapUtcWindow } from './crossingSamples';
import { seasonRouteGapDownload, seasonRouteGapOverlapDownload } from './legSummary';
import type { SeasonMapGap } from './SeasonLegGapInspector';
import type { SeasonComparisonRoutes } from './SeasonRouteMeasurements';

export type RouteTimelineGap = SeasonMapGap & { elapsed: CrossingGap };

function elapsedTime(millis: number) {
  return millis === 0 ? '0 h' : elapsedLabel(millis);
}

function overlapRange({ from, to }: CrossingGap) {
  return `${elapsedTime(from)} to ${elapsedTime(to)}`;
}

function RouteGapOverlapLane({ routes, overlaps, maximum, selected, onSelectOverlap, onReplayOverlap }: {
  routes: SeasonComparisonRoutes;
  overlaps: readonly CrossingGap[];
  maximum: number;
  selected?: CrossingGap;
  onSelectOverlap: (overlap?: CrossingGap) => void;
  onReplayOverlap?: () => void;
}) {
  const windowsId = useId();
  const duration = overlaps.reduce((total, gap) => total + gap.to - gap.from, 0);

  function toggleOverlap(gap: CrossingGap) {
    onSelectOverlap(selected?.from === gap.from ? undefined : gap);
  }

  return <div className="season-route-gap-overlap" role="group" aria-label="GPS gap overlap">
    <div className="season-route-gap-overlap-label">
      <span>Both routes in a gap</span><span className="season-route-gap-finish">{elapsedTime(duration)} total</span>
    </div>
    <div className="shared-leg-track season-route-gap-track">
      {overlaps.map(gap => <button key={gap.from} type="button" className="season-route-gap-overlap-band"
        style={{ left: `${100 * gap.from / maximum}%`, width: `${100 * (gap.to - gap.from) / maximum}%` }}
        aria-label={`Overlap from ${overlapRange(gap)} elapsed`} title={overlapRange(gap)}
        aria-pressed={selected?.from === gap.from} aria-controls={windowsId} onClick={() => toggleOverlap(gap)} />)}
    </div>
    {overlaps.length > 0 && <details>
      <summary>Overlap intervals</summary>
      <ol>{overlaps.map(gap => <li key={gap.from}>
        <button type="button" className="atlas-action season-route-gap-overlap-choice" aria-pressed={selected?.from === gap.from}
          aria-controls={windowsId} onClick={() => toggleOverlap(gap)}>
          <span>{overlapRange(gap)}</span><small>{elapsedLabel(gap.to - gap.from)}</small>
        </button>
      </li>)}</ol>
    </details>}
    <div id={windowsId} aria-live="polite">
      {selected && <section className="season-route-gap-overlap-detail" aria-label="Overlap UTC windows">
        <h6>{overlapRange(selected)} elapsed</h6>
        <div className="season-route-gap-overlap-windows">
          {routes.map(route => {
            const utc = gapUtcWindow(route.reading.start.time, selected);
            return <div className="season-route-gap-overlap-window" key={route.track}>
              <p>{route.name} <small>{route.season.label}</small></p>
              <dl>
                <div><dt>Start</dt><dd><time dateTime={new Date(utc.from).toISOString()}>{calendarReplayLabel(utc.from)}</time></dd></div>
                <div><dt>End</dt><dd><time dateTime={new Date(utc.to).toISOString()}>{calendarReplayLabel(utc.to)}</time></dd></div>
              </dl>
            </div>;
          })}
        </div>
        {onReplayOverlap && <button type="button" className="atlas-action" onClick={onReplayOverlap}>
          <Play size={14} aria-hidden="true" /> Replay from overlap start
        </button>}
      </section>}
    </div>
  </div>;
}

export function SeasonRouteGapTimeline({ from, to, routes, routeGaps, overlaps, selectedOverlap, onSelectOverlap, onReplayOverlap }: {
  from: number;
  to: number;
  routes: SeasonComparisonRoutes;
  routeGaps: readonly [readonly RouteTimelineGap[], readonly RouteTimelineGap[]];
  overlaps: readonly CrossingGap[];
  selectedOverlap?: CrossingGap;
  onSelectOverlap: (overlap?: CrossingGap) => void;
  onReplayOverlap?: () => void;
}) {
  const headingId = useId();
  const fieldId = useId();
  const [selectedId, setSelectedId] = useState('');
  const maximum = Math.max(routes[0].reading.elapsed, routes[1].reading.elapsed);
  const lanes = routes.map((route, index) => ({
    ...route,
    label: `${route.name} · ${route.season.label}`,
    gaps: routeGaps[index].map(gap => {
      const duration = gap.elapsed.to - gap.elapsed.from;
      const startsAt = elapsedTime(gap.elapsed.from);
      const length = elapsedLabel(duration);
      return {
        ...gap, duration,
        label: `${length} gap at ${startsAt} elapsed`,
        option: `${length} · +${startsAt}`,
      };
    }),
  }));
  const allGaps = lanes.flatMap(lane => lane.gaps);
  const selected = allGaps.find(gap => gap.id === selectedId);
  const interval = { from, to };
  const download = seasonRouteGapDownload(interval, routes, routeGaps);
  const overlapDownload = seasonRouteGapOverlapDownload(interval, routes, overlaps);

  return <section className="season-route-gap-timeline" aria-labelledby={headingId}>
    <h5 id={headingId}>GPS gaps by elapsed time</h5>
    <div className="shared-leg-timeline-key">
      <span>Since each start crossing</span>
      {allGaps.length > 0 && <span><i className="shared-leg-gap" aria-hidden="true" /> GPS gap over 6 h</span>}
    </div>
    <div className="shared-leg-timeline-axis" aria-hidden="true">
      <span>0 h</span><span>{elapsedLabel(maximum / 2)}</span><span>{elapsedLabel(maximum)}</span>
    </div>
    <div className="shared-leg-progress">
      {lanes.map(lane => <div key={lane.track} className="season-route-gap-lane" role="group" aria-label={lane.label}>
        <div className="season-route-gap-label">
          <span className="season-comparison-map-swatch" aria-hidden="true">
            <i className={lane.dashed ? 'map-trail later' : 'map-trail'} style={{ '--trail-colour': lane.colour } as CSSProperties} />
          </span>
          <span className="season-route-gap-identity"><span>{lane.name}</span><small>{lane.season.label}</small></span>
          <span className="season-route-gap-finish">{elapsedLabel(lane.reading.elapsed)}</span>
        </div>
        <div className="shared-leg-track season-route-gap-track">
          <div className="shared-leg-range" aria-hidden="true"
            style={{ width: `${100 * lane.reading.elapsed / maximum}%`, backgroundColor: lane.colour }} />
          {lane.gaps.map(gap => <button type="button" key={gap.id} className="shared-leg-gap season-route-gap-band"
            style={{ left: `${100 * gap.elapsed.from / maximum}%`, width: `${100 * gap.duration / maximum}%` }}
            aria-label={`${lane.label} · ${gap.label}`} aria-pressed={selectedId === gap.id} title={gap.label}
            onClick={() => setSelectedId(current => current === gap.id ? '' : gap.id)} />)}
        </div>
      </div>)}
      {allGaps.length > 0 && <RouteGapOverlapLane routes={routes} overlaps={overlaps} maximum={maximum}
        selected={selectedOverlap} onSelectOverlap={onSelectOverlap} onReplayOverlap={onReplayOverlap} />}
    </div>
    {allGaps.length > 0 ? <>
      <div className="compare-field season-route-gap-choice">
        <label htmlFor={fieldId}>Timeline gap</label>
        <select id={fieldId} value={selectedId} onChange={event => setSelectedId(event.target.value)}>
          <option value="">Choose a GPS gap</option>
          {lanes.filter(lane => lane.gaps.length > 0).map(lane => <optgroup key={lane.track} label={lane.label}>
            {lane.gaps.map(gap => <option key={gap.id} value={gap.id}>{gap.option}</option>)}
          </optgroup>)}
        </select>
      </div>
      <div aria-live="polite">
        {selected && <dl className="season-route-gap-times">
          <div><dt>Before gap</dt><dd><time dateTime={new Date(selected.before.time).toISOString()}>
            {calendarReplayLabel(selected.before.time)}</time></dd></div>
          <div><dt>After gap</dt><dd><time dateTime={new Date(selected.after.time).toISOString()}>
            {calendarReplayLabel(selected.after.time)}</time></dd></div>
        </dl>}
      </div>
    </> : <p className="shared-leg-coverage-note">0 GPS gaps over six hours across both routes.</p>}
    <div className="season-route-gap-downloads">
      <a className="atlas-action" href={download.href} download={download.filename}>
        <Download size={14} aria-hidden="true" /> Download GPS gaps CSV
      </a>
      <a className="atlas-action" href={overlapDownload.href} download={overlapDownload.filename}>
        <Download size={14} aria-hidden="true" /> Download gap overlaps CSV
      </a>
    </div>
  </section>;
}
