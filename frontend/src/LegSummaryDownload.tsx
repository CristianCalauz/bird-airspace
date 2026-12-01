import { Download } from 'lucide-react';
import { useMemo } from 'react';
import { latitudeLabel, type CrossingReplay } from './crossingSamples';
import { legSummaryDownload, type LegSummaryTracks } from './legSummary';

export function LegSummaryDownload({ crossing, tracks }: { crossing: CrossingReplay; tracks: LegSummaryTracks }) {
  const [{ key: leftKey, name: leftName }, { key: rightKey, name: rightName }] = tracks;
  const file = useMemo(() => legSummaryDownload(crossing, [
    { key: leftKey, name: leftName }, { key: rightKey, name: rightName },
  ]), [crossing, leftKey, leftName, rightKey, rightName]);
  if (!file || !crossing.to) return null;
  const label = `${latitudeLabel(crossing.from.latitude)} to ${latitudeLabel(crossing.to.latitude)}`;
  return <a className="atlas-action" href={file.href} download={file.filename} aria-label={`Download leg CSV for ${label}`}>
    <Download size={14} aria-hidden="true" /> Download leg CSV
  </a>;
}
