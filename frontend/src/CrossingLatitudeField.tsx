import { useEffect, useId, useState } from 'react';
import { isCrossingLatitude } from './crossingSamples';

export function CrossingLatitudeField({ latitude, onChange }: {
  latitude?: number; onChange: (latitude: number | undefined) => void;
}) {
  const id = useId();
  const hintId = useId();
  const [draft, setDraft] = useState<string>();
  const value = draft ?? (latitude === undefined ? '' : String(latitude));

  useEffect(() => setDraft(undefined), [latitude]);

  return <form className="crossing-latitude-form" onSubmit={event => {
    event.preventDefault();
    const degrees = Number(value);
    if (value.trim() && isCrossingLatitude(degrees)) {
      onChange(degrees || 0);
      setDraft(undefined);
    }
  }}>
    <div className="crossing-latitude-controls">
      <div className="compare-field">
        <label htmlFor={id}>Custom latitude</label>
        <input id={id} type="number" required min={-90} max={90} step={0.01} value={value} placeholder="e.g. 0"
          aria-describedby={hintId} onChange={event => setDraft(event.target.value)} />
      </div>
      <button className="atlas-action" type="submit">Apply latitude</button>
      {latitude !== undefined && <button className="atlas-action" type="button" onClick={() => {
        onChange(undefined);
        setDraft(undefined);
      }}>Use reference latitudes</button>}
    </div>
    <p className="comparison-note" id={hintId}>Use negative values for south. The latitude applies to both the pair and the season view.</p>
  </form>;
}
