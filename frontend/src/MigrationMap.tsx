import type { FeatureCollection, LineString, Point, Polygon } from 'geojson';
import { Globe2, Layers, LocateFixed, Map as MapIcon, Wind } from 'lucide-react';
import { Map, Marker, NavigationControl, ScaleControl, type GeoJSONSource, type LngLatBoundsLike, type StyleSpecification } from 'maplibre-gl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { loadWind, type Archive, type Position, type TrackCoverage, type WindField } from './archive';
import { WIND_BANDS, windArrows } from './wind';

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const CORRIDOR_BOUNDS: LngLatBoundsLike = [[-31, 19], [34, 64]];
const BASEMAPS = { mercator: '/corridor.geojson', globe: '/world.geojson' };
const FLAT_MIN_ZOOM = 2.7;
const COVERAGE_BANDS = [
  { minimum: 1, label: '1–2', colour: '#646184' },
  { minimum: 3, label: '3–5', colour: '#8b70a8' },
  { minimum: 6, label: '6–9', colour: '#b896cf' },
  { minimum: 10, label: '10+', colour: '#efcfff' },
];
const LABELS: [string, number, number, boolean?][] = [
  ['FRANCE', 2.1, 46.45], ['GERMANY', 10.65, 50.6], ['SPAIN', -3.7, 40.2],
  ['PORTUGAL', -8.4, 39.4], ['ITALY', 12.6, 43.8], ['MOROCCO', -6.1, 32.9],
  ['ALGERIA', 3.2, 33.3], ['Atlantic Ocean', -14, 41.5, true], ['Mediterranean Sea', 5.8, 37.7, true],
];

function graticule(lines: number[][][]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: lines.map(coordinates => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })),
  };
}

const CORRIDOR_GRID = graticule([
  ...[-20, -15, -10, -5, 0, 5, 10, 15, 20].map(longitude => [[longitude, 20], [longitude, 65]]),
  ...[25, 30, 35, 40, 45, 50, 55, 60].map(latitude => [[-30, latitude], [30, latitude]]),
]);
const WORLD_GRID = graticule([
  ...Array.from({ length: 12 }, (_, index) => [[index * 30 - 180, -85], [index * 30 - 180, 85]]),
  ...[-60, -30, 0, 30, 60].map(latitude => Array.from({ length: 3 }, (_, index) => [index * 180 - 180, latitude])),
]);

const STYLE: StyleSpecification = {
  version: 8,
  projection: { type: 'mercator' },
  sky: { 'sky-color': '#101d25', 'horizon-color': '#101d25', 'atmosphere-blend': 0.3 },
  sources: {
    geography: { type: 'geojson', data: BASEMAPS.mercator, attribution: 'Made with <a href="https://www.naturalearthdata.com/">Natural Earth</a>' },
    grid: { type: 'geojson', data: CORRIDOR_GRID },
  },
  layers: [
    { id: 'ocean', type: 'background', paint: { 'background-color': '#182d35' } },
    { id: 'land', type: 'fill', source: 'geography', paint: { 'fill-color': '#293f3e', 'fill-antialias': true } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#9ebbb0', 'line-width': 1, 'line-opacity': 0.12, 'line-dasharray': [2, 5] } },
    { id: 'boundaries', type: 'line', source: 'geography', paint: { 'line-color': '#65867c', 'line-width': 0.75, 'line-opacity': 0.64 } },
  ],
};

function routes(archive: Archive): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: archive.tracks.flatMap(track => track.segments.filter(segment => segment.length > 1).map(segment => ({
      type: 'Feature',
      properties: { birdId: track.id, colour: track.colour },
      geometry: { type: 'LineString', coordinates: segment.map(point => [point.longitude, point.latitude]) },
    }))),
  };
}

function fixes(archive: Archive, positions: Record<string, Position>, selected: string): FeatureCollection<Point> {
  const features: FeatureCollection<Point>['features'] = [];
  for (const track of archive.tracks) {
    const position = positions[track.id];
    if (!position || position.phase === 'waiting') continue;
    features.push({
      type: 'Feature',
      properties: {
        birdId: track.id, colour: track.colour, selected: track.id === selected,
        outline: position.phase !== 'recorded', stale: position.phase === 'gap' || position.phase === 'ended',
      },
      geometry: { type: 'Point', coordinates: position.coordinates },
    });
  }
  return { type: 'FeatureCollection', features };
}

function coveragePolygons(grid: TrackCoverage): FeatureCollection<Polygon, { birds: number }> {
  return {
    type: 'FeatureCollection',
    features: grid.cells.map(({ west, south, birds }) => {
      const east = west + grid.cellDegrees;
      const north = south + grid.cellDegrees;
      return {
        type: 'Feature',
        properties: { birds },
        geometry: {
          type: 'Polygon',
          coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]],
        },
      };
    }),
  };
}

function fitRoutes(map: Map, archive: Archive) {
  const { west, south, east, north } = archive.bounds;
  map.fitBounds([[west, south], [east, north]], { padding: 46, duration: 0, maxZoom: 6 });
}

export type MapProjection = keyof typeof BASEMAPS;
export type CoverageOverlay = {
  enabled: boolean;
  data: TrackCoverage | 'failed' | undefined;
  onToggle: () => void;
};
export type WindOverlay = { enabled: boolean; day: string; onToggle: () => void };

type Props = {
  archive: Archive;
  positions: Record<string, Position>;
  selected: string;
  onSelect: (id: string) => void;
  projection: MapProjection;
  onProjectionChange: (projection: MapProjection) => void;
  coverage: CoverageOverlay;
  wind: WindOverlay;
  fallback: ReactNode;
};

export function MigrationMap({ archive, positions, selected, onSelect, projection, onProjectionChange, coverage, wind, fallback }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [windResult, setWindResult] = useState<{ day: string; field?: WindField }>();

  useEffect(() => {
    setReady(false);
    setUnavailable(false);
    let map: Map;
    try {
      map = new Map({
        container: container.current!, style: STYLE, center: [-1, 40], zoom: 3.5,
        minZoom: FLAT_MIN_ZOOM, maxZoom: 8, maxBounds: CORRIDOR_BOUNDS,
        renderWorldCopies: false, dragRotate: false, pitchWithRotate: false,
        attributionControl: { compact: true },
      });
    } catch {
      setUnavailable(true);
      return;
    }
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');
    map.on('webglcontextlost', () => setUnavailable(true));
    map.on('webglcontextrestored', () => setUnavailable(false));
    map.on('load', () => {
      map.addSource('track-coverage', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'track-coverage', type: 'fill', source: 'track-coverage',
        paint: {
          'fill-color': ['step', ['get', 'birds'], COVERAGE_BANDS[0].colour,
            ...COVERAGE_BANDS.slice(1).flatMap(band => [band.minimum, band.colour])],
          'fill-opacity': 0.78,
        },
      });
      map.addSource('wind', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'wind-arrows', type: 'line', source: 'wind',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['step', ['get', 'speed'], WIND_BANDS[0].colour,
            ...WIND_BANDS.slice(1).flatMap(band => [band.minimum, band.colour])],
          'line-width': 1.5,
          'line-opacity': 0.9,
        },
      });
      map.addSource('routes', { type: 'geojson', data: routes(archive) });
      map.addLayer({
        id: 'route-lines', type: 'line', source: 'routes',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'colour'], 'line-width': 1.5, 'line-opacity': 0.64 },
      });
      map.addLayer({
        id: 'selected-route', type: 'line', source: 'routes',
        filter: ['==', ['get', 'birdId'], ''],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'colour'], 'line-width': 2.45, 'line-opacity': 0.96 },
      });
      map.addSource('fixes', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'fix-markers', type: 'circle', source: 'fixes',
        layout: { 'circle-sort-key': ['case', ['get', 'selected'], 1, 0] },
        paint: {
          'circle-radius': ['case', ['get', 'selected'], 7, 5],
          'circle-color': ['case', ['get', 'outline'], '#1b3037', ['get', 'colour']],
          'circle-stroke-color': ['get', 'colour'], 'circle-stroke-width': 2,
          'circle-opacity': ['case', ['get', 'stale'], 0.6, 1],
          'circle-stroke-opacity': ['case', ['get', 'stale'], 0.55, 1],
        },
      });
      map.on('click', 'fix-markers', event => {
        const id = event.features?.[0]?.properties?.birdId;
        if (typeof id === 'string') onSelect(id);
      });
      map.on('mouseenter', 'fix-markers', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'fix-markers', () => { map.getCanvas().style.cursor = ''; });
      for (const [label, longitude, latitude, water] of LABELS) {
        const element = document.createElement('span');
        element.className = water ? 'map-label map-label-water' : 'map-label';
        element.textContent = label;
        element.setAttribute('aria-hidden', 'true');
        const marker = new Marker({ element }).setLngLat([longitude, latitude]).addTo(map);
        marker.getElement().removeAttribute('tabindex');
      }
      fitRoutes(map, archive);
      setReady(true);
    });
    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, [archive, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || map.getProjection()?.type === projection) return;

    map.getSource<GeoJSONSource>('geography')?.setData(BASEMAPS[projection]);
    map.getSource<GeoJSONSource>('grid')?.setData(projection === 'globe' ? WORLD_GRID : CORRIDOR_GRID);
    map.setProjection({ type: projection });
    if (projection === 'globe') {
      map.setMaxBounds(null);
      map.setMinZoom(0);
      const { west, south, east, north } = archive.bounds;
      const latitude = (south + north) / 2;
      const { clientWidth, clientHeight } = map.getContainer();
      // MapLibre scales the globe by latitude to match the flat map's local scale.
      const diameter = Math.min(clientWidth, clientHeight) * 0.9;
      const zoom = Math.log2(diameter * Math.PI * Math.cos(latitude * Math.PI / 180) / 512);
      map.jumpTo({ center: [(west + east) / 2, latitude], zoom: Math.max(0, zoom) });
    } else {
      map.setMinZoom(FLAT_MIN_ZOOM);
      map.setMaxBounds(CORRIDOR_BOUNDS);
      fitRoutes(map, archive);
    }
  }, [archive, projection, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (ready && map?.getLayer('selected-route')) {
      map.setFilter('selected-route', ['==', ['get', 'birdId'], selected]);
    }
  }, [ready, selected]);

  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('fixes');
    if (ready && source) source.setData(fixes(archive, positions, selected));
  }, [archive, positions, ready, selected]);

  const grid = coverage.enabled && coverage.data !== 'failed' ? coverage.data : undefined;
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('track-coverage');
    if (ready && source) source.setData(grid ? coveragePolygons(grid) : EMPTY);
  }, [grid, ready]);

  const windDay = wind.enabled && ready && !unavailable ? wind.day : undefined;
  const dailyWind = windResult?.day === windDay ? windResult : undefined;
  useEffect(() => {
    if (!windDay || dailyWind) return;
    const controller = new AbortController();
    loadWind(windDay, controller.signal).then(field => {
      if (!controller.signal.aborted) setWindResult({ day: windDay, field });
    }, () => {
      if (!controller.signal.aborted) setWindResult({ day: windDay });
    });
    return () => controller.abort();
  }, [dailyWind, windDay]);

  const windField = dailyWind?.field;
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('wind');
    if (ready && source) source.setData(windField ? windArrows(windField) : EMPTY);
  }, [ready, windField]);

  return (
    <div className="map-frame" data-projection={projection}>
      <div className="map-canvas" ref={container} role="region"
        aria-label={projection === 'globe' ? 'Globe of white stork migration routes' : 'Map of white stork migration routes'}
        aria-hidden={unavailable || undefined} />
      {unavailable && fallback}
      {!unavailable && <>
        <div className="map-overlays">
          <div className="map-legend" aria-label="Map legend">
            <span><i className="map-dot observed" /> GPS fix</span>
            <span><i className="map-dot estimated" /> Estimated</span>
            <span><i className="map-dot stale" /> Last known</span>
          </div>
          <div className="map-overlay-buttons" role="group" aria-label="Map layers">
            <button className="map-overlay-toggle" type="button" aria-pressed={coverage.enabled} disabled={!ready}
              onClick={coverage.onToggle}><Layers size={15} aria-hidden="true" /> Track overlap</button>
            <button className="map-overlay-toggle" type="button" aria-pressed={wind.enabled} disabled={!ready}
              onClick={() => {
                if (dailyWind && !dailyWind.field) setWindResult(undefined);
                wind.onToggle();
              }}><Wind size={15} aria-hidden="true" /> Wind</button>
          </div>
          {coverage.enabled && <div className="map-overlay-key" role="status">
            {grid ? <>
              <strong>Birds per {grid.cellDegrees}° cell</strong>
              <span>Full archive · {grid.birdCount} birds</span>
              <div className="coverage-bands">
                {COVERAGE_BANDS.map(band => <span key={band.minimum}>
                  <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
                </span>)}
              </div>
            </> : coverage.data === 'failed' ? 'Track overlap couldn’t load.' : 'Loading track overlap…'}
          </div>}
          {wind.enabled && <div className="map-overlay-key" aria-label="Wind legend">
            {windField ? <>
              <strong>Daily winds · {windField.pressureHpa} hPa</strong>
              <span><time dateTime={windField.day}>{windField.day}</time> UTC · {windField.gridDegrees}° grid</span>
              <span>Arrows point downwind</span>
              <div className="coverage-bands" aria-label="Wind speed in metres per second">
                {WIND_BANDS.map(band => <span key={band.minimum}>
                  <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
                </span>)} <span>m/s</span>
              </div>
            </> : dailyWind ? <span role="status">Wind data couldn’t load.</span> : <span>Loading winds…</span>}
          </div>}
        </div>
        <button className="map-fit icon-button" type="button" title="Fit all routes" aria-label="Fit all routes" disabled={!ready}
          onClick={() => { if (mapRef.current) fitRoutes(mapRef.current, archive); }}><LocateFixed size={17} /></button>
        <div className="map-projection" role="group" aria-label="Map projection">
          <button type="button" aria-pressed={projection === 'mercator'} disabled={!ready}
            onClick={() => onProjectionChange('mercator')}><MapIcon size={15} aria-hidden="true" /> Map</button>
          <button type="button" aria-pressed={projection === 'globe'} disabled={!ready}
            onClick={() => onProjectionChange('globe')}><Globe2 size={15} aria-hidden="true" /> Globe</button>
        </div>
      </>}
    </div>
  );
}
