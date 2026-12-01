import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import { ChevronsRight, Gauge, Globe2, Layers, LocateFixed, Map as MapIcon, Mountain, Navigation, Route, SunMoon, Wind } from 'lucide-react';
import { LngLat, LngLatBounds, Map, Marker, NavigationControl, ScaleControl, type ExpressionSpecification, type FilterSpecification, type GeoJSONSource, type LineLayerSpecification, type MapLibreEvent, type MapMouseEvent, type StyleSpecification } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { altitudeReferenceLabel, loadWind, type AltitudeReference, type Archive, type MapRegion, type Observation, type Position, type TrackCoverage, type WindField, type WindSample } from './archive';
import { AltitudeFixInspector } from './AltitudeFixInspector';
import type { PositionFocus } from './comparisonLinks';
import { latitudeLabel, type CrossingReference } from './crossingSamples';
import { GROUND_SPEED_BANDS, type GroundSpeedReading } from './groundSpeed';
import type { LegCamera } from './mapScale';
import { UTC_DAY_MS } from './replay';
import { chunkRoute, clipRouteToLeg, routeInWindow, routeProgress, routeProgressAt, type RouteWindow } from './routeProgress';
import { isSunlit, nightPolygons, sunPosition, type SunPosition } from './sunlight';
import { formatWind, formatWindVector, WIND_BANDS, windArrows, windGrid } from './wind';
import 'maplibre-gl/dist/maplibre-gl.css';

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };
const CORRIDOR_BOUNDS: [[number, number], [number, number]] = [[-31, 19], [34, 64]];
const BASEMAPS = { mercator: '/corridor.geojson', globe: '/world.geojson' };
const FLAT_MIN_ZOOM = 2.7;
const REPLAY_POSITION_ZOOM = 15;
const REPLAY_FIX_ZOOM = 9;
const WIND_DETAIL_ZOOM = 3;
const speedNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const MOVEMENT_COLOUR = '#deb0ff';
const GUIDE_COLOURS = { start: '#9edcff', finish: '#e0beff' };
const ROUTE_LAYOUT = { 'line-cap': 'round', 'line-join': 'round' } satisfies LineLayerSpecification['layout'];
const PROGRESS_PAINT = { 'line-color': ['get', 'colour'], 'line-width': 3.5 } satisfies LineLayerSpecification['paint'];
const NO_TRACK: FilterSpecification = ['==', ['get', 'birdId'], ''];
const WIND_LAYER = {
  type: 'line',
  source: 'wind',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: {
    'line-color': ['step', ['get', 'speed'], WIND_BANDS[0].colour,
      ...WIND_BANDS.slice(1).flatMap(band => [band.minimum, band.colour])],
    'line-width': 1.5,
    'line-opacity': 0.9,
  },
} satisfies Pick<LineLayerSpecification, 'type' | 'source' | 'layout' | 'paint'>;
const COVERAGE_BANDS = [
  { minimum: 1, label: '1–2', colour: '#646184' },
  { minimum: 3, label: '3–5', colour: '#8b70a8' },
  { minimum: 6, label: '6–9', colour: '#b896cf' },
  { minimum: 10, label: '10+', colour: '#efcfff' },
];
const ALTITUDE_BANDS = [
  { minimum: -Infinity, label: '<500', colour: '#75caff' },
  { minimum: 500, label: '500–<1,000', colour: '#81e3b7' },
  { minimum: 1_000, label: '1,000–<1,500', colour: '#f6da74' },
  { minimum: 1_500, label: '1,500+', colour: '#ff9f80' },
];
const ALTITUDE_COLOUR = ['step', ['get', 'altitudeM'], ALTITUDE_BANDS[0].colour,
  ...ALTITUDE_BANDS.slice(1).flatMap(band => [band.minimum, band.colour])] as ExpressionSpecification;
type MapLabel = [string, number, number, boolean?];
const WESTERN_LABELS: MapLabel[] = [
  ['FRANCE', 2.1, 46.45], ['GERMANY', 10.65, 50.6], ['SPAIN', -3.7, 40.2],
  ['PORTUGAL', -8.4, 39.4], ['ITALY', 12.6, 43.8], ['MOROCCO', -6.1, 32.9],
  ['ALGERIA', 3.2, 33.3], ['Atlantic Ocean', -14, 41.5, true], ['Mediterranean Sea', 5.8, 37.7, true],
];
const WEST_AFRICA_LABELS: MapLabel[] = [
  ...WESTERN_LABELS, ['MAURITANIA', -10, 21], ['SENEGAL', -14.5, 13.6], ['MALI', -3.5, 16],
  ['GUINEA', -10.85, 10.5], ['Gulf of Guinea', 1.7, 3.9, true],
];
const EASTERN_LABELS: MapLabel[] = [
  ['GERMANY', 10.65, 50.6], ['TÜRKİYE', 34, 39.1], ['EGYPT', 29.6, 26.5],
  ['SUDAN', 29.2, 16.5], ['ETHIOPIA', 39, 8.5], ['KENYA', 37.9, 0.5],
  ['TANZANIA', 35, -6], ['SOUTH AFRICA', 24.2, -29.4], ['Indian Ocean', 48, -13, true],
];
const BALTIC_LABELS: MapLabel[] = [
  ['LITHUANIA', 25, 55.5], ['POLAND', 19.2, 52], ['GERMANY', 10.8, 51.1],
  ['DENMARK', 9.6, 56.1], ['FRANCE', 2.1, 46.45], ['SPAIN', -3.7, 40.2],
  ['Baltic Sea', 19.4, 57.6, true], ['North Sea', 3, 55.6, true], ['Bay of Biscay', -6.1, 45.2, true],
];

const MAP_LABELS: Record<MapRegion, MapLabel[]> = {
  'western-flyway': WESTERN_LABELS,
  'eastern-flyway': EASTERN_LABELS,
  'kosovo-flyway': [['KOSOVO', 20.86, 42.61], ...EASTERN_LABELS],
  'west-africa': WEST_AFRICA_LABELS,
  'west-central-africa': [...WEST_AFRICA_LABELS, ['NIGER', 8.5, 17], ['CHAD', 18.5, 15],
    ['NIGERIA', 8.1, 9.4], ['CAMEROON', 12.7, 5.4]],
  'baltic-flyway': BALTIC_LABELS,
};

export function lineFeatures(lines: number[][][]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: lines.map(coordinates => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })),
  };
}

const CORRIDOR_GRID = lineFeatures([
  ...[-20, -15, -10, -5, 0, 5, 10, 15, 20].map(longitude => [[longitude, 20], [longitude, 65]]),
  ...[25, 30, 35, 40, 45, 50, 55, 60].map(latitude => [[-30, latitude], [30, latitude]]),
]);
const WORLD_GRID = lineFeatures([
  ...Array.from({ length: 12 }, (_, index) => [[index * 30 - 180, -85], [index * 30 - 180, 85]]),
  ...[-60, -30, 0, 30, 60].map(latitude => Array.from({ length: 3 }, (_, index) => [index * 180 - 180, latitude])),
]);

function basemapSources(regional: boolean): StyleSpecification['sources'] {
  return {
    geography: { type: 'geojson', data: regional ? BASEMAPS.mercator : BASEMAPS.globe,
      attribution: 'Made with <a href="https://www.naturalearthdata.com/">Natural Earth</a>' },
    grid: { type: 'geojson', data: regional ? CORRIDOR_GRID : WORLD_GRID },
  };
}

const STYLE: StyleSpecification = {
  version: 8,
  projection: { type: 'mercator' },
  sky: { 'sky-color': '#101d25', 'horizon-color': '#101d25', 'atmosphere-blend': 0.3 },
  sources: basemapSources(true),
  layers: [
    { id: 'ocean', type: 'background', paint: { 'background-color': '#182d35' } },
    { id: 'land', type: 'fill', source: 'geography', paint: { 'fill-color': '#293f3e', 'fill-antialias': true } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#9ebbb0', 'line-width': 1, 'line-opacity': 0.12, 'line-dasharray': [2, 5] } },
    { id: 'boundaries', type: 'line', source: 'geography', paint: { 'line-color': '#65867c', 'line-width': 0.75, 'line-opacity': 0.64 } },
  ],
};

export function migrationMapStyle(regional: boolean): StyleSpecification {
  return { ...STYLE, sources: basemapSources(regional) };
}

export function addShadedRelief(map: Map) {
  map.addSource('shaded-relief', {
    type: 'raster', tiles: ['/relief/{z}/{x}/{y}.webp'], tileSize: 512, maxzoom: 3,
  });
  map.addLayer({
    id: 'shaded-relief', type: 'raster', source: 'shaded-relief', paint: { 'raster-fade-duration': 0 },
  }, 'grid');
}

type MapRoute = { id: string; colour: string; chunks: Observation[][] };
type MapArchive = Pick<Archive, 'tracks' | 'bounds'>;
type DirectionLayer = { id: string; spacing: number; birdId?: string };
const SOLO_DIRECTION_LAYERS: DirectionLayer[] = [{ id: 'route-direction', spacing: 64 }];
const SHARED_DIRECTION_LAYERS: DirectionLayer[] = [
  { id: 'route-direction-left', spacing: 48, birdId: 'left' },
  { id: 'route-direction-right', spacing: 61, birdId: 'right' },
];

function routes(tracks: MapRoute[]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: tracks.flatMap(track => track.chunks.map(chunk => ({
      type: 'Feature',
      properties: { birdId: track.id, colour: track.colour, end: chunk[chunk.length - 1].time },
      geometry: { type: 'LineString', coordinates: chunk.map(point => [point.longitude, point.latitude]) },
    }))),
  };
}

function addRouteDirection(map: Map, tracks: MapRoute[], layers: DirectionLayer[]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 30;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.lineJoin = context.lineCap = 'round';
  context.beginPath();
  context.moveTo(9, 6);
  context.lineTo(21, 15);
  context.lineTo(9, 24);
  for (const track of tracks) {
    context.clearRect(0, 0, 30, 30);
    context.strokeStyle = '#14242a';
    context.lineWidth = 8;
    context.stroke();
    context.strokeStyle = track.colour;
    context.lineWidth = 4;
    context.stroke();
    map.addImage(`route-arrow-${track.id}`, context.getImageData(0, 0, 30, 30), { pixelRatio: 2 });
  }
  for (const { id, spacing, birdId } of layers) {
    map.addLayer({
      id, type: 'symbol', source: 'routes',
      filter: birdId === undefined ? NO_TRACK : ['==', ['get', 'birdId'], birdId],
      layout: {
        'icon-image': ['image', ['concat', 'route-arrow-', ['get', 'birdId']]],
        'symbol-placement': 'line',
        'symbol-spacing': spacing,
        'icon-rotation-alignment': 'map',
        'icon-keep-upright': false,
        'icon-offset': [0, birdId === 'left' ? -8 : birdId === 'right' ? 8 : 0],
        'icon-padding': birdId === undefined ? 6 : 1,
        visibility: 'none',
      },
    });
  }
}

function fixes(archive: MapArchive, positions: Record<string, Position>, selected?: string): FeatureCollection<Point> {
  const features: FeatureCollection<Point>['features'] = [];
  for (const track of archive.tracks) {
    const position = positions[track.id];
    if (!position || position.phase === 'waiting') continue;
    features.push({
      type: 'Feature',
      properties: {
        birdId: track.id, colour: track.colour, selected: selected === undefined || track.id === selected,
        outline: position.phase !== 'recorded', stale: position.phase === 'gap' || position.phase === 'ended',
      },
      geometry: { type: 'Point', coordinates: position.coordinates },
    });
  }
  return { type: 'FeatureCollection', features };
}

const WIND_POSITION_UNAVAILABLE: Partial<Record<Position['phase'], string>> = {
  waiting: 'Before the first GPS fix',
  gap: 'Position unknown during a GPS gap',
  ended: 'The GPS track has ended',
};

function missingWindLabel(phase: Position['phase'], replay?: ReplayWindReading) {
  if (replay && !replay.available) return 'No archived winds for this track group';
  if (replay && replay.frame === undefined) return 'Waiting for a Java replay frame';
  return WIND_POSITION_UNAVAILABLE[phase] ?? (replay ? 'No daily wind at this position' : 'Outside the daily wind grid');
}

function gridCoordinates(longitude: number, latitude: number) {
  return `${Math.abs(latitude)}° ${latitude < 0 ? 'S' : 'N'}, ${Math.abs(longitude)}° ${longitude < 0 ? 'W' : 'E'}`;
}

type AltitudeFix = Feature<Point, { birdId: string; colour: string; altitudeM: number; time: number }>;
type AltitudeLeg = Feature<LineString, { birdId: string; altitudeM: number; end: number }>;
type AltitudeTrack = { id: string; name: string; colour: string; fixes: AltitudeFix[] };
type AltitudeInspection = { track: AltitudeTrack; index: number };

function recordedAltitudes(tracks: MapArchive['tracks'], selected?: string) {
  const legs: AltitudeLeg[] = [];
  const readings: AltitudeTrack[] = tracks.filter(track => selected === undefined || track.id === selected).map(track => {
    const fixes: AltitudeFix[] = [];
    for (const { longitude, latitude, altitudeM, time } of track.points) {
      if (typeof altitudeM !== 'number' || !Number.isFinite(altitudeM)) continue;
      fixes.push({
        type: 'Feature', properties: { birdId: track.id, colour: track.colour, altitudeM, time },
        geometry: { type: 'Point', coordinates: [longitude, latitude] },
      });
    }
    for (const segment of track.segments) {
      for (let index = 1; index < segment.length; index++) {
        const from = segment[index - 1];
        const to = segment[index];
        if (from.altitudeM === undefined || to.altitudeM === undefined
          || !Number.isFinite(from.altitudeM) || !Number.isFinite(to.altitudeM)) continue;
        legs.push({
          type: 'Feature',
          properties: { birdId: track.id, altitudeM: (from.altitudeM + to.altitudeM) / 2, end: to.time },
          geometry: { type: 'LineString', coordinates: [[from.longitude, from.latitude], [to.longitude, to.latitude]] },
        });
      }
    }
    return { id: track.id, name: track.name, colour: track.colour, fixes };
  });
  const data: FeatureCollection<Point, AltitudeFix['properties']> = {
    type: 'FeatureCollection', features: readings.flatMap(track => track.fixes),
  };
  const routes: FeatureCollection<LineString, AltitudeLeg['properties']> = { type: 'FeatureCollection', features: legs };
  return { data, routes, readings };
}

function nearestAltitudeFix(map: Map, point: MapMouseEvent['point'], readings: AltitudeTrack[]) {
  const globe = map.getProjection()?.type === 'globe';
  let bestDistance = 12 ** 2;
  let nearest: AltitudeInspection | undefined;
  for (const track of readings) {
    for (const [index, fix] of track.fixes.entries()) {
      const [longitude, latitude] = fix.geometry.coordinates;
      const coordinate = new LngLat(longitude, latitude);
      const projected = map.project(coordinate);
      const distance = (projected.x - point.x) ** 2 + (projected.y - point.y) ** 2;
      // A round trip keeps fixes on the far side of the globe out of the hit test.
      if (distance > bestDistance || (globe && map.unproject(projected).distanceTo(coordinate) > 100)) continue;
      bestDistance = distance;
      nearest = { track, index };
    }
  }
  return nearest;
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

function fitRoutes(map: Map, archive: MapArchive, overlays?: HTMLDivElement | null) {
  const { west, south, east, north } = archive.bounds;
  const { clientWidth, clientHeight } = map.getContainer();
  const padding = overlays && clientWidth < 560
    ? { top: Math.min(overlays.offsetHeight + 24, clientHeight - 160), bottom: 96, left: 46, right: 46 }
    : 46;
  map.fitBounds([[west, south], [east, north]], { padding, duration: 0, maxZoom: 6 });
}

export type MapProjection = keyof typeof BASEMAPS;
export type CoverageOverlay = {
  enabled: boolean;
  data: TrackCoverage | 'failed' | undefined;
  onToggle: () => void;
};
export type ReplayWindReading = { available: boolean; day: string; frame?: WindSample | null };
export type WindOverlay = {
  available: boolean; enabled: boolean; day: string; onToggle?: () => void;
  replayReadings?: Readonly<Record<string, ReplayWindReading>>;
};
export type MovementOverlay = { enabled: boolean; onToggle?: () => void } &
  ({ day: number; daysByBird?: never } | { day?: never; daysByBird: Record<string, number> });
export type GroundSpeedOverlay = {
  enabled: boolean;
  tracks: Readonly<Record<string, GroundSpeedReading | undefined>>;
  onToggle?: () => void;
};
export type RouteDirectionOverlay = { enabled: boolean; onToggle?: () => void };
export type DaylightOverlay = {
  enabled: boolean;
  time: number;
  onToggle?: () => void;
  readings?: Readonly<Record<string, { name: string; time: number }>>;
};
export type AltitudeOverlay = {
  enabled: boolean;
  references: Readonly<Record<string, AltitudeReference | undefined>>;
  seekByBird?: Readonly<Record<string, ((time: number) => void) | undefined>>;
  onToggle?: () => void;
};

type ReplayConnector = readonly [[number, number], [number, number]];
export type PositionView = { focus?: PositionFocus; onChange: (focus?: PositionFocus) => void };
type FollowView = { enabled: boolean; onChange: (enabled: boolean) => void };

const replayMinute = (time: number) => Math.floor(time / 60_000) * 60_000;
const dateAndMinute = (stamp: string) => stamp.slice(0, 16).replace('T', ' ');

function lightAtPosition(sun: SunPosition, position: Position | undefined) {
  if (position?.phase !== 'recorded' && position?.phase !== 'estimated') return;
  return isSunlit(sun, position.coordinates) ? 'Daylight' : 'Night';
}

function DaylightKey({ stamp, sun, selected, readings, positions }: {
  stamp: string; sun: SunPosition; selected?: string;
  readings: DaylightOverlay['readings']; positions: Record<string, Position>;
}) {
  const light = selected === undefined ? undefined : lightAtPosition(sun, positions[selected]);
  return <div className="daylight-key" role="group" aria-label={readings ? 'Daylight at replay times' : 'Daylight at replay time'}>
    {!readings && <strong>{light ? `${light} at replay position` : 'Position unavailable'}</strong>}
    <span>Night shaded · <time dateTime={stamp}>{readings ? dateAndMinute(stamp) : stamp.slice(11, 16)} UTC</time></span>
    {readings && <dl className="daylight-readings">
      {Object.entries(readings).map(([id, { name, time }]) => {
        const minute = replayMinute(time);
        const positionLight = lightAtPosition(sunPosition(minute), positions[id]);
        const text = new Date(minute).toISOString();
        return <div key={id}><dt>{name}</dt><dd>
          <strong>{positionLight ?? 'Position unavailable'}</strong><time dateTime={text}>{dateAndMinute(text)} UTC</time>
        </dd></div>;
      })}
    </dl>}
  </div>;
}

function positionPadding(map: Map, overlays: HTMLDivElement | null) {
  const { clientHeight } = map.getContainer();
  const top = Math.max(0, Math.min(Math.max(54, (overlays?.offsetHeight ?? 0) + 24), clientHeight - 108));
  return { top, bottom: 46, left: 46, right: 46 };
}

function readMapScale(map: Map): ReturnType<LegCamera['readScale']> {
  const { clientWidth, clientHeight } = map.getContainer();
  const span = Math.min(32, clientWidth / 2);
  if (span <= 0 || clientHeight <= 0) return;
  const x = clientWidth / 2;
  const y = clientHeight / 2;
  const left = map.unproject([x - span / 2, y]);
  const right = map.unproject([x + span / 2, y]);
  const metresPerPixel = left.distanceTo(right) / span;
  if (!Number.isFinite(metresPerPixel) || metresPerPixel <= 0) return;
  return { metresPerPixel, zoom: map.getZoom() };
}

function fitPositions(map: Map, positions: ReplayConnector, overlays: HTMLDivElement | null, maxZoom = REPLAY_POSITION_ZOOM) {
  const [[x1, y1], [x2, y2]] = positions;
  const west = Math.min(x1, x2);
  const east = Math.max(x1, x2);
  const crossesAntimeridian = east - west > 180;
  const bounds = new LngLatBounds([crossesAntimeridian ? east : west, Math.min(y1, y2)],
    [crossesAntimeridian ? west : east, Math.max(y1, y2)]);
  map.fitBounds(bounds, { padding: positionPadding(map, overlays), duration: 0, maxZoom });
}

function pairInView(map: Map, positions: ReplayConnector, overlays: HTMLDivElement | null, projection: MapProjection) {
  const { clientWidth, clientHeight } = map.getContainer();
  const { top, bottom, left, right } = positionPadding(map, overlays);
  const tolerance = 16;
  return positions.every(coordinate => {
    const point = map.project(coordinate);
    if (point.x < left - tolerance || point.x > clientWidth - right + tolerance ||
        point.y < top - tolerance || point.y > clientHeight - bottom + tolerance) return false;
    // Round-tripping also checks that a point on the globe is on the visible side.
    return projection !== 'globe' || map.unproject(point).distanceTo(LngLat.convert(coordinate)) < 100;
  });
}

type Props = {
  archive: MapArchive;
  positions: Record<string, Position>;
  selected?: string;
  onSelect?: (id: string) => void;
  projection: MapProjection;
  onProjectionChange: (projection: MapProjection) => void;
  coverage?: CoverageOverlay;
  wind?: WindOverlay;
  movement?: MovementOverlay;
  groundSpeed?: GroundSpeedOverlay;
  direction?: RouteDirectionOverlay;
  altitude?: AltitudeOverlay;
  daylight?: DaylightOverlay;
  connector?: ReplayConnector;
  focusFix?: [number, number];
  latitudeGuides?: CrossingReference;
  leg?: { bounds: Record<string, RouteWindow>; times: Record<string, number | undefined> };
  onLegCamera?: (camera: LegCamera | undefined) => void;
  positionView?: PositionView;
  followView?: FollowView;
  label: string;
  region: MapRegion | readonly MapRegion[];
  fallback: ReactNode;
};

export function MigrationMap({ archive, positions, selected, onSelect, projection, onProjectionChange,
  coverage, wind, movement, groundSpeed, direction, altitude, daylight, connector, focusFix, latitudeGuides, leg, onLegCamera,
  positionView, followView, label, region, fallback }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const overlayControls = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const positionFit = useRef<{ map: Map; projection: MapProjection; mode: PositionFocus; pair: ReplayConnector }>(null);
  const canFocusPositions = positionView !== undefined;
  const positionFocus = positionView?.focus;
  const changePositionFocus = positionView?.onChange;
  const [readyMap, setReadyMap] = useState<Map | null>(null);
  const ready = readyMap !== null;
  const [unavailable, setUnavailable] = useState(false);
  const [windResult, setWindResult] = useState<{ day: string; field?: WindField }>();
  const [inspected, setInspected] = useState<AltitudeInspection>();
  const shared = selected === undefined;
  const startLatitude = latitudeGuides?.from;
  const finishLatitude = latitudeGuides?.to;
  const directionLayers = shared ? SHARED_DIRECTION_LAYERS : SOLO_DIRECTION_LAYERS;
  const selectedPosition = selected === undefined ? undefined : positions[selected];
  const usablePosition = selectedPosition?.phase === 'recorded' || selectedPosition?.phase === 'estimated' ? selectedPosition : undefined;
  const [longitude, latitude] = usablePosition?.coordinates ?? [];
  const following = followView?.enabled ?? false;
  const changeFollow = followView?.onChange;
  const tracks = useMemo(() => archive.tracks.map(({ id, colour, segments }) => ({ id, colour, chunks: chunkRoute(segments) })), [archive]);
  const legBounds = leg?.bounds;
  const legTimes = leg?.times;
  const legTracks = useMemo(() => legBounds && archive.tracks.map(({ id, colour, segments }) => ({
    id, colour, chunks: chunkRoute(clipRouteToLeg(segments, legBounds[id])),
  })), [archive.tracks, legBounds]);
  const legExtent = useMemo(() => {
    if (!legTracks) return undefined;
    const bounds = new LngLatBounds();
    for (const track of legTracks) {
      for (const chunk of track.chunks) {
        for (const point of chunk) bounds.extend([point.longitude, point.latitude]);
      }
    }
    return bounds.isEmpty() ? undefined : bounds;
  }, [legTracks]);
  const legCamera = useMemo<LegCamera | undefined>(() => {
    if (!readyMap || !legExtent || unavailable) return;
    return {
      projection,
      fit(maxZoom = 8) {
        if (readyMap !== mapRef.current) return;
        readyMap.fitBounds(legExtent, { padding: positionPadding(readyMap, overlayControls.current),
          duration: 0, bearing: 0, pitch: 0, maxZoom: Math.min(8, maxZoom) });
        changePositionFocus?.();
      },
      readScale: () => readyMap === mapRef.current ? readMapScale(readyMap) : undefined,
    };
  }, [changePositionFocus, legExtent, projection, readyMap, unavailable]);
  const hasMovement = movement !== undefined;
  const hasGroundSpeed = groundSpeed !== undefined;
  const hasDaylight = daylight !== undefined;
  const daylightTime = daylight?.enabled ? replayMinute(daylight.time) : undefined;
  const daylightStamp = daylightTime === undefined ? undefined : new Date(daylightTime).toISOString();
  const sunlight = useMemo(() => daylightTime === undefined ? undefined : sunPosition(daylightTime), [daylightTime]);
  const night = useMemo(() => sunlight ? nightPolygons(sunlight) : EMPTY, [sunlight]);
  const showDirection = direction?.enabled ?? false;
  const showAltitude = altitude?.enabled ?? false;
  const altitudeLayer = useMemo(() => showAltitude ? recordedAltitudes(archive.tracks, selected) : undefined,
    [archive.tracks, selected, showAltitude]);
  const inspection = inspected && altitudeLayer?.readings.includes(inspected.track) ? inspected : undefined;
  const activeAltitudeFix = inspection?.track.fixes[inspection.index].properties;
  const seekAltitude = inspection && altitude?.seekByBird?.[inspection.track.id];
  const movementDay = movement?.enabled ? movement.day : undefined;
  const movementDays = movement?.enabled ? movement.daysByBird : undefined;
  const movementRoute = useMemo(() => {
    if (movementDay === undefined && movementDays === undefined) return undefined;
    const segments = archive.tracks.flatMap(track => {
      if (selected !== undefined && track.id !== selected) return [];
      const day = movementDays?.[track.id] ?? movementDay;
      return day === undefined ? [] : routeInWindow(track.segments, day, day + UTC_DAY_MS);
    });
    const lines = segments.map(segment => segment.map<[number, number]>(point => [point.longitude, point.latitude]));
    const bounds = new LngLatBounds();
    for (const line of lines) {
      for (const point of line) bounds.extend(point);
    }
    return { bounds, data: lineFeatures(lines), count: lines.reduce((count, line) => count + line.length - 1, 0) };
  }, [archive, movementDay, movementDays, selected]);
  const progress = useMemo(() => (legTracks ?? tracks).filter(track => selected === undefined || track.id === selected).map(track => {
    const position = positions[track.id];
    const lastFix = position?.phase === 'waiting' ? undefined : position?.lastFix;
    const line = legTracks ? routeProgressAt(track.chunks, legTimes?.[track.id]) : routeProgress(track.chunks, lastFix?.time,
      position?.phase === 'estimated' ? position.coordinates : undefined);
    return { id: track.id, colour: track.colour, lastFixTime: lastFix?.time, ...line };
  }), [legTimes, legTracks, positions, selected, tracks]);
  const regional = !shared
    && archive.bounds.west >= CORRIDOR_BOUNDS[0][0] && archive.bounds.south >= CORRIDOR_BOUNDS[0][1]
    && archive.bounds.east <= CORRIDOR_BOUNDS[1][0] && archive.bounds.north <= CORRIDOR_BOUNDS[1][1];

  useEffect(() => {
    setReadyMap(null);
    setUnavailable(false);
    const { west, south, east, north } = archive.bounds;
    let map: Map;
    try {
      map = new Map({
        container: container.current!, style: migrationMapStyle(regional),
        center: [(west + east) / 2, (south + north) / 2], zoom: regional ? 3.5 : 1.5,
        minZoom: regional ? FLAT_MIN_ZOOM : 0, maxZoom: canFocusPositions ? REPLAY_POSITION_ZOOM : 8,
        maxBounds: regional ? CORRIDOR_BOUNDS : undefined,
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
      if (mapRef.current !== map) return;
      addShadedRelief(map);
      if (hasDaylight) {
        map.addSource('replay-night', { type: 'geojson', data: EMPTY, tolerance: 0.125 });
        map.addLayer({
          id: 'replay-night', type: 'fill', source: 'replay-night',
          paint: { 'fill-color': '#061222', 'fill-opacity': 0.6, 'fill-antialias': false },
        }, 'grid');
      }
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
        ...WIND_LAYER, id: 'wind-overview', maxzoom: WIND_DETAIL_ZOOM,
        filter: ['==', ['get', 'overview'], true],
      });
      map.addLayer({
        ...WIND_LAYER, id: 'wind-arrows', minzoom: WIND_DETAIL_ZOOM,
        filter: ['==', ['get', 'overview'], false],
      });
      map.addSource('routes', { type: 'geojson', data: EMPTY });
      map.addSource('active-route', { type: 'geojson', data: EMPTY });
      map.addSource('leg-context-routes', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'leg-context-routes', type: 'line', source: 'leg-context-routes', layout: ROUTE_LAYOUT,
        paint: { 'line-color': ['get', 'colour'], 'line-width': 1.1, 'line-opacity': 0.24 },
      });
      map.addSource('latitude-guides', { type: 'geojson', data: EMPTY, tolerance: 0 });
      map.addLayer({
        id: 'latitude-guides', type: 'line', source: 'latitude-guides',
        paint: { 'line-color': ['match', ['get', 'boundary'], 'finish', GUIDE_COLOURS.finish, GUIDE_COLOURS.start],
          'line-width': 1.8, 'line-dasharray': [3, 2] },
      });
      if (shared) {
        map.addSource('replay-connector', { type: 'geojson', data: EMPTY });
        map.addLayer({
          id: 'replay-connector', type: 'line', source: 'replay-connector',
          layout: ROUTE_LAYOUT, paint: { 'line-color': '#d1e5ed', 'line-width': 1.5, 'line-dasharray': [1, 3], 'line-opacity': 0.85 },
        });
      }
      map.addLayer({
        id: 'route-lines', type: 'line', source: 'routes',
        layout: ROUTE_LAYOUT,
        paint: { 'line-color': ['get', 'colour'], 'line-width': 1.55, 'line-opacity': 0.48 },
      });
      map.addLayer({
        id: 'selected-route-casing', type: 'line', source: 'routes', filter: NO_TRACK, layout: ROUTE_LAYOUT,
        paint: { 'line-color': '#14242a', 'line-width': 6, 'line-opacity': 0.85 },
      });
      map.addLayer({
        id: 'selected-route', type: 'line', source: 'routes', filter: NO_TRACK, layout: ROUTE_LAYOUT,
        paint: { 'line-color': ['get', 'colour'], 'line-width': 1.8, 'line-dasharray': [1.3, 2.2], 'line-opacity': 0.8 },
      });
      map.addLayer({
        id: 'finished-route', type: 'line', source: 'routes', filter: NO_TRACK, layout: ROUTE_LAYOUT, paint: PROGRESS_PAINT,
      });
      map.addLayer({
        id: 'active-route', type: 'line', source: 'active-route', layout: ROUTE_LAYOUT, paint: PROGRESS_PAINT,
      });
      if (hasMovement) {
        map.addSource('daily-movement', { type: 'geojson', data: EMPTY });
        map.addLayer({
          id: 'daily-movement-casing', type: 'line', source: 'daily-movement', layout: ROUTE_LAYOUT,
          paint: { 'line-color': '#14242a', 'line-width': 8 },
        });
        map.addLayer({
          id: 'daily-movement', type: 'line', source: 'daily-movement', layout: ROUTE_LAYOUT,
          paint: { 'line-color': MOVEMENT_COLOUR, 'line-width': 4.5 },
        });
      }
      if (hasGroundSpeed) {
        map.addSource('ground-speed', { type: 'geojson', data: EMPTY });
        map.addLayer({
          id: 'ground-speed', type: 'line', source: 'ground-speed', layout: ROUTE_LAYOUT,
          paint: {
            'line-width': 4.5,
            'line-offset': shared ? ['match', ['get', 'birdId'], 'left', -3, 'right', 3, 0] : 0,
            'line-color': ['step', ['get', 'kmPerHour'], GROUND_SPEED_BANDS[0].colour,
              ...GROUND_SPEED_BANDS.slice(1).flatMap(band => [band.minimum, band.colour])] as ExpressionSpecification,
          },
        });
      }
      map.addSource('altitude-route', { type: 'geojson', data: EMPTY });
      const altitudePaint = {
        'line-color': ALTITUDE_COLOUR, 'line-width': 3.5,
        'line-offset': shared ? ['match', ['get', 'birdId'], 'left', -3, 'right', 3, 0] : 0,
      } satisfies LineLayerSpecification['paint'];
      map.addLayer({
        id: 'altitude-route-later', type: 'line', source: 'altitude-route', layout: ROUTE_LAYOUT,
        paint: { ...altitudePaint, 'line-opacity': 0.72, 'line-dasharray': [1.2, 1.7] },
      });
      map.addLayer({
        id: 'altitude-route-complete', type: 'line', source: 'altitude-route', layout: ROUTE_LAYOUT, filter: NO_TRACK,
        paint: altitudePaint,
      });
      map.addSource('altitude-fixes', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'altitude-fixes', type: 'circle', source: 'altitude-fixes',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 2, 8, 4],
          'circle-color': ALTITUDE_COLOUR,
          'circle-stroke-width': 0.7,
          'circle-stroke-color': shared ? ['get', 'colour'] : '#193138',
        },
      });
      map.addLayer({
        id: 'inspected-altitude-fix', type: 'circle', source: 'altitude-fixes', filter: NO_TRACK,
        paint: { 'circle-radius': 9, 'circle-opacity': 0, 'circle-stroke-color': '#f7fff6', 'circle-stroke-width': 2 },
      });
      addRouteDirection(map, tracks, directionLayers);
      map.addSource('wind-sample-sites', { type: 'geojson', data: EMPTY });
      map.addLayer({
        id: 'wind-sample-sites', type: 'circle', source: 'wind-sample-sites',
        layout: { 'circle-sort-key': ['-', ['get', 'radius']] },
        paint: {
          'circle-radius': ['get', 'radius'], 'circle-opacity': 0,
          'circle-stroke-color': ['get', 'colour'], 'circle-stroke-width': 1.8,
        },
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
      if (onSelect) {
        map.on('click', 'fix-markers', event => {
          const id = event.features?.[0]?.properties?.birdId;
          if (typeof id === 'string') onSelect(id);
        });
        map.on('mouseenter', 'fix-markers', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'fix-markers', () => { map.getCanvas().style.cursor = ''; });
      }
      const regions = typeof region === 'string' ? [region] : region;
      const placedLabels = new Set<string>();
      for (const [label, longitude, latitude, water] of regions.flatMap(value => MAP_LABELS[value])) {
        if (placedLabels.has(label)) continue;
        placedLabels.add(label);
        const element = document.createElement('span');
        element.className = water ? 'map-label map-label-water' : 'map-label';
        element.textContent = label;
        element.setAttribute('aria-hidden', 'true');
        const marker = new Marker({ element }).setLngLat([longitude, latitude]).addTo(map);
        marker.getElement().removeAttribute('tabindex');
      }
      fitRoutes(map, archive, shared ? overlayControls.current : undefined);
      setReadyMap(map);
    });
    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, [archive, canFocusPositions, directionLayers, hasDaylight, hasGroundSpeed, hasMovement, onSelect, region, regional, shared, tracks]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current || !hasDaylight) return;
    readyMap.getSource<GeoJSONSource>('replay-night')?.setData(night);
  }, [hasDaylight, night, readyMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || map !== readyMap || map.getProjection()?.type === projection) return;

    if (regional) {
      map.getSource<GeoJSONSource>('geography')?.setData(BASEMAPS[projection]);
      map.getSource<GeoJSONSource>('grid')?.setData(projection === 'globe' ? WORLD_GRID : CORRIDOR_GRID);
    }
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
      map.setMinZoom(regional ? FLAT_MIN_ZOOM : 0);
      map.setMaxBounds(regional ? CORRIDOR_BOUNDS : null);
      fitRoutes(map, archive, shared ? overlayControls.current : undefined);
    }
  }, [archive, projection, readyMap, regional, shared]);

  useEffect(() => {
    if (!onLegCamera || !legCamera) return;
    onLegCamera(legCamera);
    return () => onLegCamera(undefined);
  }, [legCamera, onLegCamera]);

  useEffect(() => {
    if (!positionFocus || (positionFocus === 'follow' && !connector)) {
      positionFit.current = null;
      return;
    }
    const map = readyMap;
    const pair = connector;
    const mode = positionFocus;
    if (!map || map !== mapRef.current || !pair || unavailable) return;

    const framePair = (resized: boolean) => {
      const previous = positionFit.current;
      if (previous?.map === map && previous.projection === projection && previous.mode === mode) {
        if (mode === 'positions' || map.isMoving()) return;
        const samePair = pair.every(([x, y], i) => previous.pair[i][0] === x && previous.pair[i][1] === y);
        if ((!resized && samePair) || pairInView(map, pair, overlayControls.current, projection)) return;
      }
      fitPositions(map, pair, overlayControls.current);
      positionFit.current = { map, projection, mode, pair };
    };

    framePair(false);
    if (mode !== 'follow') return;
    const reframeOnResize = () => framePair(true);
    map.on('resize', reframeOnResize);
    return () => { map.off('resize', reframeOnResize); };
  }, [connector, positionFocus, projection, readyMap, unavailable]);

  useEffect(() => {
    if (!focusFix || !readyMap || readyMap !== mapRef.current || unavailable) return;
    fitPositions(readyMap, [focusFix, focusFix], overlayControls.current, REPLAY_FIX_ZOOM);
  }, [focusFix, projection, readyMap, unavailable]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current) return;
    readyMap.getSource<GeoJSONSource>('routes')?.setData(routes(legTracks ?? tracks));
    readyMap.getSource<GeoJSONSource>('leg-context-routes')?.setData(legTracks ? routes(tracks) : EMPTY);
  }, [legTracks, readyMap, tracks]);

  useEffect(() => {
    if (positionFocus !== 'follow' || !readyMap || readyMap !== mapRef.current || !changePositionFocus || unavailable) return;
    const releaseForGesture = (event: MapLibreEvent<unknown>) => {
      if (event.originalEvent) changePositionFocus();
    };
    readyMap.on('movestart', releaseForGesture);
    return () => { readyMap.off('movestart', releaseForGesture); };
  }, [changePositionFocus, positionFocus, readyMap, unavailable]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || map !== readyMap) return;
    const match: FilterSpecification | null = selected === undefined ? null : ['==', ['get', 'birdId'], selected];
    map.setFilter('route-lines', selected === undefined ? NO_TRACK : ['!=', ['get', 'birdId'], selected]);
    map.setFilter('selected-route-casing', match);
    map.setFilter('selected-route', match);
  }, [readyMap, selected]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current) return;
    for (const { id } of directionLayers) {
      if (!readyMap.getLayer(id)) continue;
      if (selected !== undefined) readyMap.setFilter(id, ['==', ['get', 'birdId'], selected]);
      readyMap.setLayoutProperty(id, 'visibility', showDirection ? 'visible' : 'none');
    }
  }, [directionLayers, readyMap, selected, showDirection]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current) return;
    readyMap.getSource<GeoJSONSource>('altitude-route')?.setData(altitudeLayer?.routes ?? EMPTY);
    readyMap.getSource<GeoJSONSource>('altitude-fixes')?.setData(altitudeLayer?.data ?? EMPTY);
  }, [altitudeLayer, readyMap]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current || !altitudeLayer?.routes.features.length) return;
    const reached = progress.flatMap<ExpressionSpecification>(({ id, lastFixTime }) =>
      lastFixTime === undefined ? [] : [['all', ['==', ['get', 'birdId'], id], ['<=', ['get', 'end'], lastFixTime]]]);
    const completed: ExpressionSpecification = reached.length > 1 ? ['any', ...reached] : reached[0] ?? ['==', ['get', 'birdId'], ''];
    readyMap.setFilter('altitude-route-complete', completed);
    readyMap.setFilter('altitude-route-later', ['!', completed]);
  }, [altitudeLayer, progress, readyMap]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current || !altitudeLayer?.data.features.length || unavailable) return;
    const inspect = (event: MapMouseEvent) => {
      const hit = nearestAltitudeFix(readyMap, event.point, altitudeLayer.readings);
      if (hit) setInspected(hit);
    };
    readyMap.on('click', inspect);
    return () => { readyMap.off('click', inspect); };
  }, [altitudeLayer, readyMap, unavailable]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current) return;
    readyMap.setFilter('inspected-altitude-fix', activeAltitudeFix
      ? ['all', ['==', ['get', 'birdId'], activeAltitudeFix.birdId], ['==', ['get', 'time'], activeAltitudeFix.time]]
      : NO_TRACK);
  }, [activeAltitudeFix, readyMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || map !== readyMap) return;
    const completed = progress.flatMap<ExpressionSpecification>(({ id, finishedThrough }) =>
      finishedThrough === undefined ? [] : [['all', ['==', ['get', 'birdId'], id], ['<=', ['get', 'end'], finishedThrough]]]);
    map.setFilter('finished-route', completed.length > 1 ? ['any', ...completed] : completed[0] ?? NO_TRACK);
    const activeRoutes: FeatureCollection<LineString> = {
      type: 'FeatureCollection',
      features: progress.flatMap(({ colour, active }) => active.length < 2 ? [] : [{
        type: 'Feature', properties: { colour }, geometry: { type: 'LineString', coordinates: active },
      }]),
    };
    map.getSource<GeoJSONSource>('active-route')?.setData(activeRoutes.features.length === 1 ? activeRoutes.features[0] : activeRoutes);
  }, [progress, readyMap]);

  const trailColour = selected === undefined ? undefined : progress[0]?.colour;

  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('fixes');
    if (readyMap === mapRef.current && source) source.setData(fixes(archive, positions, selected));
  }, [archive, positions, readyMap, selected]);

  useEffect(() => {
    if (!following || !changeFollow || !readyMap || readyMap !== mapRef.current || unavailable) return;
    let stopped = false;
    function releaseCamera() {
      stopped = true;
      changeFollow?.(false);
    }
    function releaseForKeyboardPan(event: MapLibreEvent<unknown>) {
      if (event.originalEvent instanceof KeyboardEvent && event.originalEvent.key.startsWith('Arrow')) releaseCamera();
    }
    function centerOnBird() {
      if (stopped || !readyMap || longitude === undefined || latitude === undefined || readyMap.isMoving()) return;
      const center = readyMap.getCenter();
      if (Math.abs(center.lng - longitude) < 1e-7 && Math.abs(center.lat - latitude) < 1e-7) return;
      readyMap.jumpTo({ center: [longitude, latitude] });
    }
    function centerAfterGesture(event: MapLibreEvent<unknown>) {
      if (event.originalEvent) centerOnBird();
    }
    readyMap.on('dragstart', releaseCamera);
    readyMap.on('movestart', releaseForKeyboardPan);
    readyMap.on('moveend', centerAfterGesture);
    centerOnBird();
    return () => {
      readyMap.off('dragstart', releaseCamera);
      readyMap.off('movestart', releaseForKeyboardPan);
      readyMap.off('moveend', centerAfterGesture);
    };
  }, [changeFollow, following, latitude, longitude, projection, readyMap, unavailable]);

  useEffect(() => {
    if (readyMap !== mapRef.current) return;
    readyMap?.getSource<GeoJSONSource>('replay-connector')?.setData(connector ? lineFeatures([[...connector]]) : EMPTY);
  }, [connector, readyMap]);

  useEffect(() => {
    if (readyMap !== mapRef.current) return;
    const source = readyMap?.getSource<GeoJSONSource>('latitude-guides');
    if (!source) return;
    const features = [startLatitude, finishLatitude].flatMap((latitude, index): Feature<LineString>[] => latitude === undefined ? [] : [{
      type: 'Feature', properties: { boundary: index === 0 ? 'start' : 'finish' },
      geometry: { type: 'LineString', coordinates: Array.from({ length: 73 }, (_, point) => [point * 5 - 180, latitude]) },
    }]);
    source.setData({ type: 'FeatureCollection', features });
  }, [readyMap, startLatitude, finishLatitude]);

  const grid = coverage?.enabled && coverage.data !== 'failed' ? coverage.data : undefined;
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('track-coverage');
    if (ready && source) source.setData(grid ? coveragePolygons(grid) : EMPTY);
  }, [grid, ready]);

  const windDay = wind?.enabled && ready && !unavailable ? wind.day : undefined;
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
  const sampleWind = useMemo(() => windField ? windGrid(windField) : undefined, [windField]);
  const replayReadings = wind?.enabled && !unavailable ? wind.replayReadings : undefined;
  const windPositions = sampleWind || replayReadings ? positions : undefined;
  const windReadings = useMemo(() => {
    if (!windPositions) return [];
    return archive.tracks.filter(track => selected === undefined || track.id === selected).map(track => {
      const position = windPositions[track.id];
      const phase = position?.phase ?? 'waiting';
      const replay = replayReadings?.[track.id];
      const sample = replay?.frame;
      const usablePosition = position?.phase === 'recorded' || position?.phase === 'estimated' ? position : undefined;
      const vector = replay ? sample?.vector : usablePosition && sampleWind?.(usablePosition.coordinates);
      const reading = sample ? formatWind(sample.speedMs, sample.towardDegrees) : vector && formatWindVector(vector);
      return { id: track.id, name: track.name, colour: track.colour, phase, vector, reading, replay };
    });
  }, [archive.tracks, replayReadings, sampleWind, selected, windPositions]);
  const replayWindPressure = windReadings.find(({ replay }) => replay?.frame)?.replay?.frame?.pressureHpa;

  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('wind');
    if (ready && source) source.setData(windField ? windArrows(windField) : EMPTY);
  }, [ready, windField]);

  useEffect(() => {
    if (!readyMap || readyMap !== mapRef.current) return;
    const source = readyMap.getSource<GeoJSONSource>('wind-sample-sites');
    const first = windReadings[0]?.vector;
    const features = windReadings.flatMap<Feature<Point>>(({ vector, colour }, index) => vector ? [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [vector.longitude, vector.latitude] },
      properties: { colour, radius: index === 1 && first && vector.longitude === first.longitude && vector.latitude === first.latitude ? 13 : 9 },
    }] : []);
    source?.setData({ type: 'FeatureCollection', features });
  }, [readyMap, windReadings]);

  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('daily-movement');
    if (ready && source) source.setData(movementRoute?.data ?? EMPTY);
  }, [movementRoute, ready]);

  const speedTracks = groundSpeed?.enabled ? groundSpeed.tracks : undefined;
  const speedData = useMemo(() => {
    if (!speedTracks) return EMPTY;
    if (!shared) return Object.values(speedTracks)[0]?.route?.data ?? EMPTY;
    const features = Object.entries(speedTracks).flatMap(([birdId, reading]) => reading?.route?.data.features.map(feature => ({
      ...feature, properties: { ...feature.properties, birdId },
    })) ?? []);
    return { type: 'FeatureCollection' as const, features };
  }, [shared, speedTracks]);
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>('ground-speed');
    if (readyMap === mapRef.current && source) source.setData(speedData);
  }, [readyMap, speedData]);

  function fitMovementRoute() {
    const map = mapRef.current;
    if (!map || !movementRoute?.count) return;
    const { clientWidth, clientHeight } = map.getContainer();
    const top = clientWidth < 560
      ? Math.min((overlayControls.current?.offsetHeight ?? 0) + 24, clientHeight - 110)
      : 112;
    map.fitBounds(movementRoute.bounds, { padding: { top, bottom: 52, left: 46, right: 46 }, duration: 0, maxZoom: 7 });
    changePositionFocus?.();
    changeFollow?.(false);
  }

  function browseAltitude(track: AltitudeTrack) {
    const position = positions[track.id];
    const time = position && position.phase !== 'waiting' ? position.lastFix.time : track.fixes[0].properties.time;
    let index = track.fixes.length - 1;
    while (index > 0 && track.fixes[index].properties.time > time) index--;
    setInspected({ track, index });
  }

  return (<>
    <div className="map-frame" data-projection={projection}>
      <div className="map-canvas" ref={container} role="region"
        aria-label={label}
        aria-hidden={unavailable || undefined} />
      {unavailable && fallback}
      {!unavailable && <>
        <div className="map-overlays" ref={overlayControls}>
          <div className="map-legend" role="group" aria-label="Map legend" style={{ '--trail-colour': trailColour } as CSSProperties}>
            {shared && <div className="map-legend-row map-bird-key">
              {archive.tracks.map(track => <span key={track.id} style={{ '--trail-colour': track.colour } as CSSProperties}>
                <i className="map-dot observed" aria-hidden="true" /> {track.name}
              </span>)}
            </div>}
            <div className="map-legend-row">
              <span><i className="map-dot observed" /> GPS fix</span>
              <span><i className="map-dot estimated" /> Estimated</span>
              <span><i className="map-dot stale" /> Last known</span>
            </div>
            {(legTracks || !speedData.features.length) && <div className="map-legend-row map-route-key">
              <span><i className="map-trail" /> {legTracks ? 'Covered in leg' : 'To replay time'}</span>
              <span><i className="map-trail later" /> {legTracks ? 'Later in leg' : 'Later in archive'}</span>
              {legTracks && <span><i className="map-trail subdued" /> Full routes</span>}
            </div>}
            {startLatitude !== undefined && <div className="map-legend-row latitude-guide-key">
              <span style={{ '--trail-colour': GUIDE_COLOURS.start } as CSSProperties}>
                <i className="map-trail later" aria-hidden="true" />
                {finishLatitude === undefined ? `${latitudeLabel(startLatitude)} crossing` : `Start ${latitudeLabel(startLatitude)}`}
              </span>
              {finishLatitude !== undefined && <span style={{ '--trail-colour': GUIDE_COLOURS.finish } as CSSProperties}>
                <i className="map-trail later" aria-hidden="true" /> Finish {latitudeLabel(finishLatitude)}
              </span>}
            </div>}
          </div>
          {(positionView || legExtent) && <div className="map-overlay-buttons">
            {legExtent && <button className="map-overlay-toggle" type="button" disabled={!legCamera}
              onClick={() => legCamera?.fit()}><Route size={15} aria-hidden="true" /> Fit leg</button>}
            {positionView && <>
              <button className="map-overlay-toggle" type="button" disabled={!ready || !connector}
                onClick={() => {
                  if (!readyMap || readyMap !== mapRef.current || !connector) return;
                  fitPositions(readyMap, connector, overlayControls.current);
                  positionFit.current = { map: readyMap, projection, mode: 'positions', pair: connector };
                  positionView.onChange('positions');
                }}><LocateFixed size={15} aria-hidden="true" /> Fit both positions</button>
              <button className="map-overlay-toggle" type="button" aria-pressed={positionFocus === 'follow'} disabled={!ready}
                onClick={() => positionView.onChange(positionFocus === 'follow' ? undefined : 'follow')}>
                <Navigation size={15} aria-hidden="true" /> Follow both birds</button>
            </>}
          </div>}
          {followView && <button className="map-overlay-toggle" type="button" aria-pressed={following} disabled={!ready}
            onClick={() => changeFollow?.(!following)}><Navigation size={15} aria-hidden="true" /> Follow bird</button>}
          {coverage?.enabled && <div className="map-overlay-key" role="status">
            {grid ? <>
              <strong>Birds per {grid.cellDegrees}° cell</strong>
              <span>Season archive · {grid.birdCount} birds</span>
              <div className="coverage-bands">
                {COVERAGE_BANDS.map(band => <span key={band.minimum}>
                  <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
                </span>)}
              </div>
            </> : coverage.data === 'failed' ? 'Track overlap couldn’t load.' : 'Loading track overlap…'}
          </div>}
          {movementRoute && <div className="map-overlay-key" role="group" aria-label="Daily movement legend">
            {movementRoute.count > 0 ? <>
              <span className="map-movement-key" style={{ '--trail-colour': MOVEMENT_COLOUR } as CSSProperties}>
                <i className="map-trail" aria-hidden="true" />
                {movementRoute.count} recorded {movementRoute.count === 1 ? 'segment' : 'segments'}
              </span>
              <button className="map-overlay-toggle" type="button" disabled={!ready} onClick={fitMovementRoute}>
                <LocateFixed size={15} aria-hidden="true" /> {shared ? 'Fit highlighted routes' : 'Fit highlighted route'}
              </button>
            </> : <span>{shared ? 'No recorded movement segments on either date.' : 'No recorded movement segments on this date.'}</span>}
          </div>}
        </div>
        <button className="map-fit icon-button" type="button" title="Fit all routes" aria-label="Fit all routes" disabled={!ready}
          onClick={() => {
            if (!mapRef.current) return;
            fitRoutes(mapRef.current, archive, shared ? overlayControls.current : undefined);
            changePositionFocus?.();
            changeFollow?.(false);
          }}><LocateFixed size={17} /></button>
        <div className="map-projection" role="group" aria-label="Map projection">
          <button type="button" aria-pressed={projection === 'mercator'} disabled={!ready}
            onClick={() => onProjectionChange('mercator')}><MapIcon size={15} aria-hidden="true" /> Map</button>
          <button type="button" aria-pressed={projection === 'globe'} disabled={!ready}
            onClick={() => onProjectionChange('globe')}><Globe2 size={15} aria-hidden="true" /> Globe</button>
        </div>
      </>}
    </div>
    {!unavailable && (coverage || (wind?.available && wind.onToggle) || movement?.onToggle || groundSpeed?.onToggle || direction?.onToggle
      || altitude?.onToggle || daylight?.onToggle) && <div className="map-layer-controls" role="group" aria-label="Map layers">
      {coverage && <button className="atlas-action" type="button" aria-pressed={coverage.enabled} disabled={!ready}
        onClick={coverage.onToggle}><Layers size={15} aria-hidden="true" /> Track overlap</button>}
      {wind?.available && wind.onToggle && <button className="atlas-action" type="button" aria-pressed={wind.enabled} disabled={!ready}
        onClick={() => {
          if (dailyWind && !dailyWind.field) setWindResult(undefined);
          wind.onToggle?.();
        }}><Wind size={15} aria-hidden="true" /> Wind</button>}
      {movement?.onToggle && <button className="atlas-action" type="button" aria-pressed={movement.enabled} disabled={!ready}
        onClick={movement.onToggle}><Route size={15} aria-hidden="true" /> Daily movement</button>}
      {groundSpeed?.onToggle && <button className="atlas-action" type="button" aria-pressed={groundSpeed.enabled} disabled={!ready}
        onClick={groundSpeed.onToggle}><Gauge size={15} aria-hidden="true" /> Ground speed</button>}
      {direction?.onToggle && <button className="atlas-action" type="button" aria-pressed={showDirection} disabled={!ready}
        onClick={direction.onToggle}><ChevronsRight size={15} aria-hidden="true" /> Route direction</button>}
      {altitude?.onToggle && <button className="atlas-action" type="button" aria-pressed={showAltitude} disabled={!ready}
        onClick={altitude.onToggle}><Mountain size={15} aria-hidden="true" /> GPS altitude</button>}
      {daylight?.onToggle && <button className="atlas-action" type="button" aria-pressed={daylight.enabled} disabled={!ready}
        onClick={daylight.onToggle}><SunMoon size={15} aria-hidden="true" /> Day and night</button>}
    </div>}
    {!unavailable && daylightStamp && sunlight && <DaylightKey stamp={daylightStamp} sun={sunlight} selected={selected}
      readings={daylight?.readings} positions={positions} />}
    {!unavailable && altitudeLayer && <div className="altitude-key" role="group" aria-label="GPS altitude legend">
      {altitudeLayer.data.features.length > 0 && <div className="altitude-key-scale">
        <strong>Recorded GPS altitude · m</strong>
        <div className="coverage-bands">
          {ALTITUDE_BANDS.map(band => <span key={band.label}>
            <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
          </span>)}
        </div>
      </div>}
      {altitudeLayer.readings.map(track => <div key={track.id} className="altitude-reference">
        <strong><i aria-hidden="true" style={{ background: track.colour }} />{track.name}</strong>
        <span>{track.fixes.length > 0 ? altitudeReferenceLabel(altitude?.references[track.id]) : 'No GPS altitude readings'}</span>
        {track.fixes.length > 0 && <button type="button" className="atlas-action" aria-label={`Browse ${track.name} altitude fixes`}
          onClick={() => browseAltitude(track)}>Browse fixes</button>}
      </div>)}
      {altitudeLayer.routes.features.length > 0 && <span className="altitude-fix-hint">
        Line colour uses the mean of neighbouring GPS readings. Dashes mark later segments.
      </span>}
      {altitudeLayer.data.features.length > 0 && !inspection && <span className="altitude-fix-hint">Select a point on the map to inspect its GPS reading.</span>}
      {inspection && activeAltitudeFix && <AltitudeFixInspector bird={inspection.track.name}
        time={activeAltitudeFix.time} altitudeM={activeAltitudeFix.altitudeM}
        reference={altitudeReferenceLabel(altitude?.references[inspection.track.id])}
        earlier={inspection.index > 0 ? () => setInspected({ ...inspection, index: inspection.index - 1 }) : undefined}
        later={inspection.index + 1 < inspection.track.fixes.length ? () => setInspected({ ...inspection, index: inspection.index + 1 }) : undefined}
        onSeek={seekAltitude ? () => seekAltitude(activeAltitudeFix.time) : undefined}
        onClose={() => setInspected(undefined)} />}
    </div>}
    {!unavailable && showDirection && <div className="direction-key" role="group" aria-label="Route direction legend">
      <ChevronsRight size={15} aria-hidden="true" />
      {tracks.some(track => (selected === undefined || track.id === selected) && track.chunks.length > 0)
        ? 'Arrows follow the order of GPS fixes.' : 'No connected GPS fixes on this route.'}
    </div>}
    {!unavailable && wind?.enabled && <div className="wind-key" role="group" aria-label="Wind legend">
      {windField ? <>
        <strong>Daily winds · {windField.pressureHpa} hPa</strong>
        <span><time dateTime={windField.day}>{windField.day}</time> UTC · {windField.gridDegrees}° grid</span>
        <span>Arrows point downwind</span>
        <div className="coverage-bands" role="group" aria-label="Wind speed in metres per second">
          {WIND_BANDS.map(band => <span key={band.minimum}>
            <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
          </span>)} <span>m/s</span>
        </div>
      </> : dailyWind ? <>
        <span role="status">Wind data couldn’t load. <time dateTime={dailyWind.day}>{dailyWind.day}</time> UTC</span>
        <button className="atlas-action" type="button" onClick={() => setWindResult(undefined)}>Try again</button>
      </> : <span role="status">Loading winds…</span>}
      {windReadings.length > 0 && <div className="wind-position-readings" role="group" aria-label="Wind near replay positions">
        <div className="wind-position-heading"><strong>Wind near replay positions</strong>
          <span>{replayReadings ? 'Java samples for each replay date' : 'Rings mark the sampled grid points'}
            {replayWindPressure && ` · ${replayWindPressure} hPa`}</span></div>
        <dl>
          {windReadings.map(({ id, name, colour, phase, vector, reading, replay }) => <div className="wind-position-reading" key={id}>
            <dt><i aria-hidden="true" style={{ borderColor: colour }} />{name}</dt>
            <dd>
              {vector ? <>
                <strong>{reading}</strong>
                <span>{gridCoordinates(vector.longitude, vector.latitude)} · {phase === 'estimated' ? 'Estimated position' : 'GPS fix'}</span>
              </> : <span>{missingWindLabel(phase, replay)}</span>}
              {replay && <span><time dateTime={replay.day}>{replay.day}</time> UTC</span>}
            </dd>
          </div>)}
        </dl>
      </div>}
    </div>}
    {speedTracks && <div className="ground-speed-key" role="group" aria-label="Ground speed legend">
      <strong>Average between fixes · km/h</strong>
      {speedData.features.length > 0 && <div className="coverage-bands">
        {GROUND_SPEED_BANDS.map(band => <span key={band.minimum}>
          <i aria-hidden="true" style={{ background: band.colour }} />{band.label}
        </span>)}
      </div>}
      {archive.tracks.filter(track => Object.hasOwn(speedTracks, track.id)).map(track => {
        const reading = speedTracks[track.id];
        const position = positions[track.id];
        const interval = position?.phase === 'recorded' || position?.phase === 'estimated'
          ? reading?.route?.byStart.get(position.lastFix.time)?.kmPerHour : undefined;
        return <div className="ground-speed-reading" key={track.id} role={shared ? 'group' : undefined}
          aria-label={shared ? `${track.name} ground speed` : undefined}>
          {shared && <strong><i style={{ background: track.colour }} aria-hidden="true" />{track.name}</strong>}
          {reading?.retry ? <>
            <span role="status">Ground speed couldn’t load.</span>
            <button className="atlas-action" type="button" onClick={reading.retry}>Try again</button>
          </> : reading?.route ? <span>{interval === undefined ? 'Speed unavailable at this replay time'
            : `Current interval ${speedNumbers.format(interval)} km/h`}</span> : <span role="status">Loading ground speed…</span>}
        </div>;
      })}
    </div>}
  </>);
}
