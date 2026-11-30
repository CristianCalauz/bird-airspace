import { useEffect, useId, useState } from 'react';
import type { ReplayMetrics } from './replay';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const WRITERS = ['Virtual threads', '32 platform threads', '64 platform threads'];
const LOCAL_RESULTS = {
  all: { label: 'All archives', viewers: 64, received: [64, 32, 64] },
  west: { label: 'Western storks', viewers: 16, received: [16, 9, 16] },
  east: { label: 'Eastern storks', viewers: 16, received: [16, 8, 16] },
  ospreys: { label: 'Ospreys', viewers: 16, received: [16, 8, 16] },
  cranes: { label: 'Cranes', viewers: 16, received: [16, 7, 16] },
} as const;
type BenchmarkArchive = keyof typeof LOCAL_RESULTS;

export function ReplayDiagnostics({ readMetrics, connected }: {
  readMetrics: () => ReplayMetrics;
  connected: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [metrics, setMetrics] = useState<ReplayMetrics>();
  const [archive, setArchive] = useState<BenchmarkArchive>('all');
  const archiveId = useId();

  useEffect(() => {
    if (!open) return;
    const refresh = () => setMetrics(readMetrics());
    refresh();
    const timer = window.setInterval(refresh, 500);
    return () => window.clearInterval(timer);
  }, [open, readMetrics]);

  const writer = metrics?.writer === 'virtual' ? 'Virtual thread' : metrics?.writer === 'platform' ? 'Platform thread' : '—';
  const { viewers, received } = LOCAL_RESULTS[archive];
  return (
    <details className="replay-diagnostics" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Java replay diagnostics</summary>
      <div className="replay-diagnostics-body">
        <p>Java runs a separate replay clock for each tab and streams its snapshots over server-sent events.</p>
        <dl className="replay-metrics" aria-label="This replay session">
          <div><dt>{connected ? 'Stream writer' : 'Last stream writer'}</dt><dd>{writer}</dd></div>
          <div><dt>First stream frame</dt><dd>{metrics?.firstFrameMs === undefined ? '—' : `${numbers.format(metrics.firstFrameMs)} ms`}</dd></div>
          <div><dt>Frames received</dt><dd>{numbers.format(metrics?.frames ?? 0)}</dd></div>
          <div><dt>Reconnects</dt><dd>{numbers.format(metrics?.reconnects ?? 0)}</dd></div>
        </dl>
        <figure className="replay-load">
          <figcaption>
            <strong>Viewers receiving playback in the final quarter</strong>
            <span>{viewers} viewers · 30-second local trials</span>
          </figcaption>
          <div className="replay-load-archive">
            <label htmlFor={archiveId}>Archive</label>
            <select id={archiveId} value={archive} onChange={event => setArchive(event.target.value as BenchmarkArchive)}>
              {Object.entries(LOCAL_RESULTS).map(([id, result]) => <option key={id} value={id}>{result.label}</option>)}
            </select>
          </div>
          <ul aria-live="polite">
            {received.map((count, index) => (
              <li key={WRITERS[index]}>
                <span>{WRITERS[index]}</span>
                <span className="replay-load-track" aria-hidden="true">
                  <i style={{ width: `${100 * count / viewers}%` }} />
                </span>
                <strong>{count}/{viewers}</strong>
              </li>
            ))}
          </ul>
          <p>Two trials per writer mode used whole-cohort and single-bird replays. <a href="https://github.com/CristianCalauz/bird-airspace/blob/main/docs/REPLAY_BENCHMARK.md#all-species-replay-results">Method and results</a></p>
        </figure>
      </div>
    </details>
  );
}
