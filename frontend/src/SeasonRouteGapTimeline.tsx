import { Download } from 'lucide-react';
import { useId, useState, type CSSProperties } from 'react';
import { calendarReplayLabel } from './comparisonLinks';
import { elapsedLabel } from './crossingSamples';
import { seasonRouteGapDownload } from './legSummary';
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
      const offset = gap.before.time - route.reading.start.time;
      const duration = gap.after.time - gap.before.time;
      const startsAt = elapsedTime(offset);
      const length = elapsedLabel(duration);
      return {
        ...gap, offset, duration,
        label: `${length} gap at ${startsAt} elapsed`,
        option: `${length} · +${startsAt}`,
      };
    }),
  }));
  const allGaps = lanes.flatMap(lane => lane.gaps);
  const selected = allGaps.find(gap => gap.id === selectedId);
  const download = seasonRouteGapDownload({ from, to }, routes, routeGaps);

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
            style={{ left: `${100 * gap.offset / maximum}%`, width: `${100 * gap.duration / maximum}%` }}
            aria-label={`${lane.label} · ${gap.label}`} aria-pressed={selectedId === gap.id} title={gap.label}
            onClick={() => setSelectedId(current => current === gap.id ? '' : gap.id)} />)}
        </div>
      </div>)}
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
    <a className="atlas-action season-route-gap-download" href={download.href} download={download.filename}>
      <Download size={14} aria-hidden="true" /> Download GPS gaps CSV
    </a>
  </section>;
}
