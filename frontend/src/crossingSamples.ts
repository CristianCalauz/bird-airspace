import type { CrossingDirection, LatitudeCrossing } from './archive';
import type { ReplayTimes } from './comparisonLinks';

export type CrossingReference = { from: number; to?: number };
export type CrossingLegMetric = 'duration' | 'distance' | 'coverage';
type CrossingProfiles = [LatitudeCrossing[], LatitudeCrossing[]];
type PairedCrossing = { latitude: number; times: ReplayTimes };
export type CrossingReplay = { from: PairedCrossing; to?: PairedCrossing };
export type SeasonCrossingSample = NonNullable<LatitudeCrossing['crossing']> & { track: string; name: string };

const degrees = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

export function isCrossingLatitude(latitude: number) {
  return Math.abs(latitude) <= 90 && Number(latitude.toFixed(2)) === latitude;
}

export function followsCrossingDirection(from: number, to: number, direction: CrossingDirection) {
  return direction === 'northbound' ? to > from : to < from;
}

export function latitudeLabel(latitude: number) {
  return latitude === 0 ? '0° (equator)' : `${degrees.format(Math.abs(latitude))}° ${latitude < 0 ? 'S' : 'N'}`;
}

export function longitudeLabel(longitude: number) {
  return longitude === 0 ? '0°' : `${degrees.format(Math.abs(longitude))}° ${longitude < 0 ? 'W' : 'E'}`;
}

export function pairedCrossing([first, second]: CrossingProfiles, index: number): PairedCrossing | undefined {
  const left = first[index];
  const right = second[index];
  if (!left?.crossing || !right?.crossing || left.latitude !== right.latitude) return;
  return { latitude: left.latitude, times: { left: left.crossing.time, right: right.crossing.time } };
}

export function crossingLeg(from: PairedCrossing, to: PairedCrossing) {
  if (to.times.left <= from.times.left || to.times.right <= from.times.right) return;
  return { from, to };
}

export function resolveCrossingReplay(profiles: CrossingProfiles, reference: CrossingReference): CrossingReplay | undefined {
  const index = profiles[0].findIndex(mark => mark.latitude === reference.from);
  const from = pairedCrossing(profiles, index);
  if (!from) return;
  if (reference.to === undefined) return { from };
  const to = pairedCrossing(profiles, index + 1);
  if (to?.latitude === reference.to) return crossingLeg(from, to);
}
