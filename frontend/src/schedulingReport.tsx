import { useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WriterSchedule } from './WriterSchedule';
import capture from './writer-scheduling-capture.json';
import './styles.css';
import './schedulingReport.css';

const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const source = 'https://github.com/CristianCalauz/bird-airspace';

function SchedulingReport() {
  const recordingId = useId();
  const [selected, setSelected] = useState(0);
  const report = capture.reports[selected];

  return <>
    <header className="site-header"><div className="shell masthead"><span className="brand">Bird Airspace</span></div></header>
    <main className="shell scheduling-report">
      <section className="intro" aria-labelledby="report-title">
        <div>
          <h1 id="report-title">How Java schedules 15 stork replays</h1>
          <p>Two recorded trials compare a virtual thread per replay with a fixed platform pool. Play the schedule or move the elapsed-time slider to see both queues and frame counts at the same instant.</p>
          <p className="report-provenance">
            Captured <time dateTime={capture.capturedAt}>{date.format(new Date(capture.capturedAt))}</time>
            {' · '}{capture.java}{' · '}
            <a href={source + '/tree/' + capture.sourceCommit}>Source commit {capture.sourceCommit.slice(0, 7)}</a>
          </p>
        </div>
      </section>
      <section className="scheduling-report-recording" aria-labelledby="recording-title">
        <div className="scheduling-report-controls">
          <h2 id="recording-title">Recorded Java run</h2>
          <div className="replay-load-archive">
            <label htmlFor={recordingId}>Platform workers</label>
            <select id={recordingId} value={selected} onChange={event => setSelected(Number(event.target.value))}>
              {capture.reports.map((run, index) => <option key={run.platformWorkers} value={index}>{run.platformWorkers}</option>)}
            </select>
          </div>
        </div>
        <WriterSchedule key={report.platformWorkers} {...report} initialElapsed={200} />
      </section>
      <footer className="scheduling-report-source">
        <p>Each run generated five frames per bird from the same 15 Autumn 2018 tracks. The chart uses elapsed time from Java’s monotonic clock.</p>
        <p><a href="https://doi.org/10.5441/001/1.ck04mn78">LifeTrack white stork data</a>{' · '}
          <a href={source + '/blob/' + capture.sourceCommit + '/docs/REPLAY_BENCHMARK.md#live-writer-comparison'}>Measurement method</a></p>
      </footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<SchedulingReport />);
