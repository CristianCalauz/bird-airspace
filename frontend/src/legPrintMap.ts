import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import type { Observation } from './archive';
import { latitudeLabel } from './crossingSamples';
import type { RouteWindow } from './routeProgress';

export type PrintBasemap = FeatureCollection<Polygon | MultiPolygon>;
type LegRoute = { segments: Observation[][]; bounds: RouteWindow };
type PlotPoint = [number, number];
type Project = (longitude: number, latitude: number, worldOffset?: number) => PlotPoint;

const WIDTH = 460;
const HEIGHT = 290;
const RESOLUTION = 3;
const PADDING = 38;
const KM_PER_DEGREE = 111.195;
const INK = '#243b31';
export const PRINT_ROUTE_COLOURS = ['#23664f', '#984730'] as const;

function longitudeNear(longitude: number, reference: number) {
  return reference + ((longitude - reference + 540) % 360) - 180;
}

function routeExtent({ segments, bounds }: LegRoute) {
  const reference = bounds.from.longitude;
  let west = reference;
  let east = reference;
  let south = bounds.from.latitude;
  let north = bounds.from.latitude;
  for (const point of [...segments.flat(), bounds.to]) {
    const longitude = longitudeNear(point.longitude, reference);
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, point.latitude);
    north = Math.max(north, point.latitude);
  }
  const longitude = (west + east) / 2;
  const latitude = (north + south) / 2;
  const longitudeFactor = Math.max(0.001, Math.cos(latitude * Math.PI / 180));
  const degreesPerPixel = Math.max(
    (east - west) * longitudeFactor / (WIDTH - 2 * PADDING),
    (north - south) / (HEIGHT - 2 * PADDING),
    0.12 / HEIGHT,
  );
  return { reference, longitude, latitude, longitudeFactor, degreesPerPixel };
}

function drawLand(context: CanvasRenderingContext2D, basemap: PrintBasemap, project: Project) {
  context.fillStyle = '#eef0df';
  context.strokeStyle = '#b7c2ae';
  context.lineWidth = 0.85;
  for (const { geometry } of basemap.features) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    for (const polygon of polygons) {
      for (const offset of [-360, 0, 360]) {
        tracePolygon(context, polygon, project, offset);
      }
    }
  }
}

function tracePolygon(context: CanvasRenderingContext2D, polygon: Position[][], project: Project, offset: number) {
  const outline = polygon[0].map(([longitude, latitude]) => project(longitude, latitude, offset));
  if (outline.every(([x]) => x < 0) || outline.every(([x]) => x > WIDTH)
    || outline.every(([, y]) => y < 0) || outline.every(([, y]) => y > HEIGHT)) return;
  context.beginPath();
  for (const [index, ring] of polygon.entries()) {
    const points = index === 0 ? outline : ring.map(([longitude, latitude]) => project(longitude, latitude, offset));
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.closePath();
  }
  context.fill('evenodd');
  context.stroke();
}

function drawGuide(context: CanvasRenderingContext2D, latitude: number, y: number, align: 'left' | 'right') {
  context.strokeStyle = '#71897a';
  context.lineWidth = 1;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(0, y);
  context.lineTo(WIDTH, y);
  context.stroke();
  context.setLineDash([]);
  context.textAlign = align;
  const x = align === 'left' ? 9 : WIDTH - 9;
  const label = latitudeLabel(latitude);
  context.font = '600 13px sans-serif';
  context.lineWidth = 3;
  context.lineJoin = 'round';
  context.strokeStyle = '#fff';
  context.strokeText(label, x, y - 5);
  context.fillStyle = INK;
  context.fillText(label, x, y - 5);
}

function drawMapKey(context: CanvasRenderingContext2D, kmPerPixel: number) {
  const target = 78 * kmPerPixel;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const units = [5, 2, 1].find(value => value * magnitude <= target) ?? 1;
  const kilometres = units * magnitude;
  const scaleWidth = kilometres / kmPerPixel;
  context.textAlign = 'left';
  context.font = '600 13px sans-serif';
  context.fillStyle = INK;
  context.strokeStyle = INK;
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(12, HEIGHT - 17);
  context.lineTo(12, HEIGHT - 12);
  context.lineTo(12 + scaleWidth, HEIGHT - 12);
  context.lineTo(12 + scaleWidth, HEIGHT - 17);
  context.stroke();
  context.fillText(`${Number(kilometres.toPrecision(2))} km`, 12, HEIGHT - 21);

  context.textAlign = 'center';
  const right = WIDTH - 18;
  context.fillText('N', right, 16);
  context.beginPath();
  context.moveTo(right, 21);
  context.lineTo(right + 4, 31);
  context.lineTo(right, 29);
  context.lineTo(right - 4, 31);
  context.closePath();
  context.fill();
}

function drawMap(route: LegRoute, basemap: PrintBasemap, extent: ReturnType<typeof routeExtent>, degreesPerPixel: number, colour: string) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * RESOLUTION;
  canvas.height = HEIGHT * RESOLUTION;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw the route map.');
  context.scale(RESOLUTION, RESOLUTION);
  context.fillStyle = '#eaf2f3';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const project: Project = (longitude, latitude, offset = 0) => [
    WIDTH / 2 + (longitude + offset - extent.longitude) * extent.longitudeFactor / degreesPerPixel,
    HEIGHT / 2 - (latitude - extent.latitude) / degreesPerPixel,
  ];
  const plot = ({ longitude, latitude }: Observation) => project(longitudeNear(longitude, extent.reference), latitude);
  drawLand(context, basemap, project);
  for (const [index, point] of [route.bounds.from, route.bounds.to].entries()) {
    drawGuide(context, point.latitude, plot(point)[1], index === 0 ? 'left' : 'right');
  }
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  for (const segment of route.segments) {
    context.moveTo(...plot(segment[0]));
    for (const point of segment.slice(1)) context.lineTo(...plot(point));
  }
  context.strokeStyle = '#fff';
  context.lineWidth = 4.8;
  context.stroke();
  context.strokeStyle = colour;
  context.lineWidth = 2.9;
  context.stroke();
  const [startX, startY] = plot(route.bounds.from);
  context.beginPath();
  context.arc(startX, startY, 4.5, 0, 2 * Math.PI);
  context.fillStyle = '#fff';
  context.fill();
  context.lineWidth = 2;
  context.stroke();
  const [endX, endY] = plot(route.bounds.to);
  context.beginPath();
  context.moveTo(endX, endY - 5.5);
  context.lineTo(endX + 5.5, endY);
  context.lineTo(endX, endY + 5.5);
  context.lineTo(endX - 5.5, endY);
  context.closePath();
  context.fillStyle = colour;
  context.fill();
  context.strokeStyle = '#fff';
  context.lineWidth = 1.4;
  context.stroke();
  drawMapKey(context, degreesPerPixel * KM_PER_DEGREE);
  return canvas.toDataURL();
}

export function renderLegPrintMaps([left, right]: readonly [LegRoute, LegRoute], basemap: PrintBasemap): [string, string] {
  const leftExtent = routeExtent(left);
  const rightExtent = routeExtent(right);
  const scale = Math.max(leftExtent.degreesPerPixel, rightExtent.degreesPerPixel);
  return [
    drawMap(left, basemap, leftExtent, scale, PRINT_ROUTE_COLOURS[0]),
    drawMap(right, basemap, rightExtent, scale, PRINT_ROUTE_COLOURS[1]),
  ];
}
