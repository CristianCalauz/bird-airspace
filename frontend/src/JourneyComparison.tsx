import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { loadJourney, loadWindProfile, type Cohort, type Journey, type ReplayTarget, type RouteWindProfile } from './archive';
import { comparisonUrl, readComparisonLink, type Alignment, type ComparisonSelection, type Metric } from './comparisonLinks';
import { ShareLink } from './ShareLink';
import { SideBySideReplays, type JourneyChoice } from './SideBySideReplays';
import { StopoverWeather } from './StopoverWeather';
import { formatWind } from './wind';

const DAY_MS = 86_400_000;
const COLOURS = ['#27735e', '#a65a43'] as const;
const ticks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const yearTicks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const windNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
type ProfilePair = [Journey, Journey];
type WindPair = [RouteWindProfile, RouteWindProfile];

function JourneyChart({ profiles, alignment, wind }: { profiles: ProfilePair; alignment: Alignment; wind?: WindPair }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const units = wind ? 'm/s' : 'km';

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const origin = alignment === 'calendar' ? [0, 0] : profiles.map(profile => profile.points[0].time);
    const start = Math.min(...profiles.map((profile, index) => profile.points[0].time - origin[index]));
    const end = Math.max(...profiles.map((profile, index) => profile.points.at(-1)!.time - origin[index]));
    const spansYears = alignment === 'calendar' && new Date(start).getUTCFullYear() !== new Date(end).getUTCFullYear();
    const axisStep = wind ? 4 : 500;
    const peak = wind ? Math.max(0, ...wind.flatMap(profile => profile.points.map(point => point.speedMs)))
      : Math.max(...profiles.map(profile => profile.totalKm));
    const maximum = Math.max(axisStep, Math.ceil(peak / axisStep) * axisStep);

    function draw() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      if (width < 120 || height < 100) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.round(width * scale);
      canvas!.height = Math.round(height * scale);
      context!.setTransform(scale, 0, 0, scale, 0, 0);
      const left = 68;
      const right = width - (spansYears ? 45 : 24);
      const top = 18;
      const bottom = height - 34;
      const x = (time: number) => left + (time - start) / Math.max(end - start, 1) * (right - left);
      const y = (value: number) => bottom - value / maximum * (bottom - top);

      context!.font = '13px "Segoe UI", system-ui, sans-serif';
      context!.lineWidth = 1;
      context!.fillStyle = '#4d6258';
      context!.textAlign = 'right';
      for (let index = 0; index <= 4; index++) {
        const value = maximum * index / 4;
        const level = y(value);
        context!.strokeStyle = '#e0e7dd';
        context!.beginPath();
        context!.moveTo(left, level);
        context!.lineTo(right, level);
        context!.stroke();
        context!.fillText(`${numbers.format(value)} ${units}`, left - 8, level + 4);
      }

      const divisions = width < 470 ? 2 : 4;
      for (let index = 0; index <= divisions; index++) {
        const time = start + (end - start) * index / divisions;
        const label = alignment === 'calendar' ? (spansYears ? yearTicks : ticks).format(time) : `Day ${Math.round(time / DAY_MS)}`;
        context!.textAlign = index === 0 ? 'left' : index === divisions ? 'right' : 'center';
        context!.fillText(label, x(time), bottom + 23);
      }

      profiles.forEach((profile, index) => {
        const points = wind?.[index].points ?? profile.points;
        context!.strokeStyle = COLOURS[index];
        context!.fillStyle = COLOURS[index];
        context!.lineWidth = 2.3;
        context!.lineJoin = 'round';
        context!.beginPath();
        points.forEach((point, pointIndex) => {
          const px = x(point.time - origin[index]);
          const py = y('km' in point ? point.km : point.speedMs);
          if (pointIndex === 0 || point.gapBefore) context!.moveTo(px, py);
          else context!.lineTo(px, py);
        });
        context!.stroke();

        if (wind) {
          context!.beginPath();
          for (const point of wind[index].points) {
            const px = x(point.time - origin[index]);
            const py = y(point.speedMs);
            context!.moveTo(px + 2, py);
            context!.arc(px, py, 2, 0, 2 * Math.PI);
          }
          context!.fill();
        } else {
          for (const stopover of profile.stopovers) {
            const from = x(stopover.from - origin[index]);
            const to = x(stopover.to - origin[index]);
            context!.fillRect(from, bottom + 4 + index * 4, Math.max(2, to - from), 2);
          }
        }
      });
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [alignment, profiles, units, wind]);

  const quantity = wind ? 'Regional wind speed in metres per second' : 'Cumulative distance in kilometres';
  const timeline = alignment === 'calendar' ? 'calendar date' : 'days since first fix';
  return <canvas ref={ref} className="journey-chart" role="img"
    aria-label={`${quantity} for both birds by ${timeline}. Breaks indicate ${wind ? 'missing daily samples' : 'GPS gaps'}.`} />;
}

function JourneySummary({ choice, profile, wind, index, onReplay }: {
  choice: JourneyChoice; profile: Journey; wind?: RouteWindProfile; index: number; onReplay: (target: ReplayTarget) => void;
}) {
  const sample = profile.stopovers.find(stay => stay.wind)?.wind;
  const sampledDays = wind?.points.length ?? 0;
  let total = `${numbers.format(profile.totalKm)} km across fixes`;
  if (wind) {
    const mean = wind.points.reduce((sum, point) => sum + point.speedMs, 0) / Math.max(1, sampledDays);
    total = sampledDays ? `${windNumbers.format(mean)} m/s mean · ${sampledDays} days` : 'No daily wind samples';
  }
  return (
    <article className="journey-summary" style={{ '--series-colour': COLOURS[index] } as CSSProperties}>
      <div className="journey-totals">
        <div className="journey-name">
          <h3><i aria-hidden="true" />{choice.bird.name}</h3>
          <span className="journey-season">{choice.cohort.season.species.name} · {choice.cohort.season.label}</span>
        </div>
        <span>{total}</span>
      </div>
      {wind && sampledDays > 0 && <details className="route-wind-samples">
        <summary>Daily wind samples</summary>
        <ol className="stopover-weather-scroll" role="list" tabIndex={0} aria-label={`Daily wind samples for ${choice.bird.name}`}>
          {wind.points.map(point => <li key={point.time}>
            <time dateTime={new Date(point.time).toISOString().slice(0, 10)}>{ticks.format(point.time)}</time>
            <span>{windNumbers.format(point.speedMs)} m/s</span>
          </li>)}
        </ol>
      </details>}
      <details>
        <summary>{profile.stopovers.length} possible {profile.stopovers.length === 1 ? 'stopover' : 'stopovers'}</summary>
        {sample && <p className="stopover-wind-note">Daily wind at first fix · {sample.pressureHpa} hPa · {sample.gridDegrees}° grid</p>}
        {profile.stopovers.length > 0 ? <ul className="stopover-list">
          {profile.stopovers.map(stay => (
            <li key={`${choice.key}/${stay.from}`}>
              <div>
                <strong>{ticks.format(stay.from)} – {ticks.format(stay.to)}</strong>
                <span>{numbers.format((stay.to - stay.from) / 3_600_000)} h · {numbers.format(stay.observations)} fixes</span>
                {stay.wind && <span className="stopover-wind">
                  {stay.wind.towardDegrees !== null && 'Wind '}{formatWind(stay.wind.speedMs, stay.wind.towardDegrees)}
                </span>}
              </div>
              <button type="button" onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: stay.from })}>
                <MapPin size={14} /> Show on map
              </button>
              {choice.cohort.season.hasWind && <StopoverWeather cohort={choice.cohort.id} birdId={choice.bird.id} from={stay.from} />}
            </li>
          ))}
        </ul> : <p>No stay met the {profile.stopoverMinHours}-hour threshold.</p>}
      </details>
    </article>
  );
}

export function JourneyComparison({ cohorts, replayReady, onReplay }: {
  cohorts: Cohort[];
  replayReady: boolean;
  onReplay: (target: ReplayTarget) => void;
}) {
  const choices = cohorts.flatMap(cohort => cohort.birds.map(bird => ({ cohort, bird, key: `${cohort.id}/${bird.id}` })));
  const [selection, setSelection] = useState<ComparisonSelection>(() => readComparisonLink(window.location.search, cohorts) ?? {
    left: choices.find(choice => choice.bird.id === 'linus-b')?.key ?? choices[0].key,
    right: choices.find(choice => choice.bird.id === 'redrunner')?.key ?? choices[1].key,
    metric: 'distance',
  });
  const { left: leftKey, right: rightKey, metric, alignment: selectedAlignment } = selection;
  const [pendingAnchor, setPendingAnchor] = useState(() => window.location.hash === '#comparison-title'
    && Boolean(readComparisonLink(window.location.search, cohorts)));
  const heading = useRef<HTMLHeadingElement>(null);
  const [windLoad, setWindLoad] = useState<{ key: string; result: WindPair | 'failed' }>();
  const [loaded, setLoaded] = useState<{ key: string; profiles: ProfilePair }>();
  const [failedKey, setFailedKey] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const pairKey = `${leftKey}:${rightKey}`;
  const left = choices.find(choice => choice.key === leftKey)!;
  const right = choices.find(choice => choice.key === rightKey)!;
  const alignment = selectedAlignment ?? (left.cohort.season.id === right.cohort.season.id ? 'calendar' : 'elapsed');
  const profiles = loaded?.key === pairKey ? loaded.profiles : undefined;
  const windResult = windLoad?.key === pairKey ? windLoad.result : undefined;
  const wind = metric === 'wind' && Array.isArray(windResult) ? windResult : undefined;
  const comparisonReady = failedKey === pairKey || (profiles !== undefined && (metric === 'distance' || windResult !== undefined));

  useEffect(() => {
    function restoreComparison() {
      const linked = readComparisonLink(window.location.search, cohorts);
      setPendingAnchor(Boolean(linked) && window.location.hash === '#comparison-title');
      if (linked) {
        setSelection(linked);
        setFailedKey(undefined);
      }
    }
    window.addEventListener('popstate', restoreComparison);
    return () => window.removeEventListener('popstate', restoreComparison);
  }, [cohorts]);

  useEffect(() => {
    if (!pendingAnchor || !replayReady || !comparisonReady) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === '#comparison-title') {
        heading.current?.scrollIntoView({ block: 'start' });
        heading.current?.focus({ preventScroll: true });
      }
      setPendingAnchor(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingAnchor, replayReady, comparisonReady]);

  useEffect(() => {
    const controller = new AbortController();
    const [leftCohort, leftBird] = leftKey.split('/');
    const [rightCohort, rightBird] = rightKey.split('/');
    Promise.all([
      loadJourney(leftCohort, leftBird, controller.signal),
      loadJourney(rightCohort, rightBird, controller.signal),
    ]).then(profiles => {
      if (!controller.signal.aborted) setLoaded({ key: pairKey, profiles });
    }, () => {
      if (!controller.signal.aborted) setFailedKey(pairKey);
      controller.abort();
    });
    return () => controller.abort();
  }, [leftKey, rightKey, pairKey, attempt]);

  useEffect(() => {
    if (metric !== 'wind' || windResult !== undefined) return;
    const controller = new AbortController();
    const [leftCohort, leftBird] = leftKey.split('/');
    const [rightCohort, rightBird] = rightKey.split('/');
    Promise.all([
      loadWindProfile(leftCohort, leftBird, controller.signal),
      loadWindProfile(rightCohort, rightBird, controller.signal),
    ]).then(result => {
      if (!controller.signal.aborted) setWindLoad({ key: pairKey, result });
    }, () => {
      if (!controller.signal.aborted) setWindLoad({ key: pairKey, result: 'failed' });
      controller.abort();
    });
    return () => controller.abort();
  }, [leftKey, metric, pairKey, rightKey, windResult]);

  const options = (excludedKey: string) => cohorts.map(cohort => <optgroup key={cohort.id} label={`${cohort.season.species.name} · ${cohort.season.label} · ${cohort.label}`}>
    {cohort.birds.map(bird => {
      const key = `${cohort.id}/${bird.id}`;
      return <option key={key} value={key} disabled={key === excludedKey}>{bird.name}</option>;
    })}
  </optgroup>);

  return (
    <section className="comparison" aria-labelledby="comparison-title">
      <div className="comparison-header">
        <div><h2 id="comparison-title" ref={heading} tabIndex={-1}>Compare journeys</h2><p>Compare distance and regional wind along two routes.</p></div>
        <div className="comparison-controls">
          <div className="compare-field"><label htmlFor="journey-metric">Chart</label>
            <select id="journey-metric" value={metric} onChange={event => setSelection({ ...selection, metric: event.target.value as Metric })}>
              <option value="distance">Distance</option><option value="wind">Wind speed</option>
            </select>
          </div>
          <div className="compare-field"><label htmlFor="journey-alignment">Align by</label>
            <select id="journey-alignment" value={alignment} onChange={event => setSelection({ ...selection, alignment: event.target.value as Alignment })}>
              <option value="calendar">Calendar date</option><option value="elapsed">Days since first fix</option>
            </select>
          </div>
        </div>
      </div>
      <div className="compare-birds">
        <div className="compare-field" style={{ '--series-colour': COLOURS[0] } as CSSProperties}>
          <label htmlFor="journey-first"><i aria-hidden="true" />First bird</label>
          <select id="journey-first" value={leftKey} onChange={event => { setFailedKey(undefined); setSelection({ ...selection, left: event.target.value }); }}>{options(rightKey)}</select>
        </div>
        <div className="compare-field" style={{ '--series-colour': COLOURS[1] } as CSSProperties}>
          <label htmlFor="journey-second"><i aria-hidden="true" />Second bird</label>
          <select id="journey-second" value={rightKey} onChange={event => { setFailedKey(undefined); setSelection({ ...selection, right: event.target.value }); }}>{options(leftKey)}</select>
        </div>
      </div>
      <div className="comparison-actions">
        <ShareLink title="Share comparison" label="Comparison link" description="Open the same two birds, chart, and time alignment."
          getUrl={() => comparisonUrl({ ...selection, alignment })} />
      </div>
      {profiles ? <>
        {metric === 'distance' || wind?.some(profile => profile.points.length > 0) ?
          <JourneyChart profiles={profiles} alignment={alignment} wind={wind} /> :
          <div className="comparison-status" role="status">{windResult === 'failed' ? <>
            Wind profiles couldn’t load. <button type="button" onClick={() => setWindLoad(undefined)}>Try again</button>
          </> : wind ? 'No daily wind samples are available for these birds.' : 'Loading wind profiles…'}</div>}
        <div className="journey-summaries">
          <JourneySummary choice={left} profile={profiles[0]} wind={wind?.[0]} index={0} onReplay={onReplay} />
          <JourneySummary choice={right} profile={profiles[1]} wind={wind?.[1]} index={1} onReplay={onReplay} />
        </div>
        {metric === 'distance' ? <p className="comparison-note">Distance adds up between consecutive fixes up to six hours apart. Marks below the chart show possible stopovers with at least {profiles[0].stopoverMinHours} hours of fixes within {profiles[0].stopoverRadiusKm} km of the first fix.</p> :
          wind && <p className="comparison-note">Each point is a daily model wind at {wind[0].pressureHpa} hPa, sampled from the nearest {wind[0].gridDegrees}° grid point to that day’s first GPS fix. Breaks mark missing samples.</p>}
      </> : failedKey === pairKey ? <div className="comparison-status" role="status">The journeys couldn’t load.
        <button type="button" onClick={() => { setFailedKey(undefined); setAttempt(value => value + 1); }}>Try again</button>
      </div> : <p className="comparison-status" role="status">Loading journey profiles…</p>}
      <SideBySideReplays left={left} right={right} />
    </section>
  );
}
