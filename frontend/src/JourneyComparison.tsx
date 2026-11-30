import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { loadJourney, type Bird, type Cohort, type Journey, type ReplayTarget } from './archive';

const DAY_MS = 86_400_000;
const COLOURS = ['#27735e', '#a65a43'] as const;
const ticks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const yearTicks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const windSpeed = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
type Alignment = 'calendar' | 'elapsed';
type Choice = { cohort: Cohort; bird: Bird; key: string };
type ProfilePair = [Journey, Journey];

function DistanceChart({ profiles, alignment }: { profiles: ProfilePair; alignment: Alignment }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const origin = alignment === 'calendar' ? [0, 0] : profiles.map(profile => profile.points[0].time);
    const start = Math.min(...profiles.map((profile, index) => profile.points[0].time - origin[index]));
    const end = Math.max(...profiles.map((profile, index) => profile.points.at(-1)!.time - origin[index]));
    const spansYears = alignment === 'calendar' && new Date(start).getUTCFullYear() !== new Date(end).getUTCFullYear();
    const maximum = Math.max(500, Math.ceil(Math.max(...profiles.map(profile => profile.totalKm)) / 500) * 500);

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
      const y = (kilometres: number) => bottom - kilometres / maximum * (bottom - top);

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
        context!.fillText(`${numbers.format(value)} km`, left - 8, level + 4);
      }

      const divisions = width < 470 ? 2 : 4;
      for (let index = 0; index <= divisions; index++) {
        const time = start + (end - start) * index / divisions;
        const label = alignment === 'calendar' ? (spansYears ? yearTicks : ticks).format(time) : `Day ${Math.round(time / DAY_MS)}`;
        context!.textAlign = index === 0 ? 'left' : index === divisions ? 'right' : 'center';
        context!.fillText(label, x(time), bottom + 23);
      }

      profiles.forEach((profile, index) => {
        context!.strokeStyle = COLOURS[index];
        context!.fillStyle = COLOURS[index];
        context!.lineWidth = 2.3;
        context!.lineJoin = 'round';
        context!.beginPath();
        profile.points.forEach((point, pointIndex) => {
          const px = x(point.time - origin[index]);
          const py = y(point.km);
          if (pointIndex === 0 || point.gapBefore) context!.moveTo(px, py);
          else context!.lineTo(px, py);
        });
        context!.stroke();

        for (const stopover of profile.stopovers) {
          const from = x(stopover.from - origin[index]);
          const to = x(stopover.to - origin[index]);
          context!.fillRect(from, bottom + 4 + index * 4, Math.max(2, to - from), 2);
        }
      });
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [alignment, profiles]);

  return <canvas ref={ref} className="distance-chart" role="img"
    aria-label={`Cumulative distance in kilometres for both birds by ${alignment === 'calendar' ? 'calendar date' : 'days since first fix'}. Breaks indicate GPS gaps.`} />;
}

function JourneySummary({ choice, profile, index, onReplay }: {
  choice: Choice; profile: Journey; index: number; onReplay: (target: ReplayTarget) => void;
}) {
  const sample = profile.stopovers.find(stay => stay.wind)?.wind;
  return (
    <article className="journey-summary" style={{ '--series-colour': COLOURS[index] } as CSSProperties}>
      <div className="journey-totals">
        <div className="journey-name">
          <h3><i aria-hidden="true" />{choice.bird.name}</h3>
          <span className="journey-season">{choice.cohort.season.label}</span>
        </div>
        <span>{numbers.format(profile.totalKm)} km across fixes</span>
      </div>
      <details>
        <summary>{profile.stopovers.length} possible {profile.stopovers.length === 1 ? 'stopover' : 'stopovers'}</summary>
        {sample && <p className="stopover-wind-note">Daily wind at first fix · {sample.pressureHpa} hPa · {sample.gridDegrees}° grid</p>}
        {profile.stopovers.length > 0 ? <ul className="stopover-list">
          {profile.stopovers.map(stay => (
            <li key={stay.from}>
              <div>
                <strong>{ticks.format(stay.from)} – {ticks.format(stay.to)}</strong>
                <span>{numbers.format((stay.to - stay.from) / 3_600_000)} h · {numbers.format(stay.observations)} fixes</span>
                {stay.wind && <span className="stopover-wind">
                  {stay.wind.towardDegrees === null ? 'Calm wind · under 0.25 m/s'
                    : `Wind ${windSpeed.format(stay.wind.speedMs)} m/s toward ${compass[Math.round(stay.wind.towardDegrees / 45) % compass.length]}`}
                </span>}
              </div>
              <button type="button" onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: stay.from })}>
                <MapPin size={14} /> Show on map
              </button>
            </li>
          ))}
        </ul> : <p>No stay met the {profile.stopoverMinHours}-hour threshold.</p>}
      </details>
    </article>
  );
}

export function JourneyComparison({ cohorts, onReplay }: { cohorts: Cohort[]; onReplay: (target: ReplayTarget) => void }) {
  const choices = cohorts.flatMap(cohort => cohort.birds.map(bird => ({ cohort, bird, key: `${cohort.id}/${bird.id}` })));
  const [leftKey, setLeft] = useState(() => choices.find(choice => choice.bird.id === 'linus-b')?.key ?? choices[0].key);
  const [rightKey, setRight] = useState(() => choices.find(choice => choice.bird.id === 'redrunner')?.key ?? choices[1].key);
  const [selectedAlignment, setAlignment] = useState<Alignment>();
  const [loaded, setLoaded] = useState<{ key: string; profiles: ProfilePair }>();
  const [failedKey, setFailedKey] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const pairKey = `${leftKey}:${rightKey}`;
  const left = choices.find(choice => choice.key === leftKey)!;
  const right = choices.find(choice => choice.key === rightKey)!;
  const alignment = selectedAlignment ?? (left.cohort.season.id === right.cohort.season.id ? 'calendar' : 'elapsed');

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

  const profiles = loaded?.key === pairKey ? loaded.profiles : undefined;
  const options = (excludedKey: string) => cohorts.map(cohort => <optgroup key={cohort.id} label={`${cohort.season.label} · ${cohort.label}`}>
    {cohort.birds.map(bird => {
      const key = `${cohort.id}/${bird.id}`;
      return <option key={key} value={key} disabled={key === excludedKey}>{bird.name}</option>;
    })}
  </optgroup>);

  return (
    <section className="comparison" aria-labelledby="comparison-title">
      <div className="comparison-header">
        <div><h2 id="comparison-title">Compare journeys</h2><p>See how distance accumulated for two tracked storks.</p></div>
        <div className="compare-field"><label htmlFor="journey-alignment">Align by</label>
          <select id="journey-alignment" value={alignment} onChange={event => setAlignment(event.target.value as Alignment)}>
            <option value="calendar">Calendar date</option><option value="elapsed">Days since first fix</option>
          </select>
        </div>
      </div>
      <div className="compare-birds">
        <div className="compare-field" style={{ '--series-colour': COLOURS[0] } as CSSProperties}>
          <label htmlFor="journey-first"><i aria-hidden="true" />First bird</label>
          <select id="journey-first" value={leftKey} onChange={event => { setFailedKey(undefined); setLeft(event.target.value); }}>{options(rightKey)}</select>
        </div>
        <div className="compare-field" style={{ '--series-colour': COLOURS[1] } as CSSProperties}>
          <label htmlFor="journey-second"><i aria-hidden="true" />Second bird</label>
          <select id="journey-second" value={rightKey} onChange={event => { setFailedKey(undefined); setRight(event.target.value); }}>{options(leftKey)}</select>
        </div>
      </div>
      {profiles ? <>
        <DistanceChart profiles={profiles} alignment={alignment} />
        <div className="journey-summaries">
          <JourneySummary choice={left} profile={profiles[0]} index={0} onReplay={onReplay} />
          <JourneySummary choice={right} profile={profiles[1]} index={1} onReplay={onReplay} />
        </div>
        <p className="comparison-note">Distance adds up between consecutive fixes up to six hours apart. Marks below the chart show possible stopovers with at least {profiles[0].stopoverMinHours} hours of fixes within {profiles[0].stopoverRadiusKm} km of the first fix.</p>
      </> : failedKey === pairKey ? <div className="comparison-status" role="status">The journeys couldn’t load.
        <button type="button" onClick={() => { setFailedKey(undefined); setAttempt(value => value + 1); }}>Try again</button>
      </div> : <p className="comparison-status" role="status">Loading journey profiles…</p>}
    </section>
  );
}
