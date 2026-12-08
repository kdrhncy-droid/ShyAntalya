import { ROAD_X, ROAD_Z } from '../antalyaData';
import type { Vec2 } from '../types';

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (values: readonly number[], value: number) =>
  values.reduce((best, next) => Math.abs(next - value) < Math.abs(best - value) ? next : best);

/** Project an endpoint to its nearest street, then connect via actual intersections. */
function roadAccess(pos: Vec2): Vec2 {
  const x = nearest(ROAD_X, pos.x);
  const z = nearest(ROAD_Z, pos.z);
  return Math.abs(pos.x - x) < Math.abs(pos.z - z)
    ? { x, z: pos.z }
    : { x: pos.x, z };
}

function intersections(point: Vec2): Vec2[] {
  const vertical = ROAD_X.includes(point.x as typeof ROAD_X[number]);
  const coords: readonly number[] = vertical ? ROAD_Z : ROAD_X;
  const value = vertical ? point.z : point.x;
  const below = [...coords].reverse().find((v) => v <= value) ?? coords[0];
  const above = coords.find((v) => v >= value) ?? coords[coords.length - 1];
  return [...new Set([below, above])].map((v) => vertical ? { x: point.x, z: v } : { x: v, z: point.z });
}

export function findCityRoadPath(from: Vec2, to: Vec2): Vec2[] {
  const start = roadAccess(from);
  const end = roadAccess(to);
  const candidates: Vec2[][] = [];
  if ((start.x === end.x && ROAD_X.some((x) => x === start.x)) ||
      (start.z === end.z && ROAD_Z.some((z) => z === start.z))) candidates.push([start, end]);
  for (const a of intersections(start)) {
    for (const b of intersections(end)) {
      // Both intermediate corners are intersections in the rectangular road grid.
      candidates.push([start, a, { x: b.x, z: a.z }, b, end]);
      candidates.push([start, a, { x: a.x, z: b.z }, b, end]);
    }
  }
  const length = (path: Vec2[]) => path.slice(1).reduce((sum, p, i) => sum + distance(path[i], p), 0);
  const best = candidates.reduce((a, b) => length(b) < length(a) ? b : a);
  const result: Vec2[] = [];
  for (const point of [from, ...best, to]) {
    if (!result.length || distance(result[result.length - 1], point) > 0.01) result.push({ ...point });
  }
  // Retain intersections along long streets for turn guidance and map display.
  for (let i = 1; i < result.length; i++) {
    const a = result[i - 1], b = result[i];
    const vertical = a.x === b.x && ROAD_X.some((x) => x === a.x);
    const horizontal = a.z === b.z && ROAD_Z.some((z) => z === a.z);
    const coords: readonly number[] = vertical ? ROAD_Z : horizontal ? ROAD_X : [];
    const startValue = vertical ? a.z : a.x;
    const endValue = vertical ? b.z : b.x;
    const between = coords.filter((v) => v > Math.min(startValue, endValue) && v < Math.max(startValue, endValue));
    if (endValue < startValue) between.reverse();
    const points = between.map((v) => vertical ? { x: a.x, z: v } : { x: v, z: a.z });
    result.splice(i, 0, ...points);
    i += points.length;
  }
  // Guidance expects at least two points, even when already at the destination.
  if (result.length === 1) result.push({ ...to });
  return result;
}
