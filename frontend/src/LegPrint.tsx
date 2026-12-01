import { Printer, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadArchive } from './archive';
import { calendarReplayLabel, type ReplaySide } from './comparisonLinks';
import { coverageLabel, elapsedLabel, latitudeLabel, legRouteWindows, longitudeLabel, type CrossingReplay } from './crossingSamples';
import { renderLegPrintMaps, PRINT_ROUTE_COLOURS, type PrintBasemap } from './legPrintMap';
import { clipRouteToLeg } from './routeProgress';
import type { JourneyChoice } from './SideBySideReplays';
import './legPrint.css';

export type LegPrintTracks = readonly [JourneyChoice, JourneyChoice];
type PrintSelection = { crossing: CrossingReplay; tracks: LegPrintTracks };
type PrintMaps = [string, string];
const SIDES = ['left', 'right'] as const;
const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });

async function prepareMaps({ crossing, tracks: [left, right] }: PrintSelection, signal: AbortSignal): Promise<PrintMaps> {
  const bounds = legRouteWindows(crossing);
  if (!bounds) throw new Error('The leg endpoints are unavailable.');
  const [leftArchive, rightArchive, basemap] = await Promise.all([
    loadArchive(left.cohort.id, signal, left.bird.id),
    loadArchive(right.cohort.id, signal, right.bird.id),
    fetch('/world.geojson', { signal }).then(response => {
      if (!response.ok) throw new Error('The map boundaries are unavailable.');
      return response.json() as Promise<PrintBasemap>;
    }),
  ]);
  signal.throwIfAborted();
  const maps = renderLegPrintMaps([
    { bounds: bounds.left, segments: clipRouteToLeg(leftArchive.tracks[0].segments, bounds.left) },
    { bounds: bounds.right, segments: clipRouteToLeg(rightArchive.tracks[0].segments, bounds.right) },
  ], basemap);
  await Promise.all(maps.map(source => {
    const image = new Image();
    image.src = source;
    return image.decode();
  }));
  return maps;
}

function CrossingReading({ mark, side }: { mark: CrossingReplay['from']; side: ReplaySide }) {
  const time = mark.times[side];
  const longitude = mark.longitudes?.[side];
  const estimated = mark.estimated?.[side];
  return <>
    <time dateTime={new Date(time).toISOString()}>{calendarReplayLabel(time)}</time>
    {longitude !== undefined && <small>{longitudeLabel(longitude)}
      {estimated !== undefined && (estimated ? ' · Estimated' : ' · GPS fix')}</small>}
  </>;
}

function PrintTrack({ choice, crossing, side, source, colour }: {
  choice: JourneyChoice; crossing: CrossingReplay; side: ReplaySide; source: string; colour: string;
}) {
  const { from, to, measurements } = crossing;
  if (!to) return null;
  const leg = measurements?.[side];
  const elapsed = to.times[side] - from.times[side];
  return <article className="leg-print-track">
    <header style={{ borderTopColor: colour }}>
      <h3>{choice.bird.name}</h3>
      <p>{choice.cohort.season.species.name} · {choice.cohort.season.label}</p>
      <p>{choice.cohort.label}</p>
    </header>
    <img src={source} width={1380} height={870} alt={`North-up map of ${choice.name}’s sampled route`} />
    <dl className="leg-print-readings">
      <div><dt>Start crossing</dt><dd><CrossingReading mark={from} side={side} /></dd></div>
      <div><dt>Finish crossing</dt><dd><CrossingReading mark={to} side={side} /></dd></div>
      <div><dt>Elapsed time</dt><dd>{elapsedLabel(elapsed)}</dd></div>
      <div><dt>Sampled distance</dt><dd>{leg?.observedMillis ? `${kilometres.format(leg.km)} km` : 'Unavailable'}</dd></div>
      <div><dt>GPS coverage</dt><dd>{leg ? coverageLabel(leg.observedMillis / elapsed) : 'Unavailable'}</dd></div>
      <div><dt>GPS gaps</dt><dd>{leg?.gaps?.length ?? 'Unavailable'}</dd></div>
    </dl>
  </article>;
}

function LegPrintPreview({ selection, close }: { selection: PrintSelection; close: () => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [maps, setMaps] = useState<PrintMaps | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const { crossing, tracks } = selection;
  const { from, to } = crossing;
  const ready = maps && maps !== 'failed';

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    prepareMaps(selection, controller.signal).then(result => {
      if (!controller.signal.aborted) setMaps(result);
    }, () => {
      if (!controller.signal.aborted) {
        controller.abort();
        setMaps('failed');
      }
    });
    return () => controller.abort();
  }, [attempt, selection]);

  if (!to) return null;
  const heading = `${latitudeLabel(from.latitude)} to ${latitudeLabel(to.latitude)}`;
  return <dialog ref={dialog} className="atlas-dialog leg-print-dialog" aria-labelledby={titleId}
    data-ready={ready || undefined} onClose={close}>
    <header className="leg-print-header">
      <div>
        <p>Bird Airspace · Leg comparison</p>
        <h2 id={titleId}>{heading}</h2>
      </div>
      <div className="leg-print-controls">
        <button type="button" className="atlas-action" disabled={!ready} onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Print or save PDF
        </button>
        <button type="button" className="dialog-close" aria-label="Close print preview" autoFocus
          onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
      </div>
    </header>
    {ready ? <>
      <div className="leg-print-tracks">
        {SIDES.map((side, index) => <PrintTrack key={side} choice={tracks[index]} crossing={crossing}
          side={side} source={maps[index]} colour={PRINT_ROUTE_COLOURS[index]} />)}
      </div>
      <footer className="leg-print-footer">
        <p className="leg-print-key">
          <span><i aria-hidden="true" /> Start crossing</span>
          <span><i aria-hidden="true" /> Finish crossing</span>
          <span>Approximate common scale</span>
        </p>
        <p>The maps use Java’s start and finish coordinates. The lines break at GPS gaps longer than six hours.
          Sampled distance skips these gaps, and GPS coverage is the observed share of elapsed time.</p>
        <p>GPS tracks from the Bird Airspace archive. Boundaries from Natural Earth.</p>
      </footer>
    </> : maps === 'failed' ? <div className="leg-print-status">
      <p role="status">The route maps couldn’t load.</p>
      <button type="button" className="atlas-action" onClick={() => {
        setMaps(undefined);
        setAttempt(count => count + 1);
      }}>Retry maps</button>
    </div> : <p className="leg-print-status" role="status">Preparing route maps…</p>}
  </dialog>;
}

export function LegPrintButton({ crossing, tracks }: PrintSelection) {
  const [selection, setSelection] = useState<PrintSelection>();
  if (!crossing.to) return null;
  const label = `${latitudeLabel(crossing.from.latitude)} to ${latitudeLabel(crossing.to.latitude)}`;
  return <>
    <button type="button" className="atlas-action" aria-haspopup="dialog" aria-label={`Print leg comparison for ${label}`}
      onClick={() => setSelection({ crossing, tracks })}>
      <Printer size={14} aria-hidden="true" /> Print leg comparison
    </button>
    {selection && createPortal(<LegPrintPreview selection={selection} close={() => setSelection(undefined)} />, document.body)}
  </>;
}
