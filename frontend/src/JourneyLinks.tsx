import { Copy, Link2, X } from 'lucide-react';
import { useRef, useState } from 'react';

export type JourneySelection = { cohort: string; birdId?: string; time?: number };

const FEATURED = [
  {
    title: 'Across the Strait of Gibraltar',
    description: 'See where Linus B was recorded between Spain and Morocco.',
    bird: 'Linus B', cohort: 'first', birdId: 'linus-b', time: Date.parse('2018-09-12T14:00:32.000Z'),
  },
  {
    title: 'Hansi’s southernmost fix',
    description: 'Find the point furthest south in Hansi’s archived journey.',
    bird: 'Hansi', cohort: 'first', birdId: 'hansi', time: Date.parse('2018-09-26T05:00:44.000Z'),
  },
  {
    title: 'A gap in Redrunner’s route',
    description: 'See how the atlas shows more than 34 hours between retained GPS fixes.',
    bird: 'Redrunner', cohort: 'more', birdId: 'redrunner', time: Date.parse('2018-09-07T11:15:12.500Z'),
  },
  {
    title: 'From southern Africa',
    description: 'Open Gili’s first GPS fix in the spring 2016 archive.',
    bird: 'Gili', cohort: 'eastern-2016', birdId: 'gili', time: Date.parse('2016-02-06T06:20:56.000Z'),
  },
];

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UTC_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const momentDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function readJourneyLink(search: string): JourneySelection | null {
  const query = new URLSearchParams(search);
  const cohort = query.get('cohort');
  const bird = query.get('bird');
  const at = query.get('at');
  if (cohort === null && bird === null && at === null) return null;
  const time = at && UTC_DATE.test(at) ? Date.parse(at) : NaN;
  return {
    cohort: cohort && ID.test(cohort) ? cohort : 'first',
    birdId: bird && ID.test(bird) ? bird : undefined,
    time: Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === at?.slice(0, 19) ? time : undefined,
  };
}

export function journeyUrl(selection: JourneySelection): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('cohort', selection.cohort);
  if (selection.birdId) url.searchParams.set('bird', selection.birdId);
  if (selection.time !== undefined) url.searchParams.set('at', new Date(selection.time).toISOString());
  return url;
}

export function FeaturedJourneys({ onOpen }: { onOpen: (selection: JourneySelection) => void }) {
  return (
    <section className="featured-journeys" aria-labelledby="featured-title">
      <h2 id="featured-title">Featured journeys</h2>
      <ul>
        {FEATURED.map(journey => (
          <li key={journey.birdId}>
            <a href={journeyUrl(journey).href} onClick={event => {
              if (event.button !== 0 || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              onOpen(journey);
            }}>
              <span className="featured-meta">{journey.bird} <span aria-hidden="true">·</span> {momentDate.format(journey.time)}</span>
              <h3>{journey.title}</h3>
              <p>{journey.description}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ShareJourney({ selection, disabled }: { selection: JourneySelection; disabled: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [result, setResult] = useState('');

  function open() {
    setUrl(journeyUrl(selection).href);
    setResult('');
    dialog.current?.showModal();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult('Link copied.');
    } catch {
      field.current?.focus();
      field.current?.select();
      setResult('Link selected for copying.');
    }
  }

  return <>
    <button className="atlas-action" type="button" disabled={disabled} onClick={open} aria-haspopup="dialog">
      <Link2 size={17} /> Share journey
    </button>
    <dialog ref={dialog} className="atlas-dialog share-dialog" aria-labelledby="share-title">
      <div className="dialog-heading">
        <h2 id="share-title">Share journey</h2>
        <button className="dialog-close" type="button" aria-label="Close share dialog" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <p>Anyone with this link can open the same bird and replay date.</p>
      <label htmlFor="journey-url">Journey link</label>
      <div className="share-field">
        <input ref={field} id="journey-url" value={url} readOnly onFocus={event => event.currentTarget.select()} />
        <button className="play-button" type="button" onClick={() => void copy()}><Copy size={15} /> Copy link</button>
      </div>
      {result && <p className="share-result" role="status">{result}</p>}
    </dialog>
  </>;
}
