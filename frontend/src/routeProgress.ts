import type { Observation } from './archive';

const LEGS_PER_CHUNK = 128;
type Coordinate = [number, number];
type RouteProgress = { finishedThrough?: number; active: Coordinate[] };
export type RouteWindow = { from: Observation; to: Observation };

export function chunkRoute(segments: Observation[][]): Observation[][] {
  return segments.flatMap(segment => {
    const chunks: Observation[][] = [];
    for (let start = 0; start + 1 < segment.length; start += LEGS_PER_CHUNK) {
      chunks.push(segment.slice(start, start + LEGS_PER_CHUNK + 1));
    }
    return chunks;
  });
}

export function routeInWindow(segments: Observation[][], start: number, end: number): Observation[][] {
  return segments.flatMap(segment => {
    if (segment[segment.length - 1].time < start || segment[0].time >= end) return [];
    const points = segment.filter(point => point.time >= start && point.time < end);
    return points.length >= 2 ? [points] : [];
  });
}

export function clipRouteToLeg(segments: Observation[][], { from, to }: RouteWindow): Observation[][] {
  return segments.flatMap(segment => {
    const start = segment[0].time;
    const end = segment[segment.length - 1].time;
    if (end < from.time || start > to.time) return [];
    const points = segment.filter(point => point.time > from.time && point.time < to.time);
    if (start <= from.time && from.time <= end) points.unshift(from);
    if (start <= to.time && to.time <= end) points.push(to);
    return points.length >= 2 ? [points] : [];
  });
}

function chunkIndexAt(chunks: Observation[][], time: number) {
  let index = chunks.length - 1;
  while (index >= 0 && chunks[index][0].time > time) index--;
  return index;
}

function progressInChunk(chunks: Observation[][], index: number, time: number, estimatedTip?: Coordinate): RouteProgress {
  const active: Coordinate[] = [];
  if (index < 0) return { active };

  const chunk = chunks[index];
  const end = chunk[chunk.length - 1].time;
  if (end <= time) return { finishedThrough: end, active };

  for (const point of chunk) {
    if (point.time > time) break;
    active.push([point.longitude, point.latitude]);
  }
  if (estimatedTip) active.push(estimatedTip);
  return { finishedThrough: chunks[index - 1]?.at(-1)?.time, active };
}

export function routeProgress(chunks: Observation[][], lastFixTime: number | undefined, estimatedTip?: Coordinate): RouteProgress {
  if (lastFixTime === undefined) return { active: [] };
  return progressInChunk(chunks, chunkIndexAt(chunks, lastFixTime), lastFixTime, estimatedTip);
}

export function routeProgressAt(chunks: Observation[][], time: number | undefined): RouteProgress {
  if (time === undefined) return { active: [] };
  const index = chunkIndexAt(chunks, time);
  const chunk = chunks[index];
  if (!chunk) return { active: [] };
  const nextIndex = chunk.findIndex(point => point.time > time);
  if (nextIndex < 0) return progressInChunk(chunks, index, time);

  const previous = chunk[nextIndex - 1];
  if (previous.time === time) return progressInChunk(chunks, index, time);
  const next = chunk[nextIndex];
  const fraction = (time - previous.time) / (next.time - previous.time);
  return progressInChunk(chunks, index, previous.time, [
    previous.longitude + (next.longitude - previous.longitude) * fraction,
    previous.latitude + (next.latitude - previous.latitude) * fraction,
  ]);
}
