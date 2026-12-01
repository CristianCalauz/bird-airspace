import type { CrossingDirection, CrossingGap, CrossingLegMeasurement, DistancePoint, LatitudeCrossing, SeasonCrossingTrack } from './archive';
import type { ReplaySide, ReplayTimes } from './comparisonLinks';
import type { RouteWindow } from './routeProgress';

export type CrossingReference = { from: number; to?: number };
export type CrossingLegMetric = 'duration' | 'distance' | 'coverage';
type CrossingProfiles = [LatitudeCrossing[], LatitudeCrossing[]];
type PairedCrossing = {
  latitude: number;
  times: ReplayTimes;
  longitudes?: Record<ReplaySide, number>;
  estimated?: Record<ReplaySide, boolean>;
};
export type CrossingReplay = {
  from: PairedCrossing;
  to?: PairedCrossing;
  measurements?: Partial<Record<ReplaySide, CrossingLegMeasurement>>;
};
export type GapFixSelection = { side: ReplaySide; times: ReplayTimes };
export type SeasonCrossingSample = NonNullable<LatitudeCrossing['crossing']> & { track: string; name: string };

const degrees = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
const percentages = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 });
const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const signedNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const signedPercentagePoints = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero',
});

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

export function elapsedLabel(millis: number) {
  const minutes = Math.round(millis / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [days && `${days} d`, hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`]
    .filter(Boolean).join(' ') || '<1 min';
}

export function coverageLabel(coverage: number) {
  if (coverage > 0 && coverage < 0.001) return '<0.1%';
  if (coverage < 1 && coverage > 0.999) return '>99.9%';
  return percentages.format(coverage);
}

export function sampledDistanceLabel({ km, observedMillis }: Pick<CrossingLegMeasurement, 'km' | 'observedMillis'>) {
  return observedMillis ? `${kilometres.format(km)} km` : 'Distance unavailable';
}

export function seasonLegIndex(crossings: SeasonCrossingTrack['crossings'] | undefined, from: number, to: number) {
  return crossings?.findIndex((mark, index) => mark.latitude === from && crossings[index + 1]?.latitude === to) ?? -1;
}

export function seasonLegReading(crossings: SeasonCrossingTrack['crossings'], index: number) {
  const start = crossings[index]?.crossing;
  const finish = crossings[index + 1]?.crossing;
  const leg = crossings[index + 1]?.legFromPrevious;
  if (!start || !finish || !leg || finish.time <= start.time) return;
  const elapsed = finish.time - start.time;
  return { start, finish, leg, elapsed, coverage: leg.observedMillis / elapsed };
}

type LegMeasurements = Pick<NonNullable<ReturnType<typeof seasonLegReading>>, 'coverage' | 'elapsed' | 'leg'>;

function differenceLabel(value: number, unit: string, formatter: Intl.NumberFormat) {
  const magnitude = Math.abs(value);
  if (magnitude > 0 && magnitude < 0.05) return `${value < 0 ? '-' : '+'}<0.1 ${unit}`;
  return `${formatter.format(value)} ${unit}`;
}

export function seasonLegDifferences(first: LegMeasurements, second: LegMeasurements) {
  return {
    coverage: 100 * (second.coverage - first.coverage),
    distance: first.leg.observedMillis > 0 && second.leg.observedMillis > 0
      ? second.leg.km - first.leg.km : undefined,
    elapsed: second.elapsed - first.elapsed,
    gaps: second.leg.gapCount - first.leg.gapCount,
  };
}

export function seasonLegDifferenceLabels(first: LegMeasurements, second: LegMeasurements) {
  const { coverage, distance, elapsed, gaps } = seasonLegDifferences(first, second);
  return {
    coverage: differenceLabel(coverage, 'pp', signedPercentagePoints),
    distance: distance === undefined ? 'Unavailable' : differenceLabel(distance, 'km', signedNumbers),
    elapsed: elapsed === 0 ? '0 min' : `${elapsed < 0 ? '-' : '+'}${elapsedLabel(Math.abs(elapsed))}`,
    gaps: signedNumbers.format(gaps),
  };
}

export function pairedCrossing([first, second]: CrossingProfiles, index: number): PairedCrossing | undefined {
  const left = first[index];
  const right = second[index];
  if (!left?.crossing || !right?.crossing || left.latitude !== right.latitude) return;
  return { latitude: left.latitude, times: { left: left.crossing.time, right: right.crossing.time },
    longitudes: { left: left.crossing.longitude, right: right.crossing.longitude },
    estimated: { left: left.crossing.estimated, right: right.crossing.estimated } };
}

export function pairedCrossingLeg(profiles: CrossingProfiles, index: number) {
  const from = pairedCrossing(profiles, index);
  const to = pairedCrossing(profiles, index + 1);
  if (!from || !to || to.times.left <= from.times.left || to.times.right <= from.times.right) return;
  return { from, to, measurements: {
    left: profiles[0][index + 1].legFromPrevious,
    right: profiles[1][index + 1].legFromPrevious,
  } };
}

export function legRouteWindows({ from, to }: CrossingReplay): Record<ReplaySide, RouteWindow> | undefined {
  const startLongitudes = from.longitudes;
  const finishLongitudes = to?.longitudes;
  if (!to || !startLongitudes || !finishLongitudes) return;
  const windowFor = (side: ReplaySide): RouteWindow => ({
    from: { time: from.times[side], longitude: startLongitudes[side], latitude: from.latitude },
    to: { time: to.times[side], longitude: finishLongitudes[side], latitude: to.latitude },
  });
  return { left: windowFor('left'), right: windowFor('right') };
}

export function gapFixTimes({ from, to }: CrossingReplay, side: ReplaySide, time: number): ReplayTimes | undefined {
  if (!to || time < from.times[side] || time > to.times[side]) return;
  const elapsed = time - from.times[side];
  return {
    left: Math.min(from.times.left + elapsed, to.times.left),
    right: Math.min(from.times.right + elapsed, to.times.right),
  };
}

export function overlappingGapIntervals(first: readonly CrossingGap[], second: readonly CrossingGap[]): CrossingGap[] {
  const overlaps: CrossingGap[] = [];
  let left = 0;
  let right = 0;
  while (left < first.length && right < second.length) {
    const firstGap = first[left];
    const secondGap = second[right];
    const from = Math.max(firstGap.from, secondGap.from);
    const to = Math.min(firstGap.to, secondGap.to);
    if (from < to) overlaps.push({ from, to });
    // Gaps arrive in chronological order, so advance whichever one ends first.
    if (firstGap.to <= secondGap.to) left++;
    if (secondGap.to <= firstGap.to) right++;
  }
  return overlaps;
}

export function gapUtcWindow(start: number, elapsed: CrossingGap): CrossingGap {
  return { from: start + elapsed.from, to: start + elapsed.to };
}

export function remainingLeg({ from, to }: CrossingReplay, times: ReplayTimes) {
  if (!to || times.left < from.times.left || times.left > to.times.left
    || times.right < from.times.right || times.right > to.times.right
    || (times.left === to.times.left && times.right === to.times.right)) return;
  return { replayTimes: times, until: to.times };
}

export function sampledDistanceAt(points: readonly DistancePoint[], time: number): number | undefined {
  if (!points.length) return;
  let lower = 0;
  let upper = points.length - 1;
  while (lower < upper) {
    const middle = Math.floor((lower + upper) / 2);
    if (points[middle].time < time) lower = middle + 1;
    else upper = middle;
  }
  const point = points[lower];
  if (lower === 0 || point.time <= time) return point.km;
  const previous = points[lower - 1];
  if (point.gapBefore) return previous.km;
  const fraction = (time - previous.time) / (point.time - previous.time);
  return previous.km + (point.km - previous.km) * fraction;
}

export function resolveCrossingReplay(profiles: CrossingProfiles, reference: CrossingReference): CrossingReplay | undefined {
  const index = profiles[0].findIndex(mark => mark.latitude === reference.from);
  if (reference.to === undefined) {
    const from = pairedCrossing(profiles, index);
    if (from) return { from };
    return;
  }
  const leg = pairedCrossingLeg(profiles, index);
  if (leg?.to.latitude === reference.to) return leg;
}
