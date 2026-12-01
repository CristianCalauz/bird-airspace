import { Activity, Bird, CalendarDays, Database, Pause, Play, RotateCcw } from 'lucide-react';
import { StrictMode, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { AltitudeProfile } from './AltitudeProfile';
import { AtlasTour, atlasTourCards, reopenComparison } from './AtlasTour';
import { loadArchive, loadCohorts, loadTrackCoverage, positionAt, type Archive, type Cohort, type MigrationSeason, type Position, type TrackCoverage } from './archive';
import { DesktopBirdInspector, MapSummary, MobileBirdInspector } from './BirdInspector';
import { hasPairedComparisonRequest, javaDemoUrl, readComparisonLink } from './comparisonLinks';
import { JourneyComparison } from './JourneyComparison';
import { FeaturedJourneys, journeyUrl, readJourneyLink, ShareJourney, type JourneySelection } from './JourneyLinks';
import { useGroundSpeed } from './groundSpeed';
import type { AltitudeOverlay, CoverageOverlay, DaylightOverlay, GroundSpeedOverlay, MapProjection, MovementOverlay, RouteDirectionOverlay, WindOverlay } from './MigrationMap';
import { ReplayDiagnostics } from './ReplayDiagnostics';
import { ReplayMap } from './ReplayMap';
import { keyboardSeek, UTC_DAY_MS, useReplay } from './replay';
import './styles.css';

const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
type OpenJourney = JourneySelection & { focus?: boolean };
type MapLayer = 'coverage' | 'wind' | NonNullable<JourneySelection['layer']>;
const DEFAULT_SEASON: MigrationSeason = {
  id: 'autumn-2018', label: 'Autumn 2018', heading: 'The autumn migration',
  description: 'Follow GPS-tagged white storks from southern Germany towards North Africa.', hasWind: true,
  species: { id: 'white-stork', name: 'White stork', plural: 'storks', scientificName: 'Ciconia ciconia' }, region: 'western-flyway',
};

function defaultBird(archive: Archive, requested?: string) {
  return (archive.tracks.find(track => track.id === requested) ?? archive.tracks.find(track => track.id === 'linus-b')
    ?? archive.tracks[0]).id;
}

function replayTime(archive: Archive, requested?: number) {
  return Math.max(archive.start, Math.min(archive.end, requested ?? Math.round(archive.start + (archive.end - archive.start) * 0.53)));
}

function journeyLayer(layer: MapLayer | undefined): JourneySelection['layer'] {
  return layer === 'coverage' || layer === 'wind' ? undefined : layer;
}

function Replay({ archive, cohort, season, target, projection, onProjectionChange, coverage, wind, movement, groundSpeed, direction, altitude, daylight }: {
  archive: Archive;
  cohort: string;
  season: MigrationSeason;
  target: OpenJourney | null;
  projection: MapProjection;
  onProjectionChange: (projection: MapProjection) => void;
  coverage: CoverageOverlay;
  wind: Omit<WindOverlay, 'day'>;
  movement: Pick<MovementOverlay, 'enabled' | 'onToggle'>;
  groundSpeed: Pick<GroundSpeedOverlay, 'enabled' | 'onToggle'>;
  direction: RouteDirectionOverlay;
  altitude?: Pick<AltitudeOverlay, 'enabled' | 'onToggle'>;
  daylight: Omit<DaylightOverlay, 'time'>;
}) {
  const { start, end, tracks } = archive;
  const { species } = season;
  const [selected, setSelected] = useState(() => defaultBird(archive, target?.birdId));
  const [following, setFollowing] = useState(Boolean(target?.follow));
  const initialTime = useRef(replayTime(archive, target?.time));
  const { frame, time, playing, speed, status, command, reducedMotion, readMetrics, retry } = useReplay(cohort, start, end, initialTime.current);
  const timeline = useRef<HTMLInputElement>(null);
  const appliedTarget = useRef(target);
  const focusedTarget = useRef<OpenJourney | null>(null);
  const controlsDisabled = !frame || status === 'offline';
  const seek = (stamp: number) => command({ action: 'seek', time: stamp });

  useEffect(() => {
    if (appliedTarget.current === target) return;
    appliedTarget.current = target;
    setSelected(defaultBird(archive, target?.birdId));
    setFollowing(Boolean(target?.follow));
    command({ action: 'seek', time: replayTime(archive, target?.time) });
  }, [archive, command, target]);

  useEffect(() => {
    if (!target?.focus || controlsDisabled || focusedTarget.current === target) return;
    focusedTarget.current = target;
    timeline.current?.focus({ preventScroll: true });
  }, [controlsDisabled, target]);

  const selectedTrack = tracks.find(track => track.id === selected) ?? tracks[0];
  const speedReading = useGroundSpeed(cohort, selectedTrack, groundSpeed.enabled);
  const speedTracks = useMemo(() => ({ [selectedTrack.id]: speedReading }), [selectedTrack.id, speedReading]);
  const positions: Record<string, Position> = frame?.time === time ? frame.positions :
    Object.fromEntries(tracks.map(track => [track.id, positionAt(track, time, archive.maxGapMillis)]));
  const position: Position = positions[selectedTrack.id] ?? { phase: 'waiting' };
  const ticks = Array.from({ length: 5 }, (_, index) => start + (end - start) * index / 4);
  const progress = (time - start) / Math.max(end - start, 1) * 100;
  const inspector = { species, tracks, selected: selectedTrack, position, onSelect: setSelected };

  return (
    <div className="atlas-layout">
      <section className="replay-panel" aria-label="Migration replay">
        <ReplayMap archive={archive} positions={positions} selected={selected} onSelect={setSelected}
          projection={projection} onProjectionChange={onProjectionChange} coverage={coverage}
          followView={{ enabled: following, onChange: setFollowing }}
          wind={{ ...wind, day: new Date(time).toISOString().slice(0, 10) }}
          movement={{ ...movement, day: Math.floor(time / UTC_DAY_MS) * UTC_DAY_MS }}
          groundSpeed={{ ...groundSpeed, tracks: speedTracks }}
          direction={direction}
          daylight={{ ...daylight, time }}
          altitude={altitude && { ...altitude, references: { [selectedTrack.id]: season.altitudeReference },
            seekByBird: { [selectedTrack.id]: controlsDisabled ? undefined : seek } }}
          region={season.region}
          label={`${projection === 'globe' ? 'Globe' : 'Map'} of ${species.name.toLowerCase()} migration routes`}
          fallback={<MapSummary tracks={[{ bird: selectedTrack, position }]} />} />
        <div className="timeline">
          <div className="timeline-top">
            <div className="transport">
              <button className="play-button" type="button" disabled={controlsDisabled} onClick={() => command({ action: playing ? 'pause' : 'play' })}>
                {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button className="restart-button icon-button" type="button" aria-label="Restart replay" title="Restart replay"
                disabled={controlsDisabled} onClick={() => command({ action: 'seek', time: start })}><RotateCcw size={17} /></button>
            </div>
            <div className="timeline-date">
              <label htmlFor="replay-time">Replay date</label>
              <time dateTime={new Date(time).toISOString()}>{fullDate.format(time)}</time>
            </div>
            <label className="speed-control">
              <span>Speed</span>
              <select value={speed} disabled={controlsDisabled} onChange={event => command({ action: 'speed', speed: Number(event.target.value) })}>
                <option value={0.5}>½ day/s</option><option value={1}>1 day/s</option><option value={2}>2 days/s</option><option value={4}>4 days/s</option>
              </select>
            </label>
          </div>
          <input id="replay-time" ref={timeline} className="replay-range" type="range" min={start} max={end} step="any" value={time} disabled={controlsDisabled}
            aria-valuetext={`${fullDate.format(time)}, ${new Date(time).toISOString().slice(11, 16)} UTC`}
            style={{ '--progress': `${progress}%` } as CSSProperties}
            onKeyDown={event => {
              const next = keyboardSeek(event.key, time, start, end);
              if (next === undefined) return;
              event.preventDefault();
              command({ action: 'seek', time: next });
            }}
            onChange={event => command({ action: 'seek', time: Math.round(Number(event.target.value)) })} />
          <div className="timeline-ticks" aria-hidden="true">{ticks.map(tick => <span key={tick}>{dateLabel.format(tick)}</span>)}</div>
          {status !== 'connected' && <div className="replay-status" role="status">
            {status === 'offline' ? <>Replay connection lost. <button type="button" onClick={retry}>Reconnect</button></> :
              status === 'reconnecting' ? 'Reconnecting to the replay…' : 'Connecting to the replay…'}
          </div>}
          {reducedMotion && <p className="replay-status">Playback advances in daily steps.</p>}
          <div className="replay-actions">
            <MobileBirdInspector {...inspector} />
            <ShareJourney selection={{ cohort, birdId: selectedTrack.id, time,
              layer: daylight.enabled ? 'daylight' : altitude?.enabled ? 'altitude' : direction.enabled ? 'direction'
                : groundSpeed.enabled ? 'speed' : movement.enabled ? 'movement' : undefined,
              follow: following }} disabled={!frame} />
          </div>
          <AltitudeProfile track={selectedTrack} time={time} position={position} start={start} end={end}
            maxGapMillis={archive.maxGapMillis} reference={season.altitudeReference}
            canSeek={!controlsDisabled} onSeek={seek} />
          <ReplayDiagnostics readMetrics={readMetrics} connected={status === 'connected'} />
        </div>
      </section>
      <DesktopBirdInspector {...inspector} />
    </div>
  );
}

function App() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [search, setSearch] = useState(() => window.location.search);
  const [target, setTarget] = useState<OpenJourney | null>(() => readJourneyLink(search));
  const [cohort, setCohort] = useState(() => target?.cohort ?? 'first');
  const [projection, setProjection] = useState<MapProjection>('mercator');
  const [mapLayer, setMapLayer] = useState<MapLayer | undefined>(() => target?.layer);
  const [loadedCoverage, setLoadedCoverage] = useState<{ season: string; grid: TrackCoverage | 'failed' }>();
  const [loaded, setLoaded] = useState<{ cohort: string; archive: Archive }>();
  const [failedCohort, setFailedCohort] = useState<string>();
  const [catalogueFailed, setCatalogueFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const initialTourLink = useRef(window.location.hash === '#atlas-tour');
  const comparisonOnly = !readJourneyLink(search) && hasPairedComparisonRequest(search)
    && (cohorts.length === 0 || Boolean(readComparisonLink(search, cohorts)));
  const archive = loaded?.cohort === cohort ? loaded.archive : undefined;
  const cohortKnown = cohort === 'first' || cohorts.some(group => group.id === cohort);
  const season = cohorts.find(group => group.id === cohort)?.season ?? DEFAULT_SEASON;
  const seasons = [...new Map(cohorts.map(group => [group.season.id, group.season])).values()];
  const coverage = loadedCoverage?.season === season.id ? loadedCoverage.grid : undefined;
  const coverageEnabled = !comparisonOnly && mapLayer === 'coverage';
  const demoUrl = javaDemoUrl();
  const demoAvailable = readComparisonLink(demoUrl.search, cohorts);
  const tour = comparisonOnly ? [] : atlasTourCards(cohorts);

  useEffect(() => {
    if (!initialTourLink.current || tour.length === 0 || (!archive && failedCohort !== cohort)) return;
    const frame = requestAnimationFrame(() => {
      initialTourLink.current = false;
      if (window.location.hash !== '#atlas-tour') return;
      const heading = document.getElementById('atlas-tour');
      heading?.scrollIntoView({ block: 'start' });
      heading?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [archive, cohort, failedCohort, tour.length]);

  useEffect(() => {
    if (!coverageEnabled || coverage !== undefined) return;
    const controller = new AbortController();
    loadTrackCoverage(season.id, controller.signal).then(data => {
      if (!controller.signal.aborted) setLoadedCoverage({ season: season.id, grid: data });
    }, () => {
      if (!controller.signal.aborted) setLoadedCoverage({ season: season.id, grid: 'failed' });
    });
    return () => controller.abort();
  }, [coverage, coverageEnabled, season.id]);

  function toggleLayer(layer: MapLayer) {
    if (coverage === 'failed') setLoadedCoverage(undefined);
    setMapLayer(current => current === layer ? undefined : layer);
  }

  useEffect(() => {
    if (comparisonOnly || !cohortKnown) return;
    const controller = new AbortController();
    loadArchive(cohort, controller.signal).then(data => {
      if (!controller.signal.aborted) setLoaded({ cohort, archive: data });
    }, () => {
      if (!controller.signal.aborted) setFailedCohort(cohort);
      controller.abort();
    });
    return () => controller.abort();
  }, [attempt, cohort, cohortKnown, comparisonOnly]);

  useEffect(() => {
    const controller = new AbortController();
    loadCohorts(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setCohorts(data);
      setCohort(current => data.some(group => group.id === current) ? current : data[0]?.id ?? 'first');
      setTarget(current => current && data.some(group => group.id === current.cohort) ? current : null);
    }, () => {
      if (!controller.signal.aborted) setCatalogueFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    function restoreJourney() {
      const { search } = window.location;
      setSearch(search);
      const selection = readJourneyLink(search);
      const known = !selection || cohorts.length === 0 || cohorts.some(group => group.id === selection.cohort);
      setTarget(known ? selection : null);
      setCohort(known ? selection?.cohort ?? 'first' : cohorts[0].id);
      setMapLayer(current => (known ? selection?.layer : undefined) ?? (journeyLayer(current) ? undefined : current));
      setFailedCohort(undefined);
    }
    window.addEventListener('popstate', restoreJourney);
    return () => window.removeEventListener('popstate', restoreJourney);
  }, [cohorts]);

  useEffect(() => {
    if (target?.focus) document.getElementById('migration-replay')?.scrollIntoView({ block: 'start' });
  }, [target]);

  function retry() {
    setFailedCohort(undefined);
    setCatalogueFailed(false);
    setAttempt(value => value + 1);
  }

  function openJourney(selection: JourneySelection) {
    if (selection.cohort === failedCohort && selection.cohort === cohort) retry();
    setFailedCohort(undefined);
    setCohort(selection.cohort);
    setTarget({ ...selection, focus: true });
    setMapLayer(current => selection.layer ?? (journeyLayer(current) ? undefined : current));
    const url = journeyUrl(selection);
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    setSearch(url.search);
  }

  function changeGroup(id: string) {
    setTarget(null);
    setFailedCohort(undefined);
    setCohort(id);
    if (readJourneyLink(window.location.search)) {
      const url = journeyUrl({ cohort: id, layer: journeyLayer(mapLayer) });
      window.history.replaceState(null, '', url);
      setSearch(url.search);
    }
  }

  return (
    <>
      <a className="skip-link" href={comparisonOnly ? '#comparison-title' : '#migration-replay'}>
        {comparisonOnly ? 'Skip to compare journeys' : 'Skip to migration replay'}
      </a>
      <header className="site-header">
        <div className="shell masthead">
          <a className="brand" href="/" aria-label="Bird Airspace home"><span className="brand-icon"><Bird size={22} /></span> Bird Airspace</a>
          <nav className="header-links" aria-label="Atlas">
            {comparisonOnly ? <a className="credit-link" href="/">Open migration atlas</a> : <>
              {tour.length > 0 && <a className="credit-link" href="#atlas-tour">Atlas tour</a>}
              {cohorts.length > 0 && <a className="credit-link" href="#comparison-title">Compare journeys</a>}
            </>}
            <a className="credit-link" href="#data-credits"><Database size={16} /> Data & credits</a>
          </nav>
        </div>
      </header>
      <main className="shell">
        {!comparisonOnly && <>
          <section className="intro" aria-labelledby="page-title">
            <div>
              <h1 id="page-title">{season.heading}</h1>
              <p>{season.description}</p>
              {demoAvailable && <a className="atlas-action intro-demo" href={demoUrl.href} onClick={reopenComparison}>
                <Activity aria-hidden="true" size={16} /> Try the Java replay demo
              </a>}
            </div>
            <div className="archive-controls">
              {archive && <div className="season"><CalendarDays size={19} /><span>{dateLabel.format(archive.start)} – {dateLabel.format(archive.end)} {new Date(archive.end).getUTCFullYear()}</span></div>}
              {cohorts.length > 0 && <div className="cohort-control"><label htmlFor="replay-cohort">Tracks</label>
                <select id="replay-cohort" value={cohort} onChange={event => changeGroup(event.target.value)}>
                  {seasons.map(period => <optgroup key={period.id} label={`${period.species.name} · ${period.label}`}>
                    {cohorts.filter(group => group.season.id === period.id)
                      .map(group => <option value={group.id} key={group.id}>{group.label}</option>)}
                  </optgroup>)}
                </select>
              </div>}
            </div>
          </section>
          <div id="migration-replay" tabIndex={-1}>
            {archive ? <Replay key={cohort} archive={archive} cohort={cohort} season={season}
              projection={projection} onProjectionChange={setProjection}
              coverage={{ enabled: coverageEnabled, data: coverage, onToggle: () => toggleLayer('coverage') }}
              wind={{ available: season.hasWind, enabled: season.hasWind && mapLayer === 'wind', onToggle: () => toggleLayer('wind') }}
              movement={{ enabled: mapLayer === 'movement', onToggle: () => toggleLayer('movement') }}
              groundSpeed={{ enabled: mapLayer === 'speed', onToggle: () => toggleLayer('speed') }}
              direction={{ enabled: mapLayer === 'direction', onToggle: () => toggleLayer('direction') }}
              daylight={{ enabled: mapLayer === 'daylight', onToggle: () => toggleLayer('daylight') }}
              altitude={season.altitudeReference || mapLayer === 'altitude'
                ? { enabled: mapLayer === 'altitude', onToggle: () => toggleLayer('altitude') } : undefined}
              target={target?.cohort === cohort ? target : null} /> : failedCohort === cohort || (!cohortKnown && catalogueFailed) ? (
              <section className="load-state" role="status"><h2>The archive couldn’t load</h2>
                <button className="play-button" type="button" onClick={retry}>Try again</button>
              </section>
            ) : <p className="load-state" role="status">Loading the migration archive…</p>}
          </div>
          <AtlasTour cards={tour} onJourney={openJourney} />
          {cohorts.length > 0 && <FeaturedJourneys onOpen={openJourney} />}
        </>}
        {cohorts.length > 0 ? <JourneyComparison cohorts={cohorts}
          replayReady={comparisonOnly || Boolean(archive) || failedCohort === cohort} primary={comparisonOnly}
          onReplay={openJourney} /> : catalogueFailed && (comparisonOnly || archive) ? (
          <div className="comparison-status" id="comparison-title" role="status">The track library couldn’t load. <button type="button" onClick={retry}>Try again</button></div>
        ) : comparisonOnly && <p className="comparison-status" id="comparison-title" role="status">Loading the track library…</p>}
        <footer id="data-credits" className="credits">
          <div><h2>Data & credits</h2><p>The atlas keeps the first fix in each 30-minute interval with data, plus each bird’s final fix. Gaps longer than six hours are left open.</p>
            <p>Autumn 2018 tracks from LifeTrack White Stork SW Germany, by Fiedler and colleagues. <a href="https://doi.org/10.5441/001/1.ck04mn78">Movebank study</a> <span aria-hidden="true">·</span> <a href="https://movevis.org/reference/whitestork_data.html">Published sample and licence</a></p>
            <p>Spring 2016 tracks from the eastern flyway study by Rotics and colleagues. <a href="https://doi.org/10.5441/001/1.v8d24552">Eastern flyway GPS archive</a></p>
            <p>Autumn 2017 tracks from LifeTrack White Stork Kosova, by Maxhuni and colleagues. <a href="https://doi.org/10.5441/001/1.s367rd3k">Kosova GPS archive</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></p>
            <p>Autumn 2008 and 2011 osprey tracks from Meyburg and Holte, published under CC0. <a href="https://doi.org/10.5061/dryad.w6m905qt2">Dryad osprey GPS archive</a></p>
            <p>Autumn 2016 and spring 2017 common crane tracks from Mindaugas Dagys and Ramūnas Žydelis, sampled in 30-minute UTC intervals. <a href="https://doi.org/10.5441/001/1.604">Lithuania crane GPS archive</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p></div>
          <div><p>Map boundaries and shaded relief from <a href="https://www.naturalearthdata.com/">Natural Earth</a>. White stork photograph by <a href="https://commons.wikimedia.org/wiki/File:White_stork_(Ciconia_ciconia)_in_flight_with_transmitter.jpg">Charles J. Sharp</a>, resized and displayed cropped under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
            <p>Osprey photograph by <a href="https://commons.wikimedia.org/wiki/File:Osprey_in_low-altitude_flight.jpg">NASA/Ken Thornsley</a>.</p>
            <p>Common crane photograph by <a href="https://commons.wikimedia.org/wiki/File:Common_Crane_in_flight.jpg">Phadke09</a>, resized and displayed cropped under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
            <p>Daily winds from NCEP/NCAR Reanalysis 1, provided by the <a href="https://www.psl.noaa.gov/data/gridded/data.ncep.reanalysis.html">NOAA Physical Sciences Laboratory</a>.</p></div>
        </footer>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
