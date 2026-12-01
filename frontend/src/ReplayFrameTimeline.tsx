import { Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { frameTraceCsv, playbackIntervals, type FrameInterval, type FrameMark } from './frameTrace';
import type { ObserveReplayFrames } from './replay';

const WINDOW_SECONDS = 10;
const WINDOW_MS = WINDOW_SECONDS * 1_000;
const MAX_FRAME_MARKS = 256;
const REFRESH_MS = 250;
const milliseconds = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const EMPTY_FRAMES: readonly FrameMark[] = [];

export type ReplayFrameSource = {
  id: string;
  observeFrames: ObserveReplayFrames;
  playing: boolean;
  playbackDisabled: boolean;
  togglePlayback: () => void;
};
type Lane = { id: string; frames: readonly FrameMark[] };
type Timeline = { now: number; left?: Lane; right?: Lane };

function useFrameHistory(source?: ReplayFrameSource) {
  const history = useRef<Lane>(undefined);
  const id = source?.id;
  const observeFrames = source?.observeFrames;
  useEffect(() => {
    if (!id || !observeFrames) return;
    const frames: FrameMark[] = [];
    history.current = { id, frames };
    let previousConnection: number | undefined;
    return observeFrames(receipt => {
      if (receipt.id !== id) return;
      const { writerConnection } = receipt;
      const writerChanged = writerConnection !== undefined && previousConnection !== undefined
        && writerConnection !== previousConnection;
      previousConnection = writerConnection ?? previousConnection;
      frames.push({ ...receipt, writerChanged });
      if (frames.length > MAX_FRAME_MARKS) frames.shift();
    });
  }, [id, observeFrames]);
  return history;
}

function recentFrames(lane: Lane | undefined, now: number): Lane | undefined {
  return lane && { id: lane.id, frames: lane.frames.filter(frame => frame.receivedAt >= now - WINDOW_MS) };
}

const framePosition = (receivedAt: number, now: number) => `${100 * (1 - (now - receivedAt) / WINDOW_MS)}%`;

function FrameSpacing({ name, intervals, scale, now }: {
  name: string; intervals: FrameInterval[]; scale: number; now: number;
}) {
  return <div className="frame-spacing" role="group" aria-label={`${name} playback intervals`}>
    {intervals.length === 0 ? <p>Waiting for consecutive playback frames</p> :
      ([['Java writer', 'javaMs'], ['Browser arrivals', 'browserMs']] as const).map(([label, metric]) => {
        const peak = Math.max(...intervals.map(interval => interval[metric]));
        return <div key={metric} className="frame-spacing-row">
          <div className="frame-spacing-label"><strong>{label}</strong><span>Longest {milliseconds.format(peak)} ms</span></div>
          <div className="frame-spacing-track" data-series={metric} aria-hidden="true">
            {intervals.map(interval => <i key={interval.frame.sequence} style={{
              left: framePosition(interval.frame.receivedAt, now), height: `${100 * interval[metric] / scale}%`,
            }} />)}
          </div>
        </div>;
      })}
  </div>;
}

function FrameLane({ name, side, replay, frames, intervals, scale, now }: {
  name: string; side: 'left' | 'right'; replay?: ReplayFrameSource;
  frames: readonly FrameMark[]; intervals?: FrameInterval[]; scale: number; now: number;
}) {
  const playing = frames.filter(frame => frame.playing).length;
  const writerChanges = frames.filter(frame => frame.writerChanged).length;
  const action = replay?.playing ? 'Pause' : 'Play';
  return <section className="frame-timeline-lane" data-side={side} aria-label={`${name} frame arrivals`}>
    <div className="frame-timeline-lane-label">
      <div className="frame-timeline-bird">
        <strong>{name}</strong>
        <button type="button" className="atlas-action" aria-label={`${action} ${name} from timeline`}
          disabled={!replay || replay.playbackDisabled} onClick={replay?.togglePlayback}>
          {replay?.playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {action}
        </button>
      </div>
      <span>{frames.length === 0 ? 'No frames in this window' : <>
        {playing} playing · {frames.length - playing} paused
        {writerChanges > 0 && ` · ${writerChanges} writer change${writerChanges === 1 ? '' : 's'}`}
      </>}</span>
    </div>
    <div className="frame-timeline-track" aria-hidden="true">
      {frames.map(frame => <i key={frame.sequence} className="frame-timeline-mark"
        data-kind={frame.playing ? 'playing' : 'paused'} data-writer-change={frame.writerChanged || undefined}
        style={{ left: framePosition(frame.receivedAt, now) }} />)}
    </div>
    {intervals && <FrameSpacing name={name} intervals={intervals} scale={scale} now={now} />}
  </section>;
}

type Props = { left?: ReplayFrameSource; right?: ReplayFrameSource; leftName: string; rightName: string };

function LiveTimeline({ left, right, leftName, rightName }: Props) {
  const leftHistory = useFrameHistory(left);
  const rightHistory = useFrameHistory(right);
  const [view, setView] = useState<Timeline>();
  const [frozen, setFrozen] = useState(false);
  const [showSpacing, setShowSpacing] = useState(false);

  useEffect(() => {
    if (frozen) return;
    const refresh = () => {
      const now = performance.now();
      setView({ now, left: recentFrames(leftHistory.current, now), right: recentFrames(rightHistory.current, now) });
    };
    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [frozen, leftHistory, rightHistory]);

  const leftFrames = view?.left?.id === left?.id ? view?.left?.frames ?? EMPTY_FRAMES : EMPTY_FRAMES;
  const rightFrames = view?.right?.id === right?.id ? view?.right?.frames ?? EMPTY_FRAMES : EMPTY_FRAMES;
  const leftIntervals = showSpacing ? playbackIntervals(leftFrames) : undefined;
  const rightIntervals = showSpacing ? playbackIntervals(rightFrames) : undefined;
  const intervals = [...(leftIntervals ?? []), ...(rightIntervals ?? [])];
  const peak = intervals.reduce((longest, interval) => Math.max(longest, interval.javaMs, interval.browserMs), 0);
  const scale = Math.max(100, Math.ceil(peak / 50) * 50);
  const now = view?.now ?? 0;
  const traceUrl = useMemo(() => {
    if (!frozen || (!leftFrames.length && !rightFrames.length)) return undefined;
    const csv = frameTraceCsv(now - WINDOW_MS, [
      { side: 'left', name: leftName, frames: leftFrames },
      { side: 'right', name: rightName, frames: rightFrames },
    ]);
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }, [frozen, leftFrames, leftName, now, rightFrames, rightName]);

  return <div className="frame-timeline-body">
    <div className="frame-timeline-heading">
      <p>Frames received by this browser in the last {WINDOW_SECONDS} seconds.</p>
      <div className="frame-timeline-controls">
        <label className="paired-replay-toggle">
          <input type="checkbox" checked={showSpacing} onChange={event => setShowSpacing(event.target.checked)} />
          Compare frame spacing
        </label>
        <button className="atlas-action" type="button" onClick={() => setFrozen(value => !value)}>
          {frozen ? 'Resume timeline' : 'Freeze timeline'}
        </button>
        {traceUrl && <a className="atlas-action" href={traceUrl} download="bird-airspace-frame-trace.csv">Download frame trace CSV</a>}
      </div>
    </div>
    <div className="frame-timeline-legend" role="group" aria-label="Frame marks">
      <span><i data-kind="playing" aria-hidden="true" />Playing</span>
      <span><i data-kind="paused" aria-hidden="true" />Paused</span>
      <span><i data-writer-change aria-hidden="true" />Writer changed</span>
    </div>
    {showSpacing && <p className="frame-spacing-note">Consecutive playback frames on the same writer and command revision. Bar scale 0–{milliseconds.format(scale)} ms.</p>}
    <div className="frame-timeline-axis">
      <span>{WINDOW_SECONDS} s earlier</span><span>{WINDOW_SECONDS / 2} s earlier</span><span>{frozen ? 'Frozen' : 'Now'}</span>
    </div>
    <FrameLane name={leftName} side="left" replay={left} frames={leftFrames} intervals={leftIntervals} scale={scale} now={now} />
    <FrameLane name={rightName} side="right" replay={right} frames={rightFrames} intervals={rightIntervals} scale={scale} now={now} />
  </div>;
}

export function ReplayFrameTimeline({ open, onOpenChange, ...props }: Props & {
  open: boolean; onOpenChange: (open: boolean) => void;
}) {
  return <details className="frame-timeline" open={open} onToggle={event => onOpenChange(event.currentTarget.open)}>
    <summary>Live Java frame timeline</summary>
    {open && <LiveTimeline {...props} />}
  </details>;
}
