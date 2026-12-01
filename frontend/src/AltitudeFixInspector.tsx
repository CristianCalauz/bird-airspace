import { X } from 'lucide-react';
import { calendarReplayLabel } from './comparisonLinks';

const metres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

export function AltitudeFixInspector({ bird, time, altitudeM, reference, earlier, later, onSeek, onClose }: {
  bird: string;
  time: number;
  altitudeM: number;
  reference: string;
  earlier?: () => void;
  later?: () => void;
  onSeek?: () => void;
  onClose: () => void;
}) {
  return <section className="altitude-fix-inspector" aria-label="Selected GPS altitude fix">
    <div className="altitude-fix-heading">
      <div className="altitude-fix-reading" aria-live="polite">
        <strong>{metres.format(altitudeM)} m · {bird}</strong>
        <time dateTime={new Date(time).toISOString()}>{calendarReplayLabel(time)}</time>
        <span>{reference}</span>
      </div>
      <button type="button" className="atlas-action" aria-label="Close GPS altitude fix" onClick={onClose}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
    <div className="altitude-fix-actions">
      <button type="button" className="atlas-action" disabled={!earlier} onClick={earlier}>Previous fix</button>
      <button type="button" className="atlas-action" disabled={!later} onClick={later}>Next fix</button>
      <button type="button" className="atlas-action altitude-seek" disabled={!onSeek} onClick={onSeek}>Pause at this fix</button>
    </div>
  </section>;
}
