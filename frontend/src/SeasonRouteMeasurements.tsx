import type { CSSProperties } from 'react';
import type { MigrationSeason, SeasonLegRoute } from './archive';
import { calendarReplayLabel } from './comparisonLinks';
import { coverageLabel, elapsedLabel, longitudeLabel, sampledDistanceLabel, seasonLegDifferenceLabels,
  type seasonLegReading } from './crossingSamples';

type RouteReading = NonNullable<ReturnType<typeof seasonLegReading>>;
type SeasonComparisonRoute = SeasonLegRoute & { season: MigrationSeason; reading: RouteReading; colour: string; dashed: boolean };
export type SeasonComparisonRoutes = readonly [SeasonComparisonRoute, SeasonComparisonRoute];

export const routeMeasurements: {
  id: keyof ReturnType<typeof seasonLegDifferenceLabels>; label: string; display: (reading: RouteReading) => string;
}[] = [
  { id: 'coverage', label: 'GPS coverage', display: reading => coverageLabel(reading.coverage) },
  { id: 'distance', label: 'Sampled distance', display: reading => sampledDistanceLabel(reading.leg) },
  { id: 'elapsed', label: 'Elapsed time', display: reading => elapsedLabel(reading.elapsed) },
  { id: 'gaps', label: 'GPS gaps', display: reading => String(reading.leg.gapCount) },
];

export function SeasonRouteMeasurements({ routes, showCrossings = false }: { routes: SeasonComparisonRoutes; showCrossings?: boolean }) {
  const differences = seasonLegDifferenceLabels(routes[0].reading, routes[1].reading);
  return <table className="season-comparison-route-table" aria-label="Selected route measurements">
    <caption>Change is the second route minus the first.</caption>
    <thead><tr>
      <th scope="col">Metric</th>
      {routes.map(({ track, name, season, colour, dashed }) => <th scope="col" key={track}>
        <span className="season-comparison-map-swatch" aria-hidden="true">
          <i className={dashed ? 'map-trail later' : 'map-trail'} style={{ '--trail-colour': colour } as CSSProperties} />
        </span>
        {name}<small>{season.label}</small>
        {showCrossings && <small>{season.species.name}</small>}
      </th>)}
      <th scope="col">Change</th>
    </tr></thead>
    <tbody>
      {showCrossings && (['start', 'finish'] as const).map(kind => <tr key={kind}>
        <th scope="row">{kind === 'start' ? 'Start crossing' : 'Finish crossing'}</th>
        {routes.map(({ track, reading }) => {
          const { time, longitude, estimated } = reading[kind];
          return <td key={track}>
            <time dateTime={new Date(time).toISOString()}>{calendarReplayLabel(time)}</time>
            <small>{longitudeLabel(longitude)} · {estimated ? 'Estimated' : 'GPS fix'}</small>
          </td>;
        })}
        <td>—</td>
      </tr>)}
      {routeMeasurements.map(({ id, label, display }) => <tr key={id}>
        <th scope="row">{label}</th>
        {routes.map(({ track, reading }) => <td key={track}>{display(reading)}</td>)}
        <td>{differences[id]}</td>
      </tr>)}
    </tbody>
  </table>;
}
