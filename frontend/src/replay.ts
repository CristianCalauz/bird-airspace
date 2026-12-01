import { useCallback, useEffect, useRef, useState } from 'react';
import type { Position, WindSample } from './archive';

export type ReplayCommand = { action: 'play'; time?: number } | { action: 'pause' }
  | { action: 'seek'; time: number } | { action: 'speed'; speed: number };
export type PairedReplayAction = 'seek' | 'play' | 'pause' | 'resume' | 'speed';
export const UTC_DAY_MS = 86_400_000;
export const DEFAULT_REPLAY_SPEED = 1;
export const PAIRED_REPLAY_SPEEDS = [
  { value: 0.125, label: '3 h/s' },
  { value: 0.25, label: '6 h/s' },
  { value: 0.5, label: '12 h/s' },
  { value: 1, label: '1 day/s' },
  { value: 2, label: '2 days/s' },
  { value: 4, label: '4 days/s' },
];
type Writer = 'virtual' | 'platform';
export type WriterPool = {
  writer: Writer;
  activeTasks: number;
  queuedTasks: number;
  workerLimit: number | null;
  queueLimit: number | null;
};
export type WriterTask = {
  track: string;
  bird: string;
  startedMs: number;
  finishedMs: number;
  threadId: number;
  frames: { elapsedMs: number; replayTime: number }[];
};
export type WriterComparisonOptions = Readonly<{ workload: 'sample' | 'season'; platformWorkers: number }>;
export const DEFAULT_WRITER_OPTIONS: WriterComparisonOptions = { workload: 'sample', platformWorkers: 1 };
export type WriterComparisonReport = { framesPerBird: number; platformWorkers: number; virtual: WriterTask[]; platform: WriterTask[] };
type Frame = {
  id: string;
  sequence: number;
  revision: number;
  time: number;
  playing: boolean;
  speed: number;
  positions: Record<string, Position>;
  wind?: WindSample;
  writer?: Writer;
  writerConnection?: number;
  writerWaitMs?: number;
  writerElapsedMs?: number;
};
export type ReplayMetrics = {
  writer?: Writer;
  writerConnection?: number;
  writerWaitMs?: number;
  firstFrameMs?: number;
  frames: number;
  playingFrames: number;
  reconnects: number;
  recoveryFrameMs?: number;
};
export type StreamReceipt = Readonly<{
  id: string;
  revision: number;
  sequence: number;
  receivedAt: number;
  time: number;
  playing: boolean;
  writer?: Writer;
  writerConnection?: number;
  writerWaitMs?: number;
  writerElapsedMs?: number;
}>;
export type ObserveReplayFrames = (listener: (receipt: StreamReceipt) => void) => () => void;
type Status = 'connecting' | 'connected' | 'reconnecting' | 'released' | 'offline';
const EMPTY_METRICS: ReplayMetrics = { frames: 0, playingFrames: 0, reconnects: 0 };

export async function loadWriterPool(signal: AbortSignal): Promise<WriterPool> {
  const response = await fetch('/api/replays/writer-pool', { signal });
  if (!response.ok) throw new Error(`Writer pool request returned HTTP ${response.status}`);
  return response.json() as Promise<WriterPool>;
}

export async function compareReplayWriters({ platformWorkers, workload }: WriterComparisonOptions, signal: AbortSignal): Promise<WriterComparisonReport | 'busy'> {
  const query = new URLSearchParams({ platformWorkers: String(platformWorkers), workload });
  const response = await fetch(`/api/replays/writer-comparison?${query}`, { method: 'POST', signal });
  if (response.status === 429) return 'busy';
  if (!response.ok) throw new Error(`Writer comparison returned HTTP ${response.status}`);
  return response.json() as Promise<WriterComparisonReport>;
}

async function postReplay<T>(path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal,
  });
  if (!response.ok) throw new Error(`Replay request returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

type PairTarget = { id: string; time?: number; until?: number };

export function commandReplayPair(action: PairedReplayAction, left: PairTarget, right: PairTarget, options?: { until?: number; speed?: number }) {
  return postReplay<{ left: Frame; right: Frame }>('/api/replays/paired-commands', { action, left, right, ...options }, AbortSignal.timeout(10_000));
}

export function watchReplayDelivery(observe: ObserveReplayFrames, id: string, signal: AbortSignal) {
  const earlyFrames = new Map<number, number>();
  let target: number | undefined;
  let resolveArrival: (receivedAt: number | null) => void = () => {};
  const arrival = new Promise<number | null>(resolve => { resolveArrival = resolve; });
  const unsubscribe = observe(({ id: session, revision, receivedAt }) => {
    if (session !== id) return;
    if (target === undefined) {
      // The event stream can carry the command revision before the POST response arrives.
      if (!earlyFrames.has(revision)) earlyFrames.set(revision, receivedAt);
    } else if (revision >= target) {
      finish(receivedAt);
    }
  });
  const cancel = () => finish(null);

  function finish(receivedAt: number | null) {
    unsubscribe();
    signal.removeEventListener('abort', cancel);
    earlyFrames.clear();
    resolveArrival(receivedAt);
  }

  if (signal.aborted) cancel();
  else signal.addEventListener('abort', cancel, { once: true });

  return (revision: number) => {
    target = revision;
    for (const [observed, receivedAt] of earlyFrames) {
      if (observed >= target) {
        finish(receivedAt);
        break;
      }
    }
    earlyFrames.clear();
    return arrival;
  };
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

export function useReplay(cohort: string, start: number, end: number, initialTime: number, birdId?: string, includeWind = false, initialSpeed?: number) {
  const [frame, setFrame] = useState<Frame>();
  const [pending, setPending] = useState<ReplayCommand[]>([]);
  const [status, setStatus] = useState<Status>('connecting');
  const [attempt, setAttempt] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const retryTime = useRef(initialTime);
  const retrySpeed = useRef(initialSpeed);
  const send = useRef<(command: ReplayCommand) => void>(() => {});
  const reopen = useRef<() => void>(() => {});
  const release = useRef<() => void>(() => {});
  const metrics = useRef(EMPTY_METRICS);
  const streamObservers = useRef(new Set<(receipt: StreamReceipt) => void>());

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

    function receive(next: Frame, showImmediately = false) {
      if (lifetime.signal.aborted || next.id !== id || (latest && next.sequence <= latest.sequence)) return;
      const previous = latest;
      latest = next;
      if (!motion.matches || showImmediately || !previous || !next.playing || next.revision !== previous.revision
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

    function openStream(sessionId: string, manualReconnect = false) {
      const openedAt = performance.now();
      let recoveryStarted = manualReconnect ? openedAt : undefined;
      let openedOnce = false;
      const connection = new EventSource(`/api/replays/${sessionId}/events`);
      source = connection;
      const active = () => !lifetime.signal.aborted && !failed && source === connection;

      connection.addEventListener('frame', event => {
        if (!active()) return;
        const snapshot = JSON.parse(event.data) as Frame;
        if (snapshot.id !== sessionId) return;
        const receivedAt = performance.now();
        const recoveryFrameMs = recoveryStarted !== undefined && (!latest || snapshot.sequence > latest.sequence)
          ? receivedAt - recoveryStarted : undefined;
        const previous = metrics.current;
        const writerFrame = recoveryStarted === undefined || recoveryFrameMs !== undefined ? snapshot : previous;
        metrics.current = {
          ...previous,
          writer: writerFrame.writer ?? previous.writer,
          writerConnection: writerFrame.writerConnection ?? previous.writerConnection,
          writerWaitMs: writerFrame.writerWaitMs ?? previous.writerWaitMs,
          firstFrameMs: previous.firstFrameMs ?? receivedAt - openedAt,
          frames: previous.frames + 1,
          playingFrames: previous.playingFrames + (snapshot.playing ? 1 : 0),
        };
        if (recoveryFrameMs !== undefined) {
          metrics.current.recoveryFrameMs = recoveryFrameMs;
          recoveryStarted = undefined;
          setStatus('connected');
        }
        receive(snapshot, recoveryFrameMs !== undefined);
        if (streamObservers.current.size > 0) {
          const receipt: StreamReceipt = { id: snapshot.id, revision: snapshot.revision, sequence: snapshot.sequence,
            receivedAt, time: snapshot.time, playing: snapshot.playing, writer: snapshot.writer,
            writerConnection: snapshot.writerConnection, writerWaitMs: snapshot.writerWaitMs, writerElapsedMs: snapshot.writerElapsedMs };
          for (const observe of streamObservers.current) observe(receipt);
        }
      });
      connection.onopen = () => {
        if (!active()) return;
        if (openedOnce || manualReconnect) {
          metrics.current = { ...metrics.current, reconnects: metrics.current.reconnects + 1 };
        }
        openedOnce = true;
        if (recoveryStarted === undefined) setStatus('connected');
      };
      connection.onerror = () => {
        if (!active()) return;
        if (connection.readyState === EventSource.CLOSED) {
          fail();
          return;
        }
        if (openedOnce) recoveryStarted ??= performance.now();
        setStatus('reconnecting');
      };
    }

    reopen.current = () => {
      if (!id || failed || lifetime.signal.aborted || (source && source.readyState !== EventSource.OPEN)) return;
      source?.close();
      setStatus('reconnecting');
      openStream(id, true);
    };

    release.current = () => {
      const connection = metrics.current.writerConnection;
      if (!id || failed || lifetime.signal.aborted || source?.readyState !== EventSource.OPEN
          || connection === undefined || latest?.playing || sending || queue.length > 0) return;
      source.close();
      source = undefined;
      setStatus('released');
      void fetch(`/api/replays/${id}/events/${connection}`, { method: 'DELETE', signal: lifetime.signal }).catch(() => {});
    };

    void postReplay<Frame>('/api/replays', {
      cohort, time: retryTime.current, birdId, includeWind: includeWind || undefined, speed: retrySpeed.current,
    }).then(initial => {
      if (lifetime.signal.aborted) {
        closeSession(initial.id);
        return;
      }
      id = initial.id;
      receive(initial);
      openStream(id);
      void drain();
    }).catch(fail);

    return () => {
      lifetime.abort();
      motion.removeEventListener('change', updateMotion);
      source?.close();
      if (id) closeSession(id);
    };
  }, [attempt, birdId, cohort, includeWind]);

  const command = useCallback((next: ReplayCommand) => send.current(next), []);
  const reconnectStream = useCallback(() => reopen.current(), []);
  const releaseStream = useCallback(() => release.current(), []);
  const readMetrics = useCallback(() => metrics.current, []);
  const observeFrames: ObserveReplayFrames = useCallback(listener => {
    const observers = streamObservers.current;
    observers.add(listener);
    return () => { observers.delete(listener); };
  }, []);
  let time = frame?.time ?? initialTime;
  let playing = frame?.playing ?? false;
  let speed = frame?.speed ?? initialSpeed ?? DEFAULT_REPLAY_SPEED;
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
  return { frame, time, playing, speed, status, command, reducedMotion, readMetrics, observeFrames, reconnectStream, releaseStream, busy: pending.length > 0, retry: () => {
    retryTime.current = frame?.time ?? initialTime;
    retrySpeed.current = initialSpeed;
    setAttempt(value => value + 1);
  } };
}
