import { useEffect, useState } from 'react';
import type { ReplayMetrics } from './replay';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const VIEWERS = 64;
const LOCAL_RESULTS = [
  { label: 'Virtual threads', received: 64 },
  { label: '32 platform threads', received: 32 },
];

export function ReplayDiagnostics({ readMetrics, connected }: {
  readMetrics: () => ReplayMetrics;
  connected: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [metrics, setMetrics] = useState<ReplayMetrics>();

  useEffect(() => {
    if (!open) return;
    const refresh = () => setMetrics(readMetrics());
    refresh();
    const timer = window.setInterval(refresh, 500);
    return () => window.clearInterval(timer);
  }, [open, readMetrics]);

  const writer = metrics?.writer === 'virtual' ? 'Virtual thread' : metrics?.writer === 'platform' ? 'Platform thread' : '—';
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
            <strong>Viewers who received a frame</strong>
            <span>{VIEWERS} viewers · 8-second local test</span>
          </figcaption>
          <ul>
            {LOCAL_RESULTS.map(result => <li key={result.label}>
              <span>{result.label}</span>
              <span className="replay-load-track" aria-hidden="true">
                <i style={{ width: `${100 * result.received / VIEWERS}%` }} />
              </span>
              <strong>{result.received}/{VIEWERS}</strong>
            </li>)}
          </ul>
          <p>One loopback run per executor on the same machine. Both ran the same blocking writer.</p>
        </figure>
      </div>
    </details>
  );
}
