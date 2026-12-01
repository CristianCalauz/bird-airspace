import { useEffect, useRef, useState } from 'react';
import { compareReplayWriters, type WriterComparisonReport, type WriterTask } from './replay';

const times = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const millis = (value: number) => `${times.format(value)} ms`;

function Timeline({ label, tasks, limit, kind }: { label: string; tasks: WriterTask[]; limit: number; kind: 'virtual' | 'platform' }) {
  const elapsed = Math.max(0, ...tasks.map(task => task.finishedMs));
  return <section className="writer-comparison-mode" data-writer={kind} aria-label={label}>
    <h4>{label} <span>{millis(elapsed)} to finish</span></h4>
    <ul>
      {tasks.map(task => <li key={task.bird}>
        <div><strong>{task.bird}</strong><span>{times.format(task.startedMs)}–{millis(task.finishedMs)}</span></div>
        <div className="writer-comparison-track" aria-hidden="true">
          <i style={{ left: `${100 * task.startedMs / limit}%`, width: `${100 * (task.finishedMs - task.startedMs) / limit}%` }} />
        </div>
      </li>)}
    </ul>
  </section>;
}

function ComparisonResults({ framesPerBird, virtual, platform }: WriterComparisonReport) {
  const limit = 100 * Math.ceil(Math.max(1, ...virtual.map(task => task.finishedMs), ...platform.map(task => task.finishedMs)) / 100);
  return <figure className="writer-comparison-results">
    <figcaption>{framesPerBird} frames per bird · Time since Java submitted the work</figcaption>
    <div className="writer-comparison-axis" aria-hidden="true">
      <span>0 ms</span><span>{millis(limit / 2)}</span><span>{millis(limit)}</span>
    </div>
    <Timeline label="Virtual threads" kind="virtual" tasks={virtual} limit={limit} />
    <Timeline label="One platform worker" kind="platform" tasks={platform} limit={limit} />
  </figure>;
}

export function ReplayWriterComparison() {
  const [result, setResult] = useState<WriterComparisonReport | 'running' | 'busy' | 'failed'>();
  const active = useRef<AbortController>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function run() {
    if (active.current) return;
    const request = new AbortController();
    active.current = request;
    setResult('running');
    try {
      const report = await compareReplayWriters(AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]));
      if (!request.signal.aborted) setResult(report);
    } catch {
      if (!request.signal.aborted) setResult('failed');
    } finally {
      active.current = null;
    }
  }

  return <details className="writer-comparison">
    <summary>Compare Java writer scheduling</summary>
    <div className="writer-comparison-body">
      <p>Java generates frames in memory for the same three storks in both executors. Each bar includes waiting for the next frame.</p>
      <button type="button" className="atlas-action" disabled={result === 'running'} onClick={run}>Run writer comparison</button>
      {result === 'running' && <p role="status">Waiting for both Java executors…</p>}
      {result === 'busy' && <p role="status">Another comparison is running. Try again in a moment.</p>}
      {result === 'failed' && <p role="status">The comparison couldn’t finish. Try again.</p>}
      {typeof result === 'object' && <ComparisonResults {...result} />}
    </div>
  </details>;
}
