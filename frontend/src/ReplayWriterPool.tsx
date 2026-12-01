import { useEffect, useState } from 'react';
import { loadWriterPool, type WriterPool } from './replay';

const counts = new Intl.NumberFormat('en-GB');
const refreshMillis = 2_000;

function PoolCount({ label, count, capacity }: { label: string; count: number; capacity: number | null }) {
  return <div>
    <dt>{label}</dt>
    <dd>{counts.format(count)}{capacity !== null && ` / ${counts.format(capacity)}`}</dd>
    {capacity !== null && <span className="replay-load-track" aria-hidden="true">
      <i style={{ width: `${100 * count / capacity}%` }} />
    </span>}
  </div>;
}

function LivePool() {
  const [snapshot, setSnapshot] = useState<WriterPool | 'failed'>();

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    async function refresh() {
      try {
        const current = await loadWriterPool(AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]));
        if (!controller.signal.aborted) setSnapshot(current);
      } catch {
        if (!controller.signal.aborted) setSnapshot('failed');
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, refreshMillis);
    }
    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  return <div className="writer-pool-body">
    {snapshot === undefined ? <p className="comparison-note" role="status">Reading the Java writer pool…</p>
      : snapshot === 'failed' ? <p className="comparison-note" role="status">Writer counts couldn’t load. Retrying…</p>
      : <dl className="writer-pool-metrics replay-metrics" aria-label="Current Java writer pool">
        <div><dt>Writer mode</dt><dd>{snapshot.writer === 'virtual' ? 'Virtual threads' : 'Fixed platform pool'}</dd></div>
        <PoolCount label="Active writer tasks" count={snapshot.activeTasks} capacity={snapshot.workerLimit} />
        <PoolCount label="Queued writer tasks" count={snapshot.queuedTasks} capacity={snapshot.queueLimit} />
      </dl>}
  </div>;
}

export function ReplayWriterPool({ open: controlledOpen, onOpenChange }: { open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = controlledOpen ?? localOpen;
  return <details className="writer-pool" open={open} onToggle={event => (onOpenChange ?? setLocalOpen)(event.currentTarget.open)}>
    <summary>Live Java writer pool</summary>
    {open && <LivePool />}
  </details>;
}
