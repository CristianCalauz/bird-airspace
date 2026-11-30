import { useEffect, useId, useState } from 'react';
import { formatSeparation, loadSeasonPairs, type Cohort, type SeasonPairRanking } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, comparisonUrl } from './comparisonLinks';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const INITIAL_ROWS = 6;

function SeasonPairResults({ season, cohorts }: { season: string; cohorts: Cohort[] }) {
  const [ranking, setRanking] = useState<SeasonPairRanking | 'failed'>();
  const [attempt, setAttempt] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadSeasonPairs(season, controller.signal).then(result => {
      if (!controller.signal.aborted) setRanking(result);
    }, () => {
      if (!controller.signal.aborted) setRanking('failed');
    });
    return () => controller.abort();
  }, [attempt, season]);

  if (ranking === undefined) return <p className="comparison-note" role="status">Checking sampled distances…</p>;
  if (ranking === 'failed') {
    return <p className="comparison-note" role="status">The closest pairs couldn’t load.{' '}
      <button className="atlas-action" type="button" onClick={() => {
        setRanking(undefined);
        setAttempt(current => current + 1);
      }}>Try again</button>
    </p>;
  }
  const names = new Map<string, string>(cohorts.filter(group => group.season.id === season).flatMap(group =>
    group.birds.map(bird => [`${group.id}/${bird.id}`, bird.name] as const)));
  const pairs = ranking.pairs.filter(pair => names.has(pair.left) && names.has(pair.right));
  if (pairs.length === 0) return <p className="comparison-note" role="status">No pairs have shared GPS samples in this season.</p>;
  const pairCount = names.size === ranking.birdCount ? ranking.pairCount : names.size * (names.size - 1) / 2;

  return <>
    <p className="comparison-note"><strong>{pairs.length} of {pairCount} pairs have a shared sample.</strong>{' '}
      Each pair uses its shortest distance at a whole hour or GPS coverage boundary.</p>
    <ol className="season-pair-list">
      {(showAll ? pairs : pairs.slice(0, INITIAL_ROWS)).map(pair => {
        const link = comparisonUrl({
          left: pair.left, right: pair.right, metric: 'separation', alignment: 'calendar',
          view: 'paired', layout: 'shared', focus: 'positions', sample: 'closest', coverage: 'day',
          calendarDay: pair.day, calendarTime: pair.time,
        });
        return <li key={pair.left + ':' + pair.right}>
          <a href={link.href} onClick={reopenComparison}>
            <span className="season-pair-name">{names.get(pair.left)} and {names.get(pair.right)}</span>
            <strong className="season-pair-distance">{formatSeparation(pair.km, kilometres)}</strong>
            <span className="season-pair-time">
              <time dateTime={new Date(pair.time).toISOString()}>{calendarReplayLabel(pair.time)}</time>
              <span>{pair.estimated ? 'Includes an estimated position' : 'Both positions are GPS fixes'}</span>
            </span>
          </a>
        </li>;
      })}
    </ol>
    {pairs.length > INITIAL_ROWS && <button className="atlas-action" type="button" aria-expanded={showAll}
      onClick={() => setShowAll(current => !current)}>{showAll ? 'Show fewer pairs' : `Show all ${pairs.length} pairs`}</button>}
  </>;
}

export function SeasonPairComparison({ cohorts, defaultSeason }: { cohorts: Cohort[]; defaultSeason: string }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const field = useId();
  const seasons = [...new Map(cohorts.map(cohort => [cohort.season.id, cohort.season])).values()];
  const season = selected ?? defaultSeason;

  return <details className="season-pairs" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Closest pairs by season</summary>
    {open && <div className="season-pairs-body">
      <div className="compare-field">
        <label htmlFor={field}>Season for closest pairs</label>
        <select id={field} value={season} onChange={event => setSelected(event.target.value)}>
          {seasons.map(option => <option key={option.id} value={option.id}>{option.species.name} · {option.label}</option>)}
        </select>
      </div>
      <SeasonPairResults key={season} season={season} cohorts={cohorts} />
    </div>}
  </details>;
}
