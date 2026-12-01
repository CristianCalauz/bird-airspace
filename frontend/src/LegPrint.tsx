import { Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { loadArchive } from './archive';
import { calendarReplayLabel, type ReplaySide } from './comparisonLinks';
import { coverageLabel, elapsedLabel, latitudeLabel, legRouteWindows, longitudeLabel, type CrossingReplay } from './crossingSamples';
import { loadPrintBasemap, renderLegPrintMaps, PRINT_ROUTE_COLOURS } from './legPrintMap';
import { LegPrintPreview } from './LegPrintPreview';
import { clipRouteToLeg } from './routeProgress';
import type { JourneyChoice } from './SideBySideReplays';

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
    loadPrintBasemap(signal),
  ]);
  signal.throwIfAborted();
  return renderLegPrintMaps([
    { bounds: bounds.left, segments: clipRouteToLeg(leftArchive.tracks[0].segments, bounds.left) },
    { bounds: bounds.right, segments: clipRouteToLeg(rightArchive.tracks[0].segments, bounds.right) },
  ], basemap);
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

function ReplayLegPrintPreview({ selection, close }: { selection: PrintSelection; close: () => void }) {
  const prepare = useCallback((signal: AbortSignal) => prepareMaps(selection, signal), [selection]);
  const { crossing, tracks } = selection;
  const { from, to } = crossing;

  if (!to) return null;
  const heading = `${latitudeLabel(from.latitude)} to ${latitudeLabel(to.latitude)}`;
  return <LegPrintPreview label="Bird Airspace · Leg comparison" heading={heading} prepare={prepare} close={close}>
    {maps => <>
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
    </>}
  </LegPrintPreview>;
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
    {selection && <ReplayLegPrintPreview selection={selection} close={() => setSelection(undefined)} />}
  </>;
}
