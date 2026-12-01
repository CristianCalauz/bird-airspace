import { MapPin } from 'lucide-react';
import type { LatitudeCrossing } from './archive';
import { calendarReplayLabel, type ReplayTimes } from './comparisonLinks';

const numbers = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

function longitudeLabel(longitude: number) {
  return longitude === 0 ? '0°' : `${numbers.format(Math.abs(longitude))}° ${longitude < 0 ? 'W' : 'E'}`;
}

export function LatitudeCrossings({ profiles, names, colours, onReplay }: {
  profiles: [LatitudeCrossing[], LatitudeCrossing[]];
  names: [string, string];
  colours: readonly [string, string];
  onReplay: (times: ReplayTimes) => void;
}) {
  const longitudes = profiles.flatMap(profile => profile.flatMap(mark => mark.crossing ? [mark.crossing.longitude] : []));
  const plotted = longitudes.length > 0;
  const west = plotted ? Math.floor(Math.min(...longitudes) / 5) * 5 : 0;
  const east = plotted ? Math.max(west + 5, Math.ceil(Math.max(...longitudes) / 5) * 5) : 5;

  return <section className="latitude-crossings" aria-label="Latitude crossings">
    <p className="comparison-note">Java finds the first crossing in the chosen direction between fixes up to six hours apart.</p>
    {plotted && <div className="crossing-axis" aria-hidden="true">
      <span>{longitudeLabel(west)}</span><span>Longitude</span><span>{longitudeLabel(east)}</span>
    </div>}
    <ol className="crossing-list">
      {profiles[0].map(({ latitude, crossing: left }, index) => {
        const right = profiles[1][index]?.crossing;
        const label = `${numbers.format(latitude)}° N`;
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
  </section>;
}
