import type { Observation } from './archive';

const LEGS_PER_CHUNK = 128;
type Coordinate = [number, number];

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

export function routeProgress(chunks: Observation[][], lastFixTime: number | undefined, estimatedTip?: Coordinate): {
  finishedThrough?: number;
  active: Coordinate[];
} {
  const active: Coordinate[] = [];
  if (lastFixTime === undefined) return { active };

  let index = chunks.length - 1;
  while (index >= 0 && chunks[index][0].time > lastFixTime) index--;
  if (index < 0) return { active };

  const chunk = chunks[index];
  const end = chunk[chunk.length - 1].time;
  if (end <= lastFixTime) return { finishedThrough: end, active };

  for (const point of chunk) {
    if (point.time > lastFixTime) break;
    active.push([point.longitude, point.latitude]);
  }
  if (estimatedTip) active.push(estimatedTip);
  return { finishedThrough: chunks[index - 1]?.at(-1)?.time, active };
}
