import assert from 'node:assert/strict';
import test from 'node:test';
import { fitLegsAtSameScale } from '../src/mapScale.ts';

function camera(metresAtZoomZero, fitZoom, minZoom = 0) {
  let zoom = 0;
  return {
    fit(maxZoom = fitZoom) { zoom = Math.max(minZoom, Math.min(fitZoom, maxZoom)); },
    readScale: () => ({ metresPerPixel: metresAtZoomZero / 2 ** zoom, zoom }),
  };
}

test('fits both routes at the coarser physical scale with different zoom levels', () => {
  const closer = camera(80_000, 8);
  const wider = camera(40_000, 6);
  assert.equal(fitLegsAtSameScale(closer, wider), true);
  assert.deepEqual(closer.readScale(), { metresPerPixel: 625, zoom: 7 });
  assert.deepEqual(wider.readScale(), { metresPerPixel: 625, zoom: 6 });
});

test('reports when a camera limit prevents a match', () => {
  const limited = camera(80_000, 8, 7.5);
  const wider = camera(40_000, 6);
  assert.equal(fitLegsAtSameScale(limited, wider), false);
  assert.equal(limited.readScale().zoom, 7.5);
  assert.equal(wider.readScale().zoom, 6);
});
