import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { AltitudeProfile } from './AltitudeProfile';
import { loadArchive, positionAt, type Archive, type Bird, type Cohort } from './archive';
import { MapSummary } from './BirdInspector';
import { CrossingLegProgress } from './CrossingLegProgress';
import { gapFixTimes, legRouteWindows, remainingLeg, type CrossingReference, type CrossingReplay, type GapFixSelection } from './crossingSamples';
import { useGroundSpeed } from './groundSpeed';
import { fitLegsAtSameScale, legScalesMatch, type LegCamera, type MatchedLegView } from './mapScale';
import type { MapProjection, PositionView } from './MigrationMap';
import { commandReplayPair, keyboardSeek, UTC_DAY_MS, useReplay, watchReplayDelivery, type PairedReplayAction, type WriterComparisonOptions } from './replay';
import { PairedCommandMetrics, ReplayStreamMetrics, type PairedCommandSample } from './ReplayDiagnostics';
import { PairedBenchmark } from './PairedBenchmark';
import { PairedReplaySpeed } from './PairedReplaySpeed';
import { ParallelSeasonAnalyses } from './ParallelSeasonAnalyses';
import { ReplayFrameTimeline, type ReplayFrameSource } from './ReplayFrameTimeline';
import { ReplayMap } from './ReplayMap';
import { ReplayWriterComparison } from './ReplayWriterComparison';
import { ReplayWriterPool } from './ReplayWriterPool';
import type { RouteWindow } from './routeProgress';
import { SharedReplayMap, type ReplayMapState, type SharedReplayClock, type SharedWindSettings } from './SharedReplayMap';
import { calendarReplayLabel, lastSharedReplayDay, withinDayLabel, type ComparisonLayer, type ComparisonView, type DiagnosticPanel, type ReplaySide, type ReplayTimes } from './comparisonLinks';

export type JourneyChoice = { cohort: Cohort; bird: Bird; key: string; name: string };
export type ReplayStart = { elapsedMillis: number } | { calendarTime: number } | { replayTimes: ReplayTimes; until?: ReplayTimes };
type CalendarReplay = { start: number; end: number; time?: number; onChange: (time: number | undefined, seek: boolean) => void };

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
type ActiveReplay = ReplayFrameSource & { connected: boolean; busy: boolean; readTime: () => number | undefined };
type RegisterReplay = (choiceKey: string, replay?: ActiveReplay) => void;
type ReportMap = (choiceKey: string, state?: ReplayMapState) => void;
type ReplayMapOptions = {
  latitudeGuides?: CrossingReference; legWindow?: RouteWindow; focusFix?: [number, number];
  onLegCamera: (camera: LegCamera | undefined) => void;
};
type SharedCommandResult = {
  leftId: string; rightId: string; sample?: PairedCommandSample; gapFix?: GapFixSelection;
  revisions?: Record<ReplaySide, number>;
};
type RenderShareLink = (readTimes: () => ReplayTimes | undefined, readMatchedView: () => MatchedLegView | undefined) => ReactNode;
type ReplayPace = { replaySpeed: number; onReplaySpeedChange: (speed: number, expectedSpeed?: number) => void };
type DiagnosticPanels = {
  panels: DiagnosticPanel[];
  onPanelChange: (panel: DiagnosticPanel, open: boolean) => void;
  writerOptions: WriterComparisonOptions;
  onWriterOptionsChange: (options: WriterComparisonOptions) => void;
};

function replayTimesAt(left: Bird, right: Bird, target?: ReplayStart): ReplayTimes {
  if (target && 'replayTimes' in target) return target.replayTimes;
  if (target && 'calendarTime' in target) return { left: target.calendarTime, right: target.calendarTime };
  const elapsed = target?.elapsedMillis ?? 0;
  return { left: left.start + elapsed, right: right.start + elapsed };
}

function BirdReplay({ archive, cohort, choiceKey, register, reportMap, mapView, side, matchedLegView, showDiagnostics, layer, showUtc, openingTime, replaySpeed, controlsLocked }: {
  archive: Archive; cohort: Cohort; choiceKey: string; register: RegisterReplay; showDiagnostics: boolean; layer?: ComparisonLayer;
  showUtc: boolean;
  openingTime: number;
  replaySpeed: number;
  controlsLocked: boolean;
  reportMap?: ReportMap;
  mapView?: ReplayMapOptions;
  side: ReplaySide;
  matchedLegView?: MatchedLegView;
}) {
  const [bird] = archive.tracks;
  const legWindow = mapView?.legWindow;
  const legBounds = useMemo(() => legWindow ? { [bird.id]: legWindow } : undefined, [bird.id, legWindow]);
  const showGroundSpeed = layer === 'speed';
  const groundSpeed = useGroundSpeed(cohort.id, bird, showGroundSpeed);
  const speedTracks = useMemo(() => ({ [bird.id]: groundSpeed }), [bird.id, groundSpeed]);
  const [projection, setProjection] = useState<MapProjection>(matchedLegView?.[side] ?? 'mercator');
  useEffect(() => {
    setProjection(matchedLegView?.[side] ?? 'mercator');
  }, [matchedLegView, side]);
  const { start, end } = archive;
  const { frame, time, playing, status, command, retry, readMetrics, observeFrames, reconnectStream, releaseStream, busy } =
    useReplay(cohort.id, start, end, openingTime, bird.id, cohort.season.hasWind, replaySpeed);
  const confirmedPosition = frame?.time === time ? frame.positions[bird.id] : undefined;
  const windFrame = confirmedPosition ? frame?.wind ?? null : undefined;
  const position = useMemo(() => confirmedPosition ?? positionAt(bird, time, archive.maxGapMillis),
    [archive.maxGapMillis, bird, confirmedPosition, time]);
  const positions = useMemo(() => ({ [bird.id]: position }), [bird.id, position]);
  const released = status === 'released';
  const disabled = controlsLocked || !frame || status === 'offline' || released;
  const playbackDisabled = disabled || start === end;
  const togglePlayback = useCallback(() => command({ action: playing ? 'pause' : 'play' }), [command, playing]);
  const seek = useCallback((stamp: number) => command({ action: 'seek', time: stamp }), [command]);
  const progress = (time - start) / Math.max(end - start, 1) * 100;
  const elapsedDay = Math.floor((time - start) / UTC_DAY_MS);
  const sessionId = frame?.id;
  const connected = status === 'connected';
  const confirmedTime = frame?.time;
  const confirmedRevision = frame?.revision;
  const displayed = useRef(confirmedTime);
  const readTime = useCallback(() => displayed.current, []);
  useLayoutEffect(() => { displayed.current = confirmedTime; }, [confirmedTime]);

  useLayoutEffect(() => {
    if (!sessionId) return;
    register(choiceKey, { id: sessionId, connected, busy, observeFrames, readTime, playing, playbackDisabled, togglePlayback });
    return () => register(choiceKey);
  }, [busy, choiceKey, connected, observeFrames, playbackDisabled, playing, readTime, register, sessionId, togglePlayback]);

  useEffect(() => {
    reportMap?.(choiceKey, { archive, position, time, confirmedTime, confirmedRevision, groundSpeed, windFrame, seek: disabled ? undefined : seek });
  }, [archive, choiceKey, confirmedRevision, confirmedTime, disabled, groundSpeed, position, reportMap, seek, time, windFrame]);

  useEffect(() => () => reportMap?.(choiceKey), [choiceKey, reportMap]);

  return (
    <>
      {mapView && <ReplayMap archive={archive} positions={positions} selected={bird.id}
        projection={projection} onProjectionChange={setProjection} region={cohort.season.region}
        movement={{ enabled: layer === 'movement', day: Math.floor(time / UTC_DAY_MS) * UTC_DAY_MS }}
        groundSpeed={{ enabled: showGroundSpeed, tracks: speedTracks }}
        direction={{ enabled: layer === 'direction' }}
        daylight={{ enabled: layer === 'daylight', time }}
        altitude={layer === 'altitude' ? { enabled: true, references: { [bird.id]: cohort.season.altitudeReference },
          seekByBird: { [bird.id]: disabled ? undefined : seek } } : undefined}
        wind={layer === 'wind' && cohort.season.hasWind
          ? { enabled: true, available: true, day: new Date(time).toISOString().slice(0, 10) } : undefined}
        latitudeGuides={mapView.latitudeGuides} focusFix={mapView.focusFix}
        leg={legBounds && { bounds: legBounds, times: { [bird.id]: confirmedTime } }}
        onLegCamera={mapView.onLegCamera}
        label={`${projection === 'globe' ? 'Globe' : 'Map'} of ${bird.name}’s migration route`}
        fallback={<MapSummary tracks={[{ bird, position }]} />} />}
      <div className="paired-replay-controls">
        <div className="paired-replay-transport">
          <div className="transport">
            <button className="play-button" type="button" disabled={playbackDisabled}
              aria-label={`${playing ? 'Pause' : 'Play'} ${bird.name}`}
              onClick={togglePlayback}>
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button className="restart-button icon-button" type="button" disabled={disabled}
              aria-label={`Restart ${bird.name}`} title={`Restart ${bird.name}`}
              onClick={() => command({ action: 'seek', time: start })}><RotateCcw size={16} /></button>
          </div>
          <div className="paired-replay-date">
            <time dateTime={new Date(time).toISOString()}>{date.format(time)}</time>
            <span>{showUtc ? `${new Date(time).toISOString().slice(11, 19)} UTC` : `Day ${elapsedDay}`}</span>
          </div>
        </div>
        <input className="replay-range" type="range" min={start} max={end} step="any" value={time}
          aria-label={`${bird.name} replay date`} aria-valuetext={`${date.format(time)}, ${new Date(time).toISOString().slice(11, 16)} UTC`}
          disabled={disabled || start === end} style={{ '--progress': `${progress}%` } as CSSProperties}
          onChange={event => command({ action: 'seek', time: Math.round(Number(event.target.value)) })}
          onKeyDown={event => {
            const next = keyboardSeek(event.key, time, start, end);
            if (next === undefined) return;
            event.preventDefault();
            command({ action: 'seek', time: next });
          }} />
        {status !== 'connected' && <div className="replay-status" role="status">
          {status === 'offline' ? <>Replay connection lost. <button type="button" disabled={controlsLocked} onClick={retry}>Reconnect</button></> :
            released ? <>Java stream released. {!showDiagnostics && <button type="button" onClick={reconnectStream}>Resume stream</button>}</> :
            status === 'reconnecting' ? 'Reconnecting to the replay…' : 'Connecting to the replay…'}
        </div>}
        {showDiagnostics && <ReplayStreamMetrics readMetrics={readMetrics} connected={status === 'connected'} playbackOnly
          reconnect={{ bird: bird.name, disabled: controlsLocked || busy, open: reconnectStream,
            release: releaseStream, canRelease: !playing, released }} />}
        <AltitudeProfile track={bird} time={time} position={position} start={start} end={end}
          maxGapMillis={archive.maxGapMillis} reference={cohort.season.altitudeReference}
          canSeek={!disabled} onSeek={seek} />
      </div>
    </>
  );
}

function ReplayPane({ choice, colour, register, reportMap, mapView, side, matchedLegView, showDiagnostics, layer, showUtc, openingTime, replaySpeed, controlsLocked }: {
  choice: JourneyChoice; colour: string; register: RegisterReplay; showDiagnostics: boolean; layer?: ComparisonLayer;
  showUtc: boolean;
  openingTime: number;
  replaySpeed: number;
  controlsLocked: boolean;
  reportMap?: ReportMap;
  mapView?: ReplayMapOptions;
  side: ReplaySide;
  matchedLegView?: MatchedLegView;
}) {
  const { cohort, bird } = choice;
  const [loaded, setLoaded] = useState<Archive | 'failed'>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadArchive(cohort.id, controller.signal, bird.id).then(archive => {
      if (controller.signal.aborted) return;
      setLoaded({ ...archive, tracks: archive.tracks.map(track => ({ ...track, colour })) });
    }, () => {
      if (!controller.signal.aborted) setLoaded('failed');
    });
    return () => controller.abort();
  }, [attempt, bird.id, cohort.id, colour]);

  const namedArchive = useMemo(() => {
    if (!loaded || loaded === 'failed' || loaded.tracks[0].name === choice.name) return loaded;
    return { ...loaded, tracks: loaded.tracks.map(track => ({ ...track, name: choice.name })) };
  }, [choice.name, loaded]);

  return (
    <article className="paired-replay" aria-label={`${choice.name} replay`}>
      <header><h3>{bird.name}</h3><span>{cohort.season.species.name} · {cohort.season.label}</span></header>
      {namedArchive === 'failed' ? <p className="comparison-status" role="status">The track couldn’t load.
        <button type="button" onClick={() => { setLoaded(undefined); setAttempt(value => value + 1); }}>Try again</button>
      </p> : namedArchive ? <BirdReplay archive={namedArchive} cohort={cohort} choiceKey={choice.key} register={register} reportMap={reportMap}
        mapView={mapView} side={side} matchedLegView={matchedLegView}
        showDiagnostics={showDiagnostics} layer={layer} showUtc={showUtc} openingTime={openingTime} replaySpeed={replaySpeed}
        controlsLocked={controlsLocked} />
        : <p className="comparison-status" role="status">Loading {bird.name}’s track…</p>}
    </article>
  );
}

function ReplayPair({ left, right, showDiagnostics, onDiagnosticsChange, layer, onLayerChange, sharedMap, onSharedMapChange,
  positionView, crossingReplay, matchedLegView, windSettings, daylightSettings, day, offsetMillis, onDayChange, calendar, startAt, shareLink, panels, onPanelChange,
  writerOptions, onWriterOptionsChange, replaySpeed, onReplaySpeedChange }: DiagnosticPanels & ReplayPace & {
  left: JourneyChoice; right: JourneyChoice; showDiagnostics: boolean; layer?: ComparisonLayer;
  onDiagnosticsChange: (show: boolean) => void; onLayerChange: (layer?: ComparisonLayer) => void; shareLink: RenderShareLink;
  sharedMap: boolean; onSharedMapChange: (shared: boolean) => void;
  positionView: PositionView;
  crossingReplay?: CrossingReplay;
  matchedLegView?: MatchedLegView;
  windSettings: SharedWindSettings;
  daylightSettings: SharedReplayClock;
  day: number; offsetMillis: number; onDayChange: (day: number) => void; calendar?: CalendarReplay; startAt?: ReplayStart;
}) {
  const sliderId = useId();
  const [sessions, setSessions] = useState(() => new Map<string, ActiveReplay>());
  const [maps, setMaps] = useState(() => new Map<string, ReplayMapState>());
  const [sharedProjection, setSharedProjection] = useState<MapProjection>('mercator');
  const [leftLegCamera, setLeftLegCamera] = useState<LegCamera>();
  const [rightLegCamera, setRightLegCamera] = useState<LegCamera>();
  const [scaleResult, setScaleResult] = useState<{ left: LegCamera; right: LegCamera; matched: boolean }>();
  const restoredScale = useRef<{ view: MatchedLegView; left: LegCamera; right: LegCamera }>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<SharedCommandResult>();
  const delivery = useRef<AbortController>(null);
  const playbackEnds = startAt && 'replayTimes' in startAt ? startAt.until : undefined;
  const appliedStart = useRef(playbackEnds ? undefined : startAt);
  const appliedSpeed = useRef(replaySpeed);
  const maximum = lastSharedReplayDay(left.bird, right.bird);
  const utcTime = calendar?.time;
  const calendarEnd = calendar?.end;
  const target: ReplayStart = utcTime === undefined ? { elapsedMillis: day * UTC_DAY_MS + offsetMillis } : { calendarTime: utcTime };
  const dayLabel = offsetMillis ? `Day ${day} + ${withinDayLabel(offsetMillis)}` : `Day ${day}`;
  const leftSession = sessions.get(left.key);
  const rightSession = sessions.get(right.key);
  const leftReplay = leftSession?.connected ? leftSession : undefined;
  const rightReplay = rightSession?.connected ? rightSession : undefined;
  const leftMap = maps.get(left.key);
  const rightMap = maps.get(right.key);
  const latitudeGuides = crossingReplay && { from: crossingReplay.from.latitude, to: crossingReplay.to?.latitude };
  const legBounds = useMemo(() => crossingReplay && legRouteWindows(crossingReplay), [crossingReplay]);
  const visibleScaleResult = scaleResult && scaleResult.left === leftLegCamera && scaleResult.right === rightLegCamera
    ? scaleResult.matched : undefined;
  const fitScale = useCallback((left: LegCamera, right: LegCamera) => {
    setScaleResult({ left, right, matched: fitLegsAtSameScale(left, right) });
  }, []);
  const matchScale = leftLegCamera && rightLegCamera ? () => fitScale(leftLegCamera, rightLegCamera) : undefined;

  useEffect(() => {
    if (!matchedLegView) {
      if (restoredScale.current) {
        restoredScale.current = null;
        setScaleResult(undefined);
      }
      return;
    }
    if (sharedMap || !legBounds
      || leftLegCamera?.projection !== matchedLegView.left || rightLegCamera?.projection !== matchedLegView.right) return;
    const restored = restoredScale.current;
    if (restored?.view === matchedLegView && restored.left === leftLegCamera && restored.right === rightLegCamera) return;
    restoredScale.current = { view: matchedLegView, left: leftLegCamera, right: rightLegCamera };
    fitScale(leftLegCamera, rightLegCamera);
  }, [fitScale, legBounds, leftLegCamera, matchedLegView, rightLegCamera, sharedMap]);
  const sameTagAcrossSeasons = left.bird.id === right.bird.id && left.cohort.season.id !== right.cohort.season.id;
  const ready = !sending && leftReplay && rightReplay && !leftReplay.busy && !rightReplay.busy;
  const lastCommand = result && result.leftId === leftReplay?.id && result.rightId === rightReplay?.id ? result : undefined;
  const gapFix = lastCommand?.gapFix;
  const gapPosition = gapFix?.side === 'left' ? leftMap?.position : rightMap?.position;
  const selectedGapFix = crossingReplay?.to && gapFix && leftMap && rightMap && gapPosition?.phase === 'recorded'
    && leftMap.time === gapFix.times.left && rightMap.time === gapFix.times.right
    && leftMap.confirmedTime === leftMap.time && rightMap.confirmedTime === rightMap.time ? gapFix : undefined;
  const [fixLongitude, fixLatitude] = selectedGapFix && gapPosition?.phase === 'recorded' ? gapPosition.coordinates : [];
  const focusFix = useMemo<[number, number] | undefined>(() => fixLongitude === undefined || fixLatitude === undefined
    ? undefined : [fixLongitude, fixLatitude], [fixLongitude, fixLatitude, selectedGapFix]);
  const revisions = lastCommand?.revisions;
  const openingTimes = replayTimesAt(left.bird, right.bird, startAt);

  function readTimes() {
    const leftTime = leftSession?.readTime();
    const rightTime = rightSession?.readTime();
    return leftTime !== undefined && rightTime !== undefined ? { left: leftTime, right: rightTime } : undefined;
  }

  function readMatchedView(): MatchedLegView | undefined {
    if (sharedMap || !legBounds || !visibleScaleResult || !leftLegCamera || !rightLegCamera
      || !legScalesMatch(leftLegCamera, rightLegCamera)) return;
    return { left: leftLegCamera.projection, right: rightLegCamera.projection };
  }

  useEffect(() => () => {
    const active = delivery.current;
    delivery.current = null;
    active?.abort();
  }, []);

  const register: RegisterReplay = useCallback((choiceKey, replay) => {
    setSessions(current => {
      const next = new Map(current);
      if (replay) next.set(choiceKey, replay);
      else next.delete(choiceKey);
      return next;
    });
  }, []);

  const reportMap: ReportMap = useCallback((choiceKey, snapshot) => {
    setMaps(current => {
      const next = new Map(current);
      if (snapshot) next.set(choiceKey, snapshot);
      else next.delete(choiceKey);
      return next;
    });
  }, []);

  const sendToBoth = useCallback(async (action: PairedReplayAction, target?: ReplayStart, options?: { speed?: number; gapSide?: ReplaySide }) => {
    if (!ready) return;
    const { speed, gapSide } = options ?? {};
    const times = action === 'seek' || action === 'play' ? replayTimesAt(left.bird, right.bird, target) : undefined;
    const until = action === 'play' && target && 'calendarTime' in target ? calendarEnd : undefined;
    const ends = action === 'play' && target && 'replayTimes' in target ? target.until : undefined;
    const utcGap = action === 'resume' || action === 'speed' || (target !== undefined && !('elapsedMillis' in target));
    const pair = { leftId: leftReplay.id, rightId: rightReplay.id };
    setSending(true);
    setResult(undefined);
    delivery.current?.abort();
    const monitor = new AbortController();
    delivery.current = monitor;
    const deadline = window.setTimeout(() => monitor.abort(), 15_000);
    monitor.signal.addEventListener('abort', () => window.clearTimeout(deadline), { once: true });
    const confirmLeft = watchReplayDelivery(leftReplay.observeFrames, pair.leftId, monitor.signal);
    const confirmRight = watchReplayDelivery(rightReplay.observeFrames, pair.rightId, monitor.signal);
    const started = performance.now();

    function recordDelivery(side: 'leftDeliveryMs' | 'rightDeliveryMs', receivedAt: number | null) {
      if (delivery.current !== monitor) return;
      const elapsed = receivedAt === null ? null : receivedAt - started;
      setResult(current => current?.sample ? { ...current, sample: { ...current.sample, [side]: elapsed } } : current);
    }

    try {
      const frames = await commandReplayPair(action,
        { id: pair.leftId, time: times?.left, until: ends?.left },
        { id: pair.rightId, time: times?.right, until: ends?.right }, { until, speed });
      const roundTripMs = performance.now() - started;
      if (frames.left.id !== pair.leftId || frames.right.id !== pair.rightId) throw new Error('Unexpected replay in paired command response');
      if (speed !== undefined) {
        appliedSpeed.current = speed;
        if (speed !== replaySpeed) onReplaySpeedChange(speed, replaySpeed);
      }
      const originGap = utcGap ? 0 : left.bird.start - right.bird.start;
      const gapMs = Math.abs(frames.left.time - frames.right.time - originGap);
      const gapFix = gapSide && times ? { side: gapSide, times } : undefined;
      setResult({ ...pair, sample: { action, gapMs, roundTripMs, utcGap }, gapFix,
        revisions: { left: frames.left.revision, right: frames.right.revision } });
      const leftDelivery = confirmLeft(frames.left.revision).then(receivedAt => recordDelivery('leftDeliveryMs', receivedAt));
      const rightDelivery = confirmRight(frames.right.revision).then(receivedAt => recordDelivery('rightDeliveryMs', receivedAt));
      void Promise.all([leftDelivery, rightDelivery]).then(() => window.clearTimeout(deadline));
    } catch {
      monitor.abort();
      if (speed === replaySpeed) onReplaySpeedChange(appliedSpeed.current, replaySpeed);
      setResult(pair);
    } finally {
      setSending(false);
    }
  }, [calendarEnd, left.bird, leftReplay, onReplaySpeedChange, ready, replaySpeed, right.bird, rightReplay]);

  const inspectGapFix = useCallback((side: ReplaySide, time: number) => {
    const times = crossingReplay && gapFixTimes(crossingReplay, side, time);
    if (times) void sendToBoth('seek', { replayTimes: times }, { gapSide: side });
  }, [crossingReplay, sendToBoth]);

  const sharedCommandConfirmed = !revisions || ((leftMap?.confirmedRevision ?? -1) >= revisions.left
    && (rightMap?.confirmedRevision ?? -1) >= revisions.right);
  const canResumeLegs = ready && sharedCommandConfirmed && !leftReplay.playing && !rightReplay.playing;
  const pausedLegTimes = canResumeLegs && leftMap?.confirmedTime !== undefined && rightMap?.confirmedTime !== undefined
    ? { left: leftMap.confirmedTime, right: rightMap.confirmedTime } : undefined;
  const legToResume = crossingReplay && pausedLegTimes && remainingLeg(crossingReplay, pausedLegTimes);

  useEffect(() => {
    if (!startAt) {
      appliedStart.current = undefined;
    }
    if (!ready) return;
    if (appliedSpeed.current !== replaySpeed) {
      void sendToBoth('speed', undefined, { speed: replaySpeed });
    } else if (startAt && appliedStart.current !== startAt) {
      appliedStart.current = startAt;
      void sendToBoth(playbackEnds ? 'play' : 'seek', startAt);
    }
  }, [playbackEnds, ready, replaySpeed, sendToBoth, startAt]);

  return (
    <>
      <fieldset className="paired-shared-controls" disabled={!ready}>
        <legend>Both replays</legend>
        {calendar && <label className="paired-replay-toggle paired-clock-mode">
          <input type="checkbox" checked={utcTime !== undefined}
            onChange={event => calendar.onChange(event.target.checked ? calendar.start : undefined, true)} />
          Same UTC time
        </label>}
        {calendar && utcTime !== undefined ? <div className="paired-shared-timeline paired-calendar-timeline">
          <label htmlFor={sliderId}>Shared UTC date</label>
          <output htmlFor={sliderId}>{calendarReplayLabel(utcTime)}</output>
          <input id={sliderId} className="replay-range" type="range" min={calendar.start} max={calendar.end} value={utcTime}
            aria-valuetext={calendarReplayLabel(utcTime)} disabled={calendar.start === calendar.end}
            style={{ '--progress': `${100 * (utcTime - calendar.start) / Math.max(calendar.end - calendar.start, 1)}%` } as CSSProperties}
            onChange={event => calendar.onChange(Number(event.target.value), false)}
            onKeyDown={event => {
              const next = keyboardSeek(event.key, utcTime, calendar.start, calendar.end);
              if (next === undefined) return;
              event.preventDefault();
              calendar.onChange(next, false);
            }} />
        </div> : <div className="paired-shared-timeline">
          <label htmlFor={sliderId}>Days since first fixes</label>
          <output htmlFor={sliderId}>{dayLabel}</output>
          <input id={sliderId} className="replay-range" type="range" min={0} max={maximum} value={day}
            aria-valuetext={`${dayLabel} of ${maximum}`} disabled={maximum === 0}
            style={{ '--progress': `${100 * day / Math.max(maximum, 1)}%` } as CSSProperties}
            onChange={event => onDayChange(Number(event.target.value))} />
        </div>}
        <div className="paired-shared-actions">
          <button type="button" onClick={() => sendToBoth('seek', target)}>Seek both</button>
          <button type="button" disabled={utcTime !== undefined && utcTime === calendarEnd} onClick={() => sendToBoth('play', target)}>Play both</button>
          <button type="button" onClick={() => sendToBoth('resume')}>Resume both</button>
          <button type="button" onClick={() => sendToBoth('pause', target)}>Pause both</button>
        </div>
        <PairedReplaySpeed speed={replaySpeed} onChange={speed => void sendToBoth('speed', undefined, { speed })} />
      </fieldset>
      {lastCommand && !lastCommand.sample && <p className="replay-status" role="status">Couldn’t confirm the command for both replays. Try again.</p>}
      <div className="paired-replay-toolbar">
        <div className="paired-replay-options">
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={showDiagnostics} onChange={event => onDiagnosticsChange(event.target.checked)} />
            Show Java stream diagnostics
          </label>
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={layer === 'movement'} onChange={event => onLayerChange(event.target.checked ? 'movement' : undefined)} />
            Highlight daily movement
          </label>
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={layer === 'speed'} onChange={event => onLayerChange(event.target.checked ? 'speed' : undefined)} />
            Show ground speed
          </label>
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={layer === 'direction'} onChange={event => onLayerChange(event.target.checked ? 'direction' : undefined)} />
            Show route direction
          </label>
          {(left.cohort.season.altitudeReference || right.cohort.season.altitudeReference || layer === 'altitude') &&
            <label className="paired-replay-toggle">
              <input type="checkbox" checked={layer === 'altitude'} onChange={event => onLayerChange(event.target.checked ? 'altitude' : undefined)} />
              Show GPS altitude
            </label>}
          {(left.cohort.season.hasWind || right.cohort.season.hasWind) && <label className="paired-replay-toggle">
            <input type="checkbox" checked={layer === 'wind'} onChange={event => onLayerChange(event.target.checked ? 'wind' : undefined)} />
            Show historical winds
          </label>}
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={layer === 'daylight'} onChange={event => onLayerChange(event.target.checked ? 'daylight' : undefined)} />
            Show day and night
          </label>
          <label className="paired-replay-toggle">
            <input type="checkbox" checked={sharedMap} onChange={event => onSharedMapChange(event.target.checked)} />
            Show both birds on one map
          </label>
        </div>
        {shareLink(readTimes, readMatchedView)}
      </div>
      {showDiagnostics && lastCommand?.sample && <PairedCommandMetrics {...lastCommand.sample}
        leftName={left.name} rightName={right.name} />}
      {showDiagnostics && <>
        <ReplayFrameTimeline left={leftSession} right={rightSession} leftName={left.name} rightName={right.name}
          open={panels.includes('timeline')} onOpenChange={open => onPanelChange('timeline', open)} />
        <ReplayWriterPool open={panels.includes('pool')} onOpenChange={open => onPanelChange('pool', open)} />
        <ReplayWriterComparison open={panels.includes('scheduling')} onOpenChange={open => onPanelChange('scheduling', open)}
          options={writerOptions} onOptionsChange={onWriterOptionsChange} />
        <PairedBenchmark />
      </>}
      {sharedMap && (leftMap && rightMap
        ? <SharedReplayMap left={leftMap} right={rightMap} leftRegion={left.cohort.season.region}
            rightRegion={right.cohort.season.region} layer={layer} projection={sharedProjection}
            altitudeReferences={{ left: left.cohort.season.altitudeReference, right: right.cohort.season.altitudeReference }}
            controlsLocked={sending} latitudeGuides={latitudeGuides} legBounds={legBounds} focusFix={focusFix}
            wind={layer === 'wind' ? { ...windSettings, leftAvailable: left.cohort.season.hasWind,
              rightAvailable: right.cohort.season.hasWind,
              dateLabels: sameTagAcrossSeasons ? { left: left.cohort.season.label, right: right.cohort.season.label } : undefined,
            } : undefined}
            daylight={layer === 'daylight' ? { ...daylightSettings, names: { left: left.name, right: right.name },
              clockLabels: sameTagAcrossSeasons ? { left: left.cohort.season.label, right: right.cohort.season.label } : undefined,
            } : undefined}
            onProjectionChange={setSharedProjection} positionView={positionView} />
        : <p className="shared-map-status" role="status">The shared map needs both tracks.</p>)}
      {crossingReplay?.to && <CrossingLegProgress crossing={crossingReplay} tracks={[left, right]}
        times={{ left: leftMap?.confirmedTime, right: rightMap?.confirmedTime }}
        onInspect={ready ? inspectGapFix : undefined} gapFix={selectedGapFix}
        scaleFit={!sharedMap && legBounds ? { fit: matchScale, matched: visibleScaleResult } : undefined}
        onResume={legToResume ? () => {
          const currentTimes = readTimes();
          const leg = currentTimes && remainingLeg(crossingReplay, currentTimes);
          if (leg) void sendToBoth('play', leg);
        } : undefined} />}
      <div className="paired-replay-grid">
        <ReplayPane key={left.key} choice={left} side="left" matchedLegView={matchedLegView} colour="#86e7b2" register={register}
          reportMap={sharedMap || crossingReplay?.to ? reportMap : undefined}
          mapView={sharedMap ? undefined : { latitudeGuides, legWindow: legBounds?.left,
            focusFix: selectedGapFix?.side === 'left' ? focusFix : undefined, onLegCamera: setLeftLegCamera }}
          showDiagnostics={showDiagnostics} layer={layer} showUtc={utcTime !== undefined} openingTime={openingTimes.left} replaySpeed={replaySpeed}
          controlsLocked={sending} />
        <ReplayPane key={right.key} choice={right} side="right" matchedLegView={matchedLegView} colour="#ffc28a" register={register}
          reportMap={sharedMap || crossingReplay?.to ? reportMap : undefined}
          mapView={sharedMap ? undefined : { latitudeGuides, legWindow: legBounds?.right,
            focusFix: selectedGapFix?.side === 'right' ? focusFix : undefined, onLegCamera: setRightLegCamera }}
          showDiagnostics={showDiagnostics} layer={layer} showUtc={utcTime !== undefined} openingTime={openingTimes.right} replaySpeed={replaySpeed}
          controlsLocked={sending} />
      </div>
      {showDiagnostics && <ParallelSeasonAnalyses key={left.cohort.season.id} season={left.cohort.season} />}
    </>
  );
}

export function SideBySideReplays({ left, right, view, onViewChange, layer, onLayerChange, sharedMap, onSharedMapChange, positionView, crossingReplay, matchedLegView,
  windSettings, daylightSettings, day, offsetMillis, onDayChange, calendar, startAt, summaryRef, shareLink, panels, onPanelChange,
  writerOptions, onWriterOptionsChange, replaySpeed, onReplaySpeedChange, onReturnToSeason }: DiagnosticPanels & ReplayPace & {
  left: JourneyChoice; right: JourneyChoice; view: ComparisonView; onViewChange: (view: ComparisonView) => void;
  layer?: ComparisonLayer; onLayerChange: (layer?: ComparisonLayer) => void;
  sharedMap: boolean; onSharedMapChange: (shared: boolean) => void;
  positionView: PositionView;
  crossingReplay?: CrossingReplay;
  matchedLegView?: MatchedLegView;
  windSettings: SharedWindSettings;
  daylightSettings: SharedReplayClock;
  day: number; offsetMillis: number; onDayChange: (day: number) => void; calendar?: CalendarReplay; startAt?: ReplayStart;
  summaryRef: Ref<HTMLElement>; shareLink: RenderShareLink;
  onReturnToSeason?: () => void;
}) {
  const open = view !== 'chart';

  return (
    <details className="paired-replays" open={open}>
      <summary id="paired-replay" ref={summaryRef} onClick={event => {
        event.preventDefault();
        onViewChange(open ? 'chart' : 'paired');
      }}>Side-by-side replay</summary>
      {open && <>
        {onReturnToSeason && <p><button className="atlas-action" type="button" onClick={onReturnToSeason}>
          <ArrowLeft size={14} aria-hidden="true" /> Return to compared routes
        </button></p>}
        <p>{calendar?.time !== undefined
          ? 'Play both starts the clocks together and stops them at the end of the shared recording span.'
          : view === 'streams'
          ? 'Play either bird from the live timeline to watch its frames arrive. Each bird has its own Java replay clock.'
          : 'Each bird has its own Java replay clock. Use the shared slider to choose an elapsed day for both.'}
          {' Resume both continues from each bird’s current position.'}</p>
        <ReplayPair left={left} right={right} showDiagnostics={view === 'streams'}
          onDiagnosticsChange={show => onViewChange(show ? 'streams' : 'paired')}
          panels={panels} onPanelChange={onPanelChange}
          writerOptions={writerOptions} onWriterOptionsChange={onWriterOptionsChange}
          layer={layer} onLayerChange={onLayerChange}
          sharedMap={sharedMap} onSharedMapChange={onSharedMapChange} positionView={positionView}
          crossingReplay={crossingReplay} matchedLegView={matchedLegView}
          windSettings={windSettings}
          daylightSettings={daylightSettings}
          replaySpeed={replaySpeed} onReplaySpeedChange={onReplaySpeedChange}
          day={day} offsetMillis={offsetMillis} onDayChange={onDayChange} calendar={calendar} startAt={startAt} shareLink={shareLink} />
      </>}
    </details>
  );
}
