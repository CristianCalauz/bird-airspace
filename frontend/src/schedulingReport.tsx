import { useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ShareLink } from './ShareLink';
import { WriterSchedule } from './WriterSchedule';
import capture from './writer-scheduling-capture.json';
import './styles.css';
import './schedulingReport.css';

const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const DEFAULT_ELAPSED = 200;
const hosted = window.location.protocol === 'https:' || window.location.protocol === 'http:';

function readView() {
  const query = new URLSearchParams(window.location.search);
  const workers = capture.reports.findIndex(run => String(run.platformWorkers) === query.get('workers'));
  const at = query.get('at') ?? '';
  const elapsed = /^\d+$/.test(at) ? Number(at) : NaN;
  return { selected: Math.max(0, workers), elapsed: Number.isSafeInteger(elapsed) ? elapsed : DEFAULT_ELAPSED };
}

function viewUrl(workers: number, elapsed: number) {
  const url = new URL(window.location.href);
  url.search = new URLSearchParams({ workers: String(workers), at: String(elapsed) }).toString();
  url.hash = '';
  return url;
}

function SchedulingReport() {
  const recordingId = useId();
  const [{ selected, elapsed }, setView] = useState(readView);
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
            {' · '}{capture.java}
          </p>
          <details className="scheduling-report-method">
            <summary>Measurement method</summary>
            <p>Both executors received the same 15 Autumn 2018 stork tracks after warm-up. Each task generated five frames in memory,
              waiting between frames at the atlas’s replay cadence. The virtual executor assigned a thread to each task. The fixed pool
              ran up to its selected worker count and queued additional tasks.</p>
            <p>Java measured task entry, task exit, and frame generation with <code>System.nanoTime()</code> from the same submission time.
              The recorded runs came from revision <code>{capture.sourceCommit}</code>.</p>
            <a href="https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Executors.html">Java 25 executor API</a>
          </details>
        </div>
      </section>
      <section className="scheduling-report-recording" aria-labelledby="recording-title">
        <div className="scheduling-report-controls">
          <h2 id="recording-title">Recorded Java run</h2>
          <div className="replay-load-archive">
            <label htmlFor={recordingId}>Platform workers</label>
            <select id={recordingId} value={selected}
              onChange={event => setView({ selected: Number(event.target.value), elapsed: DEFAULT_ELAPSED })}>
              {capture.reports.map((run, index) => <option key={run.platformWorkers} value={index}>{run.platformWorkers}</option>)}
            </select>
          </div>
        </div>
        <WriterSchedule key={report.platformWorkers} {...report} initialElapsed={elapsed}
          renderShare={hosted ? time => <ShareLink title="Share this view"
            description="This link opens the recording at the selected time." label="Report link"
            getUrl={() => viewUrl(report.platformWorkers, time)} /> : undefined} />
      </section>
      <footer className="scheduling-report-source">
        <p>Tracks from <a href="https://doi.org/10.5441/001/1.ck04mn78">LifeTrack White Stork SW Germany</a>.</p>
      </footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<SchedulingReport />);
