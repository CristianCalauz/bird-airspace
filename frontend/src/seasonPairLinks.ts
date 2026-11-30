import type { Cohort } from './archive';

export type SeasonPairDates = { from: string; through: string };
export type SeasonPairLink = { season: string; bird: string; dates: SeasonPairDates; showMatrix: boolean };
export const SEASON_PAIRS_ANCHOR = 'season-pairs';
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

export function readSeasonPairLink(search: string, cohorts: Cohort[]): SeasonPairLink | undefined {
  const query = new URLSearchParams(search);
  const season = query.get('pairSeason');
  if (!season) return;
  const groups = cohorts.filter(group => group.season.id === season);
  if (!groups.length) return;
  const key = query.get('pairBird');
  const bird = key && groups.some(group => group.birds.some(track => `${group.id}/${track.id}` === key)) ? key : '';
  const { start, end } = seasonPairDateBounds(groups);
  const from = linkedDate(query.get('pairFrom'), start, end);
  const through = linkedDate(query.get('pairThrough'), start, end);
  const dates = from && through && from > through ? ALL_PAIR_DATES : { from, through };
  return { season, bird, dates, showMatrix: query.get('pairView') === 'matrix' };
}

export function seasonPairRankingUrl({ season, bird, dates, showMatrix }: SeasonPairLink): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = SEASON_PAIRS_ANCHOR;
  url.searchParams.set('pairSeason', season);
  if (bird) url.searchParams.set('pairBird', bird);
  if (dates.from) url.searchParams.set('pairFrom', dates.from);
  if (dates.through) url.searchParams.set('pairThrough', dates.through);
  if (showMatrix) url.searchParams.set('pairView', 'matrix');
  return url;
}
