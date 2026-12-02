import { Download, LocateFixed, Play, X } from 'lucide-react';
import { LngLatBounds, Map, NavigationControl, ScaleControl, type ExpressionSpecification, type MapMouseEvent } from 'maplibre-gl';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { CrossingDirection, CrossingGap, MigrationSeason, SeasonCrossingTrack, SeasonLegRoute } from './archive';
import type { ComparisonRouteInspection } from './comparisonLinks';
import { latitudeLabel, overlappingGapIntervals, pairedCrossingLeg, seasonLegIndex, seasonLegReading } from './crossingSamples';
import { seasonRouteComparisonDownload, seasonRouteComparisonGeoJson } from './legSummary';
import { addShadedRelief, migrationMapStyle } from './MigrationMap';
import type { ComparisonInspectionProps } from './SeasonCoverageComparison';
import type { CompareSeasonCrossings } from './SeasonCrossingLegs';
import { SeasonLegGapInspector, type SeasonMapGap } from './SeasonLegGapInspector';
import { SeasonRouteGapTimeline, type RouteTimelineGap } from './SeasonRouteGapTimeline';
import { routeMeasurements, SeasonRouteMeasurements } from './SeasonRouteMeasurements';
import { SeasonRoutePrintButton } from './SeasonRoutePrint';
import { addSeasonLegGuides, fitSeasonLegGap, fitSeasonLegRoutes, SEASON_CROSSING_POINTS, SEASON_GAP_COLOUR,
  seasonLegGapAtPoint, seasonLegMapData } from './seasonLegMapData';
import { useSeasonLegRoutes } from './useSeasonLegRoutes';

const routeStyles = [
  { id: 'comparison-primary', colour: '#8ce4bf', dashed: false },
  { id: 'comparison-secondary', colour: '#ffc28a', dashed: true },
];
const SAME_SEASON_ROUTE_COLOUR = '#d5beff';

type RouteGroup = { season: MigrationSeason; routes: SeasonLegRoute[]; tracks: SeasonCrossingTrack[] };
type Interval = { from: number; to: number };
type ComparisonRouteActions = ComparisonInspectionProps & {
  onCompare: CompareSeasonCrossings;
  routeSourceUrl: (inspection: ComparisonRouteInspection) => URL;
};

function seasonName(season: MigrationSeason) {
  return `${season.species.name} · ${season.label}`;
}

function elapsedGaps(gaps: readonly SeasonMapGap[], start: number): RouteTimelineGap[] {
  return gaps.map(gap => ({ ...gap, elapsed: { from: gap.before.time - start, to: gap.after.time - start } }));
}

function ComparisonCanvas({ groups, from, to, inspection, onInspect, onCompare, routeSourceUrl, unavailableComparedTrack }:
  Interval & ComparisonRouteActions & { groups: RouteGroup[]; unavailableComparedTrack?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const inspectId = useId();
  const compareId = useId();
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [nearby, setNearby] = useState<string[]>([]);
  const layers = useMemo(() => groups.flatMap(({ season, routes, tracks }, index) => {
    if (!routes.length) return [];
    const readings = new globalThis.Map(tracks.flatMap(({ track, crossings }) => {
      const legIndex = seasonLegIndex(crossings, from, to);
      const reading = seasonLegReading(crossings, legIndex);
      return reading ? [[track, { reading, marks: crossings.slice(legIndex, legIndex + 2) }] as const] : [];
    }));
    const inspectable = routes.flatMap(route => {
      const leg = readings.get(route.track);
      return leg ? [{ ...route, season, ...leg }] : [];
    }).sort((first, second) => first.name.localeCompare(second.name));
    return [{ ...routeStyles[index], season, routes, data: seasonLegMapData(routes), inspectable }];
  }), [groups, from, to]);
  const visibleLayers = useMemo(() => layers.filter(layer => !hidden.includes(layer.id)), [hidden, layers]);
  const visibleRoutes = useMemo(() => visibleLayers.flatMap(layer => layer.inspectable), [visibleLayers]);
  const inspected = visibleRoutes.find(route => route.track === inspection?.track);
  const inspectedTrack = inspected?.track ?? '';
  const inspectedLayer = visibleLayers.find(layer => layer.season.id === inspected?.season.id);
  const comparedTrack = inspection?.comparedTrack ?? inspection?.deferredComparedTrack;
  const compared = inspected && visibleRoutes.find(route => route.track === comparedTrack && route.track !== inspectedTrack);
  const comparedLayer = visibleLayers.find(layer => layer.season.id === compared?.season.id);
  const comparedColour = comparedLayer && (comparedLayer === inspectedLayer ? SAME_SEASON_ROUTE_COLOUR : comparedLayer.colour);
  const comparisonColumns = inspected && inspectedLayer && compared && comparedLayer && comparedColour ? [
    { ...inspected, colour: inspectedLayer.colour, dashed: inspectedLayer.dashed },
    { ...compared, colour: comparedColour, dashed: comparedLayer.dashed },
  ] as const : undefined;
  const replay = comparisonColumns && pairedCrossingLeg([comparisonColumns[0].marks, comparisonColumns[1].marks], 0);
  const download = comparisonColumns && seasonRouteComparisonDownload({ from, to }, comparisonColumns);
  const gaps = useMemo(() => inspectedLayer?.data.gaps.filter(gap => gap.track === inspectedTrack) ?? [],
    [inspectedLayer, inspectedTrack]);
  const comparedGaps = useMemo(() => comparedLayer?.data.gaps.filter(gap => gap.track === compared?.track) ?? [],
    [comparedLayer, compared?.track]);
  const start = inspected?.reading.start.time;
  const comparedStart = compared?.reading.start.time;
  const timeline = useMemo(() => {
    if (start === undefined || comparedStart === undefined) return;
    const routeGaps = [elapsedGaps(gaps, start), elapsedGaps(comparedGaps, comparedStart)] as const;
    const overlaps = overlappingGapIntervals(routeGaps[0].map(gap => gap.elapsed), routeGaps[1].map(gap => gap.elapsed));
    return { routeGaps, overlaps };
  }, [gaps, comparedGaps, start, comparedStart]);
  const savedOverlap = inspection?.overlap;
  const activeOverlap = savedOverlap && timeline?.overlaps.find(gap => gap.from === savedOverlap.from && gap.to === savedOverlap.to);
  const replayPair = comparisonColumns && { left: comparisonColumns[0].track, right: comparisonColumns[1].track };
  const overlapStart = replay?.to && activeOverlap && {
    left: replay.from.times.left + activeOverlap.from,
    right: replay.from.times.right + activeOverlap.from,
  };
  const activeGap = gaps.find(gap => gap.id === inspection?.gapId);
  const gapLayer = inspectedLayer && gaps.length > 0 ? `${inspectedLayer.id}-gap-fixes` : undefined;
  const nearbyRoutes = visibleRoutes.filter(route => nearby.includes(route.track));
  const bounds = useMemo(() => {
    const all = new LngLatBounds();
    for (const layer of layers) all.extend(layer.data.bounds);
    return all;
  }, [layers]);
  const visibleBounds = useMemo(() => {
    const visible = new LngLatBounds();
    for (const layer of visibleLayers) visible.extend(layer.data.bounds);
    return visible;
  }, [visibleLayers]);
  const inspectRoute = useCallback((track: string) => {
    if (track !== inspectedTrack) {
      onInspect(track ? { track, comparedTrack: track === compared?.track ? inspectedTrack : compared?.track } : undefined);
    }
    setNearby([]);
  }, [compared?.track, inspectedTrack, onInspect]);
  const inspectGap = useCallback((gapId?: string) => {
    if (inspectedTrack) onInspect({ track: inspectedTrack, gapId, comparedTrack: compared?.track,
      deferredComparedTrack: inspection?.deferredComparedTrack, overlap: savedOverlap });
    setNearby([]);
  }, [compared?.track, inspectedTrack, inspection?.deferredComparedTrack, savedOverlap, onInspect]);

  function selectOverlap(overlap?: CrossingGap) {
    if (compared) onInspect({ track: inspectedTrack, comparedTrack: compared.track, gapId: activeGap?.id, overlap });
  }

  useEffect(() => {
    if (inspection?.pending || (inspection?.deferredComparedTrack && !unavailableComparedTrack)) {
      onInspect(inspected ? {
        track: inspected.track,
        gapId: activeGap?.id,
        comparedTrack: compared?.track,
        deferredComparedTrack: unavailableComparedTrack,
        overlap: unavailableComparedTrack ? savedOverlap : activeOverlap,
      } : undefined);
    }
  }, [activeGap, activeOverlap, compared?.track, inspected, inspection?.deferredComparedTrack, inspection?.pending,
    onInspect, savedOverlap, unavailableComparedTrack]);

  useEffect(() => {
    if (!container.current) return;
    let current: Map;
    try {
      current = new Map({
        container: container.current, style: migrationMapStyle(false), center: bounds.getCenter(), zoom: 4, maxZoom: 13,
        renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, scrollZoom: false, doubleClickZoom: false,
        attributionControl: { compact: true },
      });
    } catch {
      setUnavailable(true);
      return;
    }
    let disposed = false;
    current.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    current.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');
    current.on('webglcontextlost', () => setUnavailable(true));
    current.on('webglcontextrestored', () => setUnavailable(false));
    current.on('load', () => {
      if (disposed) return;
      addShadedRelief(current);
      addSeasonLegGuides(current, from, to);
      for (const { id, colour, dashed, data } of layers) {
        const routes = `${id}-routes`;
        const points = `${id}-points`;
        current.addSource(routes, { type: 'geojson', data: data.lines });
        current.addLayer({ id: routes, source: routes, type: 'line',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': colour, 'line-width': 2.7, 'line-opacity': .9,
            ...(dashed ? { 'line-dasharray': [2, 2] } : {}),
          } });
        current.addSource(points, { type: 'geojson', data: data.points });
        current.addLayer({ id: points, source: points, type: 'circle', filter: SEASON_CROSSING_POINTS,
          paint: { 'circle-radius': 3.5, 'circle-stroke-width': 1.4, 'circle-stroke-color': colour,
            'circle-color': ['case', ['==', ['get', 'kind'], 'finish'], colour, '#182d35'],
          } });
      }
      for (const { id } of layers) {
        current.addLayer({ id: `${id}-gap-fixes`, source: `${id}-points`, type: 'circle', filter: ['==', ['get', 'track'], ''],
          paint: { 'circle-radius': 2.7, 'circle-stroke-width': 1.4, 'circle-stroke-color': SEASON_GAP_COLOUR, 'circle-color': '#182d35' } });
      }
      fitSeasonLegRoutes(current, bounds);
      setMap(current);
    });
    return () => {
      disposed = true;
      current.remove();
    };
  }, [bounds, from, layers, to]);

  useEffect(() => {
    if (!map) return;
    for (const { id } of layers) {
      const visibility = hidden.includes(id) ? 'none' : 'visible';
      map.setLayoutProperty(`${id}-routes`, 'visibility', visibility);
      map.setLayoutProperty(`${id}-points`, 'visibility', visibility);
      map.setLayoutProperty(`${id}-gap-fixes`, 'visibility', visibility);
    }
  }, [hidden, layers, map]);

  useEffect(() => {
    if (!map) return;
    const focused: ExpressionSpecification = ['==', ['get', 'track'], inspectedTrack];
    const second: ExpressionSpecification = ['==', ['get', 'track'], compared?.track ?? ''];
    const selected: ExpressionSpecification = compared ? ['any', focused, second] : focused;
    for (const { id, colour } of layers) {
      const routeColour = comparedLayer?.id === id && comparedColour !== colour && comparedColour
        ? ['case', second, comparedColour, colour] : colour;
      map.setPaintProperty(`${id}-routes`, 'line-color', routeColour);
      map.setPaintProperty(`${id}-routes`, 'line-width', compared ? ['case', focused, 5.4, second, 4.3, 2.7] : ['case', focused, 5.4, 2.7]);
      map.setPaintProperty(`${id}-routes`, 'line-opacity', inspectedTrack ? ['case', selected, 1, .5] : .9);
      map.setPaintProperty(`${id}-points`, 'circle-radius', ['case', selected, 5.3, 3.5]);
      map.setPaintProperty(`${id}-points`, 'circle-stroke-width', ['case', selected, 2.2, 1.4]);
      map.setPaintProperty(`${id}-points`, 'circle-stroke-color', routeColour);
      map.setPaintProperty(`${id}-points`, 'circle-color', ['case', ['==', ['get', 'kind'], 'finish'], routeColour, '#182d35']);
      map.setFilter(`${id}-gap-fixes`, ['all', ['==', ['get', 'kind'], 'gap'], focused]);
      map.setPaintProperty(`${id}-gap-fixes`, 'circle-radius', activeGap
        ? ['case', ['in', ['get', 'time'], ['literal', [activeGap.before.time, activeGap.after.time]]], 5.3, 2.7] : 2.7);
    }
  }, [activeGap, compared, comparedColour, comparedLayer, inspectedTrack, layers, map]);

  useEffect(() => {
    if (!map || !visibleRoutes.length) return;
    const hitLayers = visibleLayers.flatMap(({ id }) => [`${id}-routes`, `${id}-points`]);
    const hoverLayers = gapLayer ? [...hitLayers, gapLayer] : hitLayers;
    const inspect = ({ point }: MapMouseEvent) => {
      const gap = gapLayer && seasonLegGapAtPoint(map, point, gapLayer, gaps);
      if (gap) {
        inspectGap(gap.id);
        return;
      }
      const { x, y } = point;
      const hits = new Set(map.queryRenderedFeatures([[x - 9, y - 9], [x + 9, y + 9]], { layers: hitLayers })
        .map(feature => String(feature.properties.track)));
      const tracks = visibleRoutes.filter(route => hits.has(route.track)).map(route => route.track);
      if (tracks.length === 1) inspectRoute(tracks[0]);
      else setNearby(tracks);
    };
    const enter = () => { map.getCanvas().style.cursor = 'pointer'; };
    const leave = () => { map.getCanvas().style.cursor = ''; };
    map.on('click', inspect);
    map.on('mouseenter', hoverLayers, enter);
    map.on('mouseleave', hoverLayers, leave);
    return () => {
      map.off('click', inspect);
      map.off('mouseenter', hoverLayers, enter);
      map.off('mouseleave', hoverLayers, leave);
      leave();
    };
  }, [gapLayer, gaps, inspectGap, inspectRoute, map, visibleLayers, visibleRoutes]);

  function routeOptions(excludedTrack?: string) {
    return visibleLayers.map(({ season, inspectable }) => {
      const options = inspectable.filter(route => route.track !== excludedTrack);
      return options.length > 0 && <optgroup key={season.id} label={seasonName(season)}>
        {options.map(({ track, name }) => <option key={track} value={track}>{name}</option>)}
      </optgroup>;
    });
  }

  function chooseComparedRoute(track: string) {
    onInspect({ track: inspectedTrack, gapId: activeGap?.id, comparedTrack: track || undefined });
  }

  function downloadGeoJson() {
    if (!comparisonColumns) return;
    const { data, filename } = seasonRouteComparisonGeoJson({ from, to }, comparisonColumns);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/geo+json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return <>
    <div className="season-comparison-map-controls" role="group" aria-label="Seasons on comparison map">
      {layers.map(({ id, season, routes, colour, dashed }) => <button key={id} type="button" className="atlas-action"
        aria-pressed={!hidden.includes(id)} onClick={() => {
          setHidden(current => current.includes(id) ? current.filter(layer => layer !== id) : [...current, id]);
          if (inspected?.season.id === season.id) inspectRoute('');
          else {
            if (compared?.season.id === season.id) chooseComparedRoute('');
            setNearby([]);
          }
        }}>
        <span className="season-comparison-map-swatch" aria-hidden="true">
          <i className={dashed ? 'map-trail later' : 'map-trail'} style={{ '--trail-colour': colour } as CSSProperties} />
        </span>
        {seasonName(season)} · {routes.length} {routes.length === 1 ? 'route' : 'routes'}
      </button>)}
    </div>
    <section className="map-frame season-leg-map season-comparison-map"
      aria-label={`Comparison map from ${latitudeLabel(from)} to ${latitudeLabel(to)}`}>
      <div className="map-canvas" ref={container} />
      {unavailable ? <p className="map-message" role="status">The comparison map couldn’t load.</p> : <>
        <div className="map-overlays">
          <div className="map-legend" role="group" aria-label="Comparison route markers">
            <div className="map-legend-row map-route-key">
              <span><i className="map-dot" /> Start</span><span><i className="map-dot observed" /> Finish</span>
              {gaps.length > 0 && <span><i className="map-dot" style={{ borderColor: SEASON_GAP_COLOUR }} /> GPS gap fix</span>}
            </div>
          </div>
          {nearbyRoutes.length > 0 && <div className="season-crossing-choices map-overlay-key" role="group" aria-label="Nearby comparison routes">
            <div><strong>Nearby routes</strong><button className="icon-button" type="button" aria-label="Close route choices" onClick={() => setNearby([])}>
              <X size={15} aria-hidden="true" />
            </button></div>
            {nearbyRoutes.map(({ track, name, season }) =>
              <button key={track} className="map-overlay-toggle" type="button" onClick={() => inspectRoute(track)}>
                {name} · {season.label}
              </button>)}
          </div>}
        </div>
        {visibleBounds.isEmpty() && <p className="map-message" role="status">Select a season to show its routes.</p>}
        <button className="map-fit icon-button" type="button" title="Fit visible routes" aria-label="Fit visible routes"
          disabled={!map || visibleBounds.isEmpty()} onClick={() => { if (map) fitSeasonLegRoutes(map, visibleBounds); }}>
          <LocateFixed size={17} aria-hidden="true" />
        </button>
      </>}
    </section>
    {visibleRoutes.length > 0 && <section className="season-leg-inspector season-comparison-route-inspector" aria-label="Comparison route details">
      <div className="season-comparison-route-fields">
        <div className="compare-field">
          <label htmlFor={inspectId}>Inspect comparison route</label>
          <select id={inspectId} value={inspectedTrack} onChange={event => inspectRoute(event.target.value)}>
            <option value="">Choose a bird</option>
            {routeOptions()}
          </select>
        </div>
        {inspected && visibleRoutes.length > 1 && <div className="compare-field">
          <label htmlFor={compareId}>Compare with</label>
          <select id={compareId} value={compared?.track ?? ''} onChange={event => chooseComparedRoute(event.target.value)}>
            <option value="">Choose another route</option>
            {routeOptions(inspectedTrack)}
          </select>
        </div>}
      </div>
      <div className="season-comparison-route-measurements" aria-live="polite">
        {comparisonColumns ? <SeasonRouteMeasurements routes={comparisonColumns} /> : inspected && <>
          <strong>{inspected.name} · {inspected.season.label}</strong>
          <dl>
            {routeMeasurements.map(({ id, label, display }) => <div key={id}><dt>{label}</dt><dd>{display(inspected.reading)}</dd></div>)}
          </dl>
        </>}
      </div>
      {comparisonColumns && timeline && <SeasonRouteGapTimeline key={`${comparisonColumns[0].track}:${comparisonColumns[1].track}`}
        from={from} to={to} routes={comparisonColumns} routeGaps={timeline.routeGaps} overlaps={timeline.overlaps}
        selectedOverlap={activeOverlap} onSelectOverlap={selectOverlap}
        onReplayOverlap={replay && replayPair && overlapStart ? () => onCompare(replay, replayPair, { startTimes: overlapStart }) : undefined} />}
      {replayPair && replay && <button type="button" className="atlas-action" onClick={() => onCompare(replay, replayPair)}>
        <Play size={14} aria-hidden="true" /> Replay compared legs
      </button>}
      {download && <a className="atlas-action" href={download.href} download={download.filename}>
        <Download size={14} aria-hidden="true" /> Download route comparison CSV
      </a>}
      {comparisonColumns && <button type="button" className="atlas-action" onClick={downloadGeoJson}>
        <Download size={14} aria-hidden="true" /> Download route GeoJSON
      </button>}
      {comparisonColumns && <SeasonRoutePrintButton from={from} to={to} routes={comparisonColumns}
        getSourceUrl={() => routeSourceUrl({
          track: comparisonColumns[0].track, comparedTrack: comparisonColumns[1].track, gapId: activeGap?.id, overlap: activeOverlap,
        })} />}
    </section>}
    <SeasonLegGapInspector gaps={gaps} activeGap={activeGap} onSelect={inspectGap} label="Comparison GPS gap details"
      onFit={map && !unavailable ? gap => fitSeasonLegGap(map, gap) : undefined} />
  </>;
}

export function SeasonComparisonMap({ primary, comparison, primaryTracks, comparisonTracks, direction, from, to,
  inspection, onInspect, onCompare, routeSourceUrl }:
  Interval & ComparisonRouteActions & {
  primary: MigrationSeason;
  comparison: MigrationSeason;
  primaryTracks: SeasonCrossingTrack[];
  comparisonTracks: SeasonCrossingTrack[];
  direction: CrossingDirection;
}) {
  const left = useSeasonLegRoutes(primary.id, direction, from, to);
  const right = useSeasonLegRoutes(comparison.id, direction, from, to);
  const groups = useMemo(() => [
    { season: primary, tracks: primaryTracks, routes: Array.isArray(left.routes) ? left.routes : [] },
    { season: comparison, tracks: comparisonTracks, routes: Array.isArray(right.routes) ? right.routes : [] },
  ], [primary, comparison, primaryTracks, comparisonTracks, left.routes, right.routes]);
  const pending = left.routes === undefined || right.routes === undefined;
  const hasRoutes = groups.some(group => group.routes.length > 0);
  const failedTracks = left.routes === 'failed' ? primaryTracks : right.routes === 'failed' ? comparisonTracks : undefined;
  const waitingForRetry = inspection?.pending && failedTracks?.some(track => track.track === inspection.track);
  const requestedComparedTrack = inspection?.comparedTrack ?? inspection?.deferredComparedTrack;
  const unavailableComparedTrack = failedTracks?.some(track => track.track === requestedComparedTrack) ? requestedComparedTrack : undefined;
  const requests = [{ season: primary, result: left }, { season: comparison, result: right }];
  return <div className="season-comparison-map-panel">
    <h4>{latitudeLabel(from)} to {latitudeLabel(to)} routes</h4>
    {requests.map(({ season, result: { routes, retry } }) => {
      if (routes === 'failed') return <p key={season.id} className="comparison-note" role="status">
        {seasonName(season)} routes couldn’t load.{' '}
        <button className="atlas-action" type="button" onClick={retry}>Retry {seasonName(season)} routes</button>
      </p>;
      return routes?.length === 0 ? <p key={season.id} className="comparison-note" role="status">
        {seasonName(season)} has no sampled routes on this leg.
      </p> : null;
    })}
    {pending ? <p className="comparison-note" role="status">Loading comparison routes…</p>
      : hasRoutes && <ComparisonCanvas groups={groups} from={from} to={to} unavailableComparedTrack={unavailableComparedTrack}
        inspection={waitingForRetry ? undefined : inspection} onInspect={onInspect} onCompare={onCompare} routeSourceUrl={routeSourceUrl} />}
  </div>;
}
