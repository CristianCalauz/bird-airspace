import { ShareLink } from './ShareLink';

export type JourneySelection = { cohort: string; birdId?: string; time?: number; layer?: 'movement' | 'speed' | 'direction' | 'altitude' | 'daylight'; follow?: boolean };
export type ReplayTarget = JourneySelection & { birdId: string; time: number };

export const GIBRALTAR_JOURNEY = {
  title: 'Across the Strait of Gibraltar',
  description: 'See where Linus B was recorded between Spain and Morocco.',
  bird: 'Linus B', cohort: 'first', birdId: 'linus-b', time: Date.parse('2018-09-12T14:00:32.000Z'),
};

const FEATURED = [
  GIBRALTAR_JOURNEY,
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
  {
    title: 'South of the equator',
    description: 'Open Paqe’s southernmost recorded fix in the Kosovo archive.',
    bird: 'Paqe', cohort: 'kosova-2017', birdId: 'paqe', time: Date.parse('2018-01-31T11:00:06.000Z'),
  },
  {
    title: 'An osprey over Morocco',
    description: 'Follow the autumn route of a GPS-tagged osprey heading to West Africa.',
    bird: 'Osprey 52029', cohort: 'osprey-2011', birdId: 'osprey-52029', time: Date.parse('2011-10-07T15:00:00.000Z'),
  },
  {
    title: 'An osprey in Chad',
    description: 'Open Osprey 74991’s last November fix, east of the other four tracks in the 2008 group.',
    bird: 'Osprey 74991', cohort: 'osprey-2008', birdId: 'osprey-74991', time: Date.parse('2008-11-30T15:00:00.000Z'),
  },
  {
    title: 'An osprey on the Atlantic coast',
    description: 'Open Osprey 94757’s late-November fix on the West African coast.',
    bird: 'Osprey 94757', cohort: 'osprey-2009', birdId: 'osprey-94757', time: Date.parse('2009-11-30T15:00:00.000Z'),
    layer: 'altitude' as const,
  },
  {
    title: 'A crane reaches Spain',
    description: 'Open the first retained fix in Spain for a crane tracked from Lithuania.',
    bird: 'Crane 15015', cohort: 'crane-2016', birdId: 'crane-15015', time: Date.parse('2016-11-29T06:30:34.000Z'),
  },
  {
    title: 'A crane crosses Germany northbound',
    description: 'Follow Crane 15015 on the spring journey from Spain to Lithuania.',
    bird: 'Crane 15015', cohort: 'crane-spring-2017', birdId: 'crane-15015', time: Date.parse('2017-03-01T12:00:35.000Z'),
    layer: 'direction' as const,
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
  const layer = query.get('layer');
  return {
    cohort: cohort && ID.test(cohort) ? cohort : 'first',
    birdId: bird && ID.test(bird) ? bird : undefined,
    time: Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === at?.slice(0, 19) ? time : undefined,
    layer: layer === 'movement' || layer === 'speed' || layer === 'direction' || layer === 'altitude' || layer === 'daylight' ? layer : undefined,
    follow: query.get('follow') === '1' || undefined,
  };
}

export function journeyUrl(selection: JourneySelection): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('cohort', selection.cohort);
  if (selection.birdId) url.searchParams.set('bird', selection.birdId);
  if (selection.time !== undefined) url.searchParams.set('at', new Date(selection.time).toISOString());
  if (selection.layer) url.searchParams.set('layer', selection.layer);
  if (selection.follow) url.searchParams.set('follow', '1');
  return url;
}

export function FeaturedJourneys({ onOpen }: { onOpen: (selection: JourneySelection) => void }) {
  return (
    <section className="featured-journeys" aria-labelledby="featured-title">
      <h2 id="featured-title">Featured journeys</h2>
      <ul>
        {FEATURED.map(journey => (
          <li key={`${journey.cohort}/${journey.birdId}`}>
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
  const options = [selection.layer === 'movement' && 'daily movement highlighted',
    selection.layer === 'speed' && 'ground speed shown', selection.layer === 'direction' && 'route direction shown',
    selection.layer === 'altitude' && 'GPS altitude fixes shown',
    selection.layer === 'daylight' && 'night shading',
    selection.follow && 'the camera following the bird']
    .filter(Boolean);
  return <ShareLink title="Share journey" label="Journey link"
    description={`Open the same bird and replay date${options.length ? ` with ${options.join(' and ')}` : ''}.`}
    getUrl={() => journeyUrl(selection)} disabled={disabled} />;
}
