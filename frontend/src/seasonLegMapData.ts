import type { FeatureCollection, LineString, Point } from 'geojson';
import { LngLatBounds, type ExpressionSpecification, type Map, type MapMouseEvent } from 'maplibre-gl';
import type { Observation, SeasonLegRoute } from './archive';
import { lineFeatures } from './MigrationMap';
import type { SeasonMapGap } from './SeasonLegGapInspector';

export const SEASON_CROSSING_POINTS: ExpressionSpecification = ['!=', ['get', 'kind'], 'gap'];
export const SEASON_GAP_COLOUR = '#f8d789';

type PointKind = 'start' | 'finish' | 'gap';

const coordinates = ({ longitude, latitude }: Observation): [number, number] => [longitude, latitude];

export function seasonLegMapData(routes: SeasonLegRoute[]) {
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

export function fitSeasonLegRoutes(map: Map, bounds: LngLatBounds, maxZoom = 10) {
  map.fitBounds(bounds, { padding: { top: 98, bottom: 43, left: 32, right: 42 }, maxZoom, duration: 0 });
}

export function fitSeasonLegGap(map: Map, { before, after }: SeasonMapGap) {
  fitSeasonLegRoutes(map, new LngLatBounds(coordinates(before), coordinates(after)), 12);
  map.getContainer().scrollIntoView({ block: 'nearest' });
}

export function seasonLegGapAtPoint(map: Map, point: MapMouseEvent['point'], layer: string, gaps: SeasonMapGap[]) {
  const { x, y } = point;
  const hits = map.queryRenderedFeatures([[x - 6, y - 6], [x + 6, y + 6]], { layers: [layer] });
  const closest = hits.flatMap(feature => {
    if (feature.geometry.type !== 'Point') return [];
    const [longitude, latitude] = feature.geometry.coordinates;
    const pixel = map.project([longitude, latitude]);
    return [{ track: String(feature.properties.track), time: Number(feature.properties.time), distance: point.dist(pixel) }];
  }).sort((first, second) => first.distance - second.distance)[0];
  if (closest) return gaps.find(gap => gap.track === closest.track
    && (gap.before.time === closest.time || gap.after.time === closest.time));
}

export function addSeasonLegGuides(map: Map, from: number, to: number) {
  map.addSource('season-leg-latitudes', { type: 'geojson', data: lineFeatures([from, to].map(latitude =>
    [[-180, latitude], [0, latitude], [180, latitude]])) });
  map.addLayer({ id: 'season-leg-latitudes', source: 'season-leg-latitudes', type: 'line',
    paint: { 'line-color': '#9edcff', 'line-width': 1.2, 'line-opacity': 0.6, 'line-dasharray': [3, 3] } });
}
