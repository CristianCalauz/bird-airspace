import { readFileSync, writeFileSync } from 'node:fs';

const [, , source, output, extent] = process.argv;
if (!source || !output || (extent && extent !== '--world')) {
  throw new Error('Usage: node data/prepare-map.mjs countries.geojson output.geojson [--world]');
}

const corridor = { west: -32, south: 17, east: 35, north: 66 };
const data = JSON.parse(readFileSync(source, 'utf8'));
const features = [];

for (const { properties, geometry } of data.features) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const visible = extent === '--world' ? polygons : polygons.filter(([outerRing]) => {
    const longitudes = outerRing.map(([longitude]) => longitude);
    const latitudes = outerRing.map(([, latitude]) => latitude);
    return Math.max(...longitudes) >= corridor.west && Math.min(...longitudes) <= corridor.east
      && Math.max(...latitudes) >= corridor.south && Math.min(...latitudes) <= corridor.north;
  });
  if (visible.length > 0) {
    features.push({
      type: 'Feature',
      properties: { name: properties.NAME },
      geometry: {
        type: 'MultiPolygon',
        coordinates: visible.map(polygon => polygon.map(ring => ring.map(point =>
          point.map(coordinate => Number(coordinate.toFixed(4)))))),
      },
    });
  }
}

writeFileSync(output, JSON.stringify({ type: 'FeatureCollection', features }) + '\n');
