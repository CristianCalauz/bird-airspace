import type { FeatureCollection, Polygon } from 'geojson';

const DEG = Math.PI / 180;
const DAY_MS = 86_400_000;
const MAP_LATITUDE = 85.0511287798066;

export type SunPosition = { longitude: number; declination: number };

const wrapLongitude = (value: number) => (value + 540) % 360 - 180;

export function sunPosition(time: number): SunPosition {
  const year = new Date(time).getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const yearLength = Date.UTC(year + 1, 0, 1) - start;
  // NOAA's fractional year is centred on noon UTC of each day.
  const angle = 2 * Math.PI * (time - start - DAY_MS / 2) / yearLength;
  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(angle) - 0.032077 * Math.sin(angle)
    - 0.014615 * Math.cos(2 * angle) - 0.040849 * Math.sin(2 * angle));
  const declination = 0.006918 - 0.399912 * Math.cos(angle) + 0.070257 * Math.sin(angle)
    - 0.006758 * Math.cos(2 * angle) + 0.000907 * Math.sin(2 * angle)
    - 0.002697 * Math.cos(3 * angle) + 0.00148 * Math.sin(3 * angle);
  const utcMinutes = (time - Math.floor(time / DAY_MS) * DAY_MS) / 60_000;
  return { longitude: wrapLongitude(180 - (utcMinutes + equationOfTime) / 4), declination };
}

export function isSunlit(sun: SunPosition, [longitude, latitude]: readonly [number, number]): boolean {
  const radians = latitude * DEG;
  const zenithCosine = Math.sin(radians) * Math.sin(sun.declination)
    + Math.cos(radians) * Math.cos(sun.declination) * Math.cos((longitude - sun.longitude) * DEG);
  return zenithCosine >= 0;
}

export function nightPolygons(sun: SunPosition): FeatureCollection<Polygon> {
  const tanDeclination = Math.tan(sun.declination);
  const equinox = Math.abs(tanDeclination) < 1e-10;
  const nightEdge = sun.declination < 0 && !equinox ? MAP_LATITUDE : -MAP_LATITUDE;
  const split = new Set([-180, -90, 0, 90, 180]);
  // Split where the terminator leaves the displayed latitudes, including at the equinox.
  const clippedCosine = equinox ? 0 : Math.tan(MAP_LATITUDE * DEG) * tanDeclination;
  if (Math.abs(clippedCosine) <= 1) {
    for (const cosine of [clippedCosine, -clippedCosine]) {
      const offset = Math.acos(cosine) / DEG;
      split.add(wrapLongitude(sun.longitude - offset));
      split.add(wrapLongitude(sun.longitude + offset));
    }
  }
  const longitudes = [...split].sort((a, b) => a - b);
  const features: FeatureCollection<Polygon>['features'] = [];
  for (let index = 1; index < longitudes.length; index++) {
    const west = longitudes[index - 1];
    const east = longitudes[index];
    const centre = (west + east) / 2;
    const latitudeAt = (longitude: number) => {
      const cosine = Math.cos(((equinox ? centre : longitude) - sun.longitude) * DEG);
      const latitude = equinox ? (cosine < 0 ? MAP_LATITUDE : -MAP_LATITUDE) : Math.atan(-cosine / tanDeclination) / DEG;
      return Math.max(-MAP_LATITUDE, Math.min(MAP_LATITUDE, latitude));
    };
    if (latitudeAt(centre) === nightEdge) continue;
    const steps = Math.max(2, Math.ceil(east - west));
    const ring = [[west, nightEdge], [east, nightEdge]];
    for (let step = steps; step >= 0; step--) {
      const longitude = west + (east - west) * step / steps;
      ring.push([longitude, latitudeAt(longitude)]);
    }
    ring.push(ring[0]);
    if (nightEdge > 0) ring.reverse();
    features.push({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } });
  }
  return { type: 'FeatureCollection', features };
}
