import { Download } from 'lucide-react';
import { useMemo, type CSSProperties } from 'react';
import type { SeasonCrossingTrack } from './archive';
import { coverageLabel, latitudeLabel, sampledDistanceLabel, seasonLegReading } from './crossingSamples';
import { seasonCoverageDownload } from './legSummary';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageColour } from './seasonLegCoverage';

const alphabet = new Intl.Collator('en-GB', { numeric: true });

export function SeasonLegHeatmap({ season, tracks, legs, activeLeg, selected, onChoose }: {
  season: string;
  tracks: SeasonCrossingTrack[];
  legs: { from: number; to: number }[];
  activeLeg: number;
  selected: string[];
  onChoose: (index: number, track?: string) => void;
}) {
  const birds = useMemo(() => [...tracks].sort((first, second) => alphabet.compare(first.name, second.name))
    .map(bird => ({ ...bird, readings: legs.map((_, index) => seasonLegReading(bird.crossings, index)) })), [tracks, legs]);
  const download = useMemo(() => seasonCoverageDownload(season, legs, birds), [season, legs, birds]);
  const columns = legs.map(({ from, to }, index) => ({
    label: `${latitudeLabel(from)} to ${latitudeLabel(to)}`,
    measured: birds.filter(bird => bird.readings[index]).length,
  }));

  return <div className="season-leg-heatmap-body">
    {download && <a className="atlas-action season-heatmap-download" href={download.href} download={download.filename}>
      <Download size={14} aria-hidden="true" /> Download heatmap CSV
    </a>}
    <ul className="season-matrix-key" aria-label="Season coverage heatmap legend">
      {SEASON_LEG_COVERAGE_BANDS.map(({ label, colour }) => <li key={label}>
        <span className="season-matrix-swatch" style={{ '--band-bg': colour } as CSSProperties} aria-hidden="true" />{label}
      </li>)}
      <li><span aria-hidden="true">—</span> No measured leg</li>
    </ul>
    <div className="season-matrix-scroll" role="region" aria-label="Scrollable season coverage heatmap" tabIndex={0}>
      <table className="season-matrix season-coverage-matrix" aria-label="GPS coverage by bird and latitude leg">
        <thead>
          <tr>
            <th scope="col">Bird</th>
            {columns.map(({ label, measured }, index) => <th key={label} scope="col" data-current={index === activeLeg}>
              <button type="button" aria-current={index === activeLeg ? 'true' : undefined} onClick={() => onChoose(index)}>
                {label}<small>{measured} of {birds.length} measured</small>
              </button>
            </th>)}
          </tr>
        </thead>
        <tbody>
          {birds.map(({ track, name, readings }) => <tr key={track}>
            <th scope="row">{name}</th>
            {readings.map((reading, index) => {
              const active = index === activeLeg;
              const interval = columns[index].label;
              if (!reading) return <td key={interval} className="season-matrix-gap" data-current={active}>
                <span aria-hidden="true">—</span><span className="season-matrix-gap-label">No measured leg</span>
              </td>;

              const coverage = coverageLabel(reading.coverage);
              const checked = active && selected.includes(track);
              const label = `${name}, ${interval}, ${coverage} GPS coverage, ${sampledDistanceLabel(reading.leg)}`;
              return <td key={interval} data-current={active}>
                <button type="button" className="season-heatmap-cell" aria-pressed={checked}
                  aria-label={label} title={label} disabled={active && !checked && selected.length === 2}
                  style={{ '--band-bg': seasonLegCoverageColour(reading.coverage) } as CSSProperties}
                  onClick={() => onChoose(index, track)}>{coverage}</button>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>;
}
