/** 900° lock-to-lock steering wheel; the road wheels retain their own smaller angle. */
export function steeringWheelTarget(input: number): number {
  return -Math.max(-1, Math.min(1, input)) * (Math.PI * 2.5);
}
