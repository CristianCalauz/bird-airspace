import { useEffect, useState } from 'react';
import { loadStopoverWind, type StopoverWindSeries } from './archive';
import { formatWind } from './wind';

const dayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function DailyWindChart({ series }: { series: StopoverWindSeries }) {
  const speeds = series.readings.flatMap(reading => reading.speedMs === null ? [] : [reading.speedMs]);
  if (speeds.length === 0) return <p className="stopover-weather-message">Daily wind is unavailable for this stay.</p>;
  const maximum = Math.max(5, Math.ceil(Math.max(...speeds) / 5) * 5);

  return (
    <figure className="stopover-weather-chart">
      <figcaption>
        <strong>Daily means · {series.pressureHpa} hPa</strong>
        <span>Bar scale 0–{maximum} m/s</span>
      </figcaption>
      <div className="stopover-weather-scroll" role="region" aria-label="Daily wind chart" tabIndex={0}>
        <ol>
          {series.readings.map(reading => <li key={reading.day}>
            <time dateTime={reading.day}>{dayLabel.format(new Date(reading.day))}</time>
            {reading.speedMs === null ? <span className="stopover-weather-missing">No grid data</span> : <>
              <span className="stopover-weather-track" aria-hidden="true">
                <i style={{ width: `${100 * reading.speedMs / maximum}%` }} />
              </span>
              <span>{formatWind(reading.speedMs, reading.towardDegrees)}</span>
            </>}
          </li>)}
        </ol>
      </div>
    </figure>
  );
}

export function StopoverWeather({ cohort, birdId, from }: { cohort: string; birdId: string; from: number }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<StopoverWindSeries | 'failed'>();

  useEffect(() => {
    if (!open || data !== undefined) return;
    const controller = new AbortController();
    loadStopoverWind(cohort, birdId, from, controller.signal).then(series => {
      if (!controller.signal.aborted) setData(series);
    }, () => {
      if (!controller.signal.aborted) setData('failed');
    });
    return () => controller.abort();
  }, [birdId, cohort, data, from, open]);

  return (
    <details className="stopover-weather" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Wind during stay</summary>
      {open && (data === 'failed' ? <p className="stopover-weather-message" role="status">Daily wind couldn’t load.
        <button type="button" onClick={() => setData(undefined)}>Try again</button>
      </p> : data ? <DailyWindChart series={data} /> : <p className="stopover-weather-message" role="status">Loading daily wind…</p>)}
    </details>
  );
}
