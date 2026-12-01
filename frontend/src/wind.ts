import type { FeatureCollection, MultiLineString } from 'geojson';
import type { WindField } from './archive';

export const WIND_BANDS = [
  { minimum: 0, label: '<5', colour: '#7ec8e7' },
  { minimum: 5, label: '5–<10', colour: '#ccecff' },
  { minimum: 10, label: '10+', colour: '#ffcf8d' },
];

const speedFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const CALM_THRESHOLD_MS = 0.25;

export function formatWind(speedMs: number, towardDegrees: number | null): string {
  if (towardDegrees === null) return 'Calm wind · under 0.25 m/s';
  const direction = compass[Math.round(towardDegrees / 45) % compass.length];
  return `${speedFormat.format(speedMs)} m/s toward ${direction}`;
}

type WindVector = WindField['vectors'][number];

export function windGrid({ vectors, gridDegrees }: WindField) {
  const grid = new Map(vectors.map(vector => [`${vector.longitude},${vector.latitude}`, vector]));
  const round = (coordinate: number) => Math.round(coordinate / gridDegrees) * gridDegrees;
  return ([longitude, latitude]: [number, number]) => grid.get(`${round(longitude)},${round(latitude)}`);
}

export function formatWindVector({ eastward, northward }: WindVector): string {
  const speed = Math.hypot(eastward, northward);
  const toward = speed < CALM_THRESHOLD_MS ? null : (Math.atan2(eastward, northward) * 180 / Math.PI + 360) % 360;
  return formatWind(speed, toward);
}

type WindArrow = { speed: number; overview: boolean };

export function windArrows(field: WindField): FeatureCollection<MultiLineString, WindArrow> {
  const features: FeatureCollection<MultiLineString, WindArrow>['features'] = [];
  const overviewSpacing = field.gridDegrees * 2;
  for (const { longitude, latitude, eastward, northward } of field.vectors) {
    const speed = Math.hypot(eastward, northward);
    if (speed < CALM_THRESHOLD_MS) continue;

    const east = eastward / speed;
    const north = northward / speed;
    // A degree of longitude covers less distance at higher latitudes.
    const longitudeScale = Math.cos(latitude * Math.PI / 180);
    for (const overview of [false, true]) {
      if (overview && (longitude % overviewSpacing !== 0 || latitude % overviewSpacing !== 0)) continue;
      const length = field.gridDegrees * (overview ? 0.7 : 0.37);
      const point = (along: number, across: number) => [
        longitude + length * (along * east - across * north) / longitudeScale,
        latitude + length * (along * north + across * east),
      ];
      const tip = point(0.5, 0);
      features.push({
        type: 'Feature',
        properties: { speed, overview },
        geometry: {
          type: 'MultiLineString',
          coordinates: [[point(-0.5, 0), tip], [point(0.13, -0.22), tip, point(0.13, 0.22)]],
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}
