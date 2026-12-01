import type { FeatureCollection, Point } from 'geojson';
import { LocateFixed, X } from 'lucide-react';
import { Map, NavigationControl, ScaleControl, type LngLatBoundsLike } from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { latitudeLabel, type SeasonCrossingSample } from './crossingSamples';
import { addShadedRelief, lineFeatures, migrationMapStyle } from './MigrationMap';

const SITES = 'season-crossing-sites';
const SITE_COLOUR = '#c9e9f6';
const SELECTED_COLOURS = { left: '#86e7b2', right: '#ffc28a' };

function fitCrossings(map: Map, bounds: LngLatBoundsLike) {
  map.fitBounds(bounds, { padding: 44, maxZoom: 6.4, duration: 0 });
}

export function SeasonCrossingMap({ latitude, samples, selected, onToggle }: {
  latitude: number; samples: SeasonCrossingSample[]; selected: string[]; onToggle: (track: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map>();
  const [unavailable, setUnavailable] = useState(false);
  const [nearby, setNearby] = useState<string[]>([]);
  const bounds = useMemo<LngLatBoundsLike>(() => {
    const longitudes = samples.map(sample => sample.longitude);
    return [[Math.max(-180, Math.min(...longitudes) - 0.2), Math.max(-90, latitude - 0.2)],
      [Math.min(180, Math.max(...longitudes) + 0.2), Math.min(90, latitude + 0.2)]];
  }, [latitude, samples]);

  useEffect(() => {
    if (!container.current) return;
    setMap(undefined);
    setUnavailable(false);
    let current: Map;
    try {
      current = new Map({ container: container.current, style: migrationMapStyle(false),
        center: [samples[0].longitude, latitude], zoom: 3, maxZoom: 12,
        renderWorldCopies: false, dragRotate: false, pitchWithRotate: false, scrollZoom: false,
        attributionControl: { compact: true } });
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
      current.addSource('crossing-parallel', { type: 'geojson', data: lineFeatures([[[-180, latitude], [0, latitude], [180, latitude]]]) });
      current.addLayer({ id: 'crossing-parallel', type: 'line', source: 'crossing-parallel',
        paint: { 'line-color': '#9edcff', 'line-width': 1.4, 'line-dasharray': [3, 2], 'line-opacity': 0.7 } });

      const sites: FeatureCollection<Point> = { type: 'FeatureCollection', features: samples.map(sample => ({
        type: 'Feature', id: sample.track, properties: { track: sample.track, estimated: sample.estimated },
        geometry: { type: 'Point', coordinates: [sample.longitude, latitude] },
      })) };
      current.addSource(SITES, { type: 'geojson', data: sites, promoteId: 'track' });
      current.addLayer({ id: SITES, type: 'circle', source: SITES, paint: {
        'circle-radius': 5.5,
        'circle-color': ['case', ['get', 'estimated'], '#182d35', SITE_COLOUR],
        'circle-stroke-color': ['match', ['feature-state', 'side'], 'left', SELECTED_COLOURS.left, 'right', SELECTED_COLOURS.right, SITE_COLOUR],
        'circle-stroke-width': 2,
      } });
      if (samples.length > 1) {
        current.on('mouseenter', SITES, () => { current.getCanvas().style.cursor = 'pointer'; });
        current.on('mouseleave', SITES, () => { current.getCanvas().style.cursor = ''; });
        current.on('click', event => {
          const { x, y } = event.point;
          const hits = current.queryRenderedFeatures([[x - 9, y - 9], [x + 9, y + 9]], { layers: [SITES] });
          const tracks = [...new Set(hits.map(hit => String(hit.properties.track)))];
          setNearby(tracks.length > 1 ? tracks : []);
          if (tracks.length === 1) onToggle(tracks[0]);
        });
      }
      fitCrossings(current, bounds);
      setMap(current);
    });
    return () => {
      disposed = true;
      current.remove();
    };
  }, [bounds, latitude, onToggle, samples]);

  useEffect(() => {
    if (!map) return;
    for (const sample of samples) {
      const side = sample.track === selected[0] ? 'left' : sample.track === selected[1] ? 'right' : '';
      map.setFeatureState({ source: SITES, id: sample.track }, { side });
    }
  }, [map, samples, selected]);

  return <section className="map-frame season-crossing-map" aria-label={`Map of season crossings at ${latitudeLabel(latitude)}`}>
    <div className="map-canvas" ref={container} />
    {unavailable ? <p className="map-message" role="status">The crossing map couldn’t load. Use the timeline to select birds.</p> : <>
      <div className="map-overlays">
        <div className="map-legend" aria-label="Crossing map legend" role="group">
          <strong>{latitudeLabel(latitude)}</strong>
          <div className="map-legend-row"><span><i className="map-dot observed" /> GPS fix</span><span><i className="map-dot estimated" /> Estimated</span></div>
          {selected.length > 0 && <div className="map-legend-row map-bird-key">
            {selected.map((track, index) => <span key={track} style={{ color: index ? SELECTED_COLOURS.right : SELECTED_COLOURS.left }}>
              {samples.find(sample => sample.track === track)?.name}
            </span>)}
          </div>}
        </div>
        {nearby.length > 0 && <div className="season-crossing-choices map-overlay-key" role="group" aria-label="Nearby crossings">
          <div><strong>Nearby crossings</strong><button className="icon-button" type="button" aria-label="Close crossing choices" onClick={() => setNearby([])}>
            <X size={15} aria-hidden="true" />
          </button></div>
          {samples.filter(sample => nearby.includes(sample.track)).map(sample => <button key={sample.track} type="button" className="map-overlay-toggle"
            aria-pressed={selected.includes(sample.track)} disabled={selected.length === 2 && !selected.includes(sample.track)}
            onClick={() => onToggle(sample.track)}>{sample.name}</button>)}
        </div>}
      </div>
      <button className="map-fit icon-button" type="button" title="Fit crossing positions" aria-label="Fit crossing positions" disabled={!map}
        onClick={() => { if (map) fitCrossings(map, bounds); }}><LocateFixed size={17} aria-hidden="true" /></button>
    </>}
  </section>;
}
