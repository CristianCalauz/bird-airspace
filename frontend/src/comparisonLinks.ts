import type { Bird, Cohort, CrossingDirection, CrossingGap, SeasonPair, SeparationSampling } from './archive';
import { followsCrossingDirection, isCrossingLatitude, type CrossingLegMetric, type CrossingReference } from './crossingSamples';
import type { MatchedLegView } from './mapScale';
import { DEFAULT_REPLAY_SPEED, DEFAULT_WRITER_OPTIONS, PAIRED_REPLAY_SPEEDS, UTC_DAY_MS, type WriterComparisonOptions } from './replay';
import { SEASON_HEATMAP_BANDS, type SeasonHeatmapBand } from './seasonLegCoverage';

export type Alignment = 'calendar' | 'elapsed';
export type Metric = 'distance' | 'movement' | 'ground-speed' | 'wind' | 'along-track-wind' | 'altitude' | 'night-fixes' | 'latitude-crossings' | 'separation';
export type ComparisonView = 'chart' | 'paired' | 'streams';
const DIAGNOSTIC_PANELS = ['timeline', 'pool', 'scheduling'] as const;
export type DiagnosticPanel = typeof DIAGNOSTIC_PANELS[number];
export type ComparisonLayer = 'movement' | 'speed' | 'wind' | 'direction' | 'altitude' | 'daylight';
export type ReplaySide = 'left' | 'right';
export type PositionFocus = 'positions' | 'follow';
export type ReplayTimes = { left: number; right: number };
export type ComparisonRouteInspection = { track: string; gapId?: string; comparedTrack?: string; overlap?: CrossingGap };
export type SeasonRankingSelection = {
  season: string;
  metric: 'distance' | 'coverage';
  from: number;
  to: number;
  map?: { tracks: string[]; gapId?: string; coverage?: boolean; minCoverage?: number };
  heatmap?: { band?: SeasonHeatmapBand };
  comparisonSeason?: string;
  comparisonView?: 'changes';
  comparisonMap?: { inspection?: ComparisonRouteInspection };
};
export type ComparisonSelection = {
  left: string;
  right: string;
  metric: Metric;
  alignment?: Alignment;
  view: ComparisonView;
  panels?: DiagnosticPanel[];
  writerOptions?: WriterComparisonOptions;
  layer?: ComparisonLayer;
  layout?: 'shared';
  focus?: PositionFocus;
  windFrom?: ReplaySide;
  daylightFrom?: ReplaySide;
  replayWindDates?: boolean;
  sample?: Exclude<SeparationSampling, 'day-start'>;
  crossingDirection?: CrossingDirection;
  legMetric?: CrossingLegMetric;
  customLatitudes?: CrossingReference;
  seasonRanking?: SeasonRankingSelection;
  seasonReplayOrigin?: SeasonReplayOrigin;
  crossingReference?: CrossingReference;
  matchedLegView?: MatchedLegView;
  coverage?: 'day';
  day?: number;
  offsetMillis?: number;
  calendarTime?: number;
  calendarDay?: number;
  replayTimes?: ReplayTimes;
  replaySpeed?: number;
};
export type SeasonReplayOrigin = Pick<ComparisonSelection, 'left' | 'right' | 'alignment' | 'crossingDirection' | 'customLatitudes' | 'legMetric'>
  & { seasonRanking: SeasonRankingSelection };

const JAVA_REPLAY_DEMO = {
  left: 'first/linus-b', right: 'crane-2016/crane-15015', metric: 'distance', alignment: 'elapsed', view: 'streams',
  panels: ['timeline'],
} satisfies ComparisonSelection;

export function javaDemoUrl(): URL {
  const url = new URL(window.location.href);
  url.search = '?demo=java';
  url.hash = 'paired-replay';
  return url;
}

const replayDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function calendarReplayRange(left: Bird, right: Bird) {
  const start = Math.max(left.start, right.start);
  const end = Math.min(left.end, right.end);
  return start <= end ? { start, end } : undefined;
}

export function calendarReplayLabel(time: number): string {
  const hours = new Date(time).toISOString().slice(11, 23).replace(/\.000$/, '');
  return `${replayDate.format(time)}, ${hours} UTC`;
}

export function utcDayIndex(time: number, start: number): number {
  return Math.floor(time / UTC_DAY_MS) - Math.floor(start / UTC_DAY_MS);
}

function sharedReplayDuration(left: Bird, right: Bird): number {
  return Math.min(left.end - left.start, right.end - right.start);
}

export function lastSharedReplayDay(left: Bird, right: Bird): number {
  return Math.floor(sharedReplayDuration(left, right) / UTC_DAY_MS);
}

export function withinDayLabel(offsetMillis: number): string {
  return new Date(offsetMillis).toISOString().slice(11, 23).replace(/\.000$/, '');
}

function unsignedInteger(value: string): number {
  const parsed = /^\d+$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(parsed) ? parsed : NaN;
}

function boundedReplayTime(value: string | null, range?: { start: number; end: number }) {
  if (value === null || !range) return undefined;
  const time = Date.parse(value);
  return time >= range.start && time <= range.end && new Date(time).toISOString() === value ? time : undefined;
}

function crossingLatitude(value: string | null) {
  const degrees = Number(value);
  return String(degrees) === value && isCrossingLatitude(degrees) ? degrees : undefined;
}

function crossingReference(query: URLSearchParams): CrossingReference | undefined {
  const from = crossingLatitude(query.get('crossingFrom'));
  const requestedEnd = query.get('crossingTo');
  const to = crossingLatitude(requestedEnd);
  if (from === undefined || (requestedEnd !== null && to === undefined)) return;
  return { from, to };
}

function readSeasonGap(value: string | null, tracks: string[]) {
  if (!value) return;
  const separator = value.lastIndexOf('/');
  const stamp = value.slice(separator + 1);
  const time = unsignedInteger(stamp);
  if (tracks.includes(value.slice(0, separator)) && Number.isFinite(time) && String(time) === stamp) return value;
}

function readSeasonOverlap(value: string | null): CrossingGap | undefined {
  const endpoints = value?.split('/');
  if (endpoints?.length !== 2) return;
  const [start, end] = endpoints;
  const from = unsignedInteger(start);
  const to = unsignedInteger(end);
  if (from < to && String(from) === start && String(to) === end) return { from, to };
}

function seasonTrackKeys(cohorts: Cohort[], seasons: string[]) {
  return new Set(cohorts.filter(cohort => seasons.includes(cohort.season.id))
    .flatMap(cohort => cohort.birds.map(bird => `${cohort.id}/${bird.id}`)));
}

function readSeasonRanking(query: URLSearchParams, cohorts: Cohort[], direction: CrossingDirection,
  customLatitudes?: CrossingReference): SeasonRankingSelection | undefined {
  const season = query.get('crossingSeason');
  const metric = query.get('seasonLegMetric');
  const from = crossingLatitude(query.get('seasonLegFrom'));
  const to = crossingLatitude(query.get('seasonLegTo'));
  if (!season || !cohorts.some(cohort => cohort.season.id === season)) return;
  if (metric !== 'distance' && metric !== 'coverage') return;
  if (from === undefined || to === undefined || !followsCrossingDirection(from, to, direction)) return;
  if (customLatitudes && (from !== customLatitudes.from || to !== customLatitudes.to)) return;
  const ranking: SeasonRankingSelection = { season, metric, from, to };
  const comparisonSeason = query.get('seasonLegCompare');
  if (comparisonSeason && comparisonSeason !== season && cohorts.some(cohort => cohort.season.id === comparisonSeason)) {
    ranking.comparisonSeason = comparisonSeason;
    if (query.get('seasonLegCompareView') === 'changes') ranking.comparisonView = 'changes';
    if (query.get('seasonLegCompareMap') === '1') {
      const available = seasonTrackKeys(cohorts, [season, comparisonSeason]);
      const track = query.get('seasonLegCompareTrack');
      const compared = query.get('seasonLegCompareWith');
      const comparedTrack = compared && compared !== track && available.has(compared) ? compared : undefined;
      const inspection = track && available.has(track) ? {
        track,
        gapId: readSeasonGap(query.get('seasonLegCompareGap'), [track]),
        comparedTrack,
        overlap: comparedTrack ? readSeasonOverlap(query.get('seasonLegCompareOverlap')) : undefined,
      } : undefined;
      ranking.comparisonMap = { inspection };
    }
  }
  if (query.get('seasonLegHeatmap') === '1') {
    const requestedBand = query.get('seasonLegHeatmapBand');
    ranking.heatmap = { band: SEASON_HEATMAP_BANDS.find(band => band.id === requestedBand)?.id };
  }
  if (query.get('seasonLegMap') !== '1') return ranking;

  const available = seasonTrackKeys(cohorts, [season]);
  const tracks = [...new Set(query.getAll('seasonLegTrack').filter(track => available.has(track)))];
  const gapId = readSeasonGap(query.get('seasonLegGap'), tracks);
  const minimum = unsignedInteger(query.get('seasonLegMinCoverage') ?? '');
  return { ...ranking, map: {
    tracks, gapId, coverage: query.get('seasonLegColours') === 'coverage', minCoverage: minimum <= 100 ? minimum : undefined,
  } };
}

function requestedComparison(search: string) {
  const query = new URLSearchParams(search);
  const demo = query.get('demo') === 'java' && !query.has('left') && !query.has('right') ? JAVA_REPLAY_DEMO : undefined;
  const left = query.get('left') ?? demo?.left;
  const right = query.get('right') ?? demo?.right;
  const requestedView = query.get('view') ?? demo?.view;
  const view: ComparisonView = requestedView === 'paired' || requestedView === 'streams' ? requestedView : 'chart';
  return { query, demo, left, right, view };
}

export function hasPairedComparisonRequest(search: string): boolean {
  const { left, right, view } = requestedComparison(search);
  return Boolean(left && right && left !== right && view !== 'chart');
}

export function matchingSeasonReplayOrigin(selection: ComparisonSelection): SeasonReplayOrigin | undefined {
  const origin = selection.seasonReplayOrigin;
  const ranking = origin?.seasonRanking;
  const inspection = ranking?.comparisonMap?.inspection;
  const reference = selection.crossingReference;
  if (selection.view !== 'chart' && selection.metric === 'latitude-crossings' && reference && ranking
    && inspection?.track === selection.left && inspection.comparedTrack === selection.right
    && ranking.from === reference.from && ranking.to === reference.to
    && (origin?.crossingDirection ?? 'southbound') === (selection.crossingDirection ?? 'southbound')) return origin;
}

function readSeasonReplayOrigin(value: string, cohorts: Cohort[]): SeasonReplayOrigin | undefined {
  const query = new URLSearchParams(value);
  if (query.has('view') || query.get('chart') !== 'latitude-crossings') return;
  const source = readComparisonLink(query.toString(), cohorts);
  if (!source?.seasonRanking) return;
  const { left, right, alignment, crossingDirection, customLatitudes, legMetric, seasonRanking } = source;
  return { left, right, alignment, crossingDirection, customLatitudes, legMetric, seasonRanking };
}

export function readComparisonLink(search: string, cohorts: Cohort[]): ComparisonSelection | undefined {
  const { query, demo, left, right, view } = requestedComparison(search);
  if (!left || !right || left === right) return;
  const available = new Map<string, Bird>(cohorts.flatMap(cohort => cohort.birds.map(bird => [`${cohort.id}/${bird.id}`, bird] as const)));
  const first = available.get(left);
  const second = available.get(right);
  if (!first || !second) return;

  const align = query.get('align') ?? demo?.alignment;
  const metric = query.get('chart') ?? demo?.metric;
  const legMetric = query.get('legMetric');
  const crossingDirection = metric === 'latitude-crossings' && query.get('direction') === 'northbound' ? 'northbound' : undefined;
  const startLatitude = metric === 'latitude-crossings' ? crossingLatitude(query.get('latitude')) : undefined;
  const finishLatitude = crossingLatitude(query.get('toLatitude'));
  const customLatitudes = startLatitude === undefined ? undefined : {
    from: startLatitude,
    to: finishLatitude !== undefined && followsCrossingDirection(startLatitude, finishLatitude, crossingDirection ?? 'southbound')
      ? finishLatitude : undefined,
  };
  const sample = query.get('sample');
  const requestedPanels = query.get('panels')?.split(',');
  const panels = requestedPanels ? DIAGNOSTIC_PANELS.filter(panel => requestedPanels.includes(panel)) : demo?.panels;
  const requestedWorkers = unsignedInteger(query.get('platformWorkers') ?? '');
  const layout = view !== 'chart' && query.get('layout') === 'shared' ? 'shared' : undefined;
  const reference = view !== 'chart' && metric === 'latitude-crossings' ? crossingReference(query) : undefined;
  const focus = query.get('focus');
  const layer = query.get('layer');
  const windFrom = query.get('windFrom');
  const daylightFrom = query.get('daylightFrom');
  const requestedDay = unsignedInteger(query.get('day') ?? '0');
  const lastDay = lastSharedReplayDay(first, second);
  const day = view !== 'chart' && requestedDay > 0 ? Math.min(requestedDay, lastDay) : undefined;
  const offset = unsignedInteger(query.get('offset') ?? '');
  const offsetMillis = view !== 'chart' && requestedDay <= lastDay && offset > 0 && offset < UTC_DAY_MS
    && requestedDay * UTC_DAY_MS + offset <= sharedReplayDuration(first, second) ? offset : undefined;
  const range = calendarReplayRange(first, second);
  const calendarTime = view !== 'chart' ? boundedReplayTime(query.get('replayAt'), range) : undefined;
  const leftTime = view !== 'chart' ? boundedReplayTime(query.get('leftAt'), first) : undefined;
  const rightTime = view !== 'chart' ? boundedReplayTime(query.get('rightAt'), second) : undefined;
  const requestedCalendarDay = unsignedInteger(query.get('sampleDay') ?? '');
  const calendarDay = metric === 'separation' && align === 'calendar' && range
    && requestedCalendarDay <= utcDayIndex(range.end, range.start) ? requestedCalendarDay : undefined;
  const selection: ComparisonSelection = {
    left,
    right,
    metric: metric === 'movement' || metric === 'ground-speed' || metric === 'wind'
      || metric === 'along-track-wind' || metric === 'altitude' || metric === 'night-fixes'
      || metric === 'latitude-crossings' || metric === 'separation' ? metric : 'distance',
    alignment: align === 'calendar' || align === 'elapsed' ? align : undefined,
    view,
    replaySpeed: PAIRED_REPLAY_SPEEDS.find(option => String(option.value) === query.get('speed'))?.value,
    panels: view === 'streams' ? panels : undefined,
    writerOptions: view === 'streams' ? {
      workload: query.get('workload') === 'season' ? 'season' : DEFAULT_WRITER_OPTIONS.workload,
      platformWorkers: requestedWorkers >= 1 && requestedWorkers <= 3 ? requestedWorkers : DEFAULT_WRITER_OPTIONS.platformWorkers,
    } : undefined,
    layer: view !== 'chart' && (layer === 'movement' || layer === 'speed' || layer === 'wind'
      || layer === 'direction' || layer === 'altitude' || layer === 'daylight') ? layer : undefined,
    layout,
    focus: layout && (focus === 'positions' || focus === 'follow') ? focus : undefined,
    windFrom: layout && layer === 'wind' && (windFrom === 'left' || windFrom === 'right') ? windFrom : undefined,
    daylightFrom: layout && layer === 'daylight' && (daylightFrom === 'left' || daylightFrom === 'right') ? daylightFrom : undefined,
    replayWindDates: layout === 'shared' && layer === 'wind' && query.get('windReadings') === 'replays',
    sample: metric === 'separation' && (sample === 'first-available' || sample === 'closest') ? sample : undefined,
    crossingDirection,
    legMetric: metric === 'latitude-crossings' && (legMetric === 'distance' || legMetric === 'coverage') ? legMetric : undefined,
    customLatitudes,
    seasonRanking: view === 'chart' && metric === 'latitude-crossings'
      ? readSeasonRanking(query, cohorts, crossingDirection ?? 'southbound', customLatitudes) : undefined,
    crossingReference: reference,
    matchedLegView: !layout && reference?.to !== undefined && query.get('scale') === 'matched' ? {
      left: query.get('leftProjection') === 'globe' ? 'globe' : 'mercator',
      right: query.get('rightProjection') === 'globe' ? 'globe' : 'mercator',
    } : undefined,
    coverage: metric === 'separation' && query.get('coverage') === 'day' ? 'day' : undefined,
    day,
    offsetMillis,
    calendarTime,
    calendarDay,
    replayTimes: leftTime !== undefined && rightTime !== undefined ? { left: leftTime, right: rightTime } : undefined,
  };
  const seasonSource = query.get('seasonSource');
  if (reference?.to !== undefined && seasonSource) {
    selection.seasonReplayOrigin = readSeasonReplayOrigin(seasonSource, cohorts);
    selection.seasonReplayOrigin = matchingSeasonReplayOrigin(selection);
  }
  return selection;
}

export function comparisonUrl(selection: ComparisonSelection): URL {
  const url = new URL(window.location.href);
  const ranking = selection.view === 'chart' && selection.metric === 'latitude-crossings' ? selection.seasonRanking : undefined;
  url.search = '';
  url.hash = ranking ? 'season-crossings' : selection.view === 'chart' ? 'comparison-title' : 'paired-replay';
  url.searchParams.set('left', selection.left);
  url.searchParams.set('right', selection.right);
  url.searchParams.set('chart', selection.metric);
  if (selection.alignment) url.searchParams.set('align', selection.alignment);
  if (selection.replaySpeed !== undefined && selection.replaySpeed !== DEFAULT_REPLAY_SPEED) {
    url.searchParams.set('speed', String(selection.replaySpeed));
  }
  if (selection.metric === 'separation' && selection.sample) url.searchParams.set('sample', selection.sample);
  if (selection.metric === 'latitude-crossings' && selection.crossingDirection === 'northbound') url.searchParams.set('direction', 'northbound');
  if (selection.metric === 'latitude-crossings' && selection.legMetric && selection.legMetric !== 'duration') {
    url.searchParams.set('legMetric', selection.legMetric);
  }
  if (selection.metric === 'latitude-crossings' && selection.customLatitudes) {
    const { from, to } = selection.customLatitudes;
    url.searchParams.set('latitude', String(from));
    if (to !== undefined) url.searchParams.set('toLatitude', String(to));
  }
  if (ranking) {
    url.searchParams.set('crossingSeason', ranking.season);
    url.searchParams.set('seasonLegMetric', ranking.metric);
    url.searchParams.set('seasonLegFrom', String(ranking.from));
    url.searchParams.set('seasonLegTo', String(ranking.to));
    if (ranking.comparisonSeason) {
      url.searchParams.set('seasonLegCompare', ranking.comparisonSeason);
      if (ranking.comparisonView === 'changes') url.searchParams.set('seasonLegCompareView', 'changes');
      if (ranking.comparisonMap) {
        url.searchParams.set('seasonLegCompareMap', '1');
        const inspection = ranking.comparisonMap.inspection;
        if (inspection) {
          url.searchParams.set('seasonLegCompareTrack', inspection.track);
          if (inspection.gapId) url.searchParams.set('seasonLegCompareGap', inspection.gapId);
          if (inspection.comparedTrack) {
            url.searchParams.set('seasonLegCompareWith', inspection.comparedTrack);
            const overlap = inspection.overlap;
            if (overlap) url.searchParams.set('seasonLegCompareOverlap', `${overlap.from}/${overlap.to}`);
          }
        }
      }
    }
    if (ranking.heatmap) {
      url.searchParams.set('seasonLegHeatmap', '1');
      if (ranking.heatmap.band) url.searchParams.set('seasonLegHeatmapBand', ranking.heatmap.band);
    }
    if (ranking.map) {
      url.searchParams.set('seasonLegMap', '1');
      ranking.map.tracks.forEach(track => url.searchParams.append('seasonLegTrack', track));
      if (ranking.map.gapId) url.searchParams.set('seasonLegGap', ranking.map.gapId);
      if (ranking.map.coverage) url.searchParams.set('seasonLegColours', 'coverage');
      if (ranking.map.minCoverage) url.searchParams.set('seasonLegMinCoverage', String(ranking.map.minCoverage));
    }
  }
  if (selection.metric === 'separation' && selection.coverage) url.searchParams.set('coverage', selection.coverage);
  if (selection.metric === 'separation' && selection.alignment === 'calendar' && selection.calendarDay !== undefined) {
    url.searchParams.set('sampleDay', String(selection.calendarDay));
  }
  if (selection.view !== 'chart') {
    url.searchParams.set('view', selection.view);
    const origin = matchingSeasonReplayOrigin(selection);
    if (origin) {
      const source = comparisonUrl({ ...origin, metric: 'latitude-crossings', view: 'chart' });
      url.searchParams.set('seasonSource', source.search.slice(1));
    }
    if (selection.view === 'streams') {
      if (selection.panels?.length) {
        url.searchParams.set('panels', DIAGNOSTIC_PANELS.filter(panel => selection.panels?.includes(panel)).join(','));
      }
      if (selection.writerOptions?.workload === 'season') url.searchParams.set('workload', 'season');
      if (selection.writerOptions && selection.writerOptions.platformWorkers !== DEFAULT_WRITER_OPTIONS.platformWorkers) {
        url.searchParams.set('platformWorkers', String(selection.writerOptions.platformWorkers));
      }
    }
    if (selection.layer) url.searchParams.set('layer', selection.layer);
    if (selection.layout) url.searchParams.set('layout', selection.layout);
    if (selection.layout === 'shared' && selection.focus) url.searchParams.set('focus', selection.focus);
    if (selection.metric === 'latitude-crossings' && selection.crossingReference) {
      const { from, to } = selection.crossingReference;
      url.searchParams.set('crossingFrom', String(from));
      if (to !== undefined) url.searchParams.set('crossingTo', String(to));
      if (!selection.layout && to !== undefined && selection.matchedLegView) {
        url.searchParams.set('scale', 'matched');
        if (selection.matchedLegView.left === 'globe') url.searchParams.set('leftProjection', 'globe');
        if (selection.matchedLegView.right === 'globe') url.searchParams.set('rightProjection', 'globe');
      }
    }
    if (selection.layout === 'shared' && selection.layer === 'wind') {
      if (selection.windFrom) url.searchParams.set('windFrom', selection.windFrom);
      if (selection.replayWindDates) url.searchParams.set('windReadings', 'replays');
    }
    if (selection.layout === 'shared' && selection.layer === 'daylight' && selection.daylightFrom) {
      url.searchParams.set('daylightFrom', selection.daylightFrom);
    }
    if (selection.day) url.searchParams.set('day', String(selection.day));
    if (selection.offsetMillis) url.searchParams.set('offset', String(selection.offsetMillis));
    if (selection.calendarTime !== undefined) url.searchParams.set('replayAt', new Date(selection.calendarTime).toISOString());
    if (selection.replayTimes) {
      url.searchParams.set('leftAt', new Date(selection.replayTimes.left).toISOString());
      url.searchParams.set('rightAt', new Date(selection.replayTimes.right).toISOString());
    }
  }
  return url;
}

export function seasonPairUrl(pair: SeasonPair): URL {
  return comparisonUrl({
    left: pair.left, right: pair.right, metric: 'separation', alignment: 'calendar',
    view: 'paired', layout: 'shared', focus: 'positions', sample: 'closest', coverage: 'day',
    calendarDay: pair.day, calendarTime: pair.time,
  });
}
