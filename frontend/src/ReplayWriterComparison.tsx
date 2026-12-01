import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { compareReplayWriters, type WriterComparisonReport, type WriterTask, type WriterWorkload } from './replay';

const times = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const millis = (value: number) => `${times.format(value)} ms`;
const taskStates = ['Waiting', 'Running', 'Finished'] as const;

function taskState(task: WriterTask, elapsed: number) {
  if (elapsed < task.startedMs) return 'Waiting';
  return elapsed < task.finishedMs ? 'Running' : 'Finished';
}

function TaskCounts({ label, tasks, elapsed }: { label: string; tasks: WriterTask[]; elapsed: number }) {
  const counts = { Waiting: 0, Running: 0, Finished: 0 };
  for (const task of tasks) counts[taskState(task, elapsed)]++;
  return <tr><th scope="row">{label}</th>{taskStates.map(state => <td key={state}>{counts[state]}</td>)}</tr>;
}

function Timeline({ label, tasks, limit, kind, elapsed }: {
  label: string; tasks: WriterTask[]; limit: number; kind: 'virtual' | 'platform'; elapsed: number;
}) {
  const finishedAt = Math.max(0, ...tasks.map(task => task.finishedMs));
  const countsAtStart = tasks.map(({ startedMs }) => tasks.filter(task =>
    task.startedMs <= startedMs && startedMs < task.finishedMs).length);
  const peak = Math.max(0, ...countsAtStart);
  const threads = new Set(tasks.map(task => task.threadId)).size;
  return <section className="writer-comparison-mode" data-writer={kind} aria-label={label}>
    <h4>{label} <span>{peak} at once · {threads} {threads === 1 ? 'thread' : 'threads'} used · {millis(finishedAt)} to finish</span></h4>
    <div className="writer-comparison-axis" aria-hidden="true">
      <span>0 ms</span><span>{millis(limit / 2)}</span><span>{millis(limit)}</span>
    </div>
    <ul>
      {tasks.map(task => {
        const state = taskState(task, elapsed);
        return <li key={task.track} data-state={state}>
          <div><strong>{task.bird} <span className="writer-comparison-state">{state}</span></strong>
            <span>Thread {task.threadId} · {times.format(task.startedMs)}–{millis(task.finishedMs)}</span></div>
          <div className="writer-comparison-track" role="img"
            aria-label={`Waited ${millis(task.startedMs)} to start. Frames at ${task.frames.map(frame => times.format(frame.elapsedMs)).join(', ')} milliseconds after submission.`}>
            <i className="writer-comparison-wait" style={{ width: `${100 * task.startedMs / limit}%` }} />
            <i className="writer-comparison-active" style={{ left: `${100 * task.startedMs / limit}%`, width: `${100 * (task.finishedMs - task.startedMs) / limit}%` }} />
            {task.frames.map((frame, index) => <span key={frame.elapsedMs} className="writer-comparison-frame"
              title={`Frame ${index + 1} · ${millis(frame.elapsedMs)} · ${new Date(frame.replayTime).toISOString()}`}
              style={{ left: `${100 * frame.elapsedMs / limit}%` }} />)}
          </div>
        </li>;
      })}
    </ul>
  </section>;
}

function ComparisonResults({ framesPerBird, platformWorkers, virtual, platform }: WriterComparisonReport) {
  const elapsedId = useId();
  const [elapsed, setElapsed] = useState(0);
  const limit = 100 * Math.ceil(Math.max(1, ...virtual.map(task => task.finishedMs), ...platform.map(task => task.finishedMs)) / 100);
  const position = `${100 * elapsed / limit}%`;
  const platformLabel = `${platformWorkers} platform ${platformWorkers === 1 ? 'worker' : 'workers'}`;
  return <figure className="writer-comparison-results">
    <figcaption>{virtual.length} storks · {framesPerBird} frames per bird. Hatching shows the wait to start. Dots mark generated frames.</figcaption>
    <div className="writer-comparison-inspection">
      <div className="writer-comparison-time">
        <label htmlFor={elapsedId}>Elapsed time</label><span>{millis(elapsed)}</span>
        <input id={elapsedId} className="replay-range" type="range" min={0} max={limit} step={1} value={elapsed}
          aria-valuetext={`${millis(elapsed)} after submission`} style={{ '--progress': position } as CSSProperties}
          onChange={event => setElapsed(event.target.valueAsNumber)} />
      </div>
      <table className="writer-comparison-counts" aria-label="Replay tasks at the selected time">
        <thead><tr><th scope="col">Executor</th>{taskStates.map(state => <th key={state} scope="col">{state}</th>)}</tr></thead>
        <tbody>
          <TaskCounts label="Virtual threads" tasks={virtual} elapsed={elapsed} />
          <TaskCounts label="Platform pool" tasks={platform} elapsed={elapsed} />
        </tbody>
      </table>
    </div>
    <div className="writer-comparison-timelines" style={{ '--writer-cursor': position } as CSSProperties}>
      <Timeline label="Virtual threads" kind="virtual" tasks={virtual} limit={limit} elapsed={elapsed} />
      <Timeline label={platformLabel} kind="platform" tasks={platform} limit={limit} elapsed={elapsed} />
    </div>
  </figure>;
}

export function ReplayWriterComparison({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const workerSelectId = useId();
  const workloadSelectId = useId();
  const [workload, setWorkload] = useState<WriterWorkload>('sample');
  const [platformWorkers, setPlatformWorkers] = useState(1);
  const [result, setResult] = useState<WriterComparisonReport | 'running' | 'busy' | 'failed'>();
  const active = useRef<AbortController>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function run() {
    if (active.current) return;
    const request = new AbortController();
    active.current = request;
    setResult('running');
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
      const report = await compareReplayWriters(platformWorkers, workload, signal);
      if (!request.signal.aborted) setResult(report);
    } catch {
      if (!request.signal.aborted) setResult('failed');
    } finally {
      active.current = null;
    }
  }

  return <details className="writer-comparison" open={open} onToggle={event => onOpenChange(event.currentTarget.open)}>
    <summary>Compare Java writer scheduling</summary>
    <div className="writer-comparison-body">
      <p>Both executors generate frames in memory for the same storks. Each task holds its thread while waiting for the next frame.</p>
      <form className="writer-comparison-controls" onSubmit={event => { event.preventDefault(); void run(); }}>
        <div className="replay-load-archive">
          <label htmlFor={workloadSelectId}>Workload</label>
          <select id={workloadSelectId} value={workload} disabled={result === 'running'} onChange={event => {
            setWorkload(event.target.value === 'season' ? 'season' : 'sample');
            setResult(undefined);
          }}>
            <option value="sample">3 storks</option>
            <option value="season">15 autumn storks</option>
          </select>
        </div>
        <div className="replay-load-archive">
          <label htmlFor={workerSelectId}>Platform workers</label>
          <select id={workerSelectId} value={platformWorkers} disabled={result === 'running'} onChange={event => {
            setPlatformWorkers(Number(event.target.value));
            setResult(undefined);
          }}>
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
      {typeof result === 'object' && <ComparisonResults {...result} />}
    </div>
  </details>;
}
