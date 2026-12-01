import { useEffect, useId, useState } from 'react';
import type { CrossingDirection } from './archive';
import { followsCrossingDirection, isCrossingLatitude, type CrossingReference } from './crossingSamples';

export function CrossingLatitudeField({ latitudes, direction, onChange }: {
  latitudes?: CrossingReference; direction: CrossingDirection; onChange: (latitudes: CrossingReference | undefined) => void;
}) {
  const id = useId();
  const finishId = useId();
  const hintId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<string>();
  const [draftFinish, setDraftFinish] = useState<string>();
  const [orderError, setOrderError] = useState(false);
  const value = draft ?? (latitudes ? String(latitudes.from) : '');
  const finishValue = draftFinish ?? (latitudes?.to === undefined ? '' : String(latitudes.to));

  useEffect(() => {
    setDraft(undefined);
    setDraftFinish(undefined);
    setOrderError(false);
  }, [direction, latitudes]);

  return <form className="crossing-latitude-form" onSubmit={event => {
    event.preventDefault();
    const from = Number(value);
    const to = finishValue.trim() ? Number(finishValue) : undefined;
    if (!value.trim() || !isCrossingLatitude(from) || (to !== undefined && !isCrossingLatitude(to))) return;
    if (to !== undefined && !followsCrossingDirection(from, to, direction)) {
      setOrderError(true);
      return;
    }
    onChange({ from: from || 0, to: to === 0 ? 0 : to });
    setDraft(undefined);
    setDraftFinish(undefined);
  }}>
    <div className="crossing-latitude-controls">
      <div className="compare-field">
        <label htmlFor={id}>Custom latitude</label>
        <input id={id} type="number" required min={-90} max={90} step={0.01} value={value} placeholder="e.g. 0"
          aria-describedby={hintId} onChange={event => { setDraft(event.target.value); setOrderError(false); }} />
      </div>
      <div className="compare-field">
        <label htmlFor={finishId}>Finish latitude (optional)</label>
        <input id={finishId} type="number" min={-90} max={90} step={0.01} value={finishValue} placeholder="e.g. -2"
          aria-invalid={orderError || undefined} aria-describedby={orderError ? `${hintId} ${errorId}` : hintId}
          onChange={event => { setDraftFinish(event.target.value); setOrderError(false); }} />
      </div>
      <button className="atlas-action" type="submit">Apply latitude</button>
      {latitudes && <button className="atlas-action" type="button" onClick={() => {
        onChange(undefined);
        setDraft(undefined);
        setDraftFinish(undefined);
        setOrderError(false);
      }}>Use reference latitudes</button>}
    </div>
    <p className="comparison-note" id={hintId}>Use negative values for south. Add a finish latitude to compare a leg.</p>
    {orderError && <p className="replay-status" id={errorId} role="alert">
      Choose a finish latitude farther {direction === 'northbound' ? 'north' : 'south'} than the start.
    </p>}
  </form>;
}
