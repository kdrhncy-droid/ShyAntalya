export const HORN_EVENT = 'antalya:horn';
export function requestHorn(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(HORN_EVENT));
}
export function hearsHorn(source: { x: number; z: number }, listener: { x: number; z: number }, radius = 22): boolean {
  return Math.hypot(source.x - listener.x, source.z - listener.z) <= radius;
}
