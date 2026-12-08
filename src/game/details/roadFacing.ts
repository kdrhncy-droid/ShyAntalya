import { ROAD_X, ROAD_Z } from '../antalyaData';
import type { Vec2 } from '../types';

/** Rotation of a model whose entrance faces local +Z, and distance to the road edge. */
export function getRoadFacing(pos: Vec2): { rotation: number; distance: number } {
  let best = { rotation: 0, distance: Infinity };
  for (const x of ROAD_X) {
    const distance = Math.abs(x - pos.x);
    if (distance < best.distance) best = { rotation: x > pos.x ? Math.PI / 2 : -Math.PI / 2, distance };
  }
  for (const z of ROAD_Z) {
    const distance = Math.abs(z - pos.z);
    if (distance <= best.distance) best = { rotation: z > pos.z ? 0 : Math.PI, distance };
  }
  return best;
}
