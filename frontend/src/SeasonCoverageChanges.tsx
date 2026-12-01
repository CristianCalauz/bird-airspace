import type { seasonLegCoverageChanges } from './seasonLegCoverage';

const points = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero',
});

export function SeasonCoverageChanges({ label, changes, current, hasMap, onView }: {
  label: string;
  changes: ReturnType<typeof seasonLegCoverageChanges>;
  current: boolean;
  hasMap: boolean;
  onView: () => void;
}) {
  return <section className="season-coverage-change-leg" aria-label={label} data-current={current}>
    <div className="season-coverage-change-heading">
      <h4>{label}</h4>
      <button className="atlas-action" type="button" aria-current={current ? 'true' : undefined}
        aria-label={`View ${label} ranking${hasMap ? ' and map' : ''}`} onClick={onView}>
        View leg
      </button>
    </div>
    {changes ? <ul className="season-coverage-change-bands" role="list">
      {changes.map(({ id, label, colour, percentagePoints }) => <li key={id}>
        <span>{label}</span>
        <div className="season-coverage-change-track" aria-hidden="true">
          {percentagePoints !== 0 && <span style={{
            left: `${50 + Math.min(0, percentagePoints / 2)}%`,
            width: `${Math.abs(percentagePoints) / 2}%`,
            backgroundColor: colour,
          }} />}
        </div>
        <strong>{points.format(percentagePoints)} pp</strong>
      </li>)}
    </ul> : <p className="comparison-note">Change unavailable for this leg.</p>}
  </section>;
}
