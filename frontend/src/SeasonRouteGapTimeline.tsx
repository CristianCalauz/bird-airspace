import { Download } from 'lucide-react';
import { useId, useState, type CSSProperties } from 'react';
import { calendarReplayLabel } from './comparisonLinks';
import { elapsedLabel, overlappingGapIntervals } from './crossingSamples';
import { seasonRouteGapDownload, seasonRouteGapOverlapDownload } from './legSummary';
import type { SeasonMapGap } from './SeasonLegGapInspector';
import type { SeasonComparisonRoutes } from './SeasonRouteMeasurements';

function elapsedTime(millis: number) {
  return millis === 0 ? '0 h' : elapsedLabel(millis);
}

export function SeasonRouteGapTimeline({ from, to, routes, routeGaps }: {
  from: number;
  to: number;
  routes: SeasonComparisonRoutes;
  routeGaps: readonly [readonly SeasonMapGap[], readonly SeasonMapGap[]];
}) {
  const headingId = useId();
  const fieldId = useId();
  const [selectedId, setSelectedId] = useState('');
  const maximum = Math.max(routes[0].reading.elapsed, routes[1].reading.elapsed);
  const lanes = routes.map((route, index) => ({
    ...route,
    label: `${route.name} · ${route.season.label}`,
    gaps: routeGaps[index].map(gap => {
      const elapsed = { from: gap.before.time - route.reading.start.time, to: gap.after.time - route.reading.start.time };
      const duration = elapsed.to - elapsed.from;
      const startsAt = elapsedTime(elapsed.from);
      const length = elapsedLabel(duration);
      return {
        ...gap, elapsed, duration,
        label: `${length} gap at ${startsAt} elapsed`,
        option: `${length} · +${startsAt}`,
      };
    }),
  }));
  const allGaps = lanes.flatMap(lane => lane.gaps);
  const selected = allGaps.find(gap => gap.id === selectedId);
  const overlaps = overlappingGapIntervals(lanes[0].gaps.map(gap => gap.elapsed), lanes[1].gaps.map(gap => gap.elapsed));
  const overlapDuration = overlaps.reduce((total, gap) => total + gap.to - gap.from, 0);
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
      {allGaps.length > 0 && <div className="season-route-gap-overlap" role="group" aria-label="GPS gap overlap">
        <div className="season-route-gap-overlap-label">
          <span>Both routes in a gap</span><span className="season-route-gap-finish">{elapsedTime(overlapDuration)} total</span>
        </div>
        <div className="shared-leg-track season-route-gap-track" aria-hidden="true">
          {overlaps.map(({ from, to }) => <span key={from} className="season-route-gap-overlap-band"
            style={{ left: `${100 * from / maximum}%`, width: `${100 * (to - from) / maximum}%` }} />)}
        </div>
        {overlaps.length > 0 && <details>
          <summary>Overlap intervals</summary>
          <ol>{overlaps.map(({ from, to }) => <li key={from}>{elapsedTime(from)} to {elapsedTime(to)}
            <small>{elapsedLabel(to - from)}</small></li>)}</ol>
        </details>}
      </div>}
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
