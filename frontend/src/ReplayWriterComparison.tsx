import { useEffect, useId, useRef, useState } from 'react';
import { compareReplayWriters, type WriterComparisonOptions, type WriterComparisonReport } from './replay';
import { WriterSchedule } from './WriterSchedule';

type TrialResult = WriterComparisonReport | 'running' | 'busy' | 'failed';

export function ReplayWriterComparison({ open, onOpenChange, options, onOptionsChange }: {
  open: boolean; onOpenChange: (open: boolean) => void;
  options: WriterComparisonOptions; onOptionsChange: (options: WriterComparisonOptions) => void;
}) {
  const workerSelectId = useId();
  const workloadSelectId = useId();
  const [trial, setTrial] = useState<{ options: WriterComparisonOptions; result: TrialResult }>();
  const result = trial?.options === options ? trial.result : undefined;
  const { workload, platformWorkers } = options;
  const active = useRef<AbortController>(null);
  useEffect(() => () => {
    const request = active.current;
    active.current = null;
    request?.abort();
  }, [options]);

  async function run() {
    if (active.current) return;
    const request = new AbortController();
    active.current = request;
    setTrial({ options, result: 'running' });
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
      const report = await compareReplayWriters(options, signal);
      if (!request.signal.aborted) setTrial({ options, result: report });
    } catch {
      if (!request.signal.aborted) setTrial({ options, result: 'failed' });
    } finally {
      if (active.current === request) active.current = null;
    }
  }

  return <details className="writer-comparison" open={open} onToggle={event => onOpenChange(event.currentTarget.open)}>
    <summary>Compare Java writer scheduling</summary>
    <div className="writer-comparison-body">
      <p>Both executors generate frames in memory for the same storks. Each task holds its thread while waiting for the next frame.</p>
      <form className="writer-comparison-controls" onSubmit={event => { event.preventDefault(); void run(); }}>
        <div className="replay-load-archive">
          <label htmlFor={workloadSelectId}>Workload</label>
          <select id={workloadSelectId} value={workload} disabled={result === 'running'} onChange={event =>
            onOptionsChange({ ...options, workload: event.target.value === 'season' ? 'season' : 'sample' })}>
            <option value="sample">3 storks</option>
            <option value="season">15 autumn storks</option>
          </select>
        </div>
        <div className="replay-load-archive">
          <label htmlFor={workerSelectId}>Platform workers</label>
          <select id={workerSelectId} value={platformWorkers} disabled={result === 'running'} onChange={event =>
            onOptionsChange({ ...options, platformWorkers: Number(event.target.value) })}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </div>
        <button type="submit" className="atlas-action" disabled={result === 'running'}>Run writer comparison</button>
      </form>
      {result === 'running' && <p role="status">Waiting for both Java executors…</p>}
      {result === 'busy' && <p role="status">Another comparison is running. Try again in a moment.</p>}
      {result === 'failed' && <p role="status">The comparison couldn’t finish. Try again.</p>}
      {typeof result === 'object' && <WriterSchedule {...result} visible={open} />}
    </div>
  </details>;
}
