import { useMemo } from 'react';
import type { Archive, MapRegion, Position } from './archive';
import { MapSummary } from './BirdInspector';
import { MigrationMap, type MapProjection } from './MigrationMap';
import { UTC_DAY_MS } from './replay';

export type ReplayMapState = { archive: Archive; position: Position; time: number };

export function SharedReplayMap({ left, right, leftRegion, rightRegion, showMovement, projection, onProjectionChange }: {
  left: ReplayMapState; right: ReplayMapState; leftRegion: MapRegion; rightRegion: MapRegion; showMovement: boolean;
  projection: MapProjection; onProjectionChange: (projection: MapProjection) => void;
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
  const leftPosition = left.position;
  const rightPosition = right.position;
  const positions = useMemo(() => ({ left: leftPosition, right: rightPosition }), [leftPosition, rightPosition]);
  const [first, second] = archive.tracks;

  return <div className="shared-replay-map">
    <MigrationMap archive={archive} positions={positions} projection={projection}
      onProjectionChange={onProjectionChange} region={region} movement={{ enabled: showMovement, daysByBird }}
      label={`Shared ${projection === 'globe' ? 'globe' : 'map'} of both migration routes`}
      fallback={<MapSummary tracks={[{ bird: first, position: positions.left }, { bird: second, position: positions.right }]} />} />
  </div>;
}
