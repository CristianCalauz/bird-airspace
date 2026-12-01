import assert from 'node:assert/strict';
import test from 'node:test';
import { seasonLegReading } from '../src/crossingSamples.ts';
import { legSummaryDownload, seasonCoverageChangesDownload, seasonCoverageComparisonDownload, seasonCoverageDownload,
  seasonLegSummaryDownload, seasonRouteComparisonDownload, seasonRouteComparisonGeoJson, seasonRouteGapDownload,
  seasonRouteGapOverlapDownload } from '../src/legSummary.ts';
import { seasonLegCoverageCounts } from '../src/seasonLegCoverage.ts';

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

test('exports every heatmap cell and preserves known crossings and measured zeroes', () => {
  const legs = [{ from: -2, to: 0 }, { from: 0, to: 2 }];
  const first = { latitude: -2, crossing: { time: 100, longitude: 37.25, estimated: false } };
  const middle = { latitude: 0, crossing: { time: 500, longitude: 38.25, estimated: true } };
  const last = { latitude: 2, crossing: { time: 1000, longitude: 38.75, estimated: false } };
  const birds = [
    { track: 'study/a', name: 'Åse, "A"', crossings: [
      first,
      { ...middle, legFromPrevious: { km: 0, observedMillis: 400, gapCount: 0 } },
      { ...last, legFromPrevious: { km: 0, observedMillis: 0, gapCount: 1 } },
    ] },
    { track: 'study/b', name: '=B', crossings: [first, { latitude: 0, crossing: null }, last] },
  ].map(bird => ({ ...bird, readings: legs.map((_, index) => seasonLegReading(bird.crossings, index)) }));
  assert.equal(seasonCoverageDownload('spring-archive', [], birds), undefined);
  const file = seasonCoverageDownload('spring-archive', legs, birds);
  assert.equal(file.filename, 'bird-airspace-season-coverage-spring-archive-2s-to-2n.csv');
  assert.equal(decodeURIComponent(file.href.split(',')[1]), [
    '\uFEFFseason,leg_index,leg_status,track,bird,direction,from_latitude_deg,to_latitude_deg,from_utc,to_utc,from_longitude_deg,to_longitude_deg,from_estimated,to_estimated,elapsed_ms,sampled_km,observed_ms,gps_coverage_pct,gps_gap_count',
    '"spring-archive",1,measured,"study/a","Åse, ""A""",northbound,-2,0,1970-01-01T00:00:00.100Z,1970-01-01T00:00:00.500Z,37.25,38.25,false,true,400,0,400,100,0',
    '"spring-archive",2,measured,"study/a","Åse, ""A""",northbound,0,2,1970-01-01T00:00:00.500Z,1970-01-01T00:00:01.000Z,38.25,38.75,true,false,500,,0,0,1',
    `"spring-archive",1,missing,"study/b","'=B",northbound,-2,0,1970-01-01T00:00:00.100Z,,37.25,,false,,,,,,`,
    `"spring-archive",2,missing,"study/b","'=B",northbound,0,2,,1970-01-01T00:00:01.000Z,,38.75,,false,,,,,`,
    '',
  ].join('\r\n'));
});

test('exports selected routes in table order with season labels and a blank unavailable change', () => {
  const start = { time: 100, longitude: 37.125, estimated: true };
  const finish = { time: 900, longitude: 38.625, estimated: false };
  const older = { id: 'spring-2008', label: 'Spring, "2008"', species: { name: 'White stork' } };
  const newer = { id: 'spring-2009', label: 'Spring 2009', species: { name: 'White stork' } };
  const routes = [
    { track: 'study-2009/a', name: 'Åse', season: newer, reading: { start, finish, elapsed: 800,
      coverage: 0, leg: { km: 0, observedMillis: 0, gapCount: 1 } } },
    { track: 'study-2008/a', name: 'Åse', season: older, reading: { start, finish, elapsed: 800,
      coverage: 375 / 800, leg: { km: 123.456789, observedMillis: 375, gapCount: 2 } } },
  ];
  const file = seasonRouteComparisonDownload({ from: -2, to: 0 }, routes);
  assert.equal(file.filename, 'bird-airspace-route-comparison-2s-to-equator.csv');
  assert.equal(decodeURIComponent(file.href.split(',')[1]), [
    '\uFEFFroute_order,season,season_label,species,track,bird,direction,from_latitude_deg,to_latitude_deg,from_utc,to_utc,from_longitude_deg,to_longitude_deg,from_estimated,to_estimated,elapsed_ms,sampled_km,observed_ms,gps_coverage_pct,gps_gap_count,gps_coverage_change_pp,sampled_distance_change_km,elapsed_change_ms,gps_gap_count_change',
    '1,"spring-2009","Spring 2009","White stork","study-2009/a","Åse",northbound,-2,0,1970-01-01T00:00:00.100Z,1970-01-01T00:00:00.900Z,37.125,38.625,true,false,800,,0,0,1,,,,',
    '2,"spring-2008","Spring, ""2008""","White stork","study-2008/a","Åse",northbound,-2,0,1970-01-01T00:00:00.100Z,1970-01-01T00:00:00.900Z,37.125,38.625,true,false,800,123.456789,375,46.875,2,46.875,,0,1',
    '',
  ].join('\r\n'));
});

test('writes unrounded route differences on the second row, including exact zeroes', () => {
  const makeRoute = (year, elapsed, km, observedMillis, gapCount) => ({
    track: `osprey-${year}/osprey-74991`, name: 'Osprey 74991',
    season: { id: `osprey-autumn-${year}`, label: `Autumn ${year}`, species: { name: 'Osprey' } },
    reading: { start: { time: 100 }, finish: { time: 100 + elapsed }, elapsed, coverage: observedMillis / elapsed,
      leg: { km, observedMillis, gapCount } },
  });
  const older = makeRoute(2008, 626769029, 2053.316981737194, 302769029, 8);
  const newer = makeRoute(2009, 523582446, 1890.6447926519352, 253582446, 6);
  const changes = routes => decodeURIComponent(seasonRouteComparisonDownload({ from: 24.5, to: 10 }, routes).href.split(',')[1])
    .split('\r\n').slice(1, 3).map(line => line.split(',').slice(-4));
  assert.deepEqual(changes([older, newer]), [
    ['', '', '', ''], ['0.12587397958812585', '-162.67218908525888', '-103186583', '-2'],
  ]);
  assert.deepEqual(changes([newer, older]), [
    ['', '', '', ''], ['-0.12587397958812585', '162.67218908525888', '103186583', '2'],
  ]);
  assert.deepEqual(changes([older, { ...older, track: 'osprey-2008/another-bird' }]), [
    ['', '', '', ''], ['0', '0', '0', '0'],
  ]);
});

test('exports ordered GPS gaps with each route’s own UTC start and exact millisecond offsets', () => {
  const first = { track: 'study/ase', name: 'Åse, "A"', reading: { start: { time: 100 } },
    season: { id: 'spring-2008', label: 'Spring 2008', species: { name: 'White stork' } } };
  const second = { track: 'study/north', name: '=North', reading: { start: { time: 3723000 } },
    season: { id: 'spring-2009', label: 'Spring 2009', species: { name: 'White stork' } } };
  const gap = (before, after) => ({ before: { time: before }, after: { time: after } });
  const firstGaps = [gap(25200019, 50400570), gap(50400570, 75600900)];
  const secondGaps = [gap(3723000, 25323100)];
  const interval = { from: -2, to: 0 };
  const csv = file => decodeURIComponent(file.href.split(',')[1]);
  const file = seasonRouteGapDownload(interval, [first, second], [firstGaps, secondGaps]);
  const header = '\uFEFFroute_order,season,season_label,species,track,bird,direction,from_latitude_deg,to_latitude_deg,gap_index,leg_start_utc,gap_start_utc,gap_end_utc,gap_start_elapsed_ms,gap_end_elapsed_ms,gap_duration_ms';
  const rows = [
    '1,"spring-2008","Spring 2008","White stork","study/ase","Åse, ""A""",northbound,-2,0,1,1970-01-01T00:00:00.100Z,1970-01-01T07:00:00.019Z,1970-01-01T14:00:00.570Z,25199919,50400470,25200551',
    '1,"spring-2008","Spring 2008","White stork","study/ase","Åse, ""A""",northbound,-2,0,2,1970-01-01T00:00:00.100Z,1970-01-01T14:00:00.570Z,1970-01-01T21:00:00.900Z,50400470,75600800,25200330',
    "2,\"spring-2009\",\"Spring 2009\",\"White stork\",\"study/north\",\"'=North\",northbound,-2,0,1,1970-01-01T01:02:03.000Z,1970-01-01T01:02:03.000Z,1970-01-01T07:02:03.100Z,0,21600100,21600100",
  ];
  assert.equal(file.filename, 'bird-airspace-route-comparison-gaps-2s-to-equator.csv');
  assert.equal(csv(file), [header, ...rows, ''].join('\r\n'));
  assert.equal(csv(seasonRouteGapDownload(interval, [first, second], [[], secondGaps])), [header, rows[2], ''].join('\r\n'));
  assert.equal(csv(seasonRouteGapDownload(interval, [first, second], [[], []])), [header, ''].join('\r\n'));
});

test('projects the exact shared elapsed intervals into both routes’ UTC times in table order', () => {
  const first = { track: 'study/ase', name: 'Åse, "A"', reading: { start: { time: 100 } },
    season: { id: 'spring-2008', label: 'Spring 2008', species: { name: 'White stork' } } };
  const second = { track: 'study/north', name: '=North', reading: { start: { time: 3723000 } },
    season: { id: 'spring-2009', label: 'Spring 2009', species: { name: 'White stork' } } };
  const overlaps = [{ from: 25200019, to: 50400570 }, { from: 75600900, to: 75600901 }];
  const interval = { from: -2, to: 0 };
  const csv = file => decodeURIComponent(file.href.split(',')[1]);
  const header = '\uFEFFoverlap_index,direction,from_latitude_deg,to_latitude_deg,overlap_start_elapsed_ms,overlap_end_elapsed_ms,overlap_duration_ms,'
    + 'first_track,first_bird,first_season,first_season_label,first_species,first_leg_start_utc,first_overlap_start_utc,first_overlap_end_utc,'
    + 'second_track,second_bird,second_season,second_season_label,second_species,second_leg_start_utc,second_overlap_start_utc,second_overlap_end_utc';
  const firstRoute = '"study/ase","Åse, ""A""","spring-2008","Spring 2008","White stork",1970-01-01T00:00:00.100Z';
  const secondRoute = "\"study/north\",\"'=North\",\"spring-2009\",\"Spring 2009\",\"White stork\",1970-01-01T01:02:03.000Z";
  const firstUtc = [
    firstRoute + ',1970-01-01T07:00:00.119Z,1970-01-01T14:00:00.670Z',
    firstRoute + ',1970-01-01T21:00:01.000Z,1970-01-01T21:00:01.001Z',
  ];
  const secondUtc = [
    secondRoute + ',1970-01-01T08:02:03.019Z,1970-01-01T15:02:03.570Z',
    secondRoute + ',1970-01-01T22:02:03.900Z,1970-01-01T22:02:03.901Z',
  ];
  const firstRow = '1,northbound,-2,0,25200019,50400570,25200551';
  const secondRow = '2,northbound,-2,0,75600900,75600901,1';
  const file = seasonRouteGapOverlapDownload(interval, [first, second], overlaps);
  assert.equal(file.filename, 'bird-airspace-route-comparison-gap-overlaps-2s-to-equator.csv');
  assert.equal(csv(file), [header, [firstRow, firstUtc[0], secondUtc[0]].join(','),
    [secondRow, firstUtc[1], secondUtc[1]].join(','), ''].join('\r\n'));
  assert.equal(csv(seasonRouteGapOverlapDownload(interval, [second, first], overlaps.slice(0, 1))),
    [header, [firstRow, secondUtc[0], firstUtc[0]].join(','), ''].join('\r\n'));
  assert.equal(csv(seasonRouteGapOverlapDownload(interval, [first, second], [])), [header, ''].join('\r\n'));
});

test('exports both route geometries with separate fragments, isolated fixes and crossing points', () => {
  const from = { time: 100, longitude: 37.125, latitude: -2 };
  const first = { time: 200, longitude: 37.25, latitude: -1.75 };
  const isolated = { time: 400, longitude: 37.5, latitude: -1 };
  const after = { time: 600, longitude: 38, latitude: -.25 };
  const to = { time: 800, longitude: 38.25, latitude: 0 };
  const firstRoute = { from, to, segments: [[from, first], [isolated], [after, to]] };
  const secondRoute = { from, to, segments: [[from], [to]] };
  const routes = [firstRoute, secondRoute].map((route, index) => ({
    track: `study-${2008 + index}/a`, name: 'Åse',
    season: { id: `spring-${2008 + index}`, label: `Spring ${2008 + index}`, species: { name: 'White stork' } },
    reading: { start: { ...from, estimated: true }, finish: { ...to, estimated: false },
      elapsed: 700, coverage: index === 0 ? 300 / 700 : 0, leg: { km: index === 0 ? 52 : 0, observedMillis: index === 0 ? 300 : 0,
        gapCount: route.segments.length - 1 } },
    route,
  }));
  const { data, filename } = seasonRouteComparisonGeoJson({ from: -2, to: 0 }, routes);
  assert.equal(filename, 'bird-airspace-route-comparison-2s-to-equator.geojson');
  assert.equal(data.type, 'FeatureCollection');
  assert.deepEqual(data.features.map(feature => [feature.properties.route_order, feature.properties.kind, feature.geometry.type]), [
    [1, 'start', 'Point'], [1, 'segment', 'LineString'], [1, 'segment', 'Point'], [1, 'segment', 'LineString'], [1, 'finish', 'Point'],
    [2, 'start', 'Point'], [2, 'segment', 'Point'], [2, 'segment', 'Point'], [2, 'finish', 'Point'],
  ]);
  assert.deepEqual(data.features.slice(1, 4).map(feature => feature.geometry.coordinates), [
    [[37.125, -2], [37.25, -1.75]], [37.5, -1], [[38, -.25], [38.25, 0]],
  ]);
  assert.deepEqual(data.features[0].properties, {
    route_order: 1, track: 'study-2008/a', bird: 'Åse', season: 'spring-2008', season_label: 'Spring 2008', species: 'White stork',
    direction: 'northbound', from_latitude_deg: -2, to_latitude_deg: 0, kind: 'start',
    time_utc: '1970-01-01T00:00:00.100Z', estimated: true,
  });
  assert.equal(data.features[2].properties.segment_index, 2);
  assert.equal(data.features[2].properties.from_utc, '1970-01-01T00:00:00.400Z');
  assert.equal(data.features[2].properties.to_utc, '1970-01-01T00:00:00.400Z');
  assert.deepEqual(data.features[8].geometry.coordinates, [38.25, 0]);
  assert.equal(data.features[8].properties.estimated, false);
  assert.equal(data.features[8].properties.time_utc, '1970-01-01T00:00:00.800Z');
});

test('exports both seasons per leg with exact counts and unavailable intervals', () => {
  const first = { id: 'spring-2009', label: 'Spring, "2009"', species: { name: 'Osprey' } };
  const second = { id: 'spring-2008', label: '=Spring 2008', species: { name: 'Vit stork' } };
  const summary = (measured, coverage) => ({ measured, counts: seasonLegCoverageCounts(coverage) });
  const rows = [
    { from: -2, to: 0, seasons: [
      { season: first, total: 3, summary: summary(2, [0, 0.6, undefined]) },
      { season: second, total: 2 },
    ] },
    { from: 0, to: 2, seasons: [
      { season: first, total: 3, summary: summary(0, [undefined, undefined, undefined]) },
      { season: second, total: 2, summary: summary(2, [0.8, 1]) },
    ] },
  ];
  assert.equal(seasonCoverageComparisonDownload('northbound', []), undefined);
  const file = seasonCoverageComparisonDownload('northbound', rows);
  assert.equal(file.filename, 'bird-airspace-season-coverage-comparison-spring-2009-vs-spring-2008-2s-to-2n.csv');
  assert.equal(decodeURIComponent(file.href.split(',')[1]), [
    '\uFEFFleg_index,season,season_label,species,direction,from_latitude_deg,to_latitude_deg,interval_status,total_birds,measured_birds,coverage_under_50_birds,coverage_50_to_under_75_birds,coverage_75_to_under_90_birds,coverage_90_to_100_birds,missing_birds',
    '1,"spring-2009","Spring, ""2009""","Osprey",northbound,-2,0,matched,3,2,1,1,0,0,1',
    `1,"spring-2008","'=Spring 2008","Vit stork",northbound,-2,0,unavailable,2,,,,,,`,
    '2,"spring-2009","Spring, ""2009""","Osprey",northbound,0,2,matched,3,0,0,0,0,0,3',
    `2,"spring-2008","'=Spring 2008","Vit stork",northbound,0,2,matched,2,2,0,0,1,1,0`,
    '',
  ].join('\r\n'));
});

test('exports percentage-point changes with both seasons’ counts and shares', () => {
  const primary = { id: 'spring-2009', label: 'Spring 2009', species: { name: 'Osprey' } };
  const comparison = { id: 'spring-2008', label: 'Spring 2008', species: { name: 'Osprey' } };
  const rows = [
    { from: -2, to: 0, seasons: [
      { season: primary, total: 2, summary: { measured: 1, counts: seasonLegCoverageCounts([0.5, undefined]) } },
      { season: comparison, total: 4, summary: { measured: 2, counts: seasonLegCoverageCounts([0.5, 0.9, undefined, undefined]) } },
    ] },
    { from: 0, to: 2, seasons: [
      { season: primary, total: 2, summary: { measured: 0, counts: seasonLegCoverageCounts([undefined, undefined]) } },
      { season: comparison, total: 4 },
    ] },
  ];
  assert.equal(seasonCoverageChangesDownload('northbound', []), undefined);
  const file = seasonCoverageChangesDownload('northbound', rows);
  assert.equal(file.filename, 'bird-airspace-season-coverage-changes-spring-2009-vs-spring-2008-2s-to-2n.csv');
  const lines = decodeURIComponent(file.href.split(',')[1]).split('\r\n');
  assert.equal(lines.length, 12);
  assert.equal(lines[0], '\uFEFFleg_index,direction,from_latitude_deg,to_latitude_deg,coverage_band,coverage_band_label,change_status,primary_season,primary_season_label,primary_species,primary_total_birds,primary_band_birds,primary_share_pct,comparison_season,comparison_season_label,comparison_species,comparison_total_birds,comparison_band_birds,comparison_share_pct,change_pp');
  assert.equal(lines[2], '1,northbound,-2,0,"50-to-75","50–<75%",available,"spring-2009","Spring 2009","Osprey",2,1,50,"spring-2008","Spring 2008","Osprey",4,1,25,-25');
  assert.equal(lines[4], '1,northbound,-2,0,"90-to-100","90–100%",available,"spring-2009","Spring 2009","Osprey",2,0,0,"spring-2008","Spring 2008","Osprey",4,1,25,25');
  assert.equal(lines[5], '1,northbound,-2,0,"missing","No measured leg",available,"spring-2009","Spring 2009","Osprey",2,1,50,"spring-2008","Spring 2008","Osprey",4,2,50,0');
  assert.equal(lines[10], '2,northbound,0,2,"missing","No measured leg",unavailable,"spring-2009","Spring 2009","Osprey",2,2,100,"spring-2008","Spring 2008","Osprey",4,,,');
  assert.equal(lines[11], '');
});
