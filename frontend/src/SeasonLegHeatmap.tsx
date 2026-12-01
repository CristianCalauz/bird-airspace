import { Download } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import type { SeasonCrossingTrack } from './archive';
import { coverageLabel, latitudeLabel, sampledDistanceLabel, seasonLegReading } from './crossingSamples';
import { seasonCoverageDownload } from './legSummary';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageBandIndex, seasonLegCoverageCounts } from './seasonLegCoverage';

const alphabet = new Intl.Collator('en-GB', { numeric: true });
const missingBand = { label: 'No measured leg', colour: 'var(--heatmap-missing)' };
const heatmapBands = [...SEASON_LEG_COVERAGE_BANDS, missingBand];

export function SeasonLegHeatmap({ season, tracks, legs, activeLeg, selected, onChoose }: {
  season: string;
  tracks: SeasonCrossingTrack[];
  legs: { from: number; to: number }[];
  activeLeg: number;
  selected: string[];
  onChoose: (index: number, track?: string) => void;
}) {
  const [highlightedBand, setHighlightedBand] = useState<number>();
  const birds = useMemo(() => [...tracks].sort((first, second) => alphabet.compare(first.name, second.name))
    .map(bird => ({ ...bird, readings: legs.map((_, index) => seasonLegReading(bird.crossings, index)) })), [tracks, legs]);
  const download = useMemo(() => seasonCoverageDownload(season, legs, birds), [season, legs, birds]);
  const columns = useMemo(() => legs.map(({ from, to }, index) => {
    const { bands, missing } = seasonLegCoverageCounts(birds.map(bird => bird.readings[index]?.coverage));
    return {
      label: `${latitudeLabel(from)} to ${latitudeLabel(to)}`,
      measured: birds.length - missing,
      counts: [...bands, { ...missingBand, count: missing }],
    };
  }), [birds, legs]);
  const matchingCells = highlightedBand === undefined ? 0
    : columns.reduce((total, column) => total + column.counts[highlightedBand].count, 0);

  return <div className="season-leg-heatmap-body">
    {download && <a className="atlas-action season-heatmap-download" href={download.href} download={download.filename}>
      <Download size={14} aria-hidden="true" /> Download heatmap CSV
    </a>}
    <ul className="season-matrix-key season-heatmap-key" aria-label="Season coverage heatmap legend">
      {heatmapBands.map(({ label, colour }, index) => <li key={label}>
        <button type="button" aria-pressed={index === highlightedBand}
          onClick={() => setHighlightedBand(current => current === index ? undefined : index)}>
          <span className="season-matrix-swatch" style={{ '--band-bg': colour } as CSSProperties} aria-hidden="true" />{label}
        </button>
      </li>)}
    </ul>
    <p className="season-heatmap-match-status" role="status">{highlightedBand !== undefined &&
      `${heatmapBands[highlightedBand].label} · ${matchingCells} matching ${matchingCells === 1 ? 'cell' : 'cells'}`}
    </p>
    <div className="season-matrix-scroll season-coverage-scroll" role="region" aria-label="Scrollable season coverage heatmap" tabIndex={0}>
      <table className="season-matrix season-coverage-matrix" aria-label="GPS coverage by bird and latitude leg">
        <thead>
          <tr>
            <th scope="col">Bird</th>
            {columns.map(({ label, measured, counts }, index) => {
              const breakdown = counts.map(band => `${band.label}, ${band.count}`).join('. ');
              return <th key={label} scope="col" aria-label={label} data-current={index === activeLeg}>
                <button type="button" aria-current={index === activeLeg ? 'true' : undefined} onClick={() => onChoose(index)}>
                  {label}<small>{measured} of {birds.length} measured</small>
                </button>
                <div className="season-coverage-breakdown" role="img" aria-label={`${label}. Birds in each coverage band. ${breakdown}.`} title={breakdown}>
                  <div className="season-coverage-stack" aria-hidden="true">
                    {counts.filter(band => band.count > 0).map(band =>
                      <span key={band.label} style={{ backgroundColor: band.colour, flexGrow: band.count }} />)}
                  </div>
                  <div className="season-coverage-counts" aria-hidden="true">
                    {counts.map((band, position) => <span key={band.label} data-highlighted={position === highlightedBand}
                      style={{ backgroundColor: band.colour }}>{band.count}</span>)}
                  </div>
                </div>
              </th>;
            })}
          </tr>
        </thead>
        <tbody>
          {birds.map(({ track, name, readings }) => <tr key={track}>
            <th scope="row">{name}</th>
            {readings.map((reading, index) => {
              const active = index === activeLeg;
              const interval = columns[index].label;
              const band = seasonLegCoverageBandIndex(reading?.coverage);
              const matches = highlightedBand === undefined ? undefined : band === highlightedBand;
              if (!reading) return <td key={interval} className="season-matrix-gap" data-current={active} data-band-match={matches}>
                <span aria-hidden="true">—</span><span className="season-matrix-gap-label">No measured leg</span>
              </td>;

              const coverage = coverageLabel(reading.coverage);
              const checked = active && selected.includes(track);
              const label = `${name}, ${interval}, ${coverage} GPS coverage, ${sampledDistanceLabel(reading.leg)}`;
              return <td key={interval} data-current={active} data-band-match={matches}>
                <button type="button" className="season-heatmap-cell" aria-pressed={checked}
                  aria-label={label} title={label} disabled={active && !checked && selected.length === 2}
                  style={{ '--band-bg': heatmapBands[band].colour } as CSSProperties}
                  onClick={() => onChoose(index, track)}>{coverage}</button>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>;
}
