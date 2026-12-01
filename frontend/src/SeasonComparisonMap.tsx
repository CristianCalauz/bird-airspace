import { LocateFixed, X } from 'lucide-react';
import { LngLatBounds, Map, NavigationControl, ScaleControl, type ExpressionSpecification, type MapMouseEvent } from 'maplibre-gl';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { CrossingDirection, MigrationSeason, SeasonCrossingTrack, SeasonLegRoute } from './archive';
import { coverageLabel, elapsedLabel, latitudeLabel, sampledDistanceLabel, seasonLegIndex, seasonLegReading } from './crossingSamples';
import { addShadedRelief, migrationMapStyle } from './MigrationMap';
import type { ComparisonInspectionProps } from './SeasonCoverageComparison';
import { SeasonLegGapInspector } from './SeasonLegGapInspector';
import { addSeasonLegGuides, fitSeasonLegGap, fitSeasonLegRoutes, SEASON_CROSSING_POINTS, SEASON_GAP_COLOUR,
  seasonLegGapAtPoint, seasonLegMapData } from './seasonLegMapData';
import { useSeasonLegRoutes } from './useSeasonLegRoutes';

const routeStyles = [
  { id: 'comparison-primary', colour: '#8ce4bf', dashed: false },
  { id: 'comparison-secondary', colour: '#ffc28a', dashed: true },
];

type RouteGroup = { season: MigrationSeason; routes: SeasonLegRoute[]; tracks: SeasonCrossingTrack[] };
type Interval = { from: number; to: number };

function seasonName(season: MigrationSeason) {
  return `${season.species.name} · ${season.label}`;
}

function ComparisonCanvas({ groups, from, to, inspection, onInspect }: Interval & ComparisonInspectionProps & { groups: RouteGroup[] }) {
  const container = useRef<HTMLDivElement>(null);
  const inspectId = useId();
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [nearby, setNearby] = useState<string[]>([]);
  const layers = useMemo(() => groups.flatMap(({ season, routes, tracks }, index) => {
    if (!routes.length) return [];
    const readings = new globalThis.Map(tracks.map(({ track, crossings }) =>
      [track, seasonLegReading(crossings, seasonLegIndex(crossings, from, to))]));
    const inspectable = routes.flatMap(({ track, name }) => {
      const reading = readings.get(track);
      return reading ? [{ track, name, season, reading }] : [];
    }).sort((first, second) => first.name.localeCompare(second.name));
    return [{ ...routeStyles[index], season, routes, data: seasonLegMapData(routes), inspectable }];
  }), [groups, from, to]);
  const visibleLayers = useMemo(() => layers.filter(layer => !hidden.includes(layer.id)), [hidden, layers]);
  const visibleRoutes = useMemo(() => visibleLayers.flatMap(layer => layer.inspectable), [visibleLayers]);
  const inspected = visibleRoutes.find(route => route.track === inspection?.track);
  const inspectedTrack = inspected?.track ?? '';
  const inspectedLayer = visibleLayers.find(layer => layer.season.id === inspected?.season.id);
  const gaps = useMemo(() => inspectedLayer?.data.gaps.filter(gap => gap.track === inspectedTrack) ?? [],
    [inspectedLayer, inspectedTrack]);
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
    if (track !== inspectedTrack) onInspect(track ? { track } : undefined);
    setNearby([]);
  }, [inspectedTrack, onInspect]);
  const inspectGap = useCallback((gapId?: string) => {
    if (inspectedTrack) onInspect({ track: inspectedTrack, gapId });
    setNearby([]);
  }, [inspectedTrack, onInspect]);

  useEffect(() => {
    if (inspection?.pending) onInspect(inspected ? { track: inspected.track, gapId: activeGap?.id } : undefined);
  }, [activeGap, inspected, inspection?.pending, onInspect]);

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
    const selected: ExpressionSpecification = ['==', ['get', 'track'], inspectedTrack];
    for (const { id } of layers) {
      map.setPaintProperty(`${id}-routes`, 'line-width', ['case', selected, 5.4, 2.7]);
      map.setPaintProperty(`${id}-routes`, 'line-opacity', inspectedTrack ? ['case', selected, 1, .5] : .9);
      map.setPaintProperty(`${id}-points`, 'circle-radius', ['case', selected, 5.3, 3.5]);
      map.setPaintProperty(`${id}-points`, 'circle-stroke-width', ['case', selected, 2.2, 1.4]);
      map.setFilter(`${id}-gap-fixes`, ['all', ['==', ['get', 'kind'], 'gap'], selected]);
      map.setPaintProperty(`${id}-gap-fixes`, 'circle-radius', activeGap
        ? ['case', ['in', ['get', 'time'], ['literal', [activeGap.before.time, activeGap.after.time]]], 5.3, 2.7] : 2.7);
    }
  }, [activeGap, inspectedTrack, layers, map]);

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

  return <>
    <div className="season-comparison-map-controls" role="group" aria-label="Seasons on comparison map">
      {layers.map(({ id, season, routes, colour, dashed }) => <button key={id} type="button" className="atlas-action"
        aria-pressed={!hidden.includes(id)} onClick={() => {
          setHidden(current => current.includes(id) ? current.filter(layer => layer !== id) : [...current, id]);
          if (inspected?.season.id === season.id) inspectRoute('');
          else setNearby([]);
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
      <div className="compare-field">
        <label htmlFor={inspectId}>Inspect comparison route</label>
        <select id={inspectId} value={inspectedTrack} onChange={event => inspectRoute(event.target.value)}>
          <option value="">Choose a bird</option>
          {visibleLayers.map(({ season, inspectable }) => inspectable.length > 0 && <optgroup key={season.id} label={seasonName(season)}>
            {inspectable.map(({ track, name }) => <option key={track} value={track}>{name}</option>)}
          </optgroup>)}
        </select>
      </div>
      <div aria-live="polite">
        {inspected && <>
          <strong>{inspected.name} · {inspected.season.label}</strong>
          <dl>
            <div><dt>GPS coverage</dt><dd>{coverageLabel(inspected.reading.coverage)}</dd></div>
            <div><dt>Sampled distance</dt><dd>{sampledDistanceLabel(inspected.reading.leg)}</dd></div>
            <div><dt>Elapsed time</dt><dd>{elapsedLabel(inspected.reading.elapsed)}</dd></div>
            <div><dt>GPS gaps</dt><dd>{inspected.reading.leg.gapCount}</dd></div>
          </dl>
        </>}
      </div>
    </section>}
    <SeasonLegGapInspector gaps={gaps} activeGap={activeGap} onSelect={inspectGap} label="Comparison GPS gap details"
      onFit={map && !unavailable ? gap => fitSeasonLegGap(map, gap) : undefined} />
  </>;
}

export function SeasonComparisonMap({ primary, comparison, primaryTracks, comparisonTracks, direction, from, to, inspection, onInspect }:
  Interval & ComparisonInspectionProps & {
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
      : hasRoutes && <ComparisonCanvas groups={groups} from={from} to={to}
        inspection={waitingForRetry ? undefined : inspection} onInspect={onInspect} />}
  </div>;
}
