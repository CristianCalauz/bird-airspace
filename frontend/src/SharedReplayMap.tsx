import { useId, useMemo } from 'react';
import { formatSeparation, type Archive, type MapRegion, type Position } from './archive';
import { MapSummary } from './BirdInspector';
import type { ComparisonLayer, ReplaySide } from './comparisonLinks';
import { CrossingLegProgress } from './CrossingLegProgress';
import type { CrossingReplay, GapFixSelection } from './crossingSamples';
import type { GroundSpeedReading } from './groundSpeed';
import type { AltitudeOverlay, MapProjection, PositionView, ReplayWindReading } from './MigrationMap';
import { ReplayMap } from './ReplayMap';
import { UTC_DAY_MS } from './replay';
import type { RouteWindow } from './routeProgress';

export type ReplayMapState = {
  archive: Archive; position: Position; time: number; confirmedTime?: number; groundSpeed?: GroundSpeedReading; seek?: (time: number) => void;
  confirmedRevision?: number;
  windFrame?: ReplayWindReading['frame'];
};
export type SharedReplayClock = {
  from?: ReplaySide;
  onChange: (reference: ReplaySide) => void;
};
export type SharedWindSettings = SharedReplayClock & {
  replayDates?: boolean;
  onReplayDatesChange: (enabled: boolean) => void;
};

const kilometres = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const radians = Math.PI / 180;
// Match the mean Earth radius used by MapLibre's spherical distance.
const earthRadiusKm = 6371.0088;

function currentCoordinates(position: Position) {
  return position.phase === 'recorded' || position.phase === 'estimated' ? position.coordinates : undefined;
}

function distanceKm([firstLongitude, firstLatitude]: readonly [number, number],
  [secondLongitude, secondLatitude]: readonly [number, number]) {
  const first = firstLatitude * radians;
  const second = secondLatitude * radians;
  const cosine = Math.sin(first) * Math.sin(second)
    + Math.cos(first) * Math.cos(second) * Math.cos((secondLongitude - firstLongitude) * radians);
  return earthRadiusKm * Math.acos(Math.max(-1, Math.min(1, cosine)));
}

export function SharedReplayMap({ left, right, leftRegion, rightRegion, layer, projection, onProjectionChange, positionView,
  altitudeReferences, controlsLocked, crossing, crossingNames, gapFix, onInspectGapFix, onResumeLegs, wind, daylight }: {
  left: ReplayMapState; right: ReplayMapState; leftRegion: MapRegion; rightRegion: MapRegion; layer?: ComparisonLayer;
  projection: MapProjection; onProjectionChange: (projection: MapProjection) => void;
  positionView: PositionView;
  altitudeReferences: AltitudeOverlay['references'];
  controlsLocked: boolean;
  crossing?: CrossingReplay;
  crossingNames: Record<ReplaySide, string>;
  gapFix?: GapFixSelection;
  onInspectGapFix?: (side: ReplaySide, time: number) => void;
  onResumeLegs?: () => void;
  wind?: SharedWindSettings & {
    leftAvailable: boolean; rightAvailable: boolean; dateLabels?: Record<ReplaySide, string>;
  };
  daylight?: SharedReplayClock & {
    names: Record<ReplaySide, string>;
    clockLabels?: Record<ReplaySide, string>;
  };
}) {
  const windSelect = useId();
  const daylightSelect = useId();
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
  const legBounds = useMemo(() => {
    const from = crossing?.from;
    const to = crossing?.to;
    const startLongitudes = from?.longitudes;
    const finishLongitudes = to?.longitudes;
    if (!from || !to || !startLongitudes || !finishLongitudes) return;
    const windowFor = (side: ReplaySide): RouteWindow => ({
      from: { time: from.times[side], longitude: startLongitudes[side], latitude: from.latitude },
      to: { time: to.times[side], longitude: finishLongitudes[side], latitude: to.latitude },
    });
    return { left: windowFor('left'), right: windowFor('right') };
  }, [crossing]);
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
  const selectedGapFix = crossing?.to && gapFix && left.time === gapFix.times.left && right.time === gapFix.times.right
    && left.confirmedTime === left.time && right.confirmedTime === right.time ? gapFix : undefined;
  const selectedPosition = selectedGapFix?.side === 'left' ? leftPosition : rightPosition;
  const fix = selectedGapFix && selectedPosition.phase === 'recorded' ? selectedPosition.lastFix : undefined;
  const fixLongitude = fix?.longitude;
  const fixLatitude = fix?.latitude;
  const focusFix = useMemo<[number, number] | undefined>(() => fixLongitude === undefined || fixLatitude === undefined
    ? undefined : [fixLongitude, fixLatitude], [fixLongitude, fixLatitude, selectedGapFix]);
  const distance = connector ? distanceKm(...connector) : undefined;
  const gap = leftPosition.phase === 'gap' || rightPosition.phase === 'gap';
  const basis = distance === undefined ? (gap ? 'A GPS gap leaves a position unknown' : 'Waiting for both replay positions')
    : leftPosition.phase === 'estimated' || rightPosition.phase === 'estimated' ? 'Includes an estimated position'
    : 'Both positions are GPS fixes';
  const [first, second] = archive.tracks;
  const windDates = wind ? [
    { reference: 'left' as const, available: wind.leftAvailable, name: wind.dateLabels?.left ?? first.name,
      day: new Date(leftDay).toISOString().slice(0, 10),
      frame: left.windFrame },
    { reference: 'right' as const, available: wind.rightAvailable, name: wind.dateLabels?.right ?? second.name,
      day: new Date(rightDay).toISOString().slice(0, 10),
      frame: right.windFrame },
  ] : [];
  const mapDates = windDates.filter(date => date.available);
  const windDate = mapDates.find(date => date.reference === wind?.from) ?? mapDates[0];
  const replayReadings = wind?.replayDates ? Object.fromEntries(windDates.map(date => [date.reference, date])) : undefined;
  const daylightFrom = daylight?.from ?? 'left';
  const shadingTime = daylightFrom === 'right' ? right.time : left.time;
  const daylightReadings = daylight && {
    left: { name: daylight.names.left, time: left.time },
    right: { name: daylight.names.right, time: right.time },
  };
  return <div className="shared-replay-map">
    {wind && windDate && <div className="shared-wind-controls">
      {mapDates.length > 1 && <div className="compare-field shared-wind-source">
        <label htmlFor={windSelect}>Wind date follows</label>
        <select id={windSelect} value={windDate.reference}
          onChange={event => wind.onChange(event.target.value === 'right' ? 'right' : 'left')}>
          {mapDates.map(date => <option value={date.reference} key={date.reference}>{date.name} · {date.day} UTC</option>)}
        </select>
      </div>}
      <label className="paired-replay-toggle">
        <input type="checkbox" checked={wind.replayDates ?? false} onChange={event => wind.onReplayDatesChange(event.target.checked)} />
        Use each bird’s UTC date for readings
      </label>
    </div>}
    {daylight && <div className="compare-field shared-daylight-source">
      <label htmlFor={daylightSelect}>Night shading follows</label>
      <select id={daylightSelect} value={daylightFrom}
        onChange={event => daylight.onChange(event.target.value === 'right' ? 'right' : 'left')}>
        <option value="left">{daylight.clockLabels?.left ?? daylight.names.left}</option>
        <option value="right">{daylight.clockLabels?.right ?? daylight.names.right}</option>
      </select>
    </div>}
    <ReplayMap archive={archive} positions={positions} projection={projection}
      onProjectionChange={onProjectionChange} region={region} movement={{ enabled: layer === 'movement', daysByBird }}
      groundSpeed={{ enabled: layer === 'speed', tracks: speedTracks }}
      direction={{ enabled: layer === 'direction' }}
      altitude={layer === 'altitude' ? { enabled: true, references: altitudeReferences,
        seekByBird: controlsLocked ? undefined : { left: left.seek, right: right.seek } } : undefined}
      wind={windDate && { enabled: true, available: true, day: windDate.day, replayReadings }}
      daylight={{ enabled: Boolean(daylight), time: shadingTime, readings: daylightReadings }}
      connector={connector} positionView={positionView} focusFix={focusFix}
      latitudeGuides={crossing && { from: crossing.from.latitude, to: crossing.to?.latitude }}
      leg={legBounds && { bounds: legBounds, times: { left: left.confirmedTime, right: right.confirmedTime } }}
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
    {crossing && <CrossingLegProgress crossing={crossing} names={crossingNames}
      times={{ left: left.confirmedTime, right: right.confirmedTime }} onInspect={onInspectGapFix}
      onResume={onResumeLegs}
      gapFix={focusFix ? selectedGapFix : undefined} />}
  </div>;
}
