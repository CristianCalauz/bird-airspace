import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { loadArchive, positionAt, type Archive, type Bird, type Cohort } from './archive';
import { MapSummary } from './BirdInspector';
import { MigrationMap, type MapProjection } from './MigrationMap';
import { keyboardSeek, useReplay } from './replay';

export type JourneyChoice = { cohort: Cohort; bird: Bird; key: string };

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function BirdReplay({ archive, cohort }: { archive: Archive; cohort: string }) {
  const [bird] = archive.tracks;
  const [projection, setProjection] = useState<MapProjection>('mercator');
  const { start, end } = archive;
  const { frame, time, playing, status, command, retry } = useReplay(cohort, start, end, start, bird.id);
  const position = (frame?.time === time ? frame.positions[bird.id] : undefined) ?? positionAt(bird, time, archive.maxGapMillis);
  const disabled = !frame || status === 'offline';
  const progress = (time - start) / Math.max(end - start, 1) * 100;

  return (
    <>
      <MigrationMap archive={archive} positions={{ [bird.id]: position }} selected={bird.id}
        projection={projection} onProjectionChange={setProjection}
        label={`${projection === 'globe' ? 'Globe' : 'Map'} of ${bird.name}’s migration route`}
        fallback={<MapSummary bird={bird} position={position} />} />
      <div className="paired-replay-controls">
        <div className="paired-replay-transport">
          <div className="transport">
            <button className="play-button" type="button" disabled={disabled || start === end}
              aria-label={`${playing ? 'Pause' : 'Play'} ${bird.name}`}
              onClick={() => command({ action: playing ? 'pause' : 'play' })}>
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button className="restart-button icon-button" type="button" disabled={disabled}
              aria-label={`Restart ${bird.name}`} title={`Restart ${bird.name}`}
              onClick={() => command({ action: 'seek', time: start })}><RotateCcw size={16} /></button>
          </div>
          <time dateTime={new Date(time).toISOString()}>{date.format(time)}</time>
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
          {status === 'offline' ? <>Replay connection lost. <button type="button" onClick={retry}>Reconnect</button></> :
            status === 'reconnecting' ? 'Reconnecting to the replay…' : 'Connecting to the replay…'}
        </div>}
      </div>
    </>
  );
}

function ReplayPane({ choice, colour }: { choice: JourneyChoice; colour: string }) {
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

  return (
    <article className="paired-replay" aria-label={`${bird.name} replay`}>
      <header><h3>{bird.name}</h3><span>{cohort.season.label}</span></header>
      {loaded === 'failed' ? <p className="comparison-status" role="status">The track couldn’t load.
        <button type="button" onClick={() => { setLoaded(undefined); setAttempt(value => value + 1); }}>Try again</button>
      </p> : loaded ? <BirdReplay archive={loaded} cohort={cohort.id} />
        : <p className="comparison-status" role="status">Loading {bird.name}’s track…</p>}
    </article>
  );
}

export function SideBySideReplays({ left, right }: { left: JourneyChoice; right: JourneyChoice }) {
  const [open, setOpen] = useState(false);

  return (
    <details className="paired-replays" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Side-by-side replay</summary>
      {open && <>
        <p>Each map has its own Java replay clock and starts paused at the bird’s first GPS fix.</p>
        <div className="paired-replay-grid">
          <ReplayPane key={left.key} choice={left} colour="#86e7b2" />
          <ReplayPane key={right.key} choice={right} colour="#ffc28a" />
        </div>
      </>}
    </details>
  );
}
