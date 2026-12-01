import type { FeatureCollection, LineString } from 'geojson';
import type { BirdTrack, GroundSpeedSegment } from './archive';

export const GROUND_SPEED_BANDS = [
  { minimum: 0, label: 'Under 10', colour: '#b6cad4' },
  { minimum: 10, label: '10–<30', colour: '#6adebe' },
  { minimum: 30, label: '30–<60', colour: '#ffd47a' },
  { minimum: 60, label: '60+', colour: '#f59081' },
];

export function groundSpeedRoute(track: BirdTrack, segments: GroundSpeedSegment[]) {
  const byStart = new Map(segments.map(segment => [segment.from, segment]));
  const features: FeatureCollection<LineString>['features'] = [];
  for (const route of track.segments) {
    for (let i = 1; i < route.length; i++) {
      const from = route[i - 1];
      const to = route[i];
      const reading = byStart.get(from.time);
      if (!reading || reading.to !== to.time) continue;
      features.push({
        type: 'Feature', properties: { kmPerHour: reading.kmPerHour },
        geometry: { type: 'LineString', coordinates: [[from.longitude, from.latitude], [to.longitude, to.latitude]] },
      });
    }
  }
  return { byStart, data: { type: 'FeatureCollection' as const, features } };
}
