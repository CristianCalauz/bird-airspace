import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import type { WriterComparisonReport, WriterTask } from './replay';

const times = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const millis = (value: number) => `${times.format(value)} ms`;
const taskStates = ['Waiting', 'Running', 'Finished'] as const;

function taskState(task: WriterTask, elapsed: number) {
  if (elapsed < task.startedMs) return 'Waiting';
  return elapsed < task.finishedMs ? 'Running' : 'Finished';
}

function TaskCounts({ label, tasks, elapsed }: { label: string; tasks: WriterTask[]; elapsed: number }) {
  const counts = { Waiting: 0, Running: 0, Finished: 0 };
  let generated = 0;
  let total = 0;
  for (const task of tasks) {
    counts[taskState(task, elapsed)]++;
    total += task.frames.length;
    for (const frame of task.frames) {
      if (frame.elapsedMs <= elapsed) generated++;
    }
  }
  return <tr><th scope="row">{label}</th>{taskStates.map(state => <td key={state}>{counts[state]}</td>)}
    <td>{generated}/{total}</td>
  </tr>;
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
    <h3>{label} <span>{peak} at once · {threads} {threads === 1 ? 'thread' : 'threads'} used · {millis(finishedAt)} to finish</span></h3>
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
              data-generated={frame.elapsedMs <= elapsed}
              title={`Frame ${index + 1} · ${millis(frame.elapsedMs)} · ${new Date(frame.replayTime).toISOString()}`}
              style={{ left: `${100 * frame.elapsedMs / limit}%` }} />)}
          </div>
        </li>;
      })}
    </ul>
  </section>;
}

export function WriterSchedule({ framesPerBird, platformWorkers, virtual, platform, initialElapsed = 0, visible = true, renderShare }: WriterComparisonReport & {
  initialElapsed?: number;
  visible?: boolean;
  renderShare?: (elapsed: number) => ReactNode;
}) {
  const elapsedId = useId();
  const limit = 100 * Math.ceil(Math.max(1, ...virtual.map(task => task.finishedMs), ...platform.map(task => task.finishedMs)) / 100);
  const [elapsed, setElapsed] = useState(() => Math.min(initialElapsed, limit));
  const [playback, setPlayback] = useState<{ from: number; startedAt: number }>();
  const position = `${100 * elapsed / limit}%`;
  const platformLabel = `${platformWorkers} platform ${platformWorkers === 1 ? 'worker' : 'workers'}`;

  useEffect(() => {
    if (!playback) return;
    if (!visible) {
      setPlayback(undefined);
      return;
    }
    const { from, startedAt } = playback;
    let animation: number;
    function tick(now: number) {
      const time = Math.min(limit, from + Math.floor(Math.max(0, now - startedAt) / 2));
      setElapsed(time);
      if (time < limit) animation = requestAnimationFrame(tick);
      else setPlayback(undefined);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [limit, playback, visible]);

  function togglePlayback() {
    if (playback) {
      setPlayback(undefined);
      return;
    }
    const from = elapsed === limit ? 0 : elapsed;
    setElapsed(from);
    setPlayback({ from, startedAt: performance.now() });
  }

  return <figure className="writer-comparison-results">
    <figcaption>{virtual.length} storks · {framesPerBird} frames per bird. Hatching shows the wait to start. Filled dots show frames generated by the selected time.</figcaption>
    <div className="writer-comparison-inspection">
      <div className="writer-comparison-time">
        <label htmlFor={elapsedId}>Elapsed time</label><span>{millis(elapsed)}</span>
        <input id={elapsedId} className="replay-range" type="range" min={0} max={limit} step={1} value={elapsed}
          aria-valuetext={`${millis(elapsed)} after submission`} style={{ '--progress': position } as CSSProperties}
          onChange={event => { setPlayback(undefined); setElapsed(event.target.valueAsNumber); }} />
        <div className="writer-comparison-actions">
          <button type="button" className="atlas-action" onClick={togglePlayback}>
            {playback ? 'Pause schedule' : elapsed === limit ? 'Replay at ½ speed' : 'Play at ½ speed'}
          </button>
          {renderShare?.(elapsed)}
        </div>
      </div>
      <table className="writer-comparison-counts" aria-label="Replay tasks at the selected time">
        <thead><tr><th scope="col">Executor</th>{taskStates.map(state => <th key={state} scope="col">{state}</th>)}<th scope="col">Frames</th></tr></thead>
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
