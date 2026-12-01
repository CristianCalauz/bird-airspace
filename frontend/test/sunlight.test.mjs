import assert from 'node:assert/strict';
import test from 'node:test';
import { isSunlit, nightPolygons, sunPosition } from '../src/sunlight.ts';

const degrees = Math.PI / 180;

test('the Sun moves west with the replay clock and changes declination over the year', () => {
  const previous = sunPosition(Date.parse('2016-03-20T12:00:00Z'));
  const later = sunPosition(Date.parse('2016-03-20T18:00:00Z'));
  assert.ok(Math.abs(previous.longitude - later.longitude - 90) < 0.5);
  assert.ok(Math.abs(previous.declination) < 2 * degrees);
  assert.ok(sunPosition(Date.parse('2016-06-21T12:00:00Z')).declination > 23 * degrees);
  assert.ok(sunPosition(Date.parse('2008-12-21T12:00:00Z')).declination < -23 * degrees);
});

function contains(ring, [longitude, latitude]) {
  let inside = false;
  for (let index = 1; index < ring.length; index++) {
    const [startX, startY] = ring[index - 1];
    const [endX, endY] = ring[index];
    if ((startY > latitude) === (endY > latitude)) continue;
    const crossing = startX + (endX - startX) * (latitude - startY) / (endY - startY);
    if (longitude < crossing) inside = !inside;
  }
  return inside;
}

test('the night side stays contiguous across the date line and the equinox', () => {
  for (const sun of [{ longitude: 1, declination: 0 }, { longitude: 178, declination: 0 }, { longitude: -179, declination: 0.000001 },
    { longitude: 179, declination: 23.4 * degrees }, { longitude: -178, declination: -23.4 * degrees }]) {
    const rings = nightPolygons(sun).features.map(feature => feature.geometry.coordinates[0]);
    assert.ok(rings.length > 0);
    for (const ring of rings) {
      assert.deepEqual(ring[0], ring.at(-1));
      assert.ok(ring.every(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) < 86));
    }

    for (const longitude of [-179.75, -156.5, -115.5, -72.5, -36.5, 0.5, 36.5, 72.5, 115.5, 156.5, 179.75]) {
      for (const latitude of [-84, -57, -24, 0, 24, 57, 84]) {
        const point = [longitude, latitude];
        const polygonsAtPoint = rings.filter(ring => contains(ring, point)).length;
        assert.equal(polygonsAtPoint, Number(!isSunlit(sun, point)),
          'Shaded area matches the solar horizon at ' + point.join(', '));
      }
    }
  }
});
