import assert from 'node:assert/strict';
import test from 'node:test';
import { legSummaryDownload, seasonLegSummaryDownload } from '../src/legSummary.ts';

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

test('exports every measured row in ranking order with the interval and full precision', () => {
  const ranking = { season: 'spring-archive', metric: 'coverage', from: -2, to: 0 };
  const start = { time: 100, longitude: 37.125, estimated: true };
  const finish = { time: 900, longitude: 38.625, estimated: false };
  const rows = [
    { track: 'study/z', name: 'Åse, "Z"', start, finish, leg: { km: 0, observedMillis: 800, gapCount: 0 } },
    { track: 'study/a', name: '=North', start, finish, leg: { km: 123.456789, observedMillis: 375, gapCount: 2 } },
  ];
  assert.equal(seasonLegSummaryDownload(ranking, []), undefined);
  const file = seasonLegSummaryDownload(ranking, rows);
  assert.equal(file.filename, 'bird-airspace-season-legs-spring-archive-2s-to-equator-coverage.csv');
  assert.equal(decodeURIComponent(file.href.split(',')[1]), [
    '\uFEFFrank,season,ranking_metric,track,bird,direction,from_latitude_deg,to_latitude_deg,from_utc,to_utc,from_longitude_deg,to_longitude_deg,from_estimated,to_estimated,elapsed_ms,sampled_km,observed_ms,gps_coverage_pct,gps_gap_count',
    '1,"spring-archive",coverage,"study/z","Åse, ""Z""",northbound,-2,0,1970-01-01T00:00:00.100Z,1970-01-01T00:00:00.900Z,37.125,38.625,true,false,800,0,800,100,0',
    `2,"spring-archive",coverage,"study/a","'=North",northbound,-2,0,1970-01-01T00:00:00.100Z,1970-01-01T00:00:00.900Z,37.125,38.625,true,false,800,123.456789,375,46.875,2`,
    '',
  ].join('\r\n'));
});
