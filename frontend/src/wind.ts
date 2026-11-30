import type { FeatureCollection, MultiLineString } from 'geojson';
import type { WindField } from './archive';

export const WIND_BANDS = [
  { minimum: 0, label: '<5', colour: '#7ec8e7' },
  { minimum: 5, label: '5–<10', colour: '#ccecff' },
  { minimum: 10, label: '10+', colour: '#ffcf8d' },
];

export function windArrows(field: WindField): FeatureCollection<MultiLineString, { speed: number }> {
  const features: FeatureCollection<MultiLineString, { speed: number }>['features'] = [];
  const length = field.gridDegrees * 0.37;
  for (const { longitude, latitude, eastward, northward } of field.vectors) {
    const speed = Math.hypot(eastward, northward);
    if (speed < 0.25) continue;

    const east = eastward / speed;
    const north = northward / speed;
    // A degree of longitude covers less distance at higher latitudes.
    const longitudeScale = Math.cos(latitude * Math.PI / 180);
    const point = (along: number, across: number) => [
      longitude + length * (along * east - across * north) / longitudeScale,
      latitude + length * (along * north + across * east),
    ];
    const tip = point(0.5, 0);
    features.push({
      type: 'Feature',
      properties: { speed },
      geometry: {
        type: 'MultiLineString',
        coordinates: [[point(-0.5, 0), tip], [point(0.13, -0.22), tip, point(0.13, 0.22)]],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}
