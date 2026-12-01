import { LocateFixed, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { Observation } from './archive';
import { calendarReplayLabel } from './comparisonLinks';
import { elapsedLabel } from './crossingSamples';

export type SeasonMapGap = {
  id: string;
  track: string;
  name: string;
  before: Observation;
  after: Observation;
};

export function SeasonLegGapInspector({ gaps, activeGap, onSelect, onFit, label = 'GPS gap details' }: {
  gaps: SeasonMapGap[]; activeGap?: SeasonMapGap; onSelect: (id?: string) => void; onFit?: (gap: SeasonMapGap) => void; label?: string;
}) {
  const fieldId = useId();
  const panelId = useId();
  const panel = useRef<HTMLElement>(null);
  const open = Boolean(activeGap);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) panel.current?.scrollIntoView({ block: 'nearest' });
    wasOpen.current = open;
  }, [open]);

  if (!gaps.length) return null;
  return <div className={open ? 'season-gap-inspector' : 'season-gap-open'}>
    <div className="season-gap-heading">
      {activeGap && <strong role="status">{activeGap.name} · {elapsedLabel(activeGap.after.time - activeGap.before.time)} GPS gap</strong>}
      <button type="button" className="atlas-action" aria-label={open ? 'Close GPS gap details' : undefined}
        aria-expanded={open} aria-controls={panelId} onClick={() => onSelect(open ? undefined : gaps[0].id)}>
        {open ? <X size={15} aria-hidden="true" /> : 'Inspect GPS gaps'}
      </button>
    </div>
    <section ref={panel} id={panelId} hidden={!open} aria-label={label}>
      {activeGap && <>
        {gaps.length > 1 && <div className="compare-field">
          <label htmlFor={fieldId}>GPS gap</label>
          <select id={fieldId} value={activeGap.id} onChange={event => onSelect(event.target.value)}>
            {gaps.map(gap => <option key={gap.id} value={gap.id}>
              {gap.name} · {elapsedLabel(gap.after.time - gap.before.time)} · {calendarReplayLabel(gap.before.time)}
            </option>)}
          </select>
        </div>}
        <div className="season-gap-fixes">
          <dl>
            <div><dt>Before gap</dt><dd><time dateTime={new Date(activeGap.before.time).toISOString()}>
              {calendarReplayLabel(activeGap.before.time)}</time></dd></div>
            <div><dt>After gap</dt><dd><time dateTime={new Date(activeGap.after.time).toISOString()}>
              {calendarReplayLabel(activeGap.after.time)}</time></dd></div>
          </dl>
          {onFit && <button className="atlas-action" type="button" onClick={() => onFit(activeGap)}>
            <LocateFixed size={14} aria-hidden="true" /> Fit gap fixes
          </button>}
        </div>
      </>}
    </section>
  </div>;
}
