import type { MouseEvent } from 'react';
import type { Cohort } from './archive';
import { birdPhotos } from './birdPhotos';
import { comparisonUrl, readComparisonLink, type Alignment, type ComparisonSelection } from './comparisonLinks';
import { GIBRALTAR_JOURNEY, journeyUrl, type JourneySelection } from './JourneyLinks';

type TourComparison = ComparisonSelection & { alignment: Alignment };

export const JAVA_REPLAY_DEMO = {
  left: 'first/linus-b', right: 'crane-2016/crane-15015', metric: 'distance', alignment: 'elapsed', view: 'streams',
} satisfies TourComparison;

const STORK_OSPREY_DEMO = {
  left: 'eastern-2016/gili', right: 'osprey-2011/osprey-68562', metric: 'separation', alignment: 'elapsed',
  view: 'paired', layout: 'shared', sample: 'first-available', coverage: 'day', day: 20, offsetMillis: 43_200_000,
} satisfies TourComparison;

function plainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

export function reopenComparison(event: MouseEvent<HTMLAnchorElement>) {
  if (plainClick(event) && event.currentTarget.href === window.location.href) {
    event.preventDefault();
    window.location.reload();
  }
}

export function atlasTourCards(cohorts: Cohort[]) {
  const gibraltar = cohorts.find(cohort => cohort.id === GIBRALTAR_JOURNEY.cohort)
    ?.birds.some(bird => bird.id === GIBRALTAR_JOURNEY.birdId
      && bird.start <= GIBRALTAR_JOURNEY.time && bird.end >= GIBRALTAR_JOURNEY.time);
  const compare = comparisonUrl(STORK_OSPREY_DEMO);
  const streams = comparisonUrl(JAVA_REPLAY_DEMO);
  const sharedSample = readComparisonLink(compare.search, cohorts);
  return [
    {
      title: 'Follow a stork across Gibraltar',
      description: 'Open Linus B’s recorded crossing between Spain and Morocco.',
      photo: birdPhotos['white-stork'],
      url: journeyUrl(GIBRALTAR_JOURNEY),
      available: gibraltar,
      journey: GIBRALTAR_JOURNEY,
    },
    {
      title: 'Compare a stork and an osprey',
      description: 'See Gili and Osprey 68562 on one map at the noon sample of elapsed day 20.',
      photo: birdPhotos.osprey,
      url: compare,
      available: sharedSample?.day === STORK_OSPREY_DEMO.day && sharedSample.offsetMillis === STORK_OSPREY_DEMO.offsetMillis,
    },
    {
      title: 'Watch two Java streams',
      description: 'Play Linus B and watch its frame count rise while Crane 15015 stays paused.',
      photo: birdPhotos['common-crane'],
      url: streams,
      available: readComparisonLink(streams.search, cohorts),
    },
  ].filter(card => card.available);
}

export function AtlasTour({ cards, onJourney }: {
  cards: ReturnType<typeof atlasTourCards>; onJourney: (selection: JourneySelection) => void;
}) {
  if (cards.length === 0) return null;
  return <section className="atlas-tour" aria-labelledby="atlas-tour">
    <h2 id="atlas-tour" tabIndex={-1}>Atlas tour</h2>
    <ul>
      {cards.map(({ title, description, photo, url, journey }) => <li key={title}>
        <a href={url.href} onClick={journey ? event => {
          if (!plainClick(event)) return;
          event.preventDefault();
          onJourney(journey);
        } : reopenComparison}>
          <img {...photo} alt="" loading="lazy" decoding="async" />
          <div className="atlas-tour-copy"><h3>{title}</h3><p>{description}</p></div>
        </a>
      </li>)}
    </ul>
  </section>;
}
