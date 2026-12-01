import { LocateFixed } from 'lucide-react';
import { LngLatBounds, Map, NavigationControl, ScaleControl } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { CrossingDirection, MigrationSeason, SeasonLegRoute } from './archive';
import { latitudeLabel } from './crossingSamples';
import { addShadedRelief, migrationMapStyle } from './MigrationMap';
import { addSeasonLegGuides, fitSeasonLegRoutes, SEASON_CROSSING_POINTS, seasonLegMapData } from './seasonLegMapData';
import { useSeasonLegRoutes } from './useSeasonLegRoutes';

const routeStyles = [
  { id: 'comparison-primary', colour: '#8ce4bf', dashed: false },
  { id: 'comparison-secondary', colour: '#ffc28a', dashed: true },
];

type RouteGroup = { season: MigrationSeason; routes: SeasonLegRoute[] };
type Interval = { from: number; to: number };

function seasonName(season: MigrationSeason) {
  return `${season.species.name} · ${season.label}`;
}

function ComparisonCanvas({ groups, from, to }: Interval & { groups: RouteGroup[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const layers = useMemo(() => groups.map((group, index) => ({
    ...group, ...routeStyles[index], data: seasonLegMapData(group.routes),
  })).filter(layer => layer.routes.length > 0), [groups]);
  const bounds = useMemo(() => {
    const all = new LngLatBounds();
    for (const layer of layers) all.extend(layer.data.bounds);
    return all;
  }, [layers]);
  const visibleBounds = useMemo(() => {
    const visible = new LngLatBounds();
    for (const layer of layers) {
      if (!hidden.includes(layer.id)) visible.extend(layer.data.bounds);
    }
    return visible;
  }, [hidden, layers]);

  useEffect(() => {
    if (!container.current) return;
    let current: Map;
    try {
      current = new Map({
        container: container.current, style: migrationMapStyle(false), center: bounds.getCenter(), zoom: 4, maxZoom: 13,
        renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, scrollZoom: false, doubleClickZoom: false,
        attributionControl: { compact: true },
      });
    } catch {
      setUnavailable(true);
      return;
    }
    let disposed = false;
    current.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    current.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left');
    current.on('webglcontextlost', () => setUnavailable(true));
    current.on('webglcontextrestored', () => setUnavailable(false));
    current.on('load', () => {
      if (disposed) return;
      addShadedRelief(current);
      addSeasonLegGuides(current, from, to);
      for (const { id, colour, dashed, data } of layers) {
        const routes = `${id}-routes`;
        const points = `${id}-points`;
        current.addSource(routes, { type: 'geojson', data: data.lines });
        current.addLayer({ id: routes, source: routes, type: 'line',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': colour, 'line-width': 2.7, 'line-opacity': .9,
            ...(dashed ? { 'line-dasharray': [2, 2] } : {}),
          } });
        current.addSource(points, { type: 'geojson', data: data.points });
        current.addLayer({ id: points, source: points, type: 'circle', filter: SEASON_CROSSING_POINTS,
          paint: { 'circle-radius': 3.5, 'circle-stroke-width': 1.4, 'circle-stroke-color': colour,
            'circle-color': ['case', ['==', ['get', 'kind'], 'finish'], colour, '#182d35'],
          } });
      }
      fitSeasonLegRoutes(current, bounds);
      setMap(current);
    });
    return () => {
      disposed = true;
      current.remove();
    };
  }, [bounds, from, layers, to]);

  useEffect(() => {
    if (!map) return;
    for (const { id } of layers) {
      const visibility = hidden.includes(id) ? 'none' : 'visible';
      map.setLayoutProperty(`${id}-routes`, 'visibility', visibility);
      map.setLayoutProperty(`${id}-points`, 'visibility', visibility);
    }
  }, [hidden, layers, map]);

  return <>
    <div className="season-comparison-map-controls" role="group" aria-label="Seasons on comparison map">
      {layers.map(({ id, season, routes, colour, dashed }) => <button key={id} type="button" className="atlas-action"
        aria-pressed={!hidden.includes(id)} onClick={() =>
          setHidden(current => current.includes(id) ? current.filter(layer => layer !== id) : [...current, id])}>
        <span className="season-comparison-map-swatch" aria-hidden="true">
          <i className={dashed ? 'map-trail later' : 'map-trail'} style={{ '--trail-colour': colour } as CSSProperties} />
        </span>
        {seasonName(season)} · {routes.length} {routes.length === 1 ? 'route' : 'routes'}
      </button>)}
    </div>
    <section className="map-frame season-leg-map season-comparison-map"
      aria-label={`Comparison map from ${latitudeLabel(from)} to ${latitudeLabel(to)}`}>
      <div className="map-canvas" ref={container} />
      {unavailable ? <p className="map-message" role="status">The comparison map couldn’t load.</p> : <>
        <div className="map-overlays">
          <div className="map-legend" role="group" aria-label="Comparison route markers">
            <div className="map-legend-row"><span><i className="map-dot" /> Start</span><span><i className="map-dot observed" /> Finish</span></div>
          </div>
        </div>
        {visibleBounds.isEmpty() && <p className="map-message" role="status">Select a season to show its routes.</p>}
        <button className="map-fit icon-button" type="button" title="Fit visible routes" aria-label="Fit visible routes"
          disabled={!map || visibleBounds.isEmpty()} onClick={() => { if (map) fitSeasonLegRoutes(map, visibleBounds); }}>
          <LocateFixed size={17} aria-hidden="true" />
        </button>
      </>}
    </section>
  </>;
}

export function SeasonComparisonMap({ primary, comparison, direction, from, to }: Interval & {
  primary: MigrationSeason;
  comparison: MigrationSeason;
  direction: CrossingDirection;
}) {
  const left = useSeasonLegRoutes(primary.id, direction, from, to);
  const right = useSeasonLegRoutes(comparison.id, direction, from, to);
  const groups = useMemo(() => [
    { season: primary, routes: Array.isArray(left.routes) ? left.routes : [] },
    { season: comparison, routes: Array.isArray(right.routes) ? right.routes : [] },
  ], [primary, comparison, left.routes, right.routes]);
  const pending = left.routes === undefined || right.routes === undefined;
  const hasRoutes = groups.some(group => group.routes.length > 0);
  const requests = [{ season: primary, result: left }, { season: comparison, result: right }];
  return <div className="season-comparison-map-panel">
    <h4>{latitudeLabel(from)} to {latitudeLabel(to)} routes</h4>
    {requests.map(({ season, result: { routes, retry } }) => {
      if (routes === 'failed') return <p key={season.id} className="comparison-note" role="status">
        {seasonName(season)} routes couldn’t load.{' '}
        <button className="atlas-action" type="button" onClick={retry}>Retry {seasonName(season)} routes</button>
      </p>;
      return routes?.length === 0 ? <p key={season.id} className="comparison-note" role="status">
        {seasonName(season)} has no sampled routes on this leg.
      </p> : null;
    })}
    {pending ? <p className="comparison-note" role="status">Loading comparison routes…</p>
      : hasRoutes && <ComparisonCanvas groups={groups} from={from} to={to} />}
  </div>;
}
