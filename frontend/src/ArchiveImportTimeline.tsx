import { useEffect, useState } from 'react';
import { loadArchiveImports, type ArchiveImportReport } from './archive';

const counts = new Intl.NumberFormat('en-GB');
const times = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });

function ImportTimeline({ elapsedMs, tasks }: ArchiveImportReport) {
  const percentPerMs = elapsedMs > 0 ? 100 / elapsedMs : 0;
  const imported = tasks.reduce((sum, task) => sum + task.observations, 0);
  const invalid = tasks.reduce((sum, task) => sum + task.invalidRows, 0);
  const duplicates = tasks.reduce((sum, task) => sum + task.duplicateRows, 0);
  const virtual = tasks.filter(task => task.virtual).length;
  return <figure className="archive-import-timeline">
    <figcaption>
      <strong>{counts.format(imported)} GPS fixes in {times.format(elapsedMs)} ms</strong>
      <span>{virtual} of {tasks.length} imports used virtual threads</span>
    </figcaption>
    <div className="archive-import-axis" aria-hidden="true">
      <span>0 ms</span><span>{times.format(elapsedMs / 2)} ms</span><span>{times.format(elapsedMs)} ms</span>
    </div>
    <ul aria-label="GPS imports by track group">
      {tasks.map(task => <li key={task.cohort}>
        <div className="archive-import-name">
          <strong>{task.label}</strong>
          <span>{counts.format(task.observations)} fixes · {counts.format(task.birds)} {task.birds === 1 ? 'bird' : 'birds'}</span>
        </div>
        <div className="archive-import-timing">
          <div className="archive-import-track" aria-hidden="true">
            <span style={{ left: `${task.startedMs * percentPerMs}%`, width: `${(task.finishedMs - task.startedMs) * percentPerMs}%` }} />
          </div>
          <span>{times.format(task.startedMs)}–{times.format(task.finishedMs)} ms</span>
        </div>
      </li>)}
    </ul>
    <p>{counts.format(invalid)} invalid {invalid === 1 ? 'row' : 'rows'} · {counts.format(duplicates)} duplicate {duplicates === 1 ? 'timestamp' : 'timestamps'}</p>
  </figure>;
}

export function ArchiveImportTimeline() {
  const [open, setOpen] = useState(false);
  const [report, setReport] = useState<ArchiveImportReport | 'failed'>();
  useEffect(() => {
    if (!open || report !== undefined) return;
    const controller = new AbortController();
    loadArchiveImports(controller.signal).then(
      result => { if (!controller.signal.aborted) setReport(result); },
      () => { if (!controller.signal.aborted) setReport('failed'); },
    );
    return () => controller.abort();
  }, [open, report]);

  return <details className="archive-imports" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>GPS archive imports</summary>
    {open && <div className="archive-import-body">
      {report === undefined ? <p role="status">Loading import timings…</p>
        : report === 'failed' ? <p role="status">The import timings couldn’t load.{' '}
          <button type="button" className="atlas-action" onClick={() => setReport(undefined)}>Try again</button>
        </p>
        : <ImportTimeline {...report} />}
    </div>}
  </details>;
}
