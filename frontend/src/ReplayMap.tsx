import { lazy, Suspense, type ComponentProps } from 'react';
import type { MigrationMap as Renderer } from './MigrationMap';

type MapProps = ComponentProps<typeof Renderer>;

function UnavailableMap({ fallback, projection }: MapProps) {
  return <div className="map-frame" data-projection={projection}>{fallback}</div>;
}

// Start the download alongside the archive, before a replay has mounted its map.
const renderer = import('./MigrationMap').then(
  module => ({ default: module.MigrationMap }),
  () => ({ default: UnavailableMap }),
);
const MapRenderer = lazy(() => renderer);

export function ReplayMap(props: MapProps) {
  return <Suspense fallback={<div className="map-frame" data-projection={props.projection}>
    <div className="map-message" role="status">Loading the migration map…</div>
  </div>}>
    <MapRenderer {...props} />
  </Suspense>;
}
