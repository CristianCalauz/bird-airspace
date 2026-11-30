import { useId, useState } from 'react';
import benchmark from '../../bench/results/paired-replay-2026-11-30.json';

const WRITERS = [
  { writer: 'virtual', threads: 0, label: 'Virtual threads' },
  { writer: 'platform', threads: 32, label: '32 platform threads' },
  { writer: 'platform', threads: 64, label: '64 platform threads' },
].map(mode => ({
  ...mode,
  trials: benchmark.trials.filter(trial => trial.writer === mode.writer && trial.platformThreads === mode.threads),
}));
const OUTCOMES = [
  { key: 'bothStreams', label: 'Both streams', colour: 'paired-benchmark-both' },
  { key: 'oneStream', label: 'One stream', colour: 'paired-benchmark-one' },
  { key: 'noStreams', label: 'Neither stream', colour: 'paired-benchmark-none' },
] as const;
const { viewers, seconds } = benchmark.trials[0].result;

export function PairedBenchmark() {
  const trialId = useId();
  const [trial, setTrial] = useState('all');

  return (
    <details className="paired-benchmark">
      <summary>Paired command load test</summary>
      <div className="paired-benchmark-body">
        <p>Recorded local trials · {viewers} streams · {seconds} seconds per trial</p>
        <div className="replay-load-archive">
          <label htmlFor={trialId}>Trial</label>
          <select id={trialId} value={trial} onChange={event => setTrial(event.target.value)}>
            <option value="all">Both trials</option>
            {WRITERS[0].trials.map((run, index) => <option key={run.trial} value={index}>Trial {index + 1}</option>)}
          </select>
        </div>
        <ul className="paired-benchmark-rows" aria-label="Shared command outcomes by writer" aria-live="polite">
          {WRITERS.map(({ label, trials }) => {
            const selected = trial === 'all' ? trials : [trials[Number(trial)]];
            const totals = selected.reduce((sum, run) => {
              const result = run.result.pairedCommands;
              return {
                acknowledged: sum.acknowledged + result.acknowledged,
                bothStreams: sum.bothStreams + result.bothStreams,
                oneStream: sum.oneStream + result.oneStream,
                noStreams: sum.noStreams + result.noStreams,
              };
            }, { acknowledged: 0, bothStreams: 0, oneStream: 0, noStreams: 0 });
            return <li key={label}>
              <div className="paired-benchmark-label"><strong>{label}</strong><span>{totals.acknowledged} acknowledged</span></div>
              <div>
                <div className="paired-benchmark-track" aria-hidden="true">
                  {OUTCOMES.map(({ key, colour }) => <span key={key} className={colour} style={{ flexGrow: totals[key] }} />)}
                </div>
                <dl className="paired-benchmark-counts">
                  {OUTCOMES.map(({ key, label, colour }) => (
                    <div key={key}><dt><i className={colour} aria-hidden="true" />{label}</dt><dd>{totals[key]}</dd></div>
                  ))}
                </dl>
              </div>
            </li>;
          })}
        </ul>
        <p><a href="https://github.com/CristianCalauz/bird-airspace/blob/main/docs/REPLAY_BENCHMARK.md#paired-command-workload">Benchmark method and raw trials</a></p>
      </div>
    </details>
  );
}
