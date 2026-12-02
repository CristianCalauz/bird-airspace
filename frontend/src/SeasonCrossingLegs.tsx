import { Download, Map, Palette, Play } from 'lucide-react';
import { lazy, Suspense, useCallback, useId, useMemo, useRef, useState } from 'react';
import type { CrossingDirection, MigrationSeason, SeasonCrossingTrack } from './archive';
import type { ReplayTimes, SeasonRankingSelection } from './comparisonLinks';
import { coverageLabel, elapsedLabel, latitudeLabel, pairedCrossingLeg, sampledDistanceLabel, seasonLegReading, type CrossingReference, type CrossingReplay } from './crossingSamples';
import { seasonLegSummaryDownload } from './legSummary';
import { SEASON_LEG_COVERAGE_BANDS, seasonLegCoverageColour, type SeasonHeatmapBand } from './seasonLegCoverage';
import { SeasonLegHeatmap } from './SeasonLegHeatmap';
import { SeasonLegScatter } from './SeasonLegScatter';
import { SeasonCoverageComparison, type ComparisonInspectionProps } from './SeasonCoverageComparison';
import { ShareLink } from './ShareLink';

export type SeasonLegMetric = SeasonRankingSelection['metric'];
export type SeasonCrossingReplayOptions = { returnRanking?: SeasonRankingSelection; startTimes?: ReplayTimes };
export type CompareSeasonCrossings = (crossing: CrossingReplay, pair: { left: string; right: string },
  options?: SeasonCrossingReplayOptions) => void;
const shareViewList = new Intl.ListFormat('en-GB');
const LegMap = lazy(() => import('./SeasonLegMap').then(
  module => ({ default: module.SeasonLegMap }),
  () => ({ default: () => <p className="comparison-note" role="status">The leg map couldn’t load.</p> }),
));

export function SeasonCrossingLegs({ tracks, season, seasons, direction, customLatitudes, latitude, metric, initialRanking, rankingUrl, onCompare }: {
  tracks: SeasonCrossingTrack[]; season: string; seasons: MigrationSeason[]; direction: CrossingDirection;
  customLatitudes?: CrossingReference; latitude: number;
  metric: SeasonLegMetric; initialRanking?: SeasonRankingSelection; rankingUrl: (ranking: SeasonRankingSelection) => URL;
  onCompare: CompareSeasonCrossings;
}) {
  const legId = useId();
  const mapId = useId();
  const cutoffId = useId();
  const cutoffControl = useRef<HTMLInputElement>(null);
  const rankingHeading = useRef<HTMLHeadingElement>(null);
  const [chosenIndex, setChosenIndex] = useState<number>();
  const marks = tracks[0]?.crossings;
  const legs = useMemo(() => marks
    ? marks.slice(1).map((finish, position) => ({ from: marks[position].latitude, to: finish.latitude }))
    : [], [marks]);
  const reference = marks?.findIndex(mark => mark.latitude === latitude) ?? -1;
  const linkedIndex = initialRanking ? legs.findIndex(({ from, to }) => from === initialRanking.from && to === initialRanking.to) : -1;
  const index = chosenIndex ?? (linkedIndex >= 0 ? linkedIndex : Math.max(0, Math.min(reference, legs.length - 1)));
  const ranking = legs[index] && { season, metric, ...legs[index] };
  const distanceMetric = metric === 'distance';
  const rows = useMemo(() => tracks.flatMap(track => {
    const reading = seasonLegReading(track.crossings, index);
    return reading ? [{ ...track, ...reading, value: distanceMetric ? reading.leg.km : reading.coverage }] : [];
  }).sort((first, second) => second.value - first.value || first.name.localeCompare(second.name)), [tracks, index, distanceMetric]);
  const linkedMap = linkedIndex >= 0 ? initialRanking?.map : undefined;
  const linkedHeatmap = linkedIndex >= 0 ? initialRanking?.heatmap : undefined;
  const linkedComparisonSeason = linkedIndex >= 0 ? initialRanking?.comparisonSeason : undefined;
  const [showComparison, setShowComparison] = useState(() => Boolean(linkedComparisonSeason));
  const [comparisonSeason, setComparisonSeason] = useState(linkedComparisonSeason ?? '');
  const [showChanges, setShowChanges] = useState(() => Boolean(linkedComparisonSeason && initialRanking?.comparisonView === 'changes'));
  const [showComparisonMap, setShowComparisonMap] = useState(() => Boolean(linkedComparisonSeason && initialRanking?.comparisonMap));
  const [comparisonInspection, setComparisonInspection] = useState<ComparisonInspectionProps['inspection']>(() => {
    const saved = linkedComparisonSeason ? initialRanking?.comparisonMap?.inspection : undefined;
    return saved ? { ...saved, pending: true } : undefined;
  });
  const [showHeatmap, setShowHeatmap] = useState(() => Boolean(linkedHeatmap));
  const [highlightedBand, setHighlightedBand] = useState<SeasonHeatmapBand | undefined>(linkedHeatmap?.band);
  const [selection, setSelection] = useState(() =>
    linkedMap?.tracks.filter(track => rows.some(row => row.track === track)).slice(0, 2) ?? []);
  const [showMap, setShowMap] = useState(() => Boolean(linkedMap && rows.length));
  const [colourByCoverage, setColourByCoverage] = useState(() => Boolean(linkedMap?.coverage));
  const [minCoverage, setMinCoverage] = useState(() => linkedMap?.minCoverage ?? 0);
  const linkedGap = linkedMap?.gapId;
  const [gapId, setGapId] = useState(() => selection.some(track => linkedGap?.startsWith(`${track}/`)) ? linkedGap : undefined);
  const toggleTrack = useCallback((track: string) => {
    setSelection(current => current.includes(track) ? current.filter(key => key !== track)
      : current.length < 2 ? [...current, track] : current);
  }, []);
  const visibleTracks = useMemo(() => minCoverage > 0
    ? rows.filter(row => row.coverage >= minCoverage / 100).map(row => row.track) : undefined, [rows, minCoverage]);
  const sharedMap = showMap && rows.length > 0 ? { tracks: selection, gapId, coverage: colourByCoverage, minCoverage } : undefined;
  const sharedHeatmap = showHeatmap ? { band: highlightedBand } : undefined;
  const sharedComparison = showComparison ? comparisonSeason || undefined : undefined;
  const sharedComparisonView = sharedComparison && showChanges ? 'changes' : undefined;
  const sharedInspection = comparisonInspection?.pending ? undefined : comparisonInspection;
  const sharedComparisonMap = sharedComparison && showComparisonMap ? { inspection: sharedInspection } : undefined;
  const sharedRanking: SeasonRankingSelection | undefined = ranking && {
    ...ranking, map: sharedMap, heatmap: sharedHeatmap, comparisonSeason: sharedComparison, comparisonView: sharedComparisonView,
    comparisonMap: sharedComparisonMap,
  };
  const comparisonDescription = sharedComparisonView ? 'the percentage-point chart' : 'the season coverage comparison';
  let comparisonMapDescription = 'the comparison map';
  if (sharedComparisonMap?.inspection) {
    comparisonMapDescription += sharedInspection?.comparedTrack ? ' with both selected routes' : ' with the inspected route';
    if (sharedInspection?.gapId) comparisonMapDescription += ' and GPS gap';
    if (sharedInspection?.comparedTrack && sharedInspection.overlap) comparisonMapDescription += ' and overlap';
  }
  const sharedViews = [
    sharedMap ? 'the leg map' : undefined,
    sharedHeatmap ? 'the coverage heatmap' : undefined,
    sharedComparison ? comparisonDescription : undefined,
    sharedComparisonMap ? comparisonMapDescription : undefined,
  ].filter(view => view !== undefined);
  const shareDescription = sharedHeatmap || sharedComparison ? `Open this ranking with ${shareViewList.format(sharedViews)}.`
    : sharedMap ? 'Open the leg map with this ranking’s current selection.' : 'Open this season and leg with the current ranking metric.';
  const routeColours = useMemo(() => showMap && colourByCoverage
    ? Object.fromEntries(rows.map(row => [row.track, seasonLegCoverageColour(row.coverage)])) : undefined, [rows, showMap, colourByCoverage]);
  const routeReadings = useMemo(() => new globalThis.Map(rows.map(row => [row.track, row])), [rows]);
  const download = ranking && seasonLegSummaryDownload(ranking, rows);
  const maximum = distanceMetric ? rows[0]?.value || 1 : 1;
  const left = rows.find(row => row.track === selection[0]);
  const right = rows.find(row => row.track === selection[1]);
  const primary = seasons.find(period => period.id === season);

  function chooseLeg(position: number, track?: string) {
    if (position === index) {
      if (track) toggleTrack(track);
      return;
    }
    setChosenIndex(position);
    setSelection(track ? [track] : []);
    setGapId(undefined);
    setComparisonInspection(undefined);
  }

  function viewChartLeg(position: number, hasMap: boolean) {
    chooseLeg(position);
    if (hasMap) setShowMap(true);
    requestAnimationFrame(() => {
      rankingHeading.current?.scrollIntoView({ block: 'start' });
      rankingHeading.current?.focus({ preventScroll: true });
    });
  }

  function legLabel(position: number) {
    const { from, to } = legs[position];
    return `${latitudeLabel(from)} to ${latitudeLabel(to)}`;
  }

  return <>
    <div className="season-crossing-controls">
      {legs.length > 1 && <div className="compare-field">
        <label htmlFor={legId}>Season leg</label>
        <select id={legId} value={index} onChange={event => chooseLeg(Number(event.target.value))}>
          {legs.map(({ from }, position) => <option key={from} value={position}>{legLabel(position)}</option>)}
        </select>
      </div>}
      {legs.length === 1 && <strong>{legLabel(index)}</strong>}
      {rows.length > 1 && <button type="button" className="atlas-action" disabled={!left || !right} onClick={() => {
        if (!left || !right) return;
        const leg = pairedCrossingLeg([left.crossings, right.crossings], index);
        if (leg) onCompare(leg, { left: left.track, right: right.track });
      }}><Play size={14} aria-hidden="true" /> Replay selected legs</button>}
      {sharedRanking && <ShareLink title="Share season ranking" label="Season ranking link"
        description={shareDescription} getUrl={() => rankingUrl(sharedRanking)} />}
      {download && <a className="atlas-action" href={download.href} download={download.filename}
        aria-label={`Download season CSV for ${legLabel(index)}`}>
        <Download size={14} aria-hidden="true" /> Download season CSV
      </a>}
      {rows.length > 0 && <button type="button" className="atlas-action" aria-expanded={showMap} aria-controls={mapId}
        onClick={() => {
          if (showMap) setGapId(undefined);
          setShowMap(!showMap);
        }}>
        <Map size={14} aria-hidden="true" /> {showMap ? 'Hide leg map' : 'Show leg map'}
      </button>}
      {sharedMap && <button type="button" className="atlas-action" aria-pressed={colourByCoverage}
        onClick={() => setColourByCoverage(current => !current)}>
        <Palette size={14} aria-hidden="true" /> Colour by GPS coverage
      </button>}
    </div>
    {legs.length > 0 && <details className="season-leg-heatmap" open={showHeatmap}
      onToggle={event => setShowHeatmap(event.currentTarget.open)}>
      <summary>Season coverage heatmap</summary>
      <SeasonLegHeatmap season={season} tracks={tracks} legs={legs} activeLeg={index} selected={selection} onChoose={chooseLeg}
        highlightedBand={highlightedBand} onHighlight={setHighlightedBand} linkedLeg={linkedHeatmap ? linkedIndex : undefined} />
    </details>}
    {primary && sharedRanking && <SeasonCoverageComparison primary={primary} tracks={tracks} legs={legs} seasons={seasons}
      direction={direction} customLatitudes={customLatitudes} open={showComparison} seasonId={comparisonSeason}
      onOpenChange={open => {
        setShowComparison(open);
        if (!open) setComparisonInspection(undefined);
      }} onSeasonChange={season => {
        setComparisonSeason(season);
        setComparisonInspection(undefined);
      }}
      showChanges={showChanges} onChangeView={setShowChanges} showMap={showComparisonMap}
      onToggleMap={() => {
        if (showComparisonMap) setComparisonInspection(undefined);
        setShowComparisonMap(!showComparisonMap);
      }} inspection={comparisonInspection} onInspect={setComparisonInspection} activeLeg={index} onViewLeg={viewChartLeg}
      onCompare={(crossing, pair, options) => onCompare(crossing, pair, { ...options, returnRanking: sharedRanking })}
      routeSourceUrl={inspection => rankingUrl({ ...sharedRanking, comparisonMap: { inspection } })} />}
    {ranking && <h4 ref={rankingHeading} tabIndex={-1} className="season-leg-ranking-heading">{legLabel(index)} ranking</h4>}
    <p className="comparison-note" role="status"><strong>{rows.length} of {tracks.length} birds have a measured {direction} leg.</strong>
      {rows.length > 1 && ' Select two birds to replay their legs.'}
      {rows.length === 0 && (legs.length > 1 ? ' Choose another leg or season.' : ' Choose another season or change the latitudes.')}</p>
    {rows.length > 0 && <div id={mapId}>
      {showMap && ranking && <Suspense fallback={<p className="comparison-note" role="status">Loading the leg map…</p>}>
        <div className="season-leg-filter">
          <div className="season-leg-filter-field">
            <label htmlFor={cutoffId}>Minimum GPS coverage</label>
            <div className="season-leg-filter-range">
              <input ref={cutoffControl} id={cutoffId} type="range" min={0} max={100} value={minCoverage} aria-valuetext={`${minCoverage}%`}
                onChange={event => setMinCoverage(Number(event.target.value))} />
              <span aria-hidden="true">{minCoverage}%</span>
            </div>
          </div>
          <div className="season-leg-filter-result">
            <p role="status">Showing {visibleTracks?.length ?? rows.length} of {rows.length} measured routes.</p>
            {minCoverage > 0 && <button className="atlas-action" type="button" onClick={() => {
              setMinCoverage(0);
              cutoffControl.current?.focus();
            }}>Clear coverage filter</button>}
          </div>
        </div>
        {routeColours && <div className="season-leg-coverage-key" role="group" aria-label="Leg GPS coverage colours">
          <strong>Leg GPS coverage</strong>
          <div className="coverage-bands">
            {SEASON_LEG_COVERAGE_BANDS.map(({ label, colour }) =>
              <span key={label}><i aria-hidden="true" style={{ background: colour }} />{label}</span>)}
          </div>
        </div>}
        <LegMap key={index} season={season} direction={direction} from={ranking.from} to={ranking.to}
          selected={selection} onToggle={toggleTrack} gapId={gapId} onGapChange={setGapId}
          routeColours={routeColours} visibleTracks={visibleTracks} readings={routeReadings} />
      </Suspense>}
    </div>}
    {rows.length > 0 && <>
      <SeasonLegScatter key={index} rows={rows} selected={selection} onToggle={toggleTrack} cutoff={showMap ? minCoverage : 0} />
      <p className="comparison-note">{distanceMetric ? 'Sampled distance skips GPS gaps longer than six hours.'
        : 'GPS coverage is the share of elapsed time between fixes up to six hours apart.'}</p>
      <ol className="season-crossing-list" role="list" aria-label={distanceMetric ? 'Legs by sampled distance' : 'Legs by GPS coverage'}>
        {rows.map(({ track, name, leg, elapsed, coverage, value }) => {
          const checked = selection.includes(track);
          const distance = sampledDistanceLabel(leg);
          const percentage = coverageLabel(coverage);
          return <li key={track}>
            <div className="season-crossing-reading season-leg-reading">
              <label>
                <input type="checkbox" checked={checked} disabled={selection.length === 2 && !checked}
                  onChange={() => toggleTrack(track)} />
                {routeColours?.[track] && <i className="season-leg-swatch" aria-hidden="true" style={{ background: routeColours[track] }} />}
                {name}
              </label>
              <strong>{distanceMetric ? distance : percentage}</strong>
            </div>
            <p className="season-leg-detail">
              <span>{distanceMetric ? `${percentage} GPS coverage` : distance}</span>
              <span>{elapsedLabel(elapsed)} elapsed</span>
              <span>{leg.gapCount} {leg.gapCount === 1 ? 'GPS gap' : 'GPS gaps'}</span>
              {showMap && visibleTracks && !visibleTracks.includes(track) && <span>Below map cutoff</span>}
            </p>
            <span className="crossing-leg-bar" aria-hidden="true"><i style={{ width: `${100 * value / maximum}%` }} /></span>
          </li>;
        })}
      </ol>
    </>}
  </>;
}
