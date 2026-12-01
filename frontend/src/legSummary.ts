import type { SeasonCrossingTrack } from './archive';
import { csvDataUrl, csvText } from './csv.ts';
import type { SeasonRankingSelection } from './comparisonLinks';
import type { CrossingReplay, seasonLegReading } from './crossingSamples';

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
