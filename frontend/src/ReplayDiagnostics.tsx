import { useEffect, useId, useState } from 'react';
import { UTC_DAY_MS, type PairedReplayAction, type ReplayMetrics } from './replay';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const PAIRED_ACTIONS = { seek: 'Seek both', play: 'Play both', pause: 'Pause both' };
const CLOCK_UNITS = [[UTC_DAY_MS, 'd'], [3_600_000, 'h'], [60_000, 'min'], [1000, 's']] as const;
const WRITERS = ['Virtual threads', '32 platform threads', '64 platform threads'];
const LOCAL_RESULTS = {
  all: { label: 'All archives', viewers: 64, received: [64, 32, 64] },
  west: { label: 'Western storks', viewers: 16, received: [16, 9, 16] },
  east: { label: 'Eastern storks', viewers: 16, received: [16, 8, 16] },
  ospreys: { label: 'Ospreys', viewers: 16, received: [16, 8, 16] },
  cranes: { label: 'Cranes', viewers: 16, received: [16, 7, 16] },
} as const;
type BenchmarkArchive = keyof typeof LOCAL_RESULTS;

type StreamMetricsSource = {
  readMetrics: () => ReplayMetrics;
  connected: boolean;
};

export type PairedCommandSample = {
  action: PairedReplayAction; gapMs: number; roundTripMs: number;
  leftDeliveryMs?: number | null; rightDeliveryMs?: number | null;
};

function deliveryTime(elapsed: number | null | undefined) {
  if (elapsed === undefined) return 'Waiting for frame';
  if (elapsed === null) return 'Timed out';
  return `${numbers.format(elapsed)} ms`;
}

export function PairedCommandMetrics({ action, gapMs, roundTripMs, leftDeliveryMs, rightDeliveryMs, leftName, rightName }: PairedCommandSample & {
  leftName: string; rightName: string;
}) {
  const [factor, unit] = CLOCK_UNITS.find(([threshold]) => gapMs >= threshold) ?? [1, 'ms'];
  return (
    <dl className="replay-metrics paired-command-metrics" aria-label="Shared command diagnostics" aria-live="polite">
      <div><dt>Last shared action</dt><dd>{PAIRED_ACTIONS[action]}</dd></div>
      <div><dt>Elapsed clock gap</dt><dd>{numbers.format(gapMs / factor)} {unit}</dd></div>
      <div><dt>Request round trip</dt><dd>{numbers.format(roundTripMs)} ms</dd></div>
      <div><dt>Stream delivery</dt><dd className="paired-command-delivery">
        <span><span>{leftName}</span> <strong>{deliveryTime(leftDeliveryMs)}</strong></span>
        <span><span>{rightName}</span> <strong>{deliveryTime(rightDeliveryMs)}</strong></span>
      </dd></div>
    </dl>
  );
}

export function ReplayStreamMetrics({ readMetrics, connected, active = true, playbackOnly = false }: StreamMetricsSource & {
  active?: boolean;
  playbackOnly?: boolean;
}) {
  const [metrics, setMetrics] = useState<ReplayMetrics>();

  useEffect(() => {
    if (!active) return;
    const refresh = () => setMetrics(readMetrics());
    refresh();
    const timer = window.setInterval(refresh, 500);
    return () => window.clearInterval(timer);
  }, [active, readMetrics]);

  const writer = metrics?.writer === 'virtual' ? 'Virtual thread' : metrics?.writer === 'platform' ? 'Platform thread' : '—';
  const frames = playbackOnly ? metrics?.playingFrames : metrics?.frames;
  return (
    <dl className="replay-metrics" aria-label="This replay session">
      <div><dt>{connected ? 'Stream writer' : 'Last stream writer'}</dt><dd>{writer}</dd></div>
      <div><dt>First stream frame</dt><dd>{metrics?.firstFrameMs === undefined ? '—' : `${numbers.format(metrics.firstFrameMs)} ms`}</dd></div>
      <div><dt>{playbackOnly ? 'Playback frames' : 'Frames received'}</dt><dd>{numbers.format(frames ?? 0)}</dd></div>
      <div><dt>Reconnects</dt><dd>{numbers.format(metrics?.reconnects ?? 0)}</dd></div>
    </dl>
  );
}

export function ReplayDiagnostics({ readMetrics, connected }: StreamMetricsSource) {
  const [open, setOpen] = useState(false);
  const [archive, setArchive] = useState<BenchmarkArchive>('all');
  const archiveId = useId();
  const { viewers, received } = LOCAL_RESULTS[archive];
  return (
    <details className="replay-diagnostics" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Java replay diagnostics</summary>
      <div className="replay-diagnostics-body">
        <p>Java runs a separate clock for each replay and streams its snapshots over server-sent events.</p>
        <ReplayStreamMetrics readMetrics={readMetrics} connected={connected} active={open} />
        <figure className="replay-load">
          <figcaption>
            <strong>Viewers receiving playback in the final quarter</strong>
            <span>{viewers} viewers · 30-second local trials</span>
          </figcaption>
          <div className="replay-load-archive">
            <label htmlFor={archiveId}>Archive</label>
            <select id={archiveId} value={archive} onChange={event => setArchive(event.target.value as BenchmarkArchive)}>
              {Object.entries(LOCAL_RESULTS).map(([id, result]) => <option key={id} value={id}>{result.label}</option>)}
            </select>
          </div>
          <ul aria-live="polite">
            {received.map((count, index) => (
              <li key={WRITERS[index]}>
                <span>{WRITERS[index]}</span>
                <span className="replay-load-track" aria-hidden="true">
                  <i style={{ width: `${100 * count / viewers}%` }} />
                </span>
                <strong>{count}/{viewers}</strong>
              </li>
            ))}
          </ul>
          <p>Two trials per writer mode used whole-cohort and single-bird replays. <a href="https://github.com/CristianCalauz/bird-airspace/blob/main/docs/REPLAY_BENCHMARK.md#all-species-replay-results">Method and results</a></p>
        </figure>
      </div>
    </details>
  );
}
