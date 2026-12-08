import type { CompanyState, Vec2 } from '../types';

export interface InjuryState { health: number; pedestrianIncidents: number; trafficInjuries: number; medicalVisits: number; }
export const ACCIDENT_EVENT = 'antalya:accident';
export type AccidentEvent = { type: 'pedestrian' | 'player'; speedKmh: number };
export function initialInjuryState(): InjuryState { return { health: 100, pedestrianIncidents: 0, trafficInjuries: 0, medicalVisits: 0 }; }
export function normalizeInjuryState(value: unknown): InjuryState {
  const raw = value && typeof value === 'object' ? value as Partial<InjuryState> : {};
  const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(1_000_000, Math.floor(n))) : 0;
  return { health: typeof raw.health === 'number' && Number.isFinite(raw.health) ? Math.min(100, Math.max(0, raw.health)) : 100,
    pedestrianIncidents: count(raw.pedestrianIncidents), trafficInjuries: count(raw.trafficInjuries), medicalVisits: count(raw.medicalVisits) };
}
/** Continuous point-to-segment distance prevents a fast vehicle skipping over an NPC between frames. */
export function sweptDistance(a: Vec2, b: Vec2, p: Vec2): number {
  const dx = b.x - a.x, dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSq)) : 0;
  return Math.hypot(a.x + t * dx - p.x, a.z + t * dz - p.z);
}
export function applyAccident(state: CompanyState, event: AccidentEvent): CompanyState {
  if (!Number.isFinite(event.speedKmh) || event.speedKmh < 8) return state;
  const current = state.injury;
  if (event.type === 'pedestrian') {
    const fine = Math.min(Math.max(0, state.money), Math.max(250, Math.round(event.speedKmh * 30)));
    return { ...state, money: state.money - fine, totalFinesPaid: state.totalFinesPaid + fine, injury: { ...current, pedestrianIncidents: current.pedestrianIncidents + 1 } };
  }
  const damage = Math.min(70, Math.max(8, Math.round(event.speedKmh * 0.8)));
  return { ...state, injury: { ...current, health: Math.max(0, current.health - damage), trafficInjuries: current.trafficInjuries + 1 } };
}
/** Treatment requires arrival at the hospital entrance; ambulance transport is not simulated. */
export function requestEmergencyCare(state: CompanyState, nearHospital: boolean): { state: CompanyState; error?: string } {
  if (!nearHospital) return { state, error: 'Tedavi için hastaneye yaklaşmalısın.' };
  if (state.injury.health >= 100) return { state, error: 'Tedavi gerekmiyor.' };
  const cost = 400;
  if (state.money < cost) return { state, error: 'Tedavi için 400 ₺ gerekli.' };
  return { state: { ...state, money: state.money - cost, injury: { ...state.injury, health: 100, medicalVisits: state.injury.medicalVisits + 1 } } };
}
