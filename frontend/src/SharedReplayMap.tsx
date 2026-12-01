import { useMemo } from 'react';
import { LngLat } from 'maplibre-gl';
import { formatSeparation, type Archive, type MapRegion, type Position } from './archive';
import { MapSummary } from './BirdInspector';
import type { ComparisonLayer } from './comparisonLinks';
import type { GroundSpeedReading } from './groundSpeed';
import { MigrationMap, type MapProjection, type PositionView } from './MigrationMap';
import { UTC_DAY_MS } from './replay';

export type ReplayMapState = { archive: Archive; position: Position; time: number; groundSpeed?: GroundSpeedReading };

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

function currentCoordinates(position: Position) {
  return position.phase === 'recorded' || position.phase === 'estimated' ? position.coordinates : undefined;
}

export function SharedReplayMap({ left, right, leftRegion, rightRegion, layer, projection, onProjectionChange, positionView }: {
  left: ReplayMapState; right: ReplayMapState; leftRegion: MapRegion; rightRegion: MapRegion; layer?: ComparisonLayer;
  projection: MapProjection; onProjectionChange: (projection: MapProjection) => void;
  positionView: PositionView;
}) {
  const leftArchive = left.archive;
  const rightArchive = right.archive;
  const archive = useMemo(() => {
    const first = leftArchive.bounds;
    const second = rightArchive.bounds;
    return {
      tracks: [{ ...leftArchive.tracks[0], id: 'left' }, { ...rightArchive.tracks[0], id: 'right' }],
      bounds: {
        west: Math.min(first.west, second.west), south: Math.min(first.south, second.south),
        east: Math.max(first.east, second.east), north: Math.max(first.north, second.north),
      },
    };
  }, [leftArchive, rightArchive]);
  const region = useMemo(() => [leftRegion, rightRegion], [leftRegion, rightRegion]);
  const leftDay = Math.floor(left.time / UTC_DAY_MS) * UTC_DAY_MS;
  const rightDay = Math.floor(right.time / UTC_DAY_MS) * UTC_DAY_MS;
  const daysByBird = useMemo(() => ({ left: leftDay, right: rightDay }), [leftDay, rightDay]);
  const speedTracks = useMemo(() => ({ left: left.groundSpeed, right: right.groundSpeed }), [left.groundSpeed, right.groundSpeed]);
  const leftPosition = left.position;
  const rightPosition = right.position;
  const positions = useMemo(() => ({ left: leftPosition, right: rightPosition }), [leftPosition, rightPosition]);
  const connector = useMemo(() => {
    const first = currentCoordinates(leftPosition);
    const second = currentCoordinates(rightPosition);
    return first && second ? [first, second] as const : undefined;
  }, [leftPosition, rightPosition]);
  const distance = connector
    ? LngLat.convert(connector[0]).distanceTo(LngLat.convert(connector[1])) / 1000
    : undefined;
  const gap = leftPosition.phase === 'gap' || rightPosition.phase === 'gap';
  const basis = distance === undefined ? (gap ? 'A GPS gap leaves a position unknown' : 'Waiting for both replay positions')
    : leftPosition.phase === 'estimated' || rightPosition.phase === 'estimated' ? 'Includes an estimated position'
    : 'Both positions are GPS fixes';
  const [first, second] = archive.tracks;

  return <div className="shared-replay-map">
    <MigrationMap archive={archive} positions={positions} projection={projection}
      onProjectionChange={onProjectionChange} region={region} movement={{ enabled: layer === 'movement', daysByBird }}
      groundSpeed={{ enabled: layer === 'speed', tracks: speedTracks }}
      connector={connector} positionView={positionView}
      label={`Shared ${projection === 'globe' ? 'globe' : 'map'} of both migration routes`}
      fallback={<MapSummary tracks={[{ bird: first, position: positions.left }, { bird: second, position: positions.right }]} />} />
    <dl className="shared-map-distance">
      <div>
        <dt>Distance between replay positions</dt>
        <dd>{distance === undefined ? 'Unavailable' : formatSeparation(distance, kilometres)}</dd>
      </div>
      <div>
        <dt>Position source</dt>
        <dd>{basis}</dd>
      </div>
    </dl>
  </div>;
}
