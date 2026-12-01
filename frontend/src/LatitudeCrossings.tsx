import { MapPin, Play } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import type { CrossingLegMeasurement, LatitudeCrossing } from './archive';
import { calendarReplayLabel } from './comparisonLinks';
import { crossingLeg, latitudeLabel, longitudeLabel, pairedCrossing, type CrossingLegMetric, type CrossingReplay } from './crossingSamples';

const LEG_METRICS = { duration: 'Elapsed time', distance: 'Sampled distance', coverage: 'GPS coverage' };
const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const percentages = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 });

function elapsedLabel(millis: number) {
  const minutes = Math.round(millis / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [days && `${days} d`, hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`]
    .filter(Boolean).join(' ') || '<1 min';
}

function coverageLabel(coverage: number) {
  if (coverage > 0 && coverage < 0.001) return '<0.1%';
  if (coverage < 1 && coverage > 0.999) return '>99.9%';
  return percentages.format(coverage);
}

function legReading(metric: CrossingLegMetric, elapsed: number, measurement?: CrossingLegMeasurement) {
  if (metric === 'duration') return { value: elapsed, label: elapsedLabel(elapsed) };
  if (!measurement) return { value: 0, label: 'Unavailable' };
  const coverage = measurement.observedMillis / elapsed;
  if (metric === 'coverage') {
    const sampled = measurement.observedMillis ? elapsedLabel(measurement.observedMillis) : '0 min';
    return { value: coverage, label: coverageLabel(coverage), detail: `${sampled} of ${elapsedLabel(elapsed)}` };
  }
  return { value: measurement.km, label: coverage ? `${kilometres.format(measurement.km)} km` : 'Unavailable',
    detail: `${coverageLabel(coverage)} GPS coverage` };
}

export function LatitudeCrossings({ profiles, names, colours, onReplay, speedControl, metric, onMetricChange }: {
  profiles: [LatitudeCrossing[], LatitudeCrossing[]];
  names: [string, string];
  colours: readonly [string, string];
  onReplay: (crossing: CrossingReplay) => void;
  speedControl?: ReactNode;
  metric: CrossingLegMetric;
  onMetricChange: (metric: CrossingLegMetric) => void;
}) {
  const metricId = useId();
  const legsHeading = useId();
  const longitudes = profiles.flatMap(profile => profile.flatMap(mark => mark.crossing ? [mark.crossing.longitude] : []));
  const plotted = longitudes.length > 0;
  const west = plotted ? Math.floor(Math.min(...longitudes) / 5) * 5 : 0;
  const east = plotted ? Math.max(west + 5, Math.ceil(Math.max(...longitudes) / 5) * 5) : 5;
  const [first, second] = profiles;
  const sampled = first.map((_, index) => pairedCrossing(profiles, index));
  const legs = sampled.slice(0, -1).flatMap((from, index) => {
    const to = sampled[index + 1];
    const leg = from && to && crossingLeg(from, to);
    if (!leg) return [];
    return [{ leg, readings: [
      legReading(metric, leg.to.times.left - leg.from.times.left, first[index + 1]?.legFromPrevious),
      legReading(metric, leg.to.times.right - leg.from.times.right, second[index + 1]?.legFromPrevious),
    ] }];
  });
  const maximum = metric === 'coverage' ? 1 : Math.max(0, ...legs.flatMap(leg => leg.readings.map(reading => reading.value))) || 1;

  return <section className="latitude-crossings" aria-label="Latitude crossings">
    <p className="comparison-note">Java finds the first crossing in the chosen direction between fixes up to six hours apart.</p>
    {plotted && <div className="crossing-axis" aria-hidden="true">
      <span>{longitudeLabel(west)}</span><span>Longitude</span><span>{longitudeLabel(east)}</span>
    </div>}
    <ol className="crossing-list">
      {first.map(({ latitude, crossing: left }, index) => {
        const right = second[index]?.crossing;
        const crossing = sampled[index];
        const label = latitudeLabel(latitude);
        return <li key={latitude}>
          <h3>{label}</h3>
          {plotted && <div className="crossing-track" aria-hidden="true">
            {[left, right].map((sample, side) => sample && <i key={side} data-side={side}
              style={{ left: `${100 * (sample.longitude - west) / (east - west)}%`, background: colours[side] }} />)}
          </div>}
          <dl className="crossing-readings">
            {[left, right].map((sample, side) => <div key={side}>
              <dt><i aria-hidden="true" style={{ background: colours[side] }} />{names[side]}</dt>
              {sample ? <dd>
                <strong>{longitudeLabel(sample.longitude)}</strong> · {sample.estimated ? 'Estimated' : 'GPS fix'}
                <time dateTime={new Date(sample.time).toISOString()}>{calendarReplayLabel(sample.time)}</time>
              </dd> : <dd>No sampled crossing</dd>}
            </div>)}
          </dl>
          {crossing && <button type="button" className="atlas-action" aria-label={`Replay both at ${label}`}
            onClick={() => onReplay({ from: crossing })}>
            <MapPin size={14} aria-hidden="true" /> Replay both
          </button>}
        </li>;
      })}
    </ol>
    {legs.length > 0 && <section className="crossing-legs" aria-labelledby={legsHeading}>
      <div className="crossing-legs-heading">
        <h3 id={legsHeading}>Between crossings</h3>
        <div className="crossing-leg-metric">
          <label htmlFor={metricId}>Leg metric</label>
          <select id={metricId} value={metric} onChange={event => onMetricChange(event.target.value as CrossingLegMetric)}>
            {Object.entries(LEG_METRICS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {speedControl}
      </div>
      {metric === 'distance' && <p className="comparison-note crossing-leg-note">Sampled distance skips gaps longer than six hours.</p>}
      {metric === 'coverage' && <p className="comparison-note crossing-leg-note">GPS coverage is the share of elapsed time between fixes up to six hours apart.</p>}
      <ul>
        {legs.map(({ leg, readings }) => {
          const label = `${latitudeLabel(leg.from.latitude)} to ${latitudeLabel(leg.to.latitude)}`;
          return <li key={leg.from.latitude}>
            <h4>{label}</h4>
            <dl className="crossing-readings crossing-leg-readings">
              {readings.map(({ value, label, detail }, side) => <div key={side}>
                <dt><i aria-hidden="true" style={{ background: colours[side] }} />{names[side]}</dt>
                <dd><strong>{label}</strong>
                  {detail && <span className="crossing-leg-detail">{detail}</span>}
                  <span className="crossing-leg-bar" aria-hidden="true"><i style={{ width: `${100 * value / maximum}%`, background: colours[side] }} /></span>
                </dd>
              </div>)}
            </dl>
            <button type="button" className="atlas-action" aria-label={`Play both legs from ${label}`} onClick={() => onReplay(leg)}>
              <Play size={14} aria-hidden="true" /> Play both legs
            </button>
          </li>;
        })}
      </ul>
    </section>}
  </section>;
}
