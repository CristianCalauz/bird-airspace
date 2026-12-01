import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useState, type Ref } from 'react';
import { loadSeasonCrossings, type Cohort, type CrossingDirection, type MigrationSeason, type SeasonCrossingTrack } from './archive';
import { calendarReplayLabel, type SeasonRankingSelection } from './comparisonLinks';
import { latitudeLabel, longitudeLabel, type CrossingReference, type SeasonCrossingSample } from './crossingSamples';
import { SeasonCrossingLegs, type CompareSeasonCrossings, type SeasonLegMetric } from './SeasonCrossingLegs';

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
type SeasonView = 'crossings' | SeasonLegMetric;
const CrossingMap = lazy(() => import('./SeasonCrossingMap').then(
  module => ({ default: module.SeasonCrossingMap }),
  () => ({ default: () => <p className="comparison-note" role="status">The crossing map couldn’t load. Use the timeline to select birds.</p> }),
));

type SeasonCrossingSelection = {
  direction: CrossingDirection; latitude: number; customLatitudes?: CrossingReference;
  onLatitude: (latitude: number) => void; onCompare: CompareSeasonCrossings;
};
type RankingLink = {
  initialRanking?: SeasonRankingSelection;
  rankingUrl: (ranking: SeasonRankingSelection) => URL;
};

function SeasonCrossingResults({ season, seasons, view, initialRanking, rankingUrl, ...selection }:
  SeasonCrossingSelection & RankingLink & { season: string; seasons: MigrationSeason[]; view: SeasonView }) {
  const { direction, customLatitudes } = selection;
  const [tracks, setTracks] = useState<SeasonCrossingTrack[] | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const includeLegs = view !== 'crossings';

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonCrossings(season, direction, customLatitudes, includeLegs, controller.signal).then(result => {
      if (!controller.signal.aborted) setTracks(result);
    }, () => {
      if (!controller.signal.aborted) setTracks('failed');
    });
    return () => controller.abort();
  }, [attempt, customLatitudes, direction, includeLegs, season]);

  if (tracks === undefined) return <p className="comparison-note" role="status">
    {includeLegs ? 'Loading season leg measurements…' : 'Loading season crossings…'}</p>;
  if (tracks === 'failed') return <p className="comparison-note" role="status">
    {includeLegs ? 'Season leg measurements couldn’t load.' : 'Season crossings couldn’t load.'}{' '}
    <button className="atlas-action" type="button" onClick={() => {
      setTracks(undefined);
      setAttempt(current => current + 1);
    }}>Try again</button>
  </p>;

  return view === 'crossings' ? <SeasonCrossingTimeline {...selection} tracks={tracks} />
    : <SeasonCrossingLegs tracks={tracks} season={season} seasons={seasons} direction={direction} customLatitudes={customLatitudes}
      latitude={selection.latitude} metric={view}
      initialRanking={initialRanking?.season === season ? initialRanking : undefined}
      rankingUrl={rankingUrl} onCompare={selection.onCompare} />;
}

function SeasonCrossingTimeline({ tracks, direction, latitude, customLatitudes, onLatitude, onCompare }: SeasonCrossingSelection & {
  tracks: SeasonCrossingTrack[];
}) {
  const latitudeId = useId();
  const mapId = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const [showMap, setShowMap] = useState(false);

  const toggleTrack = useCallback((track: string) => {
    setSelected(current => current.includes(track) ? current.filter(key => key !== track)
      : current.length < 2 ? [...current, track] : current);
  }, []);
  const samples = useMemo<SeasonCrossingSample[]>(() => tracks.flatMap(({ track, name, crossings }) => {
    const sample = crossings.find(mark => mark.latitude === latitude)?.crossing;
    return sample ? [{ track, name, ...sample }] : [];
  }).sort((first, second) => first.time - second.time), [latitude, tracks]);

  const start = samples[0]?.time ?? 0;
  const duration = (samples.at(-1)?.time ?? start) - start;
  const left = samples.find(sample => sample.track === selected[0]);
  const right = samples.find(sample => sample.track === selected[1]);

  return <>
    <div className="season-crossing-controls">
      {(!customLatitudes || customLatitudes.to !== undefined) ? <div className="compare-field">
        <label htmlFor={latitudeId}>Season crossing latitude</label>
        <select id={latitudeId} value={latitude} onChange={event => {
          onLatitude(Number(event.target.value));
          setSelected([]);
        }}>
          {tracks[0]?.crossings.map(mark => <option value={mark.latitude} key={mark.latitude}>{latitudeLabel(mark.latitude)}</option>)}
        </select>
      </div> : <strong>{latitudeLabel(latitude)}</strong>}
      {samples.length > 0 && <button className="atlas-action" type="button" aria-expanded={showMap} aria-controls={mapId}
        onClick={() => setShowMap(current => !current)}>{showMap ? 'Hide crossing map' : 'Show crossing map'}</button>}
      {samples.length > 1 && <button type="button" className="atlas-action" disabled={!left || !right} onClick={() => {
        if (left && right) onCompare({ from: { latitude, times: { left: left.time, right: right.time } } },
          { left: left.track, right: right.track });
      }}>Replay selected crossings</button>}
    </div>
    <p className="comparison-note" role="status"><strong>{samples.length} of {tracks.length} birds have a sampled {direction} crossing.</strong>
      {samples.length > 1 && (showMap ? ' Select two birds on the map or timeline.' : ' Select two birds to replay together.')}</p>
    {samples.length > 0 && <div id={mapId}>
      {showMap && <Suspense fallback={<p className="comparison-note" role="status">Loading the crossing map…</p>}>
        <CrossingMap key={latitude} latitude={latitude} samples={samples} selected={selected} onToggle={toggleTrack} />
      </Suspense>}
    </div>}
    {samples.length > 0 && <>
      <div className="season-crossing-axis" aria-hidden="true">
        <span>{dayLabel.format(start)}</span><span>UTC date</span><span>{dayLabel.format(start + duration)}</span>
      </div>
      <ol className="season-crossing-list">
        {samples.map(({ track, name, time, longitude, estimated }) => {
          const checked = selected.includes(track);
          return <li key={track}>
            <div className="season-crossing-reading">
              {samples.length > 1 ? <label><input type="checkbox" checked={checked} disabled={selected.length === 2 && !checked}
                onChange={() => toggleTrack(track)} />
                {name}</label> : <strong>{name}</strong>}
              <span><strong>{longitudeLabel(longitude)}</strong> · {estimated ? 'Estimated' : 'GPS fix'}</span>
              <time dateTime={new Date(time).toISOString()}>{calendarReplayLabel(time)}</time>
            </div>
            <div className="crossing-track" aria-hidden="true"><i style={{ left: `${duration ? 100 * (time - start) / duration : 50}%` }} /></div>
          </li>;
        })}
      </ol>
    </>}
  </>;
}

export function SeasonCrossings({ cohorts, defaultSeason, direction, customLatitudes, onCompare, summaryRef, initialRanking, rankingUrl }: RankingLink & {
  cohorts: Cohort[]; defaultSeason: string; direction: CrossingDirection; customLatitudes?: CrossingReference; onCompare: CompareSeasonCrossings;
  summaryRef: Ref<HTMLElement>;
}) {
  const seasonId = useId();
  const viewId = useId();
  const [open, setOpen] = useState(Boolean(initialRanking));
  const [season, setSeason] = useState(initialRanking?.season ?? defaultSeason);
  const [referenceLatitude, setReferenceLatitude] = useState(38);
  const [showFinish, setShowFinish] = useState(false);
  const [view, setView] = useState<SeasonView>(initialRanking?.metric ?? 'crossings');
  const hasLegs = !customLatitudes || customLatitudes.to !== undefined;
  const activeView = hasLegs ? view : 'crossings';
  const latitude = (showFinish ? customLatitudes?.to : undefined) ?? customLatitudes?.from ?? referenceLatitude;
  const seasons = [...new Map(cohorts.map(group => [group.season.id, group.season])).values()];

  return <details className="season-pairs season-crossings" open={open} onToggle={event => {
    if (event.target === event.currentTarget) setOpen(event.currentTarget.open);
  }}>
    <summary id="season-crossings" ref={summaryRef}>Crossings by season</summary>
    {open && <div className="season-pairs-body">
      <div className="season-crossing-filters">
        <div className="compare-field">
          <label htmlFor={seasonId}>Crossing season</label>
          <select id={seasonId} value={season} onChange={event => setSeason(event.target.value)}>
            {seasons.map(period => <option key={period.id} value={period.id}>{period.species.name} · {period.label}</option>)}
          </select>
        </div>
        {hasLegs && <div className="compare-field">
          <label htmlFor={viewId}>Season view</label>
          <select id={viewId} value={view} onChange={event => setView(event.target.value as SeasonView)}>
            <option value="crossings">Crossing times</option>
            <option value="distance">Sampled distance</option>
            <option value="coverage">GPS coverage</option>
          </select>
        </div>}
      </div>
      <SeasonCrossingResults key={`${season}:${direction}:${customLatitudes?.from ?? 'references'}:${customLatitudes?.to ?? ''}:${activeView === 'crossings'}`}
        season={season} seasons={seasons} direction={direction} latitude={latitude} customLatitudes={customLatitudes} view={activeView}
        initialRanking={initialRanking} rankingUrl={rankingUrl}
        onLatitude={customLatitudes ? value => setShowFinish(value === customLatitudes.to) : setReferenceLatitude} onCompare={onCompare} />
    </div>}
  </details>;
}
