import { useEffect, useId, useState } from 'react';
import { loadSeasonCrossings, type Cohort, type CrossingDirection, type SeasonCrossingTrack } from './archive';
import { calendarReplayLabel, type ReplayTimes } from './comparisonLinks';
import { latitudeLabel, longitudeLabel } from './crossingSamples';

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
type CompareCrossings = (latitude: number, times: ReplayTimes, keys: { left: string; right: string }) => void;

function SeasonCrossingResults({ season, direction, latitude, onLatitude, onCompare }: {
  season: string; direction: CrossingDirection; latitude: number; onLatitude: (latitude: number) => void; onCompare: CompareCrossings;
}) {
  const latitudeId = useId();
  const [tracks, setTracks] = useState<SeasonCrossingTrack[] | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonCrossings(season, direction, controller.signal).then(result => {
      if (!controller.signal.aborted) setTracks(result);
    }, () => {
      if (!controller.signal.aborted) setTracks('failed');
    });
    return () => controller.abort();
  }, [attempt, direction, season]);

  if (tracks === undefined) return <p className="comparison-note" role="status">Loading season crossings…</p>;
  if (tracks === 'failed') return <p className="comparison-note" role="status">Season crossings couldn’t load.{' '}
    <button className="atlas-action" type="button" onClick={() => {
      setTracks(undefined);
      setAttempt(current => current + 1);
    }}>Try again</button>
  </p>;

  const samples = tracks.flatMap(({ track, name, crossings }) => {
    const sample = crossings.find(mark => mark.latitude === latitude)?.crossing;
    return sample ? [{ track, name, ...sample }] : [];
  }).sort((first, second) => first.time - second.time);
  const start = samples[0]?.time ?? 0;
  const duration = (samples.at(-1)?.time ?? start) - start;
  const left = samples.find(sample => sample.track === selected[0]);
  const right = samples.find(sample => sample.track === selected[1]);

  return <>
    <div className="season-crossing-controls">
      <div className="compare-field">
        <label htmlFor={latitudeId}>Season crossing latitude</label>
        <select id={latitudeId} value={latitude} onChange={event => {
          onLatitude(Number(event.target.value));
          setSelected([]);
        }}>
          {tracks[0]?.crossings.map(mark => <option value={mark.latitude} key={mark.latitude}>{latitudeLabel(mark.latitude)}</option>)}
        </select>
      </div>
      {samples.length > 1 && <button type="button" className="atlas-action" disabled={!left || !right} onClick={() => {
        if (left && right) onCompare(latitude, { left: left.time, right: right.time }, { left: left.track, right: right.track });
      }}>Replay selected crossings</button>}
    </div>
    <p className="comparison-note" role="status"><strong>{samples.length} of {tracks.length} birds have a sampled {direction} crossing.</strong>
      {samples.length > 1 && ' Select two birds to replay together.'}</p>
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
                onChange={event => setSelected(current => event.target.checked ? [...current, track] : current.filter(key => key !== track))} />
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

export function SeasonCrossings({ cohorts, defaultSeason, direction, onCompare }: {
  cohorts: Cohort[]; defaultSeason: string; direction: CrossingDirection; onCompare: CompareCrossings;
}) {
  const seasonId = useId();
  const [open, setOpen] = useState(false);
  const [season, setSeason] = useState(defaultSeason);
  const [latitude, setLatitude] = useState(38);
  const seasons = [...new Map(cohorts.map(group => [group.season.id, group.season])).values()];

  return <details className="season-pairs season-crossings" open={open} onToggle={event => {
    if (event.target === event.currentTarget) setOpen(event.currentTarget.open);
  }}>
    <summary>Crossings by season</summary>
    {open && <div className="season-pairs-body">
      <div className="compare-field">
        <label htmlFor={seasonId}>Crossing season</label>
        <select id={seasonId} value={season} onChange={event => setSeason(event.target.value)}>
          {seasons.map(period => <option key={period.id} value={period.id}>{period.species.name} · {period.label}</option>)}
        </select>
      </div>
      <SeasonCrossingResults key={`${season}:${direction}`} season={season} direction={direction}
        latitude={latitude} onLatitude={setLatitude} onCompare={onCompare} />
    </div>}
  </details>;
}
