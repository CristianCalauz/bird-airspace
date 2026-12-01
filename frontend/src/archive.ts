import type { CrossingReference } from './crossingSamples';

export type Observation = { time: number; longitude: number; latitude: number; altitudeM?: number };

export type Bird = {
  id: string;
  name: string;
  start: number;
  end: number;
  observations: number;
};

type Season = {
  start: number;
  end: number;
  maxGapMillis: number;
  observations: number;
  bounds: { west: number; south: number; east: number; north: number };
  birds: Bird[];
};

export type BirdTrack = Bird & { colour: string; points: Observation[]; segments: Observation[][] };
export type Archive = Season & { tracks: BirdTrack[] };
export type Species = { id: string; name: string; plural: string; scientificName: string };
export type MapRegion = 'western-flyway' | 'eastern-flyway' | 'kosovo-flyway' | 'west-africa' | 'west-central-africa' | 'baltic-flyway';
export type AltitudeReference = 'mean-sea-level' | 'unspecified';
export type MigrationSeason = {
  id: string; label: string; heading: string; description: string; hasWind: boolean; species: Species; region: MapRegion;
  altitudeReference?: AltitudeReference;
};
export type Cohort = { id: string; label: string; season: MigrationSeason; birds: Bird[] };
export type ArchiveImportReport = {
  elapsedMs: number;
  tasks: {
    cohort: string; label: string; startedMs: number; finishedMs: number; virtual: boolean;
    observations: number; birds: number; invalidRows: number; duplicateRows: number;
  }[];
};
export type TrackCoverage = {
  cellDegrees: number;
  birdCount: number;
  cells: { west: number; south: number; birds: number }[];
};
export type WindField = {
  day: string;
  pressureHpa: number;
  gridDegrees: number;
  vectors: { longitude: number; latitude: number; eastward: number; northward: number }[];
};
export type WindSample = {
  day: string;
  pressureHpa: number;
  gridDegrees: number;
  vector: WindField['vectors'][number];
  speedMs: number;
  towardDegrees: number | null;
};
export type StopoverWindSeries = {
  pressureHpa: number;
  gridDegrees: number;
  longitude: number;
  latitude: number;
  readings: { day: string; speedMs: number | null; towardDegrees: number | null }[];
};
export type RouteWindProfile = {
  pressureHpa: number;
  gridDegrees: number;
  points: { time: number; speedMs: number; gapBefore: boolean }[];
};
export type AlongTrackWindProfile = {
  pressureHpa: number;
  gridDegrees: number;
  minDistanceKm: number;
  maxGapMillis: number;
  points: { time: number; to: number; alongTrackMs: number; gapBefore: boolean }[];
};
type AltitudeReading = { time: number; altitudeM: number; gapBefore: boolean };
export type RouteAltitudeProfile = { points: AltitudeReading[]; peak: AltitudeReading | null };
export type DailyMovementProfile = {
  maxGapMillis: number;
  points: { time: number; km: number; observedMillis: number; segments: number; gapBefore: boolean }[];
};
export type DaylightProfile = {
  points: { time: number; fixes: number; nightFixes: number; firstNightAt: number | null; gapBefore: boolean }[];
};
export type DailyGroundSpeedProfile = {
  maxGapMillis: number;
  points: { time: number; kmPerHour: number; observedMillis: number; segments: number; gapBefore: boolean }[];
};
export type GroundSpeedSegment = { from: number; to: number; kmPerHour: number };
export type CrossingDirection = 'southbound' | 'northbound';
export type DistancePoint = { time: number; km: number; gapBefore: boolean };
export type CrossingGap = { from: number; to: number };
export type CrossingLegMeasurement = { km: number; observedMillis: number; gaps?: CrossingGap[]; distancePoints?: DistancePoint[] };
export type LatitudeCrossing = {
  latitude: number;
  crossing: { time: number; longitude: number; estimated: boolean } | null;
  legFromPrevious?: CrossingLegMeasurement;
};
type SeasonLegSummary = Pick<CrossingLegMeasurement, 'km' | 'observedMillis'> & { gapCount: number };
type SeasonCrossing = Omit<LatitudeCrossing, 'legFromPrevious'> & { legFromPrevious?: SeasonLegSummary };
export type SeasonCrossingTrack = { track: string; name: string; crossings: SeasonCrossing[] };
export type SeasonLegRoute = {
  track: string;
  name: string;
  route: { from: Observation; to: Observation; segments: Observation[][] };
};
export type DailySeparation = {
  day: number;
  leftTime: number;
  rightTime: number;
  leftPhase: Position['phase'];
  rightPhase: Position['phase'];
  km: number | null;
};
export type SeparationSampling = 'day-start' | 'first-available' | 'closest';
export type SeasonPair = { left: string; right: string; time: number; day: number; km: number; estimated: boolean };
export type SeasonPairRanking = { birdCount: number; pairCount: number; pairs: SeasonPair[] };
export type SeasonPairDay = { date: string; sampledPairs: number; within1Km: number; within10Km: number; within100Km: number };
export type SeasonPairDaySeries = { pairCount: number; days: SeasonPairDay[] };
export type SeasonPairRecurrence = {
  withinKm: number;
  pairCount: number;
  pairs: { closest: SeasonPair; closeDays: number; sampledDays: number }[];
};
export type SeasonPairHistoryDay = { date: string; sample: SeasonPair | null; close: boolean };
export type SeasonPairHistory = { withinKm: number; longestRun: number; days: SeasonPairHistoryDay[] };
export const SEASON_PAIR_THRESHOLDS = { within1Km: 1, within10Km: 10, within100Km: 100 } as const;
export type SeasonAnalysis = { access: 'built' | 'shared' | 'cached'; buildMs: number; queryMs: number };
export type SeasonPairResponse = { ranking: SeasonPairRanking; analysis: SeasonAnalysis | undefined };

export function formatSeparation(km: number, kilometres: Intl.NumberFormat): string {
  if (km > 0 && km < 0.001) return 'Under 1 m';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${kilometres.format(km)} km`;
}
export type PositionWindow = { from: number; through: number };
export type IntradayDistance = { offset: number; km: number; estimated: boolean };
export type DayCoverage = Record<'left' | 'right' | 'shared', PositionWindow[]> & { distance: IntradayDistance[][] };

export function altitudeReferenceLabel(reference?: AltitudeReference): string {
  return reference === 'mean-sea-level' ? 'Metres above mean sea level' : 'Metres with an unspecified vertical reference';
}
export type Stopover = {
  from: number;
  to: number;
  longitude: number;
  latitude: number;
  observations: number;
  wind?: WindSample | null;
};
export type Journey = {
  totalKm: number;
  points: DistancePoint[];
  stopovers: Stopover[];
  stopoverRadiusKm: number;
  stopoverMinHours: number;
};
export type Position =
  | { phase: 'waiting' }
  | { phase: 'recorded' | 'estimated' | 'gap' | 'ended'; coordinates: [number, number]; lastFix: Observation };

const COLOURS = ['#f2cd76', '#9ad3f0', '#86e7b2', '#eba7b6'];

async function readResponse(url: string, signal: AbortSignal): Promise<Response> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Archive request returned HTTP ${response.status}`);
  return response;
}

async function readJson<T>(url: string, signal: AbortSignal): Promise<T> {
  return (await readResponse(url, signal)).json() as Promise<T>;
}

export function loadCohorts(signal: AbortSignal): Promise<Cohort[]> {
  return readJson<Cohort[]>('/api/cohorts', signal);
}

export function loadArchiveImports(signal: AbortSignal): Promise<ArchiveImportReport> {
  return readJson<ArchiveImportReport>('/api/archive-imports', signal);
}

export function loadTrackCoverage(season: string, signal: AbortSignal): Promise<TrackCoverage> {
  return readJson<TrackCoverage>(`/api/track-coverage?${new URLSearchParams({ season })}`, signal);
}

function seasonPairQuery(season: string, bird: string, dates: { from: string; through: string }) {
  const query = new URLSearchParams({ season });
  if (bird) query.set('bird', bird);
  if (dates.from) query.set('from', dates.from);
  if (dates.through) query.set('through', dates.through);
  return query;
}

export async function loadSeasonPairs(season: string, bird: string, dates: { from: string; through: string },
  signal: AbortSignal): Promise<SeasonPairResponse> {
  const { data: ranking, analysis } = await readTimedSeasonQuery<SeasonPairRanking>(
    `/api/season-pairs?${seasonPairQuery(season, bird, dates)}`, signal);
  return { ranking, analysis };
}

export function loadSeasonPairDays(season: string, bird: string, dates: { from: string; through: string }, signal: AbortSignal) {
  return readTimedSeasonQuery<SeasonPairDaySeries>(`/api/season-pair-days?${seasonPairQuery(season, bird, dates)}`, signal);
}

export function loadSeasonPairRecurrence(season: string, bird: string, dates: { from: string; through: string },
  withinKm: number, signal: AbortSignal) {
  const query = seasonPairQuery(season, bird, dates);
  query.set('withinKm', String(withinKm));
  return readTimedSeasonQuery<SeasonPairRecurrence>(`/api/season-pair-recurrence?${query}`, signal);
}

export function seasonPairHistoryPath(season: string, pair: SeasonPair, dates: { from: string; through: string },
  withinKm: number, format: 'json' | 'csv' = 'json') {
  const query = seasonPairQuery(season, '', dates);
  query.set('left', pair.left);
  query.set('right', pair.right);
  query.set('withinKm', String(withinKm));
  if (format === 'csv') query.set('format', format);
  return `/api/season-pair-history?${query}`;
}

export function loadSeasonPairHistory(season: string, pair: SeasonPair, dates: { from: string; through: string },
  withinKm: number, signal: AbortSignal) {
  return readJson<SeasonPairHistory>(seasonPairHistoryPath(season, pair, dates, withinKm), signal);
}

async function readTimedSeasonQuery<T>(url: string, signal: AbortSignal) {
  const response = await readResponse(url, signal);
  const data = await response.json() as T;
  return { data, analysis: seasonAnalysis(response.headers.get('Server-Timing') ?? '') };
}

function seasonAnalysis(timing: string): SeasonAnalysis | undefined {
  const index = /(?:^|,)\s*season-index;desc=(\w+);dur=(\d+(?:\.\d+)?)(?=\s*(?:,|$))/.exec(timing);
  const query = /(?:^|,)\s*season-(?:rank|count|repeat);dur=(\d+(?:\.\d+)?)(?=\s*(?:,|$))/.exec(timing);
  if (!index || !query) return;
  const access = index[1];
  if (access === 'built' || access === 'shared' || access === 'cached') {
    return { access, buildMs: Number(index[2]), queryMs: Number(query[1]) };
  }
}

export function loadWind(day: string, signal: AbortSignal): Promise<WindField> {
  return readJson<WindField>(`/api/wind?${new URLSearchParams({ day })}`, signal);
}

export function loadStopoverWind(cohort: string, birdId: string, from: number, signal: AbortSignal): Promise<StopoverWindSeries> {
  const query = new URLSearchParams({ cohort });
  return readJson<StopoverWindSeries>(`/api/birds/${encodeURIComponent(birdId)}/stopovers/${from}/wind?${query}`, signal);
}

export function loadJourney(cohort: string, birdId: string, signal: AbortSignal): Promise<Journey> {
  const query = new URLSearchParams({ cohort });
  return readJson<Journey>(`/api/birds/${encodeURIComponent(birdId)}/journey?${query}`, signal);
}

export function loadWindProfile(cohort: string, birdId: string, signal: AbortSignal): Promise<RouteWindProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<RouteWindProfile>(`/api/birds/${encodeURIComponent(birdId)}/wind-profile?${query}`, signal);
}

export function loadAlongTrackWind(cohort: string, birdId: string, signal: AbortSignal): Promise<AlongTrackWindProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<AlongTrackWindProfile>(`/api/birds/${encodeURIComponent(birdId)}/along-track-wind?${query}`, signal);
}

export function loadAltitudeProfile(cohort: string, birdId: string, signal: AbortSignal): Promise<RouteAltitudeProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<RouteAltitudeProfile>(`/api/birds/${encodeURIComponent(birdId)}/altitude-profile?${query}`, signal);
}

export function loadDailyMovement(cohort: string, birdId: string, signal: AbortSignal): Promise<DailyMovementProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<DailyMovementProfile>(`/api/birds/${encodeURIComponent(birdId)}/daily-movement?${query}`, signal);
}

export function loadDailyDaylight(cohort: string, birdId: string, signal: AbortSignal): Promise<DaylightProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<DaylightProfile>(`/api/birds/${encodeURIComponent(birdId)}/daily-daylight?${query}`, signal);
}

export function loadDailyGroundSpeed(cohort: string, birdId: string, signal: AbortSignal): Promise<DailyGroundSpeedProfile> {
  const query = new URLSearchParams({ cohort });
  return readJson<DailyGroundSpeedProfile>(`/api/birds/${encodeURIComponent(birdId)}/daily-ground-speed?${query}`, signal);
}

function setCrossingLatitudes(query: URLSearchParams, latitudes?: CrossingReference) {
  if (!latitudes) return;
  query.set('latitude', String(latitudes.from));
  if (latitudes.to !== undefined) query.set('toLatitude', String(latitudes.to));
}

export function loadLatitudeCrossings(cohort: string, birdId: string, direction: CrossingDirection, latitudes: CrossingReference | undefined,
  signal: AbortSignal): Promise<LatitudeCrossing[]> {
  const query = new URLSearchParams({ cohort, direction, includeLegs: 'true' });
  setCrossingLatitudes(query, latitudes);
  return readJson<LatitudeCrossing[]>(`/api/birds/${encodeURIComponent(birdId)}/latitude-crossings?${query}`, signal);
}

export function loadSeasonCrossings(season: string, direction: CrossingDirection, latitudes: CrossingReference | undefined,
  includeLegs: boolean, signal: AbortSignal): Promise<SeasonCrossingTrack[]> {
  const query = new URLSearchParams({ season, direction });
  if (includeLegs) query.set('includeLegs', 'true');
  setCrossingLatitudes(query, latitudes);
  return readJson<SeasonCrossingTrack[]>(`/api/season-crossings?${query}`, signal);
}

export function loadSeasonLegRoutes(season: string, direction: CrossingDirection, from: number, to: number, signal: AbortSignal) {
  const query = new URLSearchParams({ season, direction, latitude: String(from), toLatitude: String(to) });
  return readJson<SeasonLegRoute[]>(`/api/season-leg-routes?${query}`, signal);
}

export function loadJourneySeparation(left: string, right: string, sample: SeparationSampling, calendar: boolean, signal: AbortSignal): Promise<DailySeparation[]> {
  const query = new URLSearchParams({ left, right });
  if (sample !== 'day-start') query.set('sample', sample);
  if (calendar) query.set('align', 'calendar');
  return readJson<DailySeparation[]>(`/api/journey-separation?${query}`, signal);
}

export function loadGroundSpeed(cohort: string, birdId: string, signal: AbortSignal): Promise<GroundSpeedSegment[]> {
  return readJson<GroundSpeedSegment[]>(`/api/birds/${encodeURIComponent(birdId)}/ground-speed?${new URLSearchParams({ cohort })}`, signal);
}

export function loadJourneyCoverage(left: string, right: string, day: number, calendar: boolean, signal: AbortSignal): Promise<DayCoverage> {
  const query = new URLSearchParams({ left, right, day: String(day), distance: 'true' });
  if (calendar) query.set('align', 'calendar');
  return readJson<DayCoverage>(`/api/journey-coverage?${query}`, signal);
}

export async function loadArchive(cohort: string, signal: AbortSignal, birdId?: string): Promise<Archive> {
  const season = await readJson<Season>(`/api/season?${new URLSearchParams({ cohort })}`, signal);
  const birds = birdId === undefined ? season.birds : season.birds.filter(bird => bird.id === birdId);
  if (!birds.length) throw new Error('The track group has no matching bird');
  const tracks = await Promise.all(birds.map(async (bird, index) => {
    const window = new URLSearchParams({ cohort, from: String(bird.start), to: String(bird.end) });
    const points = await readJson<Observation[]>(`/api/birds/${encodeURIComponent(bird.id)}/track?${window}`, signal);
    const segments: Observation[][] = [];
    for (const point of points) {
      const current = segments.at(-1);
      if (!current || point.time - current[current.length - 1].time > season.maxGapMillis) {
        segments.push([point]);
      } else {
        current.push(point);
      }
    }
    return { ...bird, colour: COLOURS[index % COLOURS.length], points, segments };
  }));
  if (birdId === undefined) return { ...season, tracks };

  const [track] = tracks;
  const bounds = { west: 180, south: 90, east: -180, north: -90 };
  for (const point of track.points) {
    bounds.west = Math.min(bounds.west, point.longitude);
    bounds.south = Math.min(bounds.south, point.latitude);
    bounds.east = Math.max(bounds.east, point.longitude);
    bounds.north = Math.max(bounds.north, point.latitude);
  }
  return { ...season, start: track.start, end: track.end, observations: track.observations, bounds, birds, tracks };
}

export function positionAt(track: BirdTrack, time: number, maxGapMillis: number): Position {
  const points = track.points;
  let lower = 0;
  let upper = points.length;
  while (lower < upper) {
    const middle = Math.floor((lower + upper) / 2);
    if (points[middle].time <= time) lower = middle + 1;
    else upper = middle;
  }

  const lastFix = points[lower - 1];
  if (!lastFix) return { phase: 'waiting' };
  const coordinates: [number, number] = [lastFix.longitude, lastFix.latitude];
  if (lastFix.time === time) return { phase: 'recorded', coordinates, lastFix };
  const nextFix = points[lower];
  if (!nextFix) return { phase: 'ended', coordinates, lastFix };
  const interval = nextFix.time - lastFix.time;
  if (interval > maxGapMillis) return { phase: 'gap', coordinates, lastFix };

  const fraction = (time - lastFix.time) / interval;
  return {
    phase: 'estimated',
    coordinates: [
      lastFix.longitude + (nextFix.longitude - lastFix.longitude) * fraction,
      lastFix.latitude + (nextFix.latitude - lastFix.latitude) * fraction,
    ],
    lastFix,
  };
}
