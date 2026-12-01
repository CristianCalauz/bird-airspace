import type { FeatureCollection, LineString, Point } from 'geojson';
import { LocateFixed, X } from 'lucide-react';
import { LngLatBounds, Map, NavigationControl, ScaleControl, type ExpressionSpecification, type MapMouseEvent } from 'maplibre-gl';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { loadSeasonLegRoutes, type CrossingDirection, type CrossingLegMeasurement, type Observation, type SeasonLegRoute } from './archive';
import { coverageLabel, latitudeLabel, sampledDistanceLabel } from './crossingSamples';
import { addShadedRelief, lineFeatures, migrationMapStyle } from './MigrationMap';
import { SeasonLegGapInspector, type SeasonMapGap } from './SeasonLegGapInspector';

const ROUTES = 'season-leg-routes';
const INSPECTED_ROUTE = 'season-leg-inspected';
const POINTS = 'season-leg-points';
const GAP_FIXES = 'season-leg-gap-fixes';
const CROSSING_POINTS: ExpressionSpecification = ['!=', ['get', 'kind'], 'gap'];
const HIGHLIGHTS = [
  { layer: 'season-leg-first', colour: '#86e7b2' },
  { layer: 'season-leg-second', colour: '#ffc28a' },
];
const ROUTE_COLOUR = '#a8c5d0';
const GAP_COLOUR = '#f8d789';
type PointKind = 'start' | 'finish' | 'gap';

const coordinates = ({ longitude, latitude }: Observation): [number, number] => [longitude, latitude];

function mapData(routes: SeasonLegRoute[]) {
  const bounds = new LngLatBounds();
  const boundsByTrack = new globalThis.Map<string, LngLatBounds>();
  const lines: FeatureCollection<LineString, { track: string }> = { type: 'FeatureCollection', features: [] };
  const points: FeatureCollection<Point, { track: string; kind: PointKind; time: number }> = { type: 'FeatureCollection', features: [] };
  const gaps: SeasonMapGap[] = [];
  for (const { track, name, route } of routes) {
    const trackBounds = new LngLatBounds();
    function mark(observation: Observation, kind: PointKind) {
      const position = coordinates(observation);
      trackBounds.extend(position);
      points.features.push({
        type: 'Feature', properties: { track, kind, time: observation.time }, geometry: { type: 'Point', coordinates: position },
      });
    }
    mark(route.from, 'start');
    mark(route.to, 'finish');
    route.segments.forEach((segment, index) => {
      for (const point of segment) trackBounds.extend(coordinates(point));
      if (segment.length > 1) lines.features.push({
        type: 'Feature', properties: { track }, geometry: { type: 'LineString', coordinates: segment.map(coordinates) },
      });
      if (index > 0) {
        const previous = route.segments[index - 1];
        const before = previous[previous.length - 1];
        const after = segment[0];
        gaps.push({ id: `${track}/${before.time}`, track, name, before, after });
        mark(after, 'gap');
      }
      if (index + 1 < route.segments.length && (index === 0 || segment.length > 1)) mark(segment[segment.length - 1], 'gap');
    });
    boundsByTrack.set(track, trackBounds);
    bounds.extend(trackBounds);
  }
  return { bounds, boundsByTrack, lines, points, gaps };
}

function fitRoutes(map: Map, bounds: LngLatBounds, maxZoom = 10) {
  map.fitBounds(bounds, { padding: { top: 98, bottom: 43, left: 32, right: 42 }, maxZoom, duration: 0 });
}

type MapInterval = {
  from: number; to: number; selected: string[]; onToggle: (track: string) => void;
  gapId?: string; onGapChange: (id?: string) => void;
  routeColours?: Record<string, string | undefined>;
  visibleTracks?: string[];
  readings: ReadonlyMap<string, { coverage: number; leg: Pick<CrossingLegMeasurement, 'km' | 'observedMillis'> }>;
};

function SeasonLegCanvas({ routes, from, to, selected, onToggle, gapId, onGapChange, routeColours, visibleTracks, readings }:
  MapInterval & { routes: SeasonLegRoute[] }) {
  const container = useRef<HTMLDivElement>(null);
  const inspectId = useId();
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const [nearby, setNearby] = useState<string[]>([]);
  const [inspectedTrack, setInspectedTrack] = useState('');
  const data = useMemo(() => mapData(routes), [routes]);
  const visibleSelection = useMemo(() => visibleTracks ? selected.filter(track => visibleTracks.includes(track)) : selected,
    [selected, visibleTracks]);
  const visibleRoutes = useMemo(() => visibleTracks ? routes.filter(route => visibleTracks.includes(route.track)) : routes,
    [routes, visibleTracks]);
  const nearbyRoutes = visibleRoutes.filter(route => nearby.includes(route.track));
  const inspectableRoutes = useMemo(() => visibleRoutes.filter(route => readings.has(route.track))
    .sort((first, second) => first.name.localeCompare(second.name)), [visibleRoutes, readings]);
  const reading = inspectableRoutes.some(route => route.track === inspectedTrack) ? readings.get(inspectedTrack) : undefined;
  const activeTrack = reading ? inspectedTrack : '';
  const visibleBounds = useMemo(() => {
    if (!visibleTracks) return data.bounds;
    const bounds = new LngLatBounds();
    for (const track of visibleTracks) {
      const trackBounds = data.boundsByTrack.get(track);
      if (trackBounds) bounds.extend(trackBounds);
    }
    return bounds;
  }, [data, visibleTracks]);
  const selectedGaps = useMemo(() => data.gaps.filter(gap => visibleSelection.includes(gap.track)), [data.gaps, visibleSelection]);
  const activeGap = selectedGaps.find(gap => gap.id === gapId);
  const selectionFull = selected.length === HIGHLIGHTS.length;

  useEffect(() => {
    if (!container.current) return;
    let current: Map;
    try {
      current = new Map({
        container: container.current, style: migrationMapStyle(false), center: data.bounds.getCenter(), zoom: 4, maxZoom: 13,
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
      current.addSource('season-leg-latitudes', { type: 'geojson', data: lineFeatures([from, to].map(latitude =>
        [[-180, latitude], [0, latitude], [180, latitude]])) });
      current.addLayer({ id: 'season-leg-latitudes', source: 'season-leg-latitudes', type: 'line',
        paint: { 'line-color': '#9edcff', 'line-width': 1.2, 'line-opacity': 0.6, 'line-dasharray': [3, 3] } });
      current.addSource(ROUTES, { type: 'geojson', data: data.lines });
      current.addLayer({ id: INSPECTED_ROUTE, source: ROUTES, type: 'line', filter: ['==', ['get', 'track'], ''],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#edf6ec', 'line-width': 7, 'line-opacity': 0.72 } });
      current.addLayer({ id: ROUTES, source: ROUTES, type: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ROUTE_COLOUR, 'line-width': 2.15, 'line-opacity': 0.72 } });
      for (const { layer, colour } of HIGHLIGHTS) {
        current.addLayer({ id: layer, source: ROUTES, type: 'line', filter: ['==', ['get', 'track'], ''],
          layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour, 'line-width': 3.15 } });
      }
      current.addSource(POINTS, { type: 'geojson', data: data.points });
      current.addLayer({ id: POINTS, source: POINTS, type: 'circle', filter: CROSSING_POINTS,
        paint: { 'circle-radius': 3.6, 'circle-stroke-width': 1.4, 'circle-stroke-color': ROUTE_COLOUR,
          'circle-color': ['case', ['==', ['get', 'kind'], 'finish'], ROUTE_COLOUR, '#182d35'] } });
      current.addLayer({ id: GAP_FIXES, source: POINTS, type: 'circle', filter: ['==', ['get', 'track'], ''],
        paint: { 'circle-radius': 2.7, 'circle-stroke-width': 1.25, 'circle-stroke-color': GAP_COLOUR, 'circle-color': '#182d35' } });
      fitRoutes(current, data.bounds);
      setMap(current);
    });
    return () => {
      disposed = true;
      current.remove();
    };
  }, [data, from, to]);

  useEffect(() => {
    if (!map) return;
    const matching: ExpressionSpecification | undefined = visibleTracks ? ['in', ['get', 'track'], ['literal', visibleTracks]] : undefined;
    map.setFilter(ROUTES, matching);
    map.setFilter(POINTS, matching ? ['all', CROSSING_POINTS, matching] : CROSSING_POINTS);
    const paint = routeColours ? Object.entries(routeColours).flatMap(([track, colour]) => colour ? [track, colour] : []) : [];
    map.setPaintProperty(ROUTES, 'line-color', paint.length ? ['match', ['get', 'track'], ...paint, ROUTE_COLOUR] : ROUTE_COLOUR);
    map.setPaintProperty(ROUTES, 'line-opacity', routeColours ? 0.94 : 0.72);
    HIGHLIGHTS.forEach(({ layer, colour }, index) => {
      const track = selected[index] ?? '';
      map.setFilter(layer, ['==', ['get', 'track'], visibleSelection.includes(track) ? track : '']);
      map.setPaintProperty(layer, 'line-color', routeColours?.[track] ?? colour);
      map.setPaintProperty(layer, 'line-width', routeColours ? 4.5 : 3.15);
    });
    map.setFilter(GAP_FIXES, ['all', ['==', ['get', 'kind'], 'gap'], ['in', ['get', 'track'], ['literal', visibleSelection]]]);
  }, [map, routeColours, selected, visibleSelection, visibleTracks]);

  useEffect(() => {
    map?.setFilter(INSPECTED_ROUTE, ['==', ['get', 'track'], activeTrack]);
  }, [map, activeTrack]);

  useEffect(() => {
    if (gapId && !activeGap) onGapChange(undefined);
    map?.setPaintProperty(GAP_FIXES, 'circle-radius', activeGap
      ? ['case', ['all', ['==', ['get', 'track'], activeGap.track],
          ['in', ['get', 'time'], ['literal', [activeGap.before.time, activeGap.after.time]]]], 4.6, 2.7]
      : 2.7);
  }, [map, gapId, activeGap, onGapChange]);

  useEffect(() => {
    if (!map) return;
    const layers = [ROUTES, POINTS, GAP_FIXES];
    const inspect = ({ point }: MapMouseEvent) => {
      const { x, y } = point;
      const gapHits = map.queryRenderedFeatures([[x - 6, y - 6], [x + 6, y + 6]], { layers: [GAP_FIXES] });
      const closest = gapHits.flatMap(feature => {
        if (feature.geometry.type !== 'Point') return [];
        const [longitude, latitude] = feature.geometry.coordinates;
        const pixel = map.project([longitude, latitude]);
        return [{ track: String(feature.properties.track), time: Number(feature.properties.time), distance: point.dist(pixel) }];
      }).sort((first, second) => first.distance - second.distance)[0];
      if (closest) {
        const gap = selectedGaps.find(item => item.track === closest.track
          && (item.before.time === closest.time || item.after.time === closest.time));
        if (gap) {
          setNearby([]);
          onGapChange(gap.id);
          return;
        }
      }
      const hits = map.queryRenderedFeatures([[x - 9, y - 9], [x + 9, y + 9]], { layers: [ROUTES, POINTS] });
      const tracks = [...new Set(hits.map(feature => String(feature.properties.track)))]
        .filter(track => !visibleTracks || visibleTracks.includes(track));
      if (tracks.length === 1) setInspectedTrack(tracks[0]);
      if (tracks.length === 1 && (!selectionFull || selected.includes(tracks[0]))) {
        setNearby([]);
        onToggle(tracks[0]);
      } else {
        setNearby(tracks);
      }
    };
    const enter = () => { map.getCanvas().style.cursor = 'pointer'; };
    const leave = () => { map.getCanvas().style.cursor = ''; };
    map.on('click', inspect);
    map.on('mouseenter', layers, enter);
    map.on('mouseleave', layers, leave);
    return () => {
      map.off('click', inspect);
      map.off('mouseenter', layers, enter);
      map.off('mouseleave', layers, leave);
    };
  }, [map, onGapChange, onToggle, selected, selectedGaps, selectionFull, visibleTracks]);

  return <>
    <section className="map-frame season-leg-map" aria-label={`Map of season legs from ${latitudeLabel(from)} to ${latitudeLabel(to)}`}>
      <div className="map-canvas" ref={container} />
      {unavailable ? <p className="map-message" role="status">The leg map couldn’t load. The ranking still shows the leg measurements.</p> : <>
        <div className="map-overlays">
          <div className="map-legend" role="group" aria-label="Season leg map legend" style={{ '--trail-colour': ROUTE_COLOUR } as CSSProperties}>
            {!routeColours && <div className="map-legend-row">
              <span><i className="map-trail" /> Sampled route</span>
            </div>}
            <div className="map-legend-row map-route-key season-leg-map-points">
              <span><i className="map-dot" /> Start</span>
              <span><i className="map-dot observed" /> Finish</span>
              {selectedGaps.length > 0 && <span><i className="map-dot" style={{ borderColor: GAP_COLOUR }} /> GPS gap fix</span>}
            </div>
            {visibleSelection.length > 0 && <div className="map-legend-row map-route-key map-bird-key">
              {selected.map((track, index) => visibleSelection.includes(track) && <span key={track} style={{ color: routeColours?.[track] ?? HIGHLIGHTS[index].colour }}>
                {routes.find(route => route.track === track)?.name}
              </span>)}
            </div>}
          </div>
          {nearbyRoutes.length > 0 && <div className="season-crossing-choices map-overlay-key" role="group" aria-label="Nearby routes">
            <div><strong>Nearby routes</strong><button className="icon-button" type="button" aria-label="Close route choices" onClick={() => setNearby([])}>
              <X size={15} aria-hidden="true" />
            </button></div>
            {selectionFull && <span>Clear a selected route to choose another.</span>}
            {nearbyRoutes.map(({ track, name }) => <button
              key={track} className="map-overlay-toggle" type="button" aria-pressed={selected.includes(track)}
              disabled={selectionFull && !selected.includes(track)} onClick={() => {
                setInspectedTrack(track);
                onToggle(track);
              }}>{name}</button>)}
          </div>}
        </div>
        <button className="map-fit icon-button" type="button" title="Fit season legs" aria-label="Fit season legs" disabled={!map || visibleBounds.isEmpty()}
          onClick={() => { if (map) fitRoutes(map, visibleBounds); }}><LocateFixed size={17} aria-hidden="true" /></button>
      </>}
    </section>
    {map && !unavailable && inspectableRoutes.length > 0 && <section className="season-leg-inspector" aria-label="Season route details">
      <div className="compare-field">
        <label htmlFor={inspectId}>Inspect route</label>
        <select id={inspectId} value={activeTrack} onChange={event => setInspectedTrack(event.target.value)}>
          <option value="">Choose a bird</option>
          {inspectableRoutes.map(({ track, name }) => <option key={track} value={track}>{name}</option>)}
        </select>
      </div>
      <div aria-live="polite">
        {reading && <dl>
          <div><dt>GPS coverage</dt><dd>{coverageLabel(reading.coverage)}</dd></div>
          <div><dt>Sampled distance</dt><dd>{sampledDistanceLabel(reading.leg)}</dd></div>
        </dl>}
      </div>
    </section>}
    {map && !unavailable && <SeasonLegGapInspector gaps={selectedGaps} activeGap={activeGap} onSelect={onGapChange} onFit={gap => {
      const bounds = new LngLatBounds(coordinates(gap.before), coordinates(gap.after));
      fitRoutes(map, bounds, 12);
      map.getContainer().scrollIntoView({ block: 'nearest' });
    }} />}
  </>;
}

export function SeasonLegMap({ season, direction, ...interval }: MapInterval & { season: string; direction: CrossingDirection }) {
  const { from, to } = interval;
  const [routes, setRoutes] = useState<SeasonLegRoute[] | 'failed'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonLegRoutes(season, direction, from, to, controller.signal).then(result => {
      if (!controller.signal.aborted) setRoutes(result);
    }, () => {
      if (!controller.signal.aborted) setRoutes('failed');
    });
    return () => controller.abort();
  }, [season, direction, from, to, attempt]);

  if (!routes) return <p className="comparison-note" role="status">Loading season leg routes…</p>;
  if (routes === 'failed') return <p className="comparison-note" role="status">Season leg routes couldn’t load.{' '}
    <button className="atlas-action" type="button" onClick={() => {
      setRoutes(undefined);
      setAttempt(count => count + 1);
    }}>Try again</button>
  </p>;
  if (!routes.length) return <p className="comparison-note" role="status">No sampled routes are available for this leg.</p>;
  return <SeasonLegCanvas routes={routes} {...interval} />;
}
