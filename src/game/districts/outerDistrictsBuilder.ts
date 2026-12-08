import * as THREE from 'three';
import { OUTER_DISTRICTS } from './outerDistrictsData';

/** Lightweight district centers, arranged as stylized highway-connected settlements. */
export function buildOuterDistricts(
  world: THREE.Group,
  disposables: Array<{ dispose: () => void }>,
  colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
): void {
  const pavement = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 });
  const wall = new THREE.MeshStandardMaterial({ color: '#e7dfcb', roughness: 0.8 });
  const window = new THREE.MeshStandardMaterial({ color: '#47748c', roughness: 0.4 });
  const asphalt = new THREE.MeshStandardMaterial({ color: '#3c434b', roughness: 0.9 });
  const line = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  disposables.push(pavement, wall, window, asphalt, line);

  // Continue the existing three highways; their original tunnels remain untouched.
  for (const [x, z, width, depth] of [
    [-1840, 220, 1320, 16], [1840, -110, 1320, 16], [0, -1690, 16, 1220],
  ]) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), asphalt);
    road.position.set(x, 0.04, z);
    world.add(road);
    disposables.push(road.geometry);
  }
  for (const [axis, start, end, fixed] of [
    ['x', -2460, -1200, 220], ['x', 1200, 2460, -110], ['z', -2260, -1100, 0],
  ] as const) {
    for (let v = start; v <= end; v += 16) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? 7 : 0.25, 0.04, axis === 'x' ? 0.25 : 7), line);
      dash.position.set(axis === 'x' ? v : fixed, 0.1, axis === 'z' ? v : fixed);
      world.add(dash); disposables.push(dash.geometry);
    }
  }

  for (const district of OUTER_DISTRICTS) {
    const g = new THREE.Group();
    g.name = `district-${district.id}`;
    g.position.set(district.x, 0, district.z);
    // Local +Z is the roadside and local +X follows the highway.
    if (district.corridor === 'north') g.rotation.y = Math.PI / 2;
    const ground = new THREE.Mesh(new THREE.BoxGeometry(72, 0.18, 29), pavement);
    ground.position.set(0, 0.09, 21);
    g.add(ground); disposables.push(ground.geometry);
    const accent = new THREE.MeshStandardMaterial({ color: district.color, roughness: 0.65 });
    disposables.push(accent);
    for (let i = -1; i <= 1; i++) {
      const height = 5 + (i === 0 ? 3 : 0);
      const block = new THREE.Mesh(new THREE.BoxGeometry(15, height, 8), wall);
      block.position.set(i * 20, height / 2 + 0.18, 27);
      block.castShadow = true;
      g.add(block); disposables.push(block.geometry);
      const facade = new THREE.Mesh(new THREE.BoxGeometry(12, 1.4, 0.1), window);
      facade.position.set(i * 20, 2.7, 22.95);
      g.add(facade); disposables.push(facade.geometry);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.45, 8.6), accent);
      roof.position.set(i * 20, height + 0.4, 27);
      g.add(roof); disposables.push(roof.geometry);
      // Model rotation is 0 or a quarter turn; register corresponding world AABBs.
      const localX = i * 20;
      const x = district.x + (district.corridor === 'north' ? 27 : localX);
      const z = district.z + (district.corridor === 'north' ? -localX : 27);
      const halfX = district.corridor === 'north' ? 4 : 7.5;
      const halfZ = district.corridor === 'north' ? 7.5 : 4;
      colliders.push({ minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ });
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = district.color; ctx.fillRect(0, 0, 512, 8);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif';
    ctx.fillText(district.name.toLocaleUpperCase('tr-TR'), 256, 57);
    ctx.fillStyle = district.color; ctx.font = 'bold 23px sans-serif'; ctx.fillText(district.landmark, 256, 100);
    const texture = new THREE.CanvasTexture(canvas);
    const signMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), signMat);
    sign.position.set(0, 10, 22.85); sign.rotation.y = Math.PI;
    g.add(sign); disposables.push(texture, signMat, sign.geometry);
    world.add(g);
  }
}
