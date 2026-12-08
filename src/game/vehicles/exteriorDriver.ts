import * as THREE from 'three';
import type { VehicleId } from '../types';

/** Seated exterior driver, independent of the first-person cockpit rig. */
export function buildExteriorDriver(vehicleId: VehicleId, wheelRadius: number, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const truck = vehicleId === 'kamyonet';
  const high = vehicleId !== 'sahin' && vehicleId !== 'hatchback';
  const baseY = wheelRadius + (truck ? 0.72 : high ? 0.56 : 0.34);
  const x = truck ? -0.44 : -0.38;
  const z = truck ? -2.15 : vehicleId === 'panelvan' ? -1.05 : vehicleId === 'doblo' ? -0.64 : 0.0;
  const group = new THREE.Group(); group.name = 'ExteriorSeatedDriver';
  const seatMat = new THREE.MeshStandardMaterial({ color: '#202b39', roughness: 0.9 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#dca77e', roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#29201b', roughness: 0.9 });
  disposables.push(seatMat, vestMat, skinMat, hairMat);
  function box(w: number, h: number, d: number, mat: THREE.Material, px: number, py: number, pz: number) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat); m.position.set(px,py,pz); group.add(m); disposables.push(m.geometry); return m;
  }
  box(0.47, 0.68, 0.12, seatMat, x, baseY + 0.25, z + 0.24);
  box(0.38, 0.48, 0.23, vestMat, x, baseY + 0.20, z);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), skinMat);
  head.position.set(x, baseY + 0.56, z - 0.01); group.add(head); disposables.push(head.geometry);
  box(0.28, 0.08, 0.27, hairMat, x, baseY + 0.69, z);
  for (const side of [-1, 1]) {
    const arm = box(0.10, 0.10, 0.24, vestMat, x + side * 0.15, baseY + 0.27, z - 0.14);
    arm.rotation.x = -0.22;
    box(0.09, 0.09, 0.09, skinMat, x + side * 0.13, baseY + 0.26, z - 0.27);
  }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 16), seatMat);
  wheel.position.set(x, baseY + 0.27, z - 0.31);
  group.add(wheel); disposables.push(wheel.geometry);
  return group;
}
