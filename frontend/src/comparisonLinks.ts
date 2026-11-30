import type { Cohort } from './archive';

export type Alignment = 'calendar' | 'elapsed';
export type Metric = 'distance' | 'movement' | 'wind' | 'along-track-wind' | 'altitude';
export type ComparisonView = 'chart' | 'paired' | 'streams';
export type ComparisonSelection = {
  left: string;
  right: string;
  metric: Metric;
  alignment?: Alignment;
  view: ComparisonView;
};

export function readComparisonLink(search: string, cohorts: Cohort[]): ComparisonSelection | undefined {
  const query = new URLSearchParams(search);
  const left = query.get('left');
  const right = query.get('right');
  if (!left || !right || left === right) return;
  const available = new Set(cohorts.flatMap(cohort => cohort.birds.map(bird => `${cohort.id}/${bird.id}`)));
  if (!available.has(left) || !available.has(right)) return;

  const align = query.get('align');
  const metric = query.get('chart');
  const view = query.get('view');
  return {
    left,
    right,
    metric: metric === 'movement' || metric === 'wind' || metric === 'along-track-wind' || metric === 'altitude' ? metric : 'distance',
    alignment: align === 'calendar' || align === 'elapsed' ? align : undefined,
    view: view === 'paired' || view === 'streams' ? view : 'chart',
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
  if (selection.view !== 'chart') url.searchParams.set('view', selection.view);
  return url;
}
