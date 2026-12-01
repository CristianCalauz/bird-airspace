import assert from 'node:assert/strict';
import test from 'node:test';
import { legSummaryDownload } from '../src/legSummary.ts';

test('exports a northbound leg and distinguishes missing measurements from known zeroes', () => {
  const from = { latitude: -2, times: { left: 100, right: 300 }, longitudes: { left: 37.5, right: 38 }, estimated: { left: false, right: true } };
  const to = { latitude: 0, times: { left: 200, right: 500 }, longitudes: { left: 37.6, right: 38.5 }, estimated: { left: true, right: false } };
  const tracks = [{ key: 'study/one', name: 'Åse' }, { key: 'study/two', name: 'Second bird' }];
  assert.equal(legSummaryDownload({ from }, tracks), undefined);
  const file = legSummaryDownload({ from, to, measurements: { left: { km: 0, observedMillis: 100, gaps: [] } } }, tracks);
  assert.equal(file.filename, 'bird-airspace-leg-2s-to-equator.csv');
  const csv = decodeURIComponent(file.href.split(',')[1]);
  assert.ok(csv.startsWith('\uFEFF'));
  const [, left, right, trailing] = csv.split('\r\n').map(line => line.split(','));
  assert.deepEqual(left.slice(0, 5), ['"study/one"', '"Åse"', 'northbound', '-2', '0']);
  assert.deepEqual(left.slice(9), ['false', 'true', '100', '0', '100', '100', '0']);
  assert.deepEqual(right.slice(9), ['true', 'false', '200', '', '', '', '']);
  assert.deepEqual(trailing, ['']);
});
