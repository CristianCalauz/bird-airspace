import { formatSeparation, type Bird, type SeasonPair } from './archive';
import { reopenComparison } from './AtlasTour';
import { calendarReplayLabel, seasonPairUrl } from './comparisonLinks';

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const alphabet = new Intl.Collator('en-GB', { numeric: true });
const BANDS = [
  { id: 'under-1', upperKm: 1, label: 'Under 1 km' },
  { id: 'under-10', upperKm: 10, label: '1 to under 10 km' },
  { id: 'under-100', upperKm: 100, label: '10 to under 100 km' },
  { id: 'from-100', upperKm: Infinity, label: '100 km or more' },
];

function pairKey(first: string, second: string) {
  return first < second ? `${first}:${second}` : `${second}:${first}`;
}

export function SeasonPairMatrix({ tracks, pairs, bird }: {
  tracks: ReadonlyMap<string, Bird>; pairs: SeasonPair[]; bird: string;
}) {
  const ordered = [...tracks].sort(([, first], [, second]) => alphabet.compare(first.name, second.name));
  const rows = bird ? ordered.filter(([key]) => key === bird) : ordered.slice(0, -1);
  const columns = bird ? ordered.filter(([key]) => key !== bird) : ordered.slice(1);
  const byPair = new Map(pairs.map(pair => [pairKey(pair.left, pair.right), pair]));

  return <>
    <ul className="season-matrix-key" aria-label="Distance matrix legend">
      {BANDS.map(band => <li key={band.id}><span className="season-matrix-swatch" data-band={band.id} aria-hidden="true" />{band.label}</li>)}
      <li><span aria-hidden="true">≈</span> Includes an estimated position</li>
      <li><span aria-hidden="true">—</span> No shared GPS sample</li>
    </ul>
    <div className="season-matrix-scroll" role="region" aria-label="Scrollable distance matrix" tabIndex={0}>
      <table className="season-matrix" aria-label="Closest sampled distance by bird pair">
        <thead>
          <tr>
            <th scope="col">Bird</th>
            {columns.map(([key, track]) => <th key={key} scope="col">{track.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([rowKey, row], rowIndex) => <tr key={rowKey}>
            <th scope="row">{row.name}</th>
            {columns.map(([columnKey, column], columnIndex) => {
              if (!bird && columnIndex < rowIndex) return <td key={columnKey} />;
              const pair = byPair.get(pairKey(rowKey, columnKey));
              if (!pair) return <td key={columnKey} className="season-matrix-gap">
                <span aria-hidden="true">—</span><span className="season-matrix-gap-label">No shared GPS sample</span>
              </td>;

              const distance = formatSeparation(pair.km, kilometres);
              const source = pair.estimated ? 'Includes an estimated position' : 'Both positions are GPS fixes';
              const label = `${distance}, ${row.name} and ${column.name}, ${calendarReplayLabel(pair.time)}. ${source}.`;
              const band = BANDS.find(item => pair.km < item.upperKm);
              return <td key={columnKey}>
                <a href={seasonPairUrl(pair).href} onClick={reopenComparison} data-band={band?.id} aria-label={label} title={label}>
                  {pair.estimated && <span aria-hidden="true">≈ </span>}{distance}
                </a>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
    </div>
  </>;
}
