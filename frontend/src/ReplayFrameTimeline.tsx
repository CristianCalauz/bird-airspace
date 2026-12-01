import { useEffect, useRef, useState } from 'react';
import type { ObserveReplayFrames, StreamReceipt } from './replay';

const WINDOW_SECONDS = 10;
const WINDOW_MS = WINDOW_SECONDS * 1_000;
const MAX_FRAME_MARKS = 256;
const REFRESH_MS = 250;

type ReplaySource = { id: string; observeFrames: ObserveReplayFrames };
type FrameMark = Pick<StreamReceipt, 'sequence' | 'receivedAt' | 'playing'> & { writerChanged: boolean };
type Lane = { id: string; frames: FrameMark[] };
type Timeline = { now: number; left?: Lane; right?: Lane };

function useFrameHistory(source?: ReplaySource) {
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
      const { sequence, receivedAt, playing, writerConnection } = receipt;
      const writerChanged = writerConnection !== undefined && previousConnection !== undefined
        && writerConnection !== previousConnection;
      previousConnection = writerConnection ?? previousConnection;
      frames.push({ sequence, receivedAt, playing, writerChanged });
      if (frames.length > MAX_FRAME_MARKS) frames.shift();
    });
  }, [id, observeFrames]);
  return history;
}

function recentFrames(lane: Lane | undefined, now: number): Lane | undefined {
  return lane && { id: lane.id, frames: lane.frames.filter(frame => frame.receivedAt >= now - WINDOW_MS) };
}

function FrameLane({ name, side, lane, source, now }: {
  name: string; side: 'left' | 'right'; lane?: Lane; source?: ReplaySource; now: number;
}) {
  const frames = lane && lane.id === source?.id ? lane.frames : [];
  const playing = frames.filter(frame => frame.playing).length;
  const writerChanges = frames.filter(frame => frame.writerChanged).length;
  return <section className="frame-timeline-lane" data-side={side} aria-label={`${name} frame arrivals`}>
    <div className="frame-timeline-lane-label">
      <strong>{name}</strong>
      <span>{frames.length === 0 ? 'No frames in this window' : <>
        {playing} playing · {frames.length - playing} paused
        {writerChanges > 0 && ` · ${writerChanges} writer change${writerChanges === 1 ? '' : 's'}`}
      </>}</span>
    </div>
    <div className="frame-timeline-track" aria-hidden="true">
      {frames.map(frame => <i key={frame.sequence} className="frame-timeline-mark"
        data-kind={frame.playing ? 'playing' : 'paused'} data-writer-change={frame.writerChanged || undefined}
        style={{ left: `${100 * (1 - (now - frame.receivedAt) / WINDOW_MS)}%` }} />)}
    </div>
  </section>;
}

type Props = { left?: ReplaySource; right?: ReplaySource; leftName: string; rightName: string };

function LiveTimeline({ left, right, leftName, rightName }: Props) {
  const leftHistory = useFrameHistory(left);
  const rightHistory = useFrameHistory(right);
  const [view, setView] = useState<Timeline>();
  const [frozen, setFrozen] = useState(false);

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

  return <div className="frame-timeline-body">
    <div className="frame-timeline-heading">
      <p>Frames received by this browser in the last {WINDOW_SECONDS} seconds.</p>
      <button className="atlas-action" type="button" onClick={() => setFrozen(value => !value)}>
        {frozen ? 'Resume timeline' : 'Freeze timeline'}
      </button>
    </div>
    <div className="frame-timeline-legend" role="group" aria-label="Frame marks">
      <span><i data-kind="playing" aria-hidden="true" />Playing</span>
      <span><i data-kind="paused" aria-hidden="true" />Paused</span>
      <span><i data-writer-change aria-hidden="true" />Writer changed</span>
    </div>
    <div className="frame-timeline-axis">
      <span>{WINDOW_SECONDS} s earlier</span><span>{WINDOW_SECONDS / 2} s earlier</span><span>{frozen ? 'Frozen' : 'Now'}</span>
    </div>
    <FrameLane name={leftName} side="left" lane={view?.left} source={left} now={view?.now ?? 0} />
    <FrameLane name={rightName} side="right" lane={view?.right} source={right} now={view?.now ?? 0} />
  </div>;
}

export function ReplayFrameTimeline(props: Props) {
  const [open, setOpen] = useState(false);
  return <details className="frame-timeline" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Live Java frame timeline</summary>
    {open && <LiveTimeline {...props} />}
  </details>;
}
