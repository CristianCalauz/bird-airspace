import type { FeatureCollection, LineString } from 'geojson';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadGroundSpeed, type BirdTrack, type GroundSpeedSegment } from './archive';

export const GROUND_SPEED_BANDS = [
  { minimum: 0, label: 'Under 10', colour: '#b6cad4' },
  { minimum: 10, label: '10–<30', colour: '#6adebe' },
  { minimum: 30, label: '30–<60', colour: '#ffd47a' },
  { minimum: 60, label: '60+', colour: '#f59081' },
];

function groundSpeedRoute(track: BirdTrack, segments: GroundSpeedSegment[]) {
  const byStart = new Map(segments.map(segment => [segment.from, segment]));
  const features: FeatureCollection<LineString>['features'] = [];
  for (const route of track.segments) {
    for (let i = 1; i < route.length; i++) {
      const from = route[i - 1];
      const to = route[i];
      const reading = byStart.get(from.time);
      if (!reading || reading.to !== to.time) continue;
      features.push({
        type: 'Feature', properties: { kmPerHour: reading.kmPerHour },
        geometry: { type: 'LineString', coordinates: [[from.longitude, from.latitude], [to.longitude, to.latitude]] },
      });
    }
  }
  return { byStart, data: { type: 'FeatureCollection' as const, features } };
}

export type GroundSpeedReading = { route: ReturnType<typeof groundSpeedRoute>; retry?: never }
  | { route?: never; retry: () => void };

export function useGroundSpeed(cohort: string, track: BirdTrack, enabled: boolean): GroundSpeedReading | undefined {
  const bird = track.id;
  const [result, setResult] = useState<{ cohort: string; bird: string; segments: GroundSpeedSegment[] | 'failed' }>();
  const segments = result?.cohort === cohort && result.bird === bird ? result.segments : undefined;
  const retry = useCallback(() => setResult(undefined), []);

  useEffect(() => {
    if (!enabled || segments !== undefined) return;
    const controller = new AbortController();
    loadGroundSpeed(cohort, bird, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ cohort, bird, segments: data });
    }, () => {
      if (!controller.signal.aborted) setResult({ cohort, bird, segments: 'failed' });
    });
    return () => controller.abort();
  }, [bird, cohort, enabled, segments]);

  return useMemo(() => {
    if (segments === 'failed') return { retry };
    return segments && { route: groundSpeedRoute(track, segments) };
  }, [retry, segments, track]);
}
