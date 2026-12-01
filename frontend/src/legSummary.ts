import { csvDataUrl, csvText } from './csv.ts';
import type { CrossingReplay } from './crossingSamples';

export type LegSummaryTrack = { key: string; name: string };
export type LegSummaryTracks = readonly [LegSummaryTrack, LegSummaryTrack];

const SIDES = ['left', 'right'] as const;
const COLUMNS = [
  'track', 'bird', 'direction', 'from_latitude_deg', 'to_latitude_deg', 'from_utc', 'to_utc',
  'from_longitude_deg', 'to_longitude_deg', 'from_estimated', 'to_estimated', 'elapsed_ms',
  'sampled_km', 'observed_ms', 'gps_coverage_pct', 'gps_gap_count',
];

function latitudeSlug(latitude: number) {
  return latitude === 0 ? 'equator' : `${Math.abs(latitude)}${latitude < 0 ? 's' : 'n'}`;
}

export function legSummaryDownload({ from, to, measurements }: CrossingReplay, tracks: LegSummaryTracks) {
  if (!to) return;
  const direction = to.latitude > from.latitude ? 'northbound' : 'southbound';
  const rows = SIDES.map((side, index) => {
    const track = tracks[index];
    const elapsed = to.times[side] - from.times[side];
    const leg = measurements?.[side];
    return [
      csvText(track.key), csvText(track.name), direction, from.latitude, to.latitude,
      new Date(from.times[side]).toISOString(), new Date(to.times[side]).toISOString(),
      from.longitudes?.[side], to.longitudes?.[side], from.estimated?.[side], to.estimated?.[side], elapsed,
      leg?.observedMillis ? leg.km : undefined, leg?.observedMillis,
      leg ? 100 * (leg.observedMillis / elapsed) : undefined, leg?.gaps?.length,
    ].join(',');
  });
  // A UTF-8 BOM keeps names with accents readable when opened directly in spreadsheet apps.
  const csv = '\uFEFF' + [COLUMNS.join(','), ...rows, ''].join('\r\n');
  return { href: csvDataUrl(csv), filename: `bird-airspace-leg-${latitudeSlug(from.latitude)}-to-${latitudeSlug(to.latitude)}.csv` };
}
