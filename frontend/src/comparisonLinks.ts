import type { Bird, Cohort } from './archive';
import { UTC_DAY_MS } from './replay';

export type Alignment = 'calendar' | 'elapsed';
export type Metric = 'distance' | 'movement' | 'wind' | 'along-track-wind' | 'altitude' | 'separation';
export type ComparisonView = 'chart' | 'paired' | 'streams';
export type ComparisonSelection = {
  left: string;
  right: string;
  metric: Metric;
  alignment?: Alignment;
  view: ComparisonView;
  layer?: 'movement';
  layout?: 'shared';
  day?: number;
};

export function lastSharedReplayDay(left: Bird, right: Bird): number {
  return Math.floor(Math.min(left.end - left.start, right.end - right.start) / UTC_DAY_MS);
}

export function readComparisonLink(search: string, cohorts: Cohort[]): ComparisonSelection | undefined {
  const query = new URLSearchParams(search);
  const left = query.get('left');
  const right = query.get('right');
  if (!left || !right || left === right) return;
  const available = new Map<string, Bird>(cohorts.flatMap(cohort => cohort.birds.map(bird => [`${cohort.id}/${bird.id}`, bird] as const)));
  const first = available.get(left);
  const second = available.get(right);
  if (!first || !second) return;

  const align = query.get('align');
  const metric = query.get('chart');
  const requestedView = query.get('view');
  const view = requestedView === 'paired' || requestedView === 'streams' ? requestedView : 'chart';
  const requestedDay = query.get('day') ?? '';
  const day = /^\d+$/.test(requestedDay) ? Number(requestedDay) : NaN;
  return {
    left,
    right,
    metric: metric === 'movement' || metric === 'wind' || metric === 'along-track-wind' || metric === 'altitude' || metric === 'separation' ? metric : 'distance',
    alignment: align === 'calendar' || align === 'elapsed' ? align : undefined,
    view,
    layer: view !== 'chart' && query.get('layer') === 'movement' ? 'movement' : undefined,
    layout: view !== 'chart' && query.get('layout') === 'shared' ? 'shared' : undefined,
    day: view !== 'chart' && Number.isSafeInteger(day) && day > 0
      ? Math.min(day, lastSharedReplayDay(first, second)) : undefined,
  };
}

export function comparisonUrl(selection: ComparisonSelection & { alignment: Alignment }): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = selection.view === 'chart' ? 'comparison-title' : 'paired-replay';
  url.searchParams.set('left', selection.left);
  url.searchParams.set('right', selection.right);
  url.searchParams.set('chart', selection.metric);
  url.searchParams.set('align', selection.alignment);
  if (selection.view !== 'chart') {
    url.searchParams.set('view', selection.view);
    if (selection.layer) url.searchParams.set('layer', selection.layer);
    if (selection.layout) url.searchParams.set('layout', selection.layout);
    if (selection.day) url.searchParams.set('day', String(selection.day));
  }
  return url;
}
