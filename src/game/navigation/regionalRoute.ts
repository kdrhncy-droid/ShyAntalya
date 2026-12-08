import type { Vec2 } from '../types';
import { findCityRoadPath } from './cityRoute';

type Corridor = 'west' | 'east' | 'north';

/** Connect the three represented highways to their real city-grid intersections. */
function access(point: Vec2): { corridor: Corridor; entry: Vec2; projection: Vec2 } | null {
  if (point.x < -600) return { corridor: 'west', entry: { x: -600, z: 220 }, projection: { x: point.x, z: 220 } };
  if (point.x > 600) return { corridor: 'east', entry: { x: 600, z: -110 }, projection: { x: point.x, z: -110 } };
  if (point.z < -550) return { corridor: 'north', entry: { x: 0, z: -550 }, projection: { x: 0, z: point.z } };
  return null;
}

export function findRegionalRoadPath(from: Vec2, to: Vec2): Vec2[] {
  const start = access(from);
  const end = access(to);
  if (!start && !end) return findCityRoadPath(from, to);
  const points: Vec2[] = [];
  const append = (...items: Vec2[]) => {
    for (const p of items) {
      const last = points[points.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 0.01) points.push({ ...p });
    }
  };
  if (start && end && start.corridor === end.corridor) {
    append(from, start.projection, end.projection, to);
  } else {
    if (start) append(from, start.projection, start.entry);
    append(...findCityRoadPath(start?.entry ?? from, end?.entry ?? to));
    if (end) append(end.projection, to);
  }
  if (points.length === 1) points.push({ ...to });
  return points;
}
