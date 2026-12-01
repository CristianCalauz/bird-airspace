import type { Feature, FeatureCollection, LineString, Point } from 'geojson';
import type { CrossingDirection, CrossingGap, MigrationSeason, Observation, SeasonCrossingTrack, SeasonLegRoute } from './archive';
import { csvDataUrl, csvText } from './csv.ts';
import type { SeasonRankingSelection } from './comparisonLinks';
import { gapUtcWindow, seasonLegDifferences, type CrossingReplay, type seasonLegReading } from './crossingSamples.ts';
import { SEASON_HEATMAP_BANDS, seasonLegCoverageChanges, type SeasonHeatmapBand, type seasonLegCoverageCounts } from './seasonLegCoverage.ts';

export type LegSummaryTrack = { key: string; name: string };
export type LegSummaryTracks = readonly [LegSummaryTrack, LegSummaryTrack];

const SIDES = ['left', 'right'] as const;
const COLUMNS = [
  'track', 'bird', 'direction', 'from_latitude_deg', 'to_latitude_deg', 'from_utc', 'to_utc',
  'from_longitude_deg', 'to_longitude_deg', 'from_estimated', 'to_estimated', 'elapsed_ms',
  'sampled_km', 'observed_ms', 'gps_coverage_pct', 'gps_gap_count',
];
type CrossingReading = { time: number; longitude?: number; estimated?: boolean };
type LegInterval = { from: number; to: number };
type LegCsvFields = {
  track: string;
  name: string;
  start?: CrossingReading;
  finish?: CrossingReading;
  leg?: { km: number; observedMillis: number; gapCount?: number };
};
type LegCsvRow = LegCsvFields & { start: CrossingReading; finish: CrossingReading };

function legCsvFields({ from, to }: LegInterval, { track, name, start, finish, leg }: LegCsvFields, elapsed?: number) {
  const direction = to > from ? 'northbound' : 'southbound';
  return [
    csvText(track), csvText(name), direction, from, to,
    start && new Date(start.time).toISOString(), finish && new Date(finish.time).toISOString(),
    start?.longitude, finish?.longitude, start?.estimated, finish?.estimated, elapsed,
    leg?.observedMillis ? leg.km : undefined, leg?.observedMillis,
    leg && elapsed !== undefined ? 100 * (leg.observedMillis / elapsed) : undefined, leg?.gapCount,
  ];
}

function legCsvDownload(columns: string[], rows: string[], filename: string) {
  // A UTF-8 BOM keeps names with accents readable when opened directly in spreadsheet apps.
  const csv = '\uFEFF' + [columns.join(','), ...rows, ''].join('\r\n');
  return { href: csvDataUrl(csv), filename };
}

function latitudeSlug(latitude: number) {
  return latitude === 0 ? 'equator' : `${Math.abs(latitude)}${latitude < 0 ? 's' : 'n'}`;
}

export function legSummaryDownload({ from, to, measurements }: CrossingReplay, tracks: LegSummaryTracks) {
  if (!to) return;
  const interval = { from: from.latitude, to: to.latitude };
  const rows = SIDES.map((side, index) => {
    const track = tracks[index];
    const leg = measurements?.[side];
    return legCsvFields(interval, {
      track: track.key, name: track.name,
      start: { time: from.times[side], longitude: from.longitudes?.[side], estimated: from.estimated?.[side] },
      finish: { time: to.times[side], longitude: to.longitudes?.[side], estimated: to.estimated?.[side] },
      leg: leg && { km: leg.km, observedMillis: leg.observedMillis, gapCount: leg.gaps?.length },
    }, to.times[side] - from.times[side]).join(',');
  });
  return legCsvDownload(COLUMNS, rows, `bird-airspace-leg-${latitudeSlug(interval.from)}-to-${latitudeSlug(interval.to)}.csv`);
}

export function seasonLegSummaryDownload(ranking: SeasonRankingSelection, rows: readonly LegCsvRow[]) {
  if (!rows.length) return;
  const { season, metric, from, to } = ranking;
  const records = rows.map((row, index) =>
    [index + 1, csvText(season), metric, ...legCsvFields(ranking, row, row.finish.time - row.start.time)].join(','));
  return legCsvDownload(['rank', 'season', 'ranking_metric', ...COLUMNS], records,
    `bird-airspace-season-legs-${season}-${latitudeSlug(from)}-to-${latitudeSlug(to)}-${metric}.csv`);
}

type ComparedRoute = {
  track: string;
  name: string;
  season: Pick<MigrationSeason, 'id' | 'label' | 'species'>;
  reading: NonNullable<ReturnType<typeof seasonLegReading>>;
};
type ComparedRouteGeometry = ComparedRoute & Pick<SeasonLegRoute, 'route'>;
type RouteGap = { before: Pick<Observation, 'time'>; after: Pick<Observation, 'time'> };

function routeComparisonFilename({ from, to }: LegInterval, extension: 'csv' | 'geojson') {
  return `bird-airspace-route-comparison-${latitudeSlug(from)}-to-${latitudeSlug(to)}.${extension}`;
}

export function seasonRouteComparisonDownload(interval: LegInterval, routes: readonly [ComparedRoute, ComparedRoute]) {
  const { coverage, distance, elapsed, gaps } = seasonLegDifferences(routes[0].reading, routes[1].reading);
  const changes = [coverage, distance, elapsed, gaps];
  const rows = routes.map(({ track, name, season, reading }, index) => [
    index + 1, csvText(season.id), csvText(season.label), csvText(season.species.name),
    ...legCsvFields(interval, { track, name, start: reading.start, finish: reading.finish, leg: reading.leg }, reading.elapsed),
    ...(index === 1 ? changes : ['', '', '', '']),
  ].join(','));
  const columns = ['route_order', 'season', 'season_label', 'species', ...COLUMNS,
    'gps_coverage_change_pp', 'sampled_distance_change_km', 'elapsed_change_ms', 'gps_gap_count_change'];
  return legCsvDownload(columns, rows, routeComparisonFilename(interval, 'csv'));
}

export function seasonRouteGapDownload({ from, to }: LegInterval, routes: readonly [ComparedRoute, ComparedRoute],
  routeGaps: readonly [readonly RouteGap[], readonly RouteGap[]]) {
  const direction = to > from ? 'northbound' : 'southbound';
  const rows = routes.flatMap(({ track, name, season, reading }, routeIndex) => {
    const start = reading.start.time;
    const route = [routeIndex + 1, csvText(season.id), csvText(season.label), csvText(season.species.name),
      csvText(track), csvText(name), direction, from, to];
    const startUtc = new Date(start).toISOString();
    return routeGaps[routeIndex].map(({ before, after }, gapIndex) => [
      ...route, gapIndex + 1, startUtc, new Date(before.time).toISOString(), new Date(after.time).toISOString(),
      before.time - start, after.time - start, after.time - before.time,
    ].join(','));
  });
  const columns = ['route_order', 'season', 'season_label', 'species', 'track', 'bird', 'direction',
    'from_latitude_deg', 'to_latitude_deg', 'gap_index', 'leg_start_utc', 'gap_start_utc', 'gap_end_utc',
    'gap_start_elapsed_ms', 'gap_end_elapsed_ms', 'gap_duration_ms'];
  return legCsvDownload(columns, rows, `bird-airspace-route-comparison-gaps-${latitudeSlug(from)}-to-${latitudeSlug(to)}.csv`);
}

export function seasonRouteGapOverlapDownload({ from, to }: LegInterval, routes: readonly [ComparedRoute, ComparedRoute],
  overlaps: readonly CrossingGap[]) {
  const direction = to > from ? 'northbound' : 'southbound';
  const rows = overlaps.map((elapsed, index) => [
    index + 1, direction, from, to, elapsed.from, elapsed.to, elapsed.to - elapsed.from,
    ...routes.flatMap(({ track, name, season, reading }) => {
      const start = reading.start.time;
      const utc = gapUtcWindow(start, elapsed);
      return [csvText(track), csvText(name), csvText(season.id), csvText(season.label), csvText(season.species.name),
        new Date(start).toISOString(), new Date(utc.from).toISOString(), new Date(utc.to).toISOString()];
    }),
  ].join(','));
  const columns = ['overlap_index', 'direction', 'from_latitude_deg', 'to_latitude_deg',
    'overlap_start_elapsed_ms', 'overlap_end_elapsed_ms', 'overlap_duration_ms',
    ...['first', 'second'].flatMap(route => ['track', 'bird', 'season', 'season_label', 'species',
      'leg_start_utc', 'overlap_start_utc', 'overlap_end_utc'].map(field => `${route}_${field}`))];
  return legCsvDownload(columns, rows, `bird-airspace-route-comparison-gap-overlaps-${latitudeSlug(from)}-to-${latitudeSlug(to)}.csv`);
}

export function seasonRouteComparisonGeoJson(interval: LegInterval, routes: readonly [ComparedRouteGeometry, ComparedRouteGeometry]) {
  const coordinates = ({ longitude, latitude }: Observation): [number, number] => [longitude, latitude];
  const direction = interval.to > interval.from ? 'northbound' : 'southbound';
  const features = routes.flatMap(({ track, name, season, reading, route }, index) => {
    const properties = {
      route_order: index + 1, track, bird: name, season: season.id, season_label: season.label, species: season.species.name,
      direction, from_latitude_deg: interval.from, to_latitude_deg: interval.to,
    };
    const crossing = (kind: 'start' | 'finish', fix: Observation, estimated: boolean): Feature<Point> => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: coordinates(fix) },
      properties: { ...properties, kind, time_utc: new Date(fix.time).toISOString(), estimated },
    });
    const segments = route.segments.flatMap<Feature<LineString | Point>>((segment, segmentIndex) => {
      if (!segment.length) return [];
      const first = segment[0];
      const last = segment[segment.length - 1];
      return [{
        type: 'Feature',
        geometry: segment.length === 1
          ? { type: 'Point', coordinates: coordinates(first) }
          : { type: 'LineString', coordinates: segment.map(coordinates) },
        properties: {
          ...properties, kind: 'segment', segment_index: segmentIndex + 1,
          from_utc: new Date(first.time).toISOString(), to_utc: new Date(last.time).toISOString(),
        },
      }];
    });
    return [crossing('start', route.from, reading.start.estimated), ...segments, crossing('finish', route.to, reading.finish.estimated)];
  });
  const data: FeatureCollection<LineString | Point> = { type: 'FeatureCollection', features };
  return { data, filename: routeComparisonFilename(interval, 'geojson') };
}

export function seasonCoverageDownload(season: string, legs: readonly LegInterval[], birds: readonly (
  SeasonCrossingTrack & { readings: readonly ReturnType<typeof seasonLegReading>[] }
)[]) {
  const first = legs[0];
  const last = legs.at(-1);
  if (!first || !last || !birds.length) return;
  const records = birds.flatMap(({ track, name, crossings, readings }) => legs.map((interval, index) => {
    const reading = readings[index];
    const values = legCsvFields(interval, {
      track, name,
      start: crossings[index]?.crossing ?? undefined,
      finish: crossings[index + 1]?.crossing ?? undefined,
      leg: reading?.leg,
    }, reading?.elapsed);
    return [csvText(season), index + 1, reading ? 'measured' : 'missing', ...values].join(',');
  }));
  return legCsvDownload(['season', 'leg_index', 'leg_status', ...COLUMNS], records,
    `bird-airspace-season-coverage-${season}-${latitudeSlug(first.from)}-to-${latitudeSlug(last.to)}.csv`);
}

const COVERAGE_COMPARISON_COLUMNS = {
  'under-50': 'coverage_under_50_birds',
  '50-to-75': 'coverage_50_to_under_75_birds',
  '75-to-90': 'coverage_75_to_under_90_birds',
  '90-to-100': 'coverage_90_to_100_birds',
  missing: 'missing_birds',
} satisfies Record<SeasonHeatmapBand, string>;

type CoverageComparisonSeason = {
  season: Pick<MigrationSeason, 'id' | 'label' | 'species'>;
  total: number;
  summary?: { measured: number; counts: ReturnType<typeof seasonLegCoverageCounts> };
};
type CoverageComparisonRow = LegInterval & { seasons: readonly [CoverageComparisonSeason, CoverageComparisonSeason] };

function comparisonFilename(kind: 'comparison' | 'changes', first: CoverageComparisonRow, last: CoverageComparisonRow) {
  const seasonPair = first.seasons.map(({ season }) => season.id).join('-vs-');
  return `bird-airspace-season-coverage-${kind}-${seasonPair}-${latitudeSlug(first.from)}-to-${latitudeSlug(last.to)}.csv`;
}

export function seasonCoverageComparisonDownload(direction: CrossingDirection, rows: readonly CoverageComparisonRow[]) {
  const first = rows[0];
  const last = rows.at(-1);
  if (!first || !last) return;

  const columns = [
    'leg_index', 'season', 'season_label', 'species', 'direction', 'from_latitude_deg', 'to_latitude_deg',
    'interval_status', 'total_birds', 'measured_birds', ...SEASON_HEATMAP_BANDS.map(band => COVERAGE_COMPARISON_COLUMNS[band.id]),
  ];
  const records = rows.flatMap(({ from, to, seasons }, index) => seasons.map(({ season, total, summary }) => [
    index + 1, csvText(season.id), csvText(season.label), csvText(season.species.name), direction, from, to,
    summary ? 'matched' : 'unavailable', total, summary?.measured,
    ...SEASON_HEATMAP_BANDS.map((_, position) => summary?.counts[position].count),
  ].join(',')));
  return legCsvDownload(columns, records, comparisonFilename('comparison', first, last));
}

function coverageChangeSeasonFields({ season, total, summary }: CoverageComparisonSeason, bandIndex: number) {
  const count = summary?.counts[bandIndex].count;
  return [
    csvText(season.id), csvText(season.label), csvText(season.species.name), total, count,
    count !== undefined && total > 0 ? 100 * (count / total) : undefined,
  ];
}

export function seasonCoverageChangesDownload(direction: CrossingDirection, rows: readonly CoverageComparisonRow[]) {
  const first = rows[0];
  const last = rows.at(-1);
  if (!first || !last) return;

  const seasonColumns = ['season', 'season_label', 'species', 'total_birds', 'band_birds', 'share_pct'];
  const columns = [
    'leg_index', 'direction', 'from_latitude_deg', 'to_latitude_deg', 'coverage_band', 'coverage_band_label', 'change_status',
    ...seasonColumns.map(column => `primary_${column}`),
    ...seasonColumns.map(column => `comparison_${column}`),
    'change_pp',
  ];
  const records = rows.flatMap(({ from, to, seasons: [primary, comparison] }, index) => {
    const changes = seasonLegCoverageChanges(primary, comparison);
    return SEASON_HEATMAP_BANDS.map((band, bandIndex) => [
      index + 1, direction, from, to, csvText(band.id), csvText(band.label), changes ? 'available' : 'unavailable',
      ...coverageChangeSeasonFields(primary, bandIndex),
      ...coverageChangeSeasonFields(comparison, bandIndex),
      changes?.[bandIndex].percentagePoints,
    ].join(','));
  });
  return legCsvDownload(columns, records, comparisonFilename('changes', first, last));
}
