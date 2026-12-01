import { MapPin, Play } from 'lucide-react';
import type { LatitudeCrossing } from './archive';
import { calendarReplayLabel, type ReplayTimes } from './comparisonLinks';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

function longitudeLabel(longitude: number) {
  return longitude === 0 ? '0°' : `${numbers.format(Math.abs(longitude))}° ${longitude < 0 ? 'W' : 'E'}`;
}

function latitudeLabel(latitude: number) {
  return `${numbers.format(latitude)}° N`;
}

function elapsedLabel(millis: number) {
  const minutes = Math.round(millis / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [days && `${days} d`, hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`]
    .filter(Boolean).join(' ') || '<1 min';
}

export function LatitudeCrossings({ profiles, names, colours, onReplay }: {
  profiles: [LatitudeCrossing[], LatitudeCrossing[]];
  names: [string, string];
  colours: readonly [string, string];
  onReplay: (times: ReplayTimes, until?: ReplayTimes) => void;
}) {
  const longitudes = profiles.flatMap(profile => profile.flatMap(mark => mark.crossing ? [mark.crossing.longitude] : []));
  const plotted = longitudes.length > 0;
  const west = plotted ? Math.floor(Math.min(...longitudes) / 5) * 5 : 0;
  const east = plotted ? Math.max(west + 5, Math.ceil(Math.max(...longitudes) / 5) * 5) : 5;
  const [first, second] = profiles;
  const legs = first.slice(0, -1).flatMap(({ latitude, crossing: leftFrom }, index) => {
    const rightFrom = second[index]?.crossing;
    const leftTo = first[index + 1].crossing;
    const rightTo = second[index + 1]?.crossing;
    if (!leftFrom || !rightFrom || !leftTo || !rightTo || leftTo.time <= leftFrom.time || rightTo.time <= rightFrom.time) return [];
    return [{ from: latitudeLabel(latitude), to: latitudeLabel(first[index + 1].latitude),
      times: { left: leftFrom.time, right: rightFrom.time }, until: { left: leftTo.time, right: rightTo.time },
      elapsed: [leftTo.time - leftFrom.time, rightTo.time - rightFrom.time] }];
  });
  const longest = Math.max(1, ...legs.flatMap(leg => leg.elapsed));

  return <section className="latitude-crossings" aria-label="Latitude crossings">
    <p className="comparison-note">Java finds the first crossing in the chosen direction between fixes up to six hours apart.</p>
    {plotted && <div className="crossing-axis" aria-hidden="true">
      <span>{longitudeLabel(west)}</span><span>Longitude</span><span>{longitudeLabel(east)}</span>
    </div>}
    <ol className="crossing-list">
      {profiles[0].map(({ latitude, crossing: left }, index) => {
        const right = profiles[1][index]?.crossing;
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
          {left && right && <button type="button" className="atlas-action" aria-label={`Replay both at ${label}`}
            onClick={() => onReplay({ left: left.time, right: right.time })}>
            <MapPin size={14} aria-hidden="true" /> Replay both
          </button>}
        </li>;
      })}
    </ol>
    {legs.length > 0 && <section className="crossing-legs" aria-label="Time between crossings">
      <h3>Time between crossings</h3>
      <ul>
        {legs.map(({ from, to, times, until, elapsed }) => <li key={from}>
          <h4>{from} to {to}</h4>
          <dl className="crossing-readings crossing-leg-readings">
            {elapsed.map((millis, side) => <div key={side}>
              <dt><i aria-hidden="true" style={{ background: colours[side] }} />{names[side]}</dt>
              <dd><strong>{elapsedLabel(millis)}</strong>
                <span className="crossing-leg-bar" aria-hidden="true"><i style={{ width: `${100 * millis / longest}%`, background: colours[side] }} /></span>
              </dd>
            </div>)}
          </dl>
          <button type="button" className="atlas-action" aria-label={`Play both legs from ${from} to ${to}`} onClick={() => onReplay(times, until)}>
            <Play size={14} aria-hidden="true" /> Play both legs
          </button>
        </li>)}
      </ul>
    </section>}
  </section>;
}
