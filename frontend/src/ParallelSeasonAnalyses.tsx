import { useEffect, useRef, useState } from 'react';
import { loadSeasonPairDays, loadSeasonPairRecurrence, loadSeasonPairs, SEASON_PAIR_THRESHOLDS,
  type MigrationSeason, type SeasonAnalysis } from './archive';
import { ALL_PAIR_DATES } from './seasonPairLinks';

const threshold = SEASON_PAIR_THRESHOLDS.within10Km;
const counts = new Intl.NumberFormat('en-GB');
const milliseconds = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 });
const accessLabels = {
  built: 'Started index build',
  shared: 'Joined running build',
  cached: 'Reused finished index',
};

const queries = [
  {
    label: 'Closest pairs',
    async load(season: string, signal: AbortSignal) {
      const { ranking, analysis } = await loadSeasonPairs(season, '', ALL_PAIR_DATES, signal);
      return { detail: `${counts.format(ranking.pairs.length)} pairs with shared samples`, analysis };
    },
  },
  {
    label: 'Daily pair counts',
    async load(season: string, signal: AbortSignal) {
      const { data, analysis } = await loadSeasonPairDays(season, '', ALL_PAIR_DATES, signal);
      return { detail: `${counts.format(data.days.length)} UTC dates`, analysis };
    },
  },
  {
    label: 'Close days by pair',
    async load(season: string, signal: AbortSignal) {
      const { data, analysis } = await loadSeasonPairRecurrence(season, '', ALL_PAIR_DATES, threshold, signal);
      return { detail: `${counts.format(data.pairs.length)} pairs reached ${threshold} km or less`, analysis };
    },
  },
];

type QueryResult = { state: 'waiting' } | { state: 'failed' } | {
  state: 'received'; detail: string; analysis: SeasonAnalysis | undefined; browserMs: number;
};

const duration = (ms: number) => `${milliseconds.format(ms)} ms`;

export function ParallelSeasonAnalyses({ season }: { season: MigrationSeason }) {
  const [results, setResults] = useState<QueryResult[]>([]);
  const active = useRef<AbortController>(null);
  const running = results.some(result => result.state === 'waiting');
  const longest = Math.max(1, ...results.map(result => result.state === 'received' ? result.browserMs : 0));

  useEffect(() => () => active.current?.abort(), []);

  async function run() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]);
    setResults(queries.map(() => ({ state: 'waiting' })));
    const startedAt = performance.now();
    await Promise.all(queries.map(async (query, index) => {
      let result: QueryResult;
      try {
        const received = await query.load(season.id, signal);
        result = { state: 'received', ...received, browserMs: performance.now() - startedAt };
      } catch {
        result = { state: 'failed' };
      }
      if (!controller.signal.aborted) {
        setResults(current => current.map((row, rowIndex) => rowIndex === index ? result : row));
      }
    }));
    active.current = null;
  }

  return <details className="parallel-analysis">
    <summary>Parallel season analyses</summary>
    <div className="parallel-analysis-body">
      <p>Send three requests for <strong>{season.label}</strong> while the Java replays stay open.</p>
      <button className="atlas-action" type="button" disabled={running} onClick={run}>
        {running ? 'Waiting for responses…' : 'Run parallel analyses'}
      </button>
      {results.length > 0 && <ul className="parallel-analysis-results" aria-label="Season query results" aria-live="polite">
        {results.map((result, index) => <li key={queries[index].label}>
          <strong>{queries[index].label}</strong>
          {result.state === 'waiting' ? <p>Waiting for response</p>
            : result.state === 'failed' ? <p>Request failed. Run again to retry.</p>
            : <>
              <p>{result.detail}</p>
              <p className="parallel-index-state" data-access={result.analysis?.access}>
                {result.analysis ? accessLabels[result.analysis.access] : 'Java timing unavailable'}
              </p>
              <dl>
                {result.analysis && <>
                  <div><dt>Original index build</dt><dd>{duration(result.analysis.buildMs)}</dd></div>
                  <div><dt>Java query</dt><dd>{duration(result.analysis.queryMs)}</dd></div>
                </>}
                <div><dt>Browser response</dt><dd>{duration(result.browserMs)}</dd></div>
              </dl>
              <span className="replay-load-track" aria-hidden="true">
                <i style={{ width: `${100 * result.browserMs / longest}%` }} />
              </span>
            </>}
        </li>)}
      </ul>}
    </div>
  </details>;
}
