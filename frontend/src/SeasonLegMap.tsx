import type { FeatureCollection, LineString, Point } from 'geojson';
import { LocateFixed } from 'lucide-react';
import { LngLatBounds, Map, NavigationControl, ScaleControl } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { loadSeasonLegRoutes, type CrossingDirection, type Observation, type SeasonLegRoute } from './archive';
import { latitudeLabel } from './crossingSamples';
import { addShadedRelief, lineFeatures, migrationMapStyle } from './MigrationMap';

const ROUTES = 'season-leg-routes';
const POINTS = 'season-leg-points';
const GAP_FIXES = 'season-leg-gap-fixes';
const HIGHLIGHTS = [
  { layer: 'season-leg-first', colour: '#86e7b2' },
  { layer: 'season-leg-second', colour: '#ffc28a' },
];
const ROUTE_COLOUR = '#a8c5d0';
const GAP_COLOUR = '#f8d789';
type PointKind = 'start' | 'finish' | 'gap';

function mapData(routes: SeasonLegRoute[]) {
  const bounds = new LngLatBounds();
  const lines: FeatureCollection<LineString, { track: string }> = { type: 'FeatureCollection', features: [] };
  const points: FeatureCollection<Point, { track: string; kind: PointKind }> = { type: 'FeatureCollection', features: [] };
  const coordinates = ({ longitude, latitude }: Observation): [number, number] => [longitude, latitude];
  for (const { track, route } of routes) {
    function mark(observation: Observation, kind: PointKind) {
      const position = coordinates(observation);
      bounds.extend(position);
      points.features.push({ type: 'Feature', properties: { track, kind }, geometry: { type: 'Point', coordinates: position } });
    }
    mark(route.from, 'start');
    mark(route.to, 'finish');
    route.segments.forEach((segment, index) => {
      for (const point of segment) bounds.extend(coordinates(point));
      if (segment.length > 1) lines.features.push({
        type: 'Feature', properties: { track }, geometry: { type: 'LineString', coordinates: segment.map(coordinates) },
      });
      if (index > 0) mark(segment[0], 'gap');
      if (index + 1 < route.segments.length && (index === 0 || segment.length > 1)) mark(segment[segment.length - 1], 'gap');
    });
  }
  return { bounds, lines, points };
}

function fitRoutes(map: Map, bounds: LngLatBounds) {
  map.fitBounds(bounds, { padding: { top: 98, bottom: 43, left: 32, right: 42 }, maxZoom: 10, duration: 0 });
}

type MapInterval = { from: number; to: number; selected: string[] };

function SeasonLegCanvas({ routes, from, to, selected }: MapInterval & { routes: SeasonLegRoute[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const data = useMemo(() => mapData(routes), [routes]);
  const gapFixes = routes.some(({ track, route }) => selected.includes(track) && route.segments.length > 1);

  useEffect(() => {
    if (!container.current) return;
    let current: Map;
    try {
      current = new Map({
        container: container.current, style: migrationMapStyle(false), center: data.bounds.getCenter(), zoom: 4, maxZoom: 13,
        renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, scrollZoom: false,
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
      current.addLayer({ id: ROUTES, source: ROUTES, type: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ROUTE_COLOUR, 'line-width': 2.15, 'line-opacity': 0.72 } });
      for (const { layer, colour } of HIGHLIGHTS) {
        current.addLayer({ id: layer, source: ROUTES, type: 'line', filter: ['==', ['get', 'track'], ''],
          layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour, 'line-width': 3.15 } });
      }
      current.addSource(POINTS, { type: 'geojson', data: data.points });
      current.addLayer({ id: POINTS, source: POINTS, type: 'circle', filter: ['!=', ['get', 'kind'], 'gap'],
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
    HIGHLIGHTS.forEach(({ layer }, index) => map.setFilter(layer, ['==', ['get', 'track'], selected[index] ?? '']));
    map.setFilter(GAP_FIXES, ['all', ['==', ['get', 'kind'], 'gap'], ['in', ['get', 'track'], ['literal', selected]]]);
  }, [map, selected]);

  return <section className="map-frame season-leg-map" aria-label={`Map of season legs from ${latitudeLabel(from)} to ${latitudeLabel(to)}`}>
    <div className="map-canvas" ref={container} />
    {unavailable ? <p className="map-message" role="status">The leg map couldn’t load. The ranking still shows the leg measurements.</p> : <>
      <div className="map-overlays">
        <div className="map-legend" role="group" aria-label="Season leg map legend" style={{ '--trail-colour': ROUTE_COLOUR } as CSSProperties}>
          <div className="map-legend-row">
            <span><i className="map-trail" /> Sampled route</span>
          </div>
          <div className="map-legend-row map-route-key season-leg-map-points">
            <span><i className="map-dot" /> Start</span>
            <span><i className="map-dot observed" /> Finish</span>
            {gapFixes && <span><i className="map-dot" style={{ borderColor: GAP_COLOUR }} /> GPS gap fix</span>}
          </div>
          {selected.length > 0 && <div className="map-legend-row map-route-key map-bird-key">
            {selected.map((track, index) => <span key={track} style={{ color: HIGHLIGHTS[index].colour }}>
              {routes.find(route => route.track === track)?.name}
            </span>)}
          </div>}
        </div>
      </div>
      <button className="map-fit icon-button" type="button" title="Fit season legs" aria-label="Fit season legs" disabled={!map}
        onClick={() => { if (map) fitRoutes(map, data.bounds); }}><LocateFixed size={17} aria-hidden="true" /></button>
    </>}
  </section>;
}

export function SeasonLegMap({ season, direction, from, to, selected }: MapInterval & { season: string; direction: CrossingDirection }) {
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
  return <SeasonLegCanvas routes={routes} from={from} to={to} selected={selected} />;
}
