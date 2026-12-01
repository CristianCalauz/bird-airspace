import type { seasonLegCoverageChanges } from './seasonLegCoverage';

const points = new Intl.NumberFormat('en-GB', {
  minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero',
});

export function SeasonCoverageChanges({ label, changes }: {
  label: string;
  changes: ReturnType<typeof seasonLegCoverageChanges>;
}) {
  return <section className="season-coverage-change-leg" aria-label={label}>
    <h4>{label}</h4>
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
