import { Bird, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { BirdTrack, Position, Species } from './archive';

const fixTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC',
});
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-GB');
const statusLabels: Record<Position['phase'], string> = {
  waiting: 'Before first fix', recorded: 'GPS fix', estimated: 'Estimated position', gap: 'GPS gap', ended: 'Record ended',
};
const photos: Partial<Record<string, { src: string; width: number; height: number; alt: string }>> = {
  'white-stork': { src: '/white-stork.jpg', width: 960, height: 640, alt: 'White stork in flight with a GPS transmitter on its back' },
  osprey: { src: '/osprey.jpg', width: 960, height: 647, alt: 'Osprey in flight carrying a fish' },
  'common-crane': { src: '/common-crane.jpg', width: 960, height: 663, alt: 'Common crane in flight with outstretched wings' },
};

function Coordinates({ point }: { point: [number, number] }) {
  const [longitude, latitude] = point;
  return <>{Math.abs(latitude).toFixed(3)}° {latitude >= 0 ? 'N' : 'S'}, {Math.abs(longitude).toFixed(3)}° {longitude >= 0 ? 'E' : 'W'}</>;
}

function FixDetails({ position }: { position: Position }) {
  return <>
    <div><dt>Last GPS fix</dt><dd>{position.phase === 'waiting' ? '—' : <>{fixTime.format(position.lastFix.time)} UTC</>}</dd></div>
    <div><dt>Coordinates</dt><dd>{position.phase === 'waiting' ? '—' : <Coordinates point={position.coordinates} />}</dd></div>
  </>;
}

type Props = { species: Species; tracks: BirdTrack[]; selected: BirdTrack; position: Position; onSelect: (id: string) => void };

function BirdChoices({ species, tracks, selected, position, onSelect }: Props) {
  return <div className="birds-content">
    <h2>Tracked {species.plural} <span>{tracks.length}</span></h2>
    <ul className="bird-list" aria-label="Select a bird">
      {tracks.map(track => (
        <li key={track.id}>
          <button type="button" aria-pressed={track.id === selected.id} onClick={() => onSelect(track.id)}
            style={{ '--bird-colour': track.colour } as CSSProperties}>
            <i className="bird-swatch" aria-hidden="true" /><span>{track.name}</span>
            {track.id === selected.id && <span className="selected-label">Selected</span>}
          </button>
        </li>
      ))}
    </ul>
    <div className="bird-details">
      <div className="bird-detail-top"><h3>{selected.name}</h3><span>{statusLabels[position.phase]}</span></div>
      <dl>
        <FixDetails position={position} />
        <div><dt>Archived fixes</dt><dd>{number.format(selected.observations)}</dd></div>
      </dl>
    </div>
  </div>;
}

export function DesktopBirdInspector(props: Props) {
  const photo = photos[props.species.id];
  return <aside className="birds-panel" aria-label={`Tracked ${props.species.plural}`}>
    {photo && <figure className="species-photo">
      <img {...photo} />
      <figcaption><strong>{props.species.name}</strong> <i>{props.species.scientificName}</i></figcaption>
    </figure>}
    <BirdChoices {...props} />
  </aside>;
}

export function MobileBirdInspector(props: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 721px)');
    const closeOnDesktop = () => { if (desktop.matches) drawer.current?.close(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return <div className="mobile-inspector">
    <button className="atlas-action" type="button" onClick={() => { setOpen(true); drawer.current?.showModal(); }} aria-haspopup="dialog">
      <Bird size={17} /> Birds <span className="mobile-selected">{props.selected.name}</span>
    </button>
    <dialog ref={drawer} className="atlas-dialog birds-drawer" aria-label={`Tracked ${props.species.plural}`} onClose={() => setOpen(false)}>
      <button className="dialog-close" type="button" aria-label="Close bird inspector" onClick={() => drawer.current?.close()}><X size={20} /></button>
      {open && <BirdChoices {...props} />}
    </dialog>
  </div>;
}

export function MapSummary({ tracks }: { tracks: { bird: BirdTrack; position: Position }[] }) {
  return <section className="map-message" aria-label="Track summary without a map">
    <p role="status">The interactive map is unavailable on this device.</p>
    <div className="map-summary-tracks">
      {tracks.map(({ bird, position }) => <div key={bird.id}>
        <h2>{bird.name}’s track</h2>
        <p>{day.format(bird.start)} – {day.format(bird.end)} · {number.format(bird.observations)} archived fixes</p>
        <dl>
          <div><dt>Position status</dt><dd>{statusLabels[position.phase]}</dd></div>
          <FixDetails position={position} />
        </dl>
      </div>)}
    </div>
  </section>;
}
