import { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CrossingLegMeasurement } from './archive';
import { coverageLabel, sampledDistanceLabel } from './crossingSamples';

type ScatterRow = {
  track: string;
  name: string;
  coverage: number;
  leg: Pick<CrossingLegMeasurement, 'km' | 'observedMillis'>;
};

const TICKS = [0, 0.25, 0.5, 0.75, 1];
const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

function readings({ coverage, leg }: ScatterRow) {
  return `${coverageLabel(coverage)} GPS coverage · ${sampledDistanceLabel(leg)}`;
}

export function SeasonLegScatter({ rows, selected, onToggle, cutoff }: {
  rows: ScatterRow[];
  selected: string[];
  onToggle: (track: string) => void;
  cutoff: number;
}) {
  const heading = useId();
  const plot = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState<string[]>([]);
  const peak = rows.reduce((maximum, row) => Math.max(maximum, row.leg.km), 1);
  const step = 10 ** Math.floor(Math.log10(peak));
  const ceiling = Math.ceil(peak / step) * step;
  const points = rows.filter(row => row.leg.observedMillis > 0)
    .sort((first, second) => first.name.localeCompare(second.name))
    .map(row => ({ ...row, x: row.coverage, y: row.leg.km / ceiling }));
  const nearbyBirds = points.filter(point => nearby.includes(point.track));
  const chosenBirds = selected.flatMap(track => rows.find(row => row.track === track) ?? []);

  function choose(point: typeof points[number], pointer: boolean) {
    if (pointer && plot.current) {
      const { width, height } = plot.current.getBoundingClientRect();
      const neighbours = points.filter(other =>
        Math.hypot((point.x - other.x) * width, (point.y - other.y) * height) <= 22);
      if (neighbours.length > 1) {
        setNearby(neighbours.map(other => other.track));
        return;
      }
    }
    setNearby([]);
    onToggle(point.track);
  }

  return <section className="season-leg-scatter" aria-labelledby={heading}>
    <h4 id={heading}>Sampled distance and GPS coverage</h4>
    {points.length > 0 ? <>
      <div className="season-scatter-chart">
        <span className="season-scatter-distance">Sampled distance (km)</span>
        <div className="season-scatter-y-ticks" aria-hidden="true">
          {TICKS.map(tick => <span key={tick} style={{ bottom: `${100 * tick}%` }}>{kilometres.format(ceiling * tick)}</span>)}
        </div>
        <div ref={plot} className="season-scatter-plot" role="group" aria-label="Birds by sampled distance and GPS coverage">
          {TICKS.map(tick => <div key={tick} className="season-scatter-gridline" aria-hidden="true" style={{ bottom: `${100 * tick}%` }} />)}
          {cutoff > 0 && <div className="season-scatter-cutoff" aria-hidden="true" style={{ left: `${cutoff}%` }} />}
          {points.map(point => {
            const slot = selected.indexOf(point.track);
            const belowCutoff = point.coverage < cutoff / 100;
            const label = `${point.name}, ${readings(point)}${belowCutoff ? ', below map cutoff' : ''}`;
            return <button key={point.track} type="button" className="season-scatter-point"
              style={{ left: `${100 * point.x}%`, bottom: `${100 * point.y}%` }}
              data-slot={slot + 1} data-below-cutoff={belowCutoff} aria-label={label} title={label}
              aria-pressed={slot >= 0} aria-disabled={slot < 0 && selected.length === 2}
              onClick={event => choose(point, event.detail > 0)} />;
          })}
        </div>
        <div className="season-scatter-x-ticks" aria-hidden="true">
          {TICKS.map(tick => <span key={tick} style={{ left: `${100 * tick}%` }}>{100 * tick}%</span>)}
        </div>
        <span className="season-scatter-coverage">GPS coverage</span>
      </div>
      {cutoff > 0 && <p className="comparison-note season-scatter-note">Dashed line marks the {cutoff}% map cutoff.</p>}
      {points.length < rows.length && <p className="comparison-note season-scatter-note">{points.length} of {rows.length} measured legs have sampled distance.</p>}
    </> : <p className="comparison-note season-scatter-note">Sampled distance is unavailable for these legs.</p>}
    {nearbyBirds.length > 1 && <div className="season-scatter-choices" role="group" aria-label="Nearby chart points">
      <div><strong>Nearby chart points</strong>
        <button className="icon-button" type="button" aria-label="Close chart choices" onClick={() => setNearby([])}>
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      {nearbyBirds.map(bird => {
        const checked = selected.includes(bird.track);
        return <button key={bird.track} type="button" className="atlas-action" aria-pressed={checked}
          disabled={!checked && selected.length === 2} onClick={() => onToggle(bird.track)}>
          <strong>{bird.name}</strong><span>{readings(bird)}</span>
        </button>;
      })}
    </div>}
    {chosenBirds.length > 0 && <ul className="season-scatter-selection" aria-label="Selected chart birds">
      {chosenBirds.map((bird, index) => <li key={bird.track} data-slot={index + 1}>
        <strong>{bird.name}</strong><span>{readings(bird)}</span>
      </li>)}
    </ul>}
  </section>;
}
