import type { StreamReceipt } from './replay';

export type FrameMark = StreamReceipt & { writerChanged: boolean };
type FrameTraceLane = { side: 'left' | 'right'; name: string; frames: readonly FrameMark[] };
export type FrameInterval = { frame: FrameMark; javaMs: number; browserMs: number };

const TRACE_COLUMNS = [
  'lane', 'bird', 'replay_time_utc', 'sequence', 'command_revision', 'playing',
  'writer', 'writer_connection', 'writer_changed', 'writer_wait_ms', 'writer_elapsed_ms',
  'arrival_ms_from_window_start', 'java_playback_interval_ms', 'browser_playback_interval_ms',
];

export function playbackIntervals(frames: readonly FrameMark[]): FrameInterval[] {
  const intervals: FrameInterval[] = [];
  for (let index = 1; index < frames.length; index++) {
    const before = frames[index - 1];
    const frame = frames[index];
    if (!before.playing || !frame.playing || frame.writerConnection === undefined
      || frame.writerConnection !== before.writerConnection || frame.revision !== before.revision
      || frame.sequence <= before.sequence || frame.writerElapsedMs === undefined || before.writerElapsedMs === undefined) continue;
    const javaMs = frame.writerElapsedMs - before.writerElapsedMs;
    if (javaMs < 0) continue;
    intervals.push({ frame, javaMs, browserMs: frame.receivedAt - before.receivedAt });
  }
  return intervals;
}

function csvBirdName(name: string) {
  // Keep archive labels as text when a spreadsheet opens the CSV.
  const label = /^\s*[=+\-@]/.test(name) ? `'${name}` : name;
  return `"${label.replaceAll('"', '""')}"`;
}

export function frameTraceCsv(windowStart: number, lanes: readonly FrameTraceLane[]): string {
  const rows = lanes.flatMap(({ side, name, frames }) => {
    const bird = csvBirdName(name);
    const intervals = new Map(playbackIntervals(frames).map(interval => [interval.frame, interval]));
    return frames.map(frame => {
      const gap = intervals.get(frame);
      const cells = [
        side, bird, new Date(frame.time).toISOString(), frame.sequence, frame.revision, frame.playing,
        frame.writer, frame.writerConnection, frame.writerChanged, frame.writerWaitMs, frame.writerElapsedMs,
        frame.receivedAt - windowStart, gap?.javaMs, gap?.browserMs,
      ];
      return { arrival: frame.receivedAt, line: cells.join(',') };
    });
  });
  rows.sort((first, second) => first.arrival - second.arrival);
  return [TRACE_COLUMNS.join(','), ...rows.map(row => row.line), ''].join('\r\n');
}
