import type { MapProjection } from './MigrationMap';

export type MatchedLegView = { left: MapProjection; right: MapProjection };

export type LegCamera = {
  projection: MapProjection;
  fit: (maxZoom?: number) => void;
  readScale: () => { metresPerPixel: number; zoom: number } | undefined;
};

const SCALE_TOLERANCE = 0.005;
const MAX_FIT_ATTEMPTS = 5;

export function legScalesMatch(left: LegCamera, right: LegCamera): boolean {
  const leftScale = left.readScale();
  const rightScale = right.readScale();
  return Boolean(leftScale && rightScale
    && Math.abs(leftScale.metresPerPixel / rightScale.metresPerPixel - 1) <= SCALE_TOLERANCE);
}

export function fitLegsAtSameScale(left: LegCamera, right: LegCamera): boolean {
  left.fit();
  right.fit();
  const leftFit = left.readScale();
  const rightFit = right.readScale();
  if (!leftFit || !rightFit) return false;
  const target = Math.max(leftFit.metresPerPixel, rightFit.metresPerPixel);

  for (const camera of [left, right]) {
    for (let attempt = 0; attempt < MAX_FIT_ATTEMPTS; attempt++) {
      const scale = camera.readScale();
      if (!scale) return false;
      const ratio = scale.metresPerPixel / target;
      if (Math.abs(ratio - 1) <= SCALE_TOLERANCE) break;
      camera.fit(scale.zoom + Math.log2(ratio));
    }
  }

  return legScalesMatch(left, right);
}
