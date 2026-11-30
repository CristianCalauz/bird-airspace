import { useCallback, useEffect, useRef, useState } from 'react';
import type { Position } from './archive';

export type ReplayCommand = { action: 'play'; time?: number } | { action: 'pause' }
  | { action: 'seek'; time: number } | { action: 'speed'; speed: number };
export type PairedReplayAction = 'seek' | 'play' | 'pause';
export const UTC_DAY_MS = 86_400_000;
type Writer = 'virtual' | 'platform';
type Frame = {
  id: string;
  sequence: number;
  revision: number;
  time: number;
  playing: boolean;
  speed: number;
  positions: Record<string, Position>;
  writer?: Writer;
};
export type ReplayMetrics = {
  writer?: Writer;
  firstFrameMs?: number;
  frames: number;
  playingFrames: number;
  reconnects: number;
};
type Status = 'connecting' | 'connected' | 'reconnecting' | 'offline';
const EMPTY_METRICS: ReplayMetrics = { frames: 0, playingFrames: 0, reconnects: 0 };

async function postReplay<T>(path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal,
  });
  if (!response.ok) throw new Error(`Replay request returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export function commandReplayPair(action: PairedReplayAction, left: { id: string; time?: number }, right: { id: string; time?: number }) {
  return postReplay<{ left: Frame; right: Frame }>('/api/replays/paired-commands', { action, left, right }, AbortSignal.timeout(10_000));
}

function closeSession(id: string) {
  void fetch(`/api/replays/${id}`, { method: 'DELETE', keepalive: true }).catch(() => {});
}

export function keyboardSeek(key: string, time: number, start: number, end: number): number | undefined {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(key)) return;
  const backward = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(key);
  const increment = key.startsWith('Page') ? UTC_DAY_MS * 7 : UTC_DAY_MS;
  return Math.max(start, Math.min(end, time + (backward ? -increment : increment)));
}

export function useReplay(cohort: string, start: number, end: number, initialTime: number, birdId?: string) {
  const [frame, setFrame] = useState<Frame>();
  const [pending, setPending] = useState<ReplayCommand[]>([]);
  const [status, setStatus] = useState<Status>('connecting');
  const [attempt, setAttempt] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const retryTime = useRef(initialTime);
  const send = useRef<(command: ReplayCommand) => void>(() => {});
  const metrics = useRef(EMPTY_METRICS);

  useEffect(() => {
    const lifetime = new AbortController();
    const queue: ReplayCommand[] = [];
    let sending: ReplayCommand | undefined;
    let id: string | undefined;
    let source: EventSource | undefined;
    let latest: Frame | undefined;
    let failed = false;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function updateMotion() {
      setReducedMotion(motion.matches);
      if (latest) setFrame(latest);
    }
    motion.addEventListener('change', updateMotion);
    setStatus('connecting');
    setFrame(undefined);
    setPending([]);
    metrics.current = EMPTY_METRICS;

    function receive(next: Frame, commandResponse = false) {
      if (lifetime.signal.aborted || next.id !== id || (latest && next.sequence <= latest.sequence)) return;
      const previous = latest;
      latest = next;
      if (!motion.matches || commandResponse || !previous || !next.playing || next.revision !== previous.revision
          || Math.floor(next.time / UTC_DAY_MS) !== Math.floor(previous.time / UTC_DAY_MS)) {
        setFrame(next);
      }
    }

    function fail() {
      failed = true;
      source?.close();
      queue.length = 0;
      if (!lifetime.signal.aborted) {
        setPending([]);
        setStatus('offline');
      }
    }

    function publishQueue() {
      if (!lifetime.signal.aborted) setPending(sending ? [sending, ...queue] : [...queue]);
    }

    async function drain() {
      if (sending || !id || failed || lifetime.signal.aborted) return;
      while (queue.length > 0 && !failed && !lifetime.signal.aborted) {
        sending = queue.shift()!;
        publishQueue();
        try {
          receive(await postReplay<Frame>(`/api/replays/${id}/commands`, sending, lifetime.signal), true);
        } catch {
          fail();
        } finally {
          sending = undefined;
          publishQueue();
        }
      }
    }

    send.current = command => {
      if (failed || lifetime.signal.aborted) return;
      if (command.action === 'seek' && queue.at(-1)?.action === 'seek') queue[queue.length - 1] = command;
      else queue.push(command);
      publishQueue();
      void drain();
    };

    void postReplay<Frame>('/api/replays', { cohort, time: retryTime.current, birdId }).then(initial => {
      if (lifetime.signal.aborted) {
        closeSession(initial.id);
        return;
      }
      id = initial.id;
      receive(initial);
      const openedAt = performance.now();
      let openedOnce = false;
      source = new EventSource(`/api/replays/${id}/events`);
      source.addEventListener('frame', event => {
        const snapshot = JSON.parse(event.data) as Frame;
        if (lifetime.signal.aborted || failed || snapshot.id !== id) return;
        const previous = metrics.current;
        metrics.current = {
          writer: snapshot.writer ?? previous.writer,
          firstFrameMs: previous.firstFrameMs ?? performance.now() - openedAt,
          frames: previous.frames + 1,
          playingFrames: previous.playingFrames + (snapshot.playing ? 1 : 0),
          reconnects: previous.reconnects,
        };
        receive(snapshot);
      });
      source.onopen = () => {
        if (lifetime.signal.aborted || failed) return;
        if (openedOnce) metrics.current = { ...metrics.current, reconnects: metrics.current.reconnects + 1 };
        openedOnce = true;
        setStatus('connected');
      };
      source.onerror = () => {
        if (source?.readyState === EventSource.CLOSED) fail();
        else if (!lifetime.signal.aborted) setStatus('reconnecting');
      };
      void drain();
    }).catch(fail);

    return () => {
      lifetime.abort();
      motion.removeEventListener('change', updateMotion);
      source?.close();
      if (id) closeSession(id);
    };
  }, [attempt, birdId, cohort]);

  const command = useCallback((next: ReplayCommand) => send.current(next), []);
  const readMetrics = useCallback(() => metrics.current, []);
  let time = frame?.time ?? initialTime;
  let playing = frame?.playing ?? false;
  let speed = frame?.speed ?? 1;
  for (const next of pending) {
    switch (next.action) {
      case 'seek': time = next.time; playing = false; break;
      case 'play':
        time = next.time ?? (time >= end ? start : time);
        playing = time < end;
        break;
      case 'pause': playing = false; break;
      case 'speed': speed = next.speed; break;
    }
  }
  return { frame, time, playing, speed, status, command, reducedMotion, readMetrics, busy: pending.length > 0, retry: () => {
    retryTime.current = frame?.time ?? initialTime;
    setAttempt(value => value + 1);
  } };
}
