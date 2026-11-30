import { SEASON_PAIR_THRESHOLDS, type Cohort } from './archive';

export type SeasonPairDates = { from: string; through: string };
export type SharedPairHistory = { left: string; right: string; withinKm: number; date: string };
export type SeasonPairLink = {
  season: string; bird: string; dates: SeasonPairDates; showMatrix: boolean; history?: SharedPairHistory;
};
export const SEASON_PAIRS_ANCHOR = 'season-pairs';
export const PAIR_HISTORY_ID = 'pair-history';
export const ALL_PAIR_DATES: SeasonPairDates = { from: '', through: '' };

export function seasonPairDateBounds(groups: Cohort[]) {
  const birds = groups.flatMap(group => group.birds);
  return birds.length ? {
    start: new Date(Math.min(...birds.map(bird => bird.start))).toISOString().slice(0, 10),
    end: new Date(Math.max(...birds.map(bird => bird.end))).toISOString().slice(0, 10),
  } : {};
}

function linkedDate(value: string | null, start?: string, end?: string): string {
  if (!value || !start || !end || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < start || value > end) return '';
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? value : '';
}

function linkedHistory(query: URLSearchParams, keys: Set<string>, bird: string, start?: string, end?: string): SharedPairHistory | undefined {
  const first = query.get('pairLeft');
  const second = query.get('pairRight');
  if (!first || !second || first === second || !keys.has(first) || !keys.has(second)) return;
  if (bird && first !== bird && second !== bird) return;
  const [left, right] = first < second ? [first, second] : [second, first];
  const requested = query.get('pairWithinKm');
  const withinKm = Object.values(SEASON_PAIR_THRESHOLDS).find(km => String(km) === requested) ?? SEASON_PAIR_THRESHOLDS.within10Km;
  const date = linkedDate(query.get('pairDate'), start, end);
  return { left, right, withinKm, date };
}

export function readSeasonPairLink(search: string, cohorts: Cohort[]): SeasonPairLink | undefined {
  const query = new URLSearchParams(search);
  const season = query.get('pairSeason');
  if (!season) return;
  const groups = cohorts.filter(group => group.season.id === season);
  if (!groups.length) return;
  const keys = new Set(groups.flatMap(group => group.birds.map(track => `${group.id}/${track.id}`)));
  const key = query.get('pairBird');
  const bird = key && keys.has(key) ? key : '';
  const { start, end } = seasonPairDateBounds(groups);
  const from = linkedDate(query.get('pairFrom'), start, end);
  const through = linkedDate(query.get('pairThrough'), start, end);
  const dates = from && through && from > through ? ALL_PAIR_DATES : { from, through };
  const history = linkedHistory(query, keys, bird, dates.from || start, dates.through || end);
  return { season, bird, dates, showMatrix: query.get('pairView') === 'matrix', history };
}

export function seasonPairRankingUrl({ season, bird, dates, showMatrix, history }: SeasonPairLink): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = SEASON_PAIRS_ANCHOR;
  url.searchParams.set('pairSeason', season);
  if (bird) url.searchParams.set('pairBird', bird);
  if (dates.from) url.searchParams.set('pairFrom', dates.from);
  if (dates.through) url.searchParams.set('pairThrough', dates.through);
  if (showMatrix) url.searchParams.set('pairView', 'matrix');
  if (history) {
    url.searchParams.set('pairLeft', history.left);
    url.searchParams.set('pairRight', history.right);
    url.searchParams.set('pairWithinKm', String(history.withinKm));
    if (history.date) url.searchParams.set('pairDate', history.date);
  }
  return url;
}
