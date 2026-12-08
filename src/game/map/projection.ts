import type { Vec2 } from '../types';

export interface MapBounds { minX: number; maxX: number; minZ: number; maxZ: number }
export const CITY_MAP_BOUNDS: MapBounds = { minX: -660, maxX: 660, minZ: -600, maxZ: 650 };
export const REGIONAL_MAP_BOUNDS: MapBounds = { minX: -2500, maxX: 2500, minZ: -2350, maxZ: 700 };

/** Aspect-preserving world-to-SVG projection; coordinates are not clamped. */
export function mapProjection(bounds: MapBounds, width: number, height: number, padding: number) {
  const scale = Math.min((width - 2 * padding) / (bounds.maxX - bounds.minX), (height - 2 * padding) / (bounds.maxZ - bounds.minZ));
  const centerX = (bounds.minX + bounds.maxX) / 2, centerZ = (bounds.minZ + bounds.maxZ) / 2;
  return { scale, x: (x: number) => width / 2 + (x - centerX) * scale,
    z: (z: number) => height / 2 + (z - centerZ) * scale };
}
export function inMapBounds(point: Vec2, bounds: MapBounds): boolean {
  return point.x >= bounds.minX && point.x <= bounds.maxX && point.z >= bounds.minZ && point.z <= bounds.maxZ;
}
/** Keep an off-screen destination on the mini-map edge without distorting its route. */
export function edgePin(x: number, y: number, centerX: number, centerY: number, radius: number): Vec2 {
  const dx = x - centerX, dz = y - centerY, distance = Math.hypot(dx, dz);
  return distance > radius ? { x: centerX + dx * radius / distance, z: centerY + dz * radius / distance } : { x, z: y };
}
