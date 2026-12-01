import { Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { latitudeLabel } from './crossingSamples';
import { LegPrintPreview } from './LegPrintPreview';
import { loadPrintBasemap, PRINT_ROUTE_COLOURS, renderSeasonRoutePrintMap } from './legPrintMap';
import { SeasonRouteMeasurements, type SeasonComparisonRoutes } from './SeasonRouteMeasurements';

type RoutePair = { from: number; to: number; routes: SeasonComparisonRoutes };
type ReportSelection = RoutePair & { sourceUrl: string };

function SeasonRoutePrintPreview({ selection, close }: { selection: ReportSelection; close: () => void }) {
  const { from, to, routes: [first, second], sourceUrl } = selection;
  const prepare = useCallback(async (signal: AbortSignal) => {
    const basemap = await loadPrintBasemap(signal);
    signal.throwIfAborted();
    return [renderSeasonRoutePrintMap([first.route, second.route], basemap)] as const;
  }, [first, second]);
  const heading = `${latitudeLabel(from)} to ${latitudeLabel(to)}`;
  return <LegPrintPreview label="Bird Airspace · Route comparison" heading={heading} prepare={prepare} close={close}>
    {([map]) => <div className="route-comparison-report">
      <img src={map} width={1380} height={870} alt="North-up map of the two selected routes, with start and finish crossings" />
      <p className="leg-print-key">
        <span><i aria-hidden="true" /> Start crossing</span>
        <span><i aria-hidden="true" /> Finish crossing</span>
      </p>
      <SeasonRouteMeasurements showCrossings routes={[
        { ...first, colour: PRINT_ROUTE_COLOURS[0], dashed: false },
        { ...second, colour: PRINT_ROUTE_COLOURS[1], dashed: true },
      ]} />
      <footer className="leg-print-footer">
        <p>Route lines break at GPS gaps longer than six hours. Sampled distance skips these gaps.
          GPS coverage is the observed share of elapsed time.</p>
        <p>GPS tracks from the Bird Airspace archive. Boundaries from Natural Earth.</p>
        <p><a href={sourceUrl} target="_blank" rel="noreferrer">Open this comparison in the atlas</a></p>
      </footer>
    </div>}
  </LegPrintPreview>;
}

export function SeasonRoutePrintButton({ from, to, routes, getSourceUrl }: RoutePair & { getSourceUrl: () => URL }) {
  const [selection, setSelection] = useState<ReportSelection>();

  function openPreview() {
    const source = getSourceUrl();
    const current = new URL(window.location.href);
    // Keep the atlas link external when Chromium prints a report from its own shared URL.
    if (source.origin === current.origin && source.pathname === current.pathname && source.search === current.search) {
      source.searchParams.set('fromReport', '1');
    }
    setSelection({ from, to, routes, sourceUrl: source.href });
  }

  return <>
    <button type="button" className="atlas-action" aria-haspopup="dialog" onClick={openPreview}>
      <Printer size={14} aria-hidden="true" /> Print route comparison
    </button>
    {selection && <SeasonRoutePrintPreview selection={selection} close={() => setSelection(undefined)} />}
  </>;
}
