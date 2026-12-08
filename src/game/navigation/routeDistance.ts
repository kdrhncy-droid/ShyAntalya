import type { Vec2 } from '../types';

/** Distance to the projected route plus the remaining polyline; does not change arrival detection. */
export function remainingRouteDistance(player: Vec2, route: readonly Vec2[]): number {
  if (route.length === 0) return 0;
  if (route.length === 1) return Math.hypot(player.x - route[0].x, player.z - route[0].z);
  let bestDistance = Infinity, bestRemaining = 0, suffix = 0;
  for (let i = route.length - 2; i >= 0; i--) {
    const a = route[i], b = route[i+1], dx = b.x-a.x, dz = b.z-a.z;
    const length = Math.hypot(dx, dz);
    const t = length ? Math.max(0, Math.min(1, ((player.x-a.x)*dx + (player.z-a.z)*dz)/(length*length))) : 0;
    const distance = Math.hypot(player.x - (a.x+t*dx), player.z - (a.z+t*dz));
    // If segments meet at the same point, prefer the later segment to avoid adding a loop already travelled.
    if (distance < bestDistance - 1e-8) { bestDistance = distance; bestRemaining = suffix + (1-t)*length; }
    suffix += length;
  }
  return bestDistance + bestRemaining;
}
