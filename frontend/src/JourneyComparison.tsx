import { MapPin } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { altitudeReferenceLabel, loadAlongTrackWind, loadAltitudeProfile, loadDailyDaylight, loadDailyGroundSpeed, loadDailyMovement, loadJourney,
  loadJourneySeparation, loadLatitudeCrossings, loadWindProfile, type AlongTrackWindProfile, type Cohort, type CrossingDirection, type DailyGroundSpeedProfile,
  type DailyMovementProfile, type DailySeparation, type DaylightProfile, type Journey, type LatitudeCrossing, type RouteAltitudeProfile,
  type RouteWindProfile, type SeparationSampling } from './archive';
import { calendarReplayLabel, calendarReplayRange, comparisonUrl, matchingSeasonReplayOrigin, readComparisonLink, utcDayIndex, withinDayLabel,
  type Alignment, type ComparisonSelection, type DiagnosticPanel, type Metric, type ReplayTimes, type SeasonRankingSelection } from './comparisonLinks';
import { CrossingLatitudeField } from './CrossingLatitudeField';
import { resolveCrossingReplay, type CrossingReference, type CrossingReplay } from './crossingSamples';
import { DEFAULT_REPLAY_SPEED, DEFAULT_WRITER_OPTIONS } from './replay';
import type { ReplayTarget } from './JourneyLinks';
import { LatitudeCrossings } from './LatitudeCrossings';
import type { MatchedLegView } from './mapScale';
import { PairedReplaySpeed } from './PairedReplaySpeed';
import { ShareLink } from './ShareLink';
import { SeparationChart } from './SeparationChart';
import type { SeasonCrossingReplayOptions } from './SeasonCrossingLegs';
import { SeasonCrossings } from './SeasonCrossings';
import { SeasonPairComparison } from './SeasonPairComparison';
import { SideBySideReplays, type JourneyChoice, type ReplayStart } from './SideBySideReplays';
import { StopoverWeather } from './StopoverWeather';
import { formatWind } from './wind';

const DAY_MS = 86_400_000;
const COLOURS = ['#27735e', '#a65a43'] as const;
const ticks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const yearTicks = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const measuredNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const signedNumbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const AXES = {
  distance: { units: 'km', step: 500, quantity: 'Cumulative distance in kilometres', gaps: 'GPS gaps' },
  movement: { units: 'km', step: 100, quantity: 'Daily GPS movement in kilometres', gaps: 'days without qualifying GPS segments' },
  'ground-speed': { units: 'km/h', step: 20, quantity: 'Daily ground speed in kilometres per hour', gaps: 'days without qualifying GPS segments' },
  wind: { units: 'm/s', step: 4, quantity: 'Regional wind speed in metres per second', gaps: 'missing daily samples' },
  'along-track-wind': { units: 'm/s', step: 4, quantity: 'Regional wind along track in metres per second', gaps: 'days without a qualifying sample' },
  altitude: { units: 'm', step: 400, quantity: 'GPS altitude in metres', gaps: 'missing altitude readings or GPS gaps' },
  'night-fixes': { units: '%', step: 25, quantity: 'Daily percentage of recorded fixes at night', gaps: 'UTC days without recorded fixes' },
};
type Pair<T> = [T, T];
type JourneySupplement = { metric: 'wind'; profiles: Pair<RouteWindProfile> }
  | { metric: 'along-track-wind'; profiles: Pair<AlongTrackWindProfile> }
  | { metric: 'movement'; profiles: Pair<DailyMovementProfile> }
  | { metric: 'ground-speed'; profiles: Pair<DailyGroundSpeedProfile> }
  | { metric: 'altitude'; profiles: Pair<RouteAltitudeProfile> }
  | { metric: 'night-fixes'; profiles: Pair<DaylightProfile> };
type Supplement = JourneySupplement | { metric: 'separation'; points: DailySeparation[] }
  | { metric: 'latitude-crossings'; profiles: Pair<LatitudeCrossing[]> };
type SupplementLoad = { key: string; result: Supplement | 'failed' };
const SUPPLEMENT_STATUS = {
  movement: { loading: 'Loading daily movement…', failed: 'Daily movement couldn’t load.', empty: 'No daily movement samples are available for these birds.' },
  'ground-speed': { loading: 'Loading daily ground speed…', failed: 'Daily ground speed couldn’t load.',
    empty: 'No daily ground speed samples are available for these birds.' },
  wind: { loading: 'Loading wind profiles…', failed: 'Wind profiles couldn’t load.', empty: 'No daily wind samples are available for these birds.' },
  'along-track-wind': { loading: 'Loading along-track wind…', failed: 'Along-track wind couldn’t load.', empty: 'No along-track wind samples are available for these birds.' },
  altitude: { loading: 'Loading altitude profiles…', failed: 'Altitude profiles couldn’t load.', empty: 'No GPS altitude readings are available for these birds.' },
  'night-fixes': { loading: 'Loading night fixes…', failed: 'Night fix counts couldn’t load.', empty: 'No recorded fixes are available for these birds.' },
  'latitude-crossings': { loading: 'Loading latitude crossings…', failed: 'Latitude crossings couldn’t load.', empty: 'No sampled crossings for these birds.' },
  separation: { loading: 'Loading replay separation…', failed: 'Replay separation couldn’t load.', empty: 'No replay separation samples are available.' },
};

function loadPair<T>(load: (cohort: string, bird: string, signal: AbortSignal) => Promise<T>,
  leftKey: string, rightKey: string, signal: AbortSignal): Promise<Pair<T>> {
  function request(key: string) {
    const [cohort, bird] = key.split('/');
    return load(cohort, bird, signal);
  }
  return Promise.all([request(leftKey), request(rightKey)]);
}

function loadSupplement(metric: Supplement['metric'], leftKey: string, rightKey: string, sampling: SeparationSampling, calendarSeparation: boolean,
  crossing: { direction: CrossingDirection; latitudes?: CrossingReference }, signal: AbortSignal): Promise<Supplement> {
  switch (metric) {
    case 'movement': return loadPair(loadDailyMovement, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'ground-speed': return loadPair(loadDailyGroundSpeed, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'wind': return loadPair(loadWindProfile, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'along-track-wind': return loadPair(loadAlongTrackWind, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'altitude': return loadPair(loadAltitudeProfile, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'night-fixes': return loadPair(loadDailyDaylight, leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'latitude-crossings': return loadPair((cohort, bird, request) => loadLatitudeCrossings(cohort, bird, crossing.direction, crossing.latitudes, request),
      leftKey, rightKey, signal).then(profiles => ({ metric, profiles }));
    case 'separation': return loadJourneySeparation(leftKey, rightKey, sampling, calendarSeparation, signal).then(points => ({ metric, points }));
  }
}

function JourneyChart({ profiles, alignment, supplement }: { profiles: Pair<Journey>; alignment: Alignment; supplement?: JourneySupplement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const metric = supplement?.metric ?? 'distance';
  const axis = AXES[metric];
  const signed = metric === 'along-track-wind';

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const origin = alignment === 'calendar' ? [0, 0] : profiles.map(profile => profile.points[0].time);
    const start = Math.min(...profiles.map((profile, index) => profile.points[0].time - origin[index]));
    const end = Math.max(...profiles.map((profile, index) => profile.points.at(-1)!.time - origin[index]));
    const spansYears = alignment === 'calendar' && new Date(start).getUTCFullYear() !== new Date(end).getUTCFullYear();
    const series = (supplement?.profiles ?? profiles).map(profile => profile.points.map(point => ({
      time: point.time, gapBefore: point.gapBefore,
      value: 'km' in point ? point.km : 'kmPerHour' in point ? point.kmPerHour
        : 'speedMs' in point ? point.speedMs : 'alongTrackMs' in point ? point.alongTrackMs
        : 'nightFixes' in point ? 100 * point.nightFixes / point.fixes : point.altitudeM,
    })));
    let low = 0;
    let high = 0;
    for (const points of series) {
      for (const { value } of points) {
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
    }
    const upper = signed ? Math.max(high, -low) : high;
    const maximum = metric === 'night-fixes' ? 100 : Math.max(axis.step, Math.ceil(upper / axis.step) * axis.step);
    const minimum = signed ? -maximum : Math.floor(low / axis.step) * axis.step;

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
      const y = (value: number) => bottom - (value - minimum) / (maximum - minimum) * (bottom - top);

      context!.font = '13px "Segoe UI", system-ui, sans-serif';
      context!.lineWidth = 1;
      context!.fillStyle = '#4d6258';
      context!.textAlign = 'right';
      for (let index = 0; index <= 4; index++) {
        const value = minimum + (maximum - minimum) * index / 4;
        const level = y(value);
        context!.strokeStyle = signed && value === 0 ? '#789087' : '#e0e7dd';
        context!.beginPath();
        context!.moveTo(left, level);
        context!.lineTo(right, level);
        context!.stroke();
        context!.fillText(`${(signed ? signedNumbers : numbers).format(value)} ${axis.units}`, left - 8, level + 4);
      }

      const divisions = width < 470 ? 2 : 4;
      for (let index = 0; index <= divisions; index++) {
        const time = start + (end - start) * index / divisions;
        const label = alignment === 'calendar' ? (spansYears ? yearTicks : ticks).format(time) : `Day ${Math.round(time / DAY_MS)}`;
        context!.textAlign = index === 0 ? 'left' : index === divisions ? 'right' : 'center';
        context!.fillText(label, x(time), bottom + 23);
      }

      profiles.forEach((profile, index) => {
        const points = series[index];
        context!.strokeStyle = COLOURS[index];
        context!.fillStyle = COLOURS[index];
        context!.lineWidth = metric === 'altitude' ? 1.35 : 2.3;
        context!.lineJoin = 'round';
        context!.beginPath();
        points.forEach((point, pointIndex) => {
          const px = x(point.time - origin[index]);
          const py = y(point.value);
          if (pointIndex === 0 || point.gapBefore) context!.moveTo(px, py);
          else context!.lineTo(px, py);
        });
        context!.stroke();

        if (supplement) {
          context!.beginPath();
          points.forEach((point, pointIndex) => {
            const isolated = (pointIndex === 0 || point.gapBefore) && (points[pointIndex + 1]?.gapBefore ?? true);
            if (metric === 'altitude' && !isolated) return;
            const px = x(point.time - origin[index]);
            const py = y(point.value);
            context!.moveTo(px + 2, py);
            context!.arc(px, py, 2, 0, 2 * Math.PI);
          });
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
  }, [alignment, axis, metric, profiles, signed, supplement]);

  const timeline = alignment === 'calendar' ? 'calendar date' : 'days since first fix';
  return <canvas ref={ref} className="journey-chart" role="img"
    aria-label={`${axis.quantity} by ${timeline}. ${signed ? 'Positive values are tailwinds and negative values are headwinds. ' : ''}Breaks indicate ${axis.gaps}.`} />;
}

function JourneySummary({ choice, profile, movement, groundSpeed, wind, alongTrack, altitude, daylight, index, onReplay }: {
  choice: JourneyChoice; profile: Journey; wind?: RouteWindProfile; alongTrack?: AlongTrackWindProfile; altitude?: RouteAltitudeProfile;
  movement?: DailyMovementProfile;
  groundSpeed?: DailyGroundSpeedProfile;
  daylight?: DaylightProfile;
  index: number; onReplay: (target: ReplayTarget) => void;
}) {
  const sample = profile.stopovers.find(stay => stay.wind)?.wind;
  const sampledDays = wind?.points.length ?? 0;
  const peak = altitude?.peak;
  const daily = groundSpeed ?? movement;
  const dailyLabel = groundSpeed ? 'Daily ground speed' : 'Daily movement';
  let total = `${numbers.format(profile.totalKm)} km across fixes`;
  if (daily) {
    const days = daily.points.length;
    total = days ? `${days} sampled ${days === 1 ? 'day' : 'days'}` : `No ${dailyLabel.toLowerCase()} samples`;
  }
  if (wind) {
    const mean = wind.points.reduce((sum, point) => sum + point.speedMs, 0) / Math.max(1, sampledDays);
    total = sampledDays ? `${measuredNumbers.format(mean)} m/s mean · ${sampledDays} days` : 'No daily wind samples';
  }
  if (alongTrack) {
    const days = alongTrack.points.length;
    total = days ? `${days} sampled ${days === 1 ? 'day' : 'days'}` : 'No along-track wind samples';
  }
  if (altitude) {
    total = peak ? `${measuredNumbers.format(peak.altitudeM)} m peak · ${numbers.format(altitude.points.length)} readings`
      : 'No GPS altitude readings';
  }
  if (daylight) {
    const counts = daylight.points.reduce((sum, point) => ({
      fixes: sum.fixes + point.fixes, nightFixes: sum.nightFixes + point.nightFixes,
    }), { fixes: 0, nightFixes: 0 });
    total = counts.fixes
      ? `${numbers.format(counts.nightFixes)} of ${numbers.format(counts.fixes)} fixes at night`
      : 'No recorded fixes';
  }
  return (
    <article className="journey-summary" style={{ '--series-colour': COLOURS[index] } as CSSProperties}>
      <div className="journey-totals">
        <div className="journey-name">
          <h3><i aria-hidden="true" />{choice.name}</h3>
          <span className="journey-season">{choice.cohort.season.species.name} · {choice.cohort.season.label}</span>
        </div>
        <span>{total}</span>
      </div>
      {peak && <>
        <p className="journey-altitude-reference">{altitudeReferenceLabel(choice.cohort.season.altitudeReference)}</p>
        <button className="atlas-action journey-peak" type="button"
          onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: peak.time })}>
          <MapPin size={14} aria-hidden="true" /> Show peak on map
        </button>
      </>}
      {wind && sampledDays > 0 && <details className="route-wind-samples">
        <summary>Daily wind samples</summary>
        <ol className="stopover-weather-scroll" role="list" tabIndex={0} aria-label={`Daily wind samples for ${choice.name}`}>
          {wind.points.map(point => <li key={point.time}>
            <time dateTime={new Date(point.time).toISOString().slice(0, 10)}>{ticks.format(point.time)}</time>
            <span>{measuredNumbers.format(point.speedMs)} m/s</span>
          </li>)}
        </ol>
      </details>}
      {alongTrack && alongTrack.points.length > 0 && <details className="route-wind-samples along-track-samples">
        <summary>Along-track wind samples</summary>
        <ol className="stopover-weather-scroll" role="list" tabIndex={0} aria-label={`Along-track wind samples for ${choice.name}`}>
          {alongTrack.points.map(point => <li key={point.time}>
            <time dateTime={new Date(point.time).toISOString()}>{ticks.format(point.time)}</time>
            <span>{signedNumbers.format(point.alongTrackMs)} m/s</span>
            <button className="atlas-action" type="button" aria-label={`Show ${ticks.format(point.time)} fix on map`}
              onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: point.time })}>
              <MapPin size={14} aria-hidden="true" /> Show fix on map
            </button>
          </li>)}
        </ol>
      </details>}
      {daily && daily.points.length > 0 && <details className="movement-samples">
        <summary>{dailyLabel} samples</summary>
        <ol className="stopover-weather-scroll" role="list" tabIndex={0} aria-label={`${dailyLabel} samples for ${choice.name}`}>
          {daily.points.map(point => {
            const day = ticks.format(point.time);
            const speed = 'kmPerHour' in point;
            const reading = speed ? `${measuredNumbers.format(point.kmPerHour)} km/h` : `${measuredNumbers.format(point.km)} km`;
            return <li key={point.time}>
              <time dateTime={new Date(point.time).toISOString().slice(0, 10)}>{day}</time>
              <span>{reading} · {measuredNumbers.format(point.observedMillis / 3_600_000)} h sampled</span>
              <button className="atlas-action" type="button"
                aria-label={speed ? `Show first speed interval on ${day}` : `Show movement on ${day}`}
                onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: point.time,
                  layer: speed ? 'speed' : 'movement' })}>
                <MapPin size={14} aria-hidden="true" /> {speed ? 'Show first interval on map' : 'Show day on map'}
              </button>
            </li>;
          })}
        </ol>
      </details>}
      {daylight && daylight.points.length > 0 && <details className="daylight-samples">
        <summary>Daily night fixes</summary>
        <ol className="stopover-weather-scroll" role="list" tabIndex={0} aria-label={`Daily night fixes for ${choice.name}`}>
          {daylight.points.map(({ time, fixes, nightFixes, firstNightAt }) => {
            const day = yearTicks.format(time);
            return <li key={time}>
              <time dateTime={new Date(time).toISOString().slice(0, 10)}>{day}</time>
              <span>{nightFixes} of {fixes} at night</span>
              {firstNightAt !== null && <button className="atlas-action" type="button" aria-label={`Replay first night fix on ${day}`}
                onClick={() => onReplay({ cohort: choice.cohort.id, birdId: choice.bird.id, time: firstNightAt, layer: 'daylight' })}>
                <MapPin size={14} aria-hidden="true" /> Replay night fix
              </button>}
            </li>;
          })}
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

function linkedAnchor(selection: ComparisonSelection | undefined) {
  if (!selection) return;
  if (window.location.hash === '#comparison-title') return 'comparison-title';
  if (window.location.hash === '#season-crossings' && selection.seasonRanking) return 'season-crossings';
  if (window.location.hash === '#paired-replay' && selection.view !== 'chart') return 'paired-replay';
}

type ActiveComparison = Omit<ComparisonSelection, 'replayTimes'> & { startAt?: ReplayStart };

function closePairedReplay(selection: ActiveComparison): ActiveComparison {
  return {
    ...selection, view: 'chart', day: undefined, offsetMillis: undefined, calendarTime: undefined, startAt: undefined,
    focus: undefined, panels: undefined, writerOptions: undefined, crossingReference: undefined, matchedLegView: undefined, seasonReplayOrigin: undefined,
  };
}

function linkedComparison(search: string, cohorts: Cohort[]): ActiveComparison | undefined {
  const linked = readComparisonLink(search, cohorts);
  if (linked && linked.view !== 'chart') {
    const { replayTimes, ...comparison } = linked;
    const startAt = replayTimes ? { replayTimes } : linked.calendarTime !== undefined
      ? { calendarTime: linked.calendarTime }
      : { elapsedMillis: (linked.day ?? 0) * DAY_MS + (linked.offsetMillis ?? 0) };
    return { ...comparison, startAt };
  }
  return linked;
}

export function JourneyComparison({ cohorts, replayReady, onReplay, primary = false }: {
  cohorts: Cohort[];
  replayReady: boolean;
  onReplay: (target: ReplayTarget) => void;
  primary?: boolean;
}) {
  const choices = cohorts.flatMap(cohort => cohort.birds.map(bird => ({ cohort, bird, key: `${cohort.id}/${bird.id}`, name: bird.name })));
  const [selection, setSelection] = useState<ActiveComparison>(() => linkedComparison(window.location.search, cohorts) ?? {
    left: choices.find(choice => choice.bird.id === 'linus-b')?.key ?? choices[0].key,
    right: choices.find(choice => choice.bird.id === 'redrunner')?.key ?? choices[1].key,
    metric: 'distance',
    view: 'chart',
  });
  const { left: leftKey, right: rightKey, metric, alignment: selectedAlignment, view } = selection;
  const replaySpeed = selection.replaySpeed ?? DEFAULT_REPLAY_SPEED;
  const changeReplaySpeed = useCallback((speed: number, expectedSpeed?: number) => {
    setSelection(current => expectedSpeed === undefined || (current.replaySpeed ?? DEFAULT_REPLAY_SPEED) === expectedSpeed
      ? { ...current, replaySpeed: speed }
      : current);
  }, []);
  const [pendingAnchor, setPendingAnchor] = useState(() => linkedAnchor(readComparisonLink(window.location.search, cohorts)));
  const [seasonViewVersion, setSeasonViewVersion] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const pairedHeading = useRef<HTMLElement>(null);
  const seasonHeading = useRef<HTMLElement>(null);
  const [supplementLoad, setSupplementLoad] = useState<Partial<Record<Supplement['metric'], SupplementLoad>>>({});
  const [loaded, setLoaded] = useState<{ key: string; profiles: Pair<Journey> }>();
  const [failedKey, setFailedKey] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const pairKey = `${leftKey}:${rightKey}`;
  const firstChoice = choices.find(choice => choice.key === leftKey)!;
  const secondChoice = choices.find(choice => choice.key === rightKey)!;
  const sameSeason = firstChoice.cohort.season.id === secondChoice.cohort.season.id;
  const [left, right] = [firstChoice, secondChoice].map(choice => {
    if (firstChoice.name !== secondChoice.name) return choice;
    const label = sameSeason ? choice.cohort.label : choice.cohort.season.label;
    return { ...choice, name: `${choice.name} · ${label}` };
  });
  const separationSelected = metric === 'separation';
  const crossingsSelected = metric === 'latitude-crossings';
  const crossingDirection = selection.crossingDirection ?? 'southbound';
  const customLatitudes = crossingsSelected ? selection.customLatitudes : undefined;
  const standaloneChart = separationSelected || crossingsSelected;
  const sampling = separationSelected ? selection.sample ?? 'day-start' : 'day-start';
  const alignment = selectedAlignment ?? (!separationSelected && left.cohort.season.id === right.cohort.season.id ? 'calendar' : 'elapsed');
  const calendarSeparation = separationSelected && alignment === 'calendar';
  const supplementKey = separationSelected ? `${pairKey}:${alignment}:${sampling}`
    : crossingsSelected ? `${pairKey}:${crossingDirection}:${customLatitudes?.from ?? 'references'}:${customLatitudes?.to ?? ''}` : pairKey;
  const profiles = loaded?.key === pairKey ? loaded.profiles : undefined;
  const load = metric === 'distance' ? undefined : supplementLoad[metric];
  const supplementResult = load?.key === supplementKey ? load.result : undefined;
  const supplement = supplementResult === 'failed' ? undefined : supplementResult;
  const separation = supplement?.metric === 'separation' && supplement.points.length ? supplement : undefined;
  const journeySupplement = supplement?.metric === 'separation' || supplement?.metric === 'latitude-crossings' ? undefined : supplement;
  const crossings = supplement?.metric === 'latitude-crossings' ? supplement.profiles : undefined;
  const wind = supplement?.metric === 'wind' ? supplement.profiles : undefined;
  const movement = supplement?.metric === 'movement' ? supplement.profiles : undefined;
  const groundSpeed = supplement?.metric === 'ground-speed' ? supplement.profiles : undefined;
  const alongTrack = supplement?.metric === 'along-track-wind' ? supplement.profiles : undefined;
  const altitude = supplement?.metric === 'altitude' ? supplement.profiles : undefined;
  const daylight = supplement?.metric === 'night-fixes' ? supplement.profiles : undefined;
  const status = metric === 'distance' ? undefined : SUPPLEMENT_STATUS[metric];
  const comparisonReady = standaloneChart ? supplementResult !== undefined
    : failedKey === pairKey || (profiles !== undefined && (metric === 'distance' || supplementResult !== undefined));

  useEffect(() => {
    let restoreTimer: number | undefined;
    function restoreComparison() {
      window.clearTimeout(restoreTimer);
      // History traversal can restore scroll and form values after popstate.
      restoreTimer = window.setTimeout(() => {
        const linked = linkedComparison(window.location.search, cohorts);
        const anchor = linkedAnchor(linked);
        setPendingAnchor(anchor);
        if (linked) {
          if (linked.view !== 'chart' && window.location.hash && anchor !== 'paired-replay') return;
          setSelection(linked);
          setSeasonViewVersion(version => version + 1);
          setFailedKey(undefined);
        }
      }, 0);
    }
    window.addEventListener('popstate', restoreComparison);
    return () => {
      window.clearTimeout(restoreTimer);
      window.removeEventListener('popstate', restoreComparison);
    };
  }, [cohorts]);

  useEffect(() => {
    if (!pendingAnchor || !replayReady || !comparisonReady) return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === `#${pendingAnchor}`) {
        const target = pendingAnchor === 'paired-replay' ? pairedHeading.current
          : pendingAnchor === 'season-crossings' ? seasonHeading.current : heading.current;
        target?.scrollIntoView({ block: 'start' });
        target?.focus({ preventScroll: true });
      }
      setPendingAnchor(undefined);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingAnchor, replayReady, comparisonReady]);

  useEffect(() => {
    if (standaloneChart || profiles) return;
    const controller = new AbortController();
    loadPair(loadJourney, leftKey, rightKey, controller.signal).then(profiles => {
      if (!controller.signal.aborted) setLoaded({ key: pairKey, profiles });
    }, () => {
      if (!controller.signal.aborted) setFailedKey(pairKey);
      controller.abort();
    });
    return () => controller.abort();
  }, [leftKey, rightKey, pairKey, attempt, profiles, standaloneChart]);

  useEffect(() => {
    if (metric === 'distance' || supplementResult !== undefined) return;
    const controller = new AbortController();
    loadSupplement(metric, leftKey, rightKey, sampling, calendarSeparation, { direction: crossingDirection, latitudes: customLatitudes }, controller.signal).then(result => {
      if (!controller.signal.aborted) setSupplementLoad(current => ({ ...current, [metric]: { key: supplementKey, result } }));
    }, () => {
      if (!controller.signal.aborted) setSupplementLoad(current => ({ ...current, [metric]: { key: supplementKey, result: 'failed' } }));
      controller.abort();
    });
    return () => controller.abort();
  }, [calendarSeparation, crossingDirection, customLatitudes, leftKey, metric, rightKey, sampling, supplementKey, supplementResult]);

  const options = (excludedKey: string) => cohorts.map(cohort => <optgroup key={cohort.id} label={`${cohort.season.species.name} · ${cohort.season.label} · ${cohort.label}`}>
    {cohort.birds.map(bird => {
      const key = `${cohort.id}/${bird.id}`;
      return <option key={key} value={key} disabled={key === excludedKey}>{bird.name}</option>;
    })}
  </optgroup>);
  const coverageOpen = selection.coverage === 'day';
  const sharedMap = selection.layout === 'shared';
  const reference = view !== 'chart' ? selection.crossingReference : undefined;
  const crossingReplay = useMemo(() => crossings && reference ? resolveCrossingReplay(crossings, reference) : undefined, [crossings, reference]);
  const positionFocus = sharedMap ? selection.focus : undefined;
  const changePositionFocus = useCallback((focus: ComparisonSelection['focus']) => {
    setSelection(current => current.focus === focus ? current : { ...current, focus });
  }, []);
  function changeDiagnosticPanel(panel: DiagnosticPanel, open: boolean) {
    setSelection(current => {
      const panels = current.panels ?? [];
      if (current.view !== 'streams' || panels.includes(panel) === open) return current;
      return { ...current, panels: open ? [...panels, panel] : panels.filter(value => value !== panel) };
    });
  }
  const sharedOptions = [view === 'streams' && 'Java stream diagnostics',
    selection.layer === 'movement' && 'daily route highlights', selection.layer === 'speed' && 'ground speed shown',
    selection.layer === 'wind' && 'historical winds', selection.layer === 'direction' && 'route direction shown',
    selection.layer === 'altitude' && 'GPS altitude fixes shown',
    selection.layer === 'daylight' && 'night shading',
    positionFocus === 'positions' && 'both positions framed', positionFocus === 'follow' && 'the camera following both birds'].filter(Boolean);
  const selectedDay = selection.day ?? 0;
  const offsetMillis = selection.offsetMillis ?? 0;
  const calendarTime = selection.calendarTime;
  const sharedCalendar = calendarReplayRange(left.bird, right.bird);
  const selectedCalendarDay = selection.calendarDay ?? (sharedCalendar && calendarTime !== undefined
    ? utcDayIndex(calendarTime, sharedCalendar.start) : 0);
  const selectDay = (day: number) => setSelection(current => ({ ...current, day, offsetMillis: undefined }));
  const selectCalendarDay = (calendarDay: number) => setSelection(current => ({ ...current, calendarDay }));
  const pausedAt = calendarTime !== undefined ? calendarReplayLabel(calendarTime) : selectedDay || offsetMillis
    ? `elapsed day ${selectedDay}${offsetMillis ? ` + ${withinDayLabel(offsetMillis)}` : ''}` : 'their first fixes';
  const writerShare = view === 'streams' && selection.panels?.includes('scheduling')
    ? ' The scheduling panel restores its workload and worker count.' : '';
  const shareReference = crossingReplay ? reference : undefined;
  const seasonShare = matchingSeasonReplayOrigin({ ...selection, crossingReference: shareReference })
    ? ' Use Return to compared routes to open the source season comparison.' : '';
  const crossingTimes = crossingsSelected && selection.startAt && 'replayTimes' in selection.startAt ? selection.startAt.replayTimes : undefined;
  const shareDescription = view === 'chart' ? (crossingsSelected
    ? 'Open the same two birds, chart, and crossing direction.' : 'Open the same two birds, chart, and time alignment.')
    : crossingTimes ? `Open both replays at the saved times${sharedMap ? ' on a shared map' : ''}.`
    : `Open both replays paused at ${pausedAt}${sharedMap ? ' on a shared map' : ''}${sharedOptions.length ? ` with ${sharedOptions.join(' and ')}` : ''}.`;
  const shareUrl = (replayTimes?: ReplayTimes, matchedLegView?: MatchedLegView) => comparisonUrl({ ...selection, alignment, replayTimes,
    crossingReference: shareReference, matchedLegView, seasonRanking: undefined });
  const rankingUrl = (seasonRanking: SeasonRankingSelection) => comparisonUrl({ ...selection, alignment, view: 'chart', seasonRanking });
  const shareLink = (readTimes?: () => ReplayTimes | undefined, readMatchedView?: () => MatchedLegView | undefined) => <ShareLink
    title="Share comparison" label="Comparison link" description={shareDescription + writerShare + seasonShare}
    getUrl={() => shareUrl(crossingTimes, readMatchedView?.())}
    alternate={readTimes && {
      label: 'Use both current replay times',
      description: 'Open each bird paused at the last time Java confirmed when this dialog opened.' + writerShare + seasonShare,
      getUrl: () => {
        const replayTimes = readTimes();
        return replayTimes && shareUrl(replayTimes, readMatchedView?.());
      },
    }} />;
  const failedSupplement = supplementResult === 'failed';
  const supplementStatus = <div className="comparison-status" role="status">{failedSupplement ? <>
    {status?.failed}{' '}
    <button type="button" onClick={() => setSupplementLoad(current => ({ ...current, [metric]: undefined }))}>Try again</button>
  </> : supplement ? (calendarSeparation ? 'These tracks have no overlapping UTC dates.' : status?.empty) : status?.loading}</div>;

  function selectCalendar(time: number | undefined, seek: boolean) {
    setSelection(current => {
      const next = { ...current, calendarTime: time };
      if (seek) next.startAt = time === undefined
        ? { elapsedMillis: (current.day ?? 0) * DAY_MS + (current.offsetMillis ?? 0) } : { calendarTime: time };
      return next;
    });
  }

  function replaySample({ day, leftTime }: Pick<DailySeparation, 'day' | 'leftTime'>) {
    setSelection(current => {
      const next: ActiveComparison = { ...current, layout: 'shared', view: current.view === 'chart' ? 'paired' : current.view, seasonReplayOrigin: undefined };
      if (calendarSeparation) return { ...next, calendarDay: day, calendarTime: leftTime, startAt: { calendarTime: leftTime } };
      const elapsedMillis = leftTime - left.bird.start;
      return { ...next, day, offsetMillis: elapsedMillis - day * DAY_MS, calendarTime: undefined, startAt: { elapsedMillis } };
    });
    pairedHeading.current?.scrollIntoView({ block: 'start' });
    pairedHeading.current?.focus({ preventScroll: true });
  }

  function replayCrossing({ from, to }: CrossingReplay, pair?: Pick<ComparisonSelection, 'left' | 'right'>,
    { returnRanking, startTimes = from.times }: SeasonCrossingReplayOptions = {}) {
    setSelection(current => {
      const layout = current.view === 'chart' ? 'shared' : current.layout;
      const { left, right, alignment, crossingDirection, customLatitudes, legMetric } = current;
      return {
        ...current, ...pair, layout, view: current.view === 'chart' ? 'paired' : current.view,
        focus: layout ? (to ? 'follow' : 'positions') : undefined,
        calendarTime: undefined, day: undefined, offsetMillis: undefined, startAt: { replayTimes: startTimes, until: to?.times },
        crossingReference: { from: from.latitude, to: to?.latitude }, matchedLegView: undefined,
        seasonReplayOrigin: returnRanking ? { left, right, alignment, crossingDirection, customLatitudes, legMetric, seasonRanking: returnRanking } : undefined,
      };
    });
    pairedHeading.current?.scrollIntoView({ block: 'start' });
    pairedHeading.current?.focus({ preventScroll: true });
  }

  function returnToComparedRoutes() {
    const origin = selection.seasonReplayOrigin;
    if (!origin) return;
    setSelection(current => ({ ...closePairedReplay(current), ...origin, metric: 'latitude-crossings' }));
    setSeasonViewVersion(version => version + 1);
    requestAnimationFrame(() => {
      seasonHeading.current?.scrollIntoView({ block: 'start' });
      seasonHeading.current?.focus({ preventScroll: true });
    });
  }

  function changeCrossingDirection(direction: CrossingDirection) {
    setSelection(current => {
      const latitudes = current.customLatitudes;
      return { ...current, crossingDirection: direction === 'northbound' ? direction : undefined, crossingReference: undefined, matchedLegView: undefined,
        customLatitudes: latitudes?.to === undefined ? latitudes : { from: latitudes.to, to: latitudes.from } };
    });
  }

  function changeCustomLatitudes(latitudes: CrossingReference | undefined) {
    setSelection(current => current.customLatitudes?.from === latitudes?.from && current.customLatitudes?.to === latitudes?.to
      ? current : { ...current, customLatitudes: latitudes, crossingReference: undefined, matchedLegView: undefined });
  }

  const Heading = primary ? 'h1' : 'h2';

  return (
    <section className="comparison" aria-labelledby="comparison-title">
      <div className="comparison-header">
        <div><Heading id="comparison-title" ref={heading} tabIndex={-1}>Compare journeys</Heading><p>Compare routes, movement, regional winds, GPS altitude, and night fixes.</p></div>
        <div className="comparison-controls">
          <div className="compare-field"><label htmlFor="journey-metric">Chart</label>
            <select id="journey-metric" value={metric} onChange={event => setSelection({ ...selection, metric: event.target.value as Metric,
              crossingReference: undefined, matchedLegView: undefined })}>
              <option value="distance">Distance</option><option value="movement">Daily movement</option>
              <option value="ground-speed">Ground speed</option><option value="wind">Wind speed</option>
              <option value="along-track-wind">Along-track</option><option value="altitude">GPS altitude</option>
              <option value="night-fixes">Night fixes</option><option value="separation">Replay separation</option>
              <option value="latitude-crossings">Latitude crossings</option>
            </select>
          </div>
          {crossingsSelected ? <div className="compare-field"><label htmlFor="crossing-direction">Direction</label>
            <select id="crossing-direction" value={crossingDirection}
              onChange={event => changeCrossingDirection(event.target.value === 'northbound' ? 'northbound' : 'southbound')}>
              <option value="southbound">Southbound</option><option value="northbound">Northbound</option>
            </select>
          </div> : <div className="compare-field"><label htmlFor="journey-alignment">Align by</label>
            <select id="journey-alignment" value={alignment}
              onChange={event => setSelection({ ...selection, alignment: event.target.value as Alignment })}>
              <option value="calendar">Calendar date</option><option value="elapsed">Days since first fix</option>
            </select>
          </div>}
          {separationSelected && <div className="compare-field separation-sampling">
            <label htmlFor="separation-sampling">Daily sample</label>
            <select id="separation-sampling" value={sampling} onChange={event => {
              const sample = event.target.value as SeparationSampling;
              setSelection(current => ({ ...current, sample: sample === 'day-start' ? undefined : sample }));
            }}>
              <option value="day-start">Start of day</option>
              <option value="first-available">First shared position</option>
              <option value="closest">Closest sampled positions</option>
            </select>
          </div>}
        </div>
      </div>
      <SeasonPairComparison cohorts={cohorts} defaultSeason={left.cohort.season.id} replayReady={replayReady} />
      {crossingsSelected && <>
        <CrossingLatitudeField latitudes={customLatitudes} direction={crossingDirection} onChange={changeCustomLatitudes} />
        <SeasonCrossings key={seasonViewVersion} cohorts={cohorts} defaultSeason={left.cohort.season.id} direction={crossingDirection}
          customLatitudes={customLatitudes} onCompare={replayCrossing} summaryRef={seasonHeading}
          initialRanking={selection.seasonRanking} rankingUrl={rankingUrl} />
      </>}
      <div className="compare-birds">
        <div className="compare-field" style={{ '--series-colour': COLOURS[0] } as CSSProperties}>
          <label htmlFor="journey-first"><i aria-hidden="true" />First bird</label>
          <select id="journey-first" value={leftKey} onChange={event => {
            setFailedKey(undefined);
            setSelection({ ...selection, left: event.target.value, day: undefined, offsetMillis: undefined,
              calendarTime: undefined, calendarDay: undefined, startAt: undefined, focus: undefined, crossingReference: undefined, matchedLegView: undefined });
          }}>{options(rightKey)}</select>
        </div>
        <div className="compare-field" style={{ '--series-colour': COLOURS[1] } as CSSProperties}>
          <label htmlFor="journey-second"><i aria-hidden="true" />Second bird</label>
          <select id="journey-second" value={rightKey} onChange={event => {
            setFailedKey(undefined);
            setSelection({ ...selection, right: event.target.value, day: undefined, offsetMillis: undefined,
              calendarTime: undefined, calendarDay: undefined, startAt: undefined, focus: undefined, crossingReference: undefined, matchedLegView: undefined });
          }}>{options(leftKey)}</select>
        </div>
      </div>
      {view === 'chart' && <div className="comparison-actions">{shareLink()}</div>}
      {crossingsSelected ? (crossings
        ? <LatitudeCrossings profiles={crossings} tracks={[left, right]} colours={COLOURS} onReplay={replayCrossing}
            metric={selection.legMetric ?? 'duration'} onMetricChange={legMetric => setSelection(current => ({ ...current, legMetric }))}
            speedControl={view === 'chart' ? <PairedReplaySpeed speed={replaySpeed} onChange={changeReplaySpeed} /> : undefined} />
        : supplementStatus) : separationSelected ? (separation
        ? <SeparationChart points={separation.points} calendar={calendarSeparation}
            day={calendarSeparation ? selectedCalendarDay : selectedDay}
            onDayChange={calendarSeparation ? selectCalendarDay : selectDay} onReplay={replaySample}
            left={{ key: left.key, name: left.name, start: left.bird.start }}
            right={{ key: right.key, name: right.name }} sampling={sampling}
            coverageOpen={coverageOpen} replayOffset={offsetMillis} calendarTime={calendarTime}
            onCoverageChange={open => setSelection(current => ({ ...current, coverage: open ? 'day' : undefined }))} />
        : supplementStatus) : profiles ? <>
        {metric === 'distance' || journeySupplement?.profiles.some(profile => profile.points.length > 0)
          ? <JourneyChart profiles={profiles} alignment={alignment} supplement={journeySupplement} /> : supplementStatus}
        <div className="journey-summaries">
          <JourneySummary choice={left} profile={profiles[0]} movement={movement?.[0]} groundSpeed={groundSpeed?.[0]}
            wind={wind?.[0]} alongTrack={alongTrack?.[0]} altitude={altitude?.[0]} daylight={daylight?.[0]} index={0} onReplay={onReplay} />
          <JourneySummary choice={right} profile={profiles[1]} movement={movement?.[1]} groundSpeed={groundSpeed?.[1]}
            wind={wind?.[1]} alongTrack={alongTrack?.[1]} altitude={altitude?.[1]} daylight={daylight?.[1]} index={1} onReplay={onReplay} />
        </div>
        {metric === 'distance' && <p className="comparison-note">Distance adds up between consecutive fixes up to six hours apart. Marks below the chart show possible stopovers with at least {profiles[0].stopoverMinHours} hours of fixes within {profiles[0].stopoverRadiusKm} km of the first fix.</p>}
        {movement && <p className="comparison-note">Daily movement adds distances between consecutive fixes on the same UTC day, up to {movement[0].maxGapMillis / 3_600_000} hours apart. The sample list shows how many hours those segments cover.</p>}
        {groundSpeed && <p className="comparison-note">Daily ground speed divides distance by sampled hours for consecutive fixes on the same UTC day, up to {groundSpeed[0].maxGapMillis / 3_600_000} hours apart.</p>}
        {wind && <p className="comparison-note">Each point is a daily model wind at {wind[0].pressureHpa} hPa, sampled from the nearest {wind[0].gridDegrees}° grid point to that day’s first GPS fix. Breaks mark missing samples.</p>}
        {alongTrack && <p className="comparison-note">Positive values are tailwinds and negative values are headwinds. Each point projects the daily {alongTrack[0].pressureHpa} hPa wind onto the first segment of that UTC day with fixes at least {alongTrack[0].minDistanceKm} km apart and up to {alongTrack[0].maxGapMillis / 3_600_000} hours apart.</p>}
        {altitude && <p className="comparison-note">Each series uses its source’s vertical reference. Breaks mark missing readings or GPS gaps.</p>}
        {daylight && <p className="comparison-note">Each point shows the share of fixes recorded at night on a UTC day.
          Java checks whether the sun was below the geometric horizon at each fix’s replay minute. The counts depend on when each tag reported.</p>}
      </> : failedKey === pairKey ? <div className="comparison-status" role="status">The journeys couldn’t load.
        <button type="button" onClick={() => { setFailedKey(undefined); setAttempt(value => value + 1); }}>Try again</button>
      </div> : <p className="comparison-status" role="status">Loading journey profiles…</p>}
      <SideBySideReplays left={left} right={right} view={view} summaryRef={pairedHeading} shareLink={shareLink}
        onReturnToSeason={selection.seasonReplayOrigin ? returnToComparedRoutes : undefined}
        replaySpeed={replaySpeed} onReplaySpeedChange={changeReplaySpeed}
        layer={selection.layer} crossingReplay={crossingReplay} matchedLegView={selection.matchedLegView}
        panels={selection.panels ?? []} onPanelChange={changeDiagnosticPanel}
        writerOptions={selection.writerOptions ?? DEFAULT_WRITER_OPTIONS}
        onWriterOptionsChange={writerOptions => setSelection(current => ({ ...current, writerOptions }))}
        sharedMap={sharedMap} positionView={{ focus: positionFocus, onChange: changePositionFocus }}
        windSettings={{ from: selection.windFrom, onChange: windFrom => setSelection(current => ({ ...current, windFrom })),
          replayDates: selection.replayWindDates,
          onReplayDatesChange: replayWindDates => setSelection(current => ({ ...current, replayWindDates })) }}
        daylightSettings={{ from: selection.daylightFrom, onChange: daylightFrom => setSelection(current => ({ ...current, daylightFrom })) }}
        day={selectedDay} offsetMillis={offsetMillis} onDayChange={selectDay} startAt={selection.startAt}
        calendar={sharedCalendar && { ...sharedCalendar, time: calendarTime, onChange: selectCalendar }}
        onLayerChange={layer => setSelection(current => ({ ...current, layer }))}
        onSharedMapChange={shared => setSelection(current => ({ ...current, layout: shared ? 'shared' : undefined,
          focus: shared ? current.focus : undefined }))}
        onViewChange={next => setSelection(current => next === 'chart' ? closePairedReplay(current) : { ...current, view: next })} />
    </section>
  );
}
