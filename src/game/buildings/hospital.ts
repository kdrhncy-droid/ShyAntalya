import * as THREE from 'three';

/** Fictional treatment point in a reserved city block, not a map of a real hospital. */
export const HOSPITAL = { name: 'Antalya Şehir Hastanesi', x: -540, z: -55, entranceX: -540, entranceZ: -37 } as const;

export function isHospitalDriveway(x: number, z: number): boolean {
  return Math.abs(x - HOSPITAL.x) < 11 && z >= HOSPITAL.z + 21 && z <= -5;
}

export function buildHospital(colliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>, resources: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group(); g.name = 'CityHospital'; g.position.set(HOSPITAL.x, 0.24, HOSPITAL.z);
  const wall = new THREE.MeshStandardMaterial({ color: '#e7ecee', roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1f4053', roughness: 0.65 });
  const red = new THREE.MeshStandardMaterial({ color: '#cf303d', roughness: 0.65 });
  const glass = new THREE.MeshStandardMaterial({ color: '#75c2d0', roughness: 0.25, transparent: true, opacity: 0.35, depthWrite: false });
  const floor = new THREE.MeshStandardMaterial({ color: '#b8c4c8', roughness: 0.9 });
  resources.push(wall, dark, red, glass, floor);
  function box(w: number,h: number,d: number,x: number,y: number,z: number,mat: THREE.Material) {
    const geometry = new THREE.BoxGeometry(w,h,d); resources.push(geometry); const mesh = new THREE.Mesh(geometry,mat); mesh.position.set(x,y,z); mesh.castShadow = true; g.add(mesh); return mesh;
  }
  box(54, .18, 49, 0, .09, 0, floor); // forecourt
  box(18, .12, 25, 0, .06, 35.5, floor); // driveway reaches the z=0 boulevard edge
  box(46, .2, 30, 0, .3, -4, wall);
  // Hollow ground floor with an open entrance and walkable waiting room.
  box(46, 7, .7, 0, 3.8, -19, wall);
  box(.7, 7, 30, -23, 3.8, -4, wall); box(.7, 7, 30, 23, 3.8, -4, wall);
  box(19.5, 7, .7, -13.25, 3.8, 11, wall); box(19.5, 7, .7, 13.25, 3.8, 11, wall);
  box(7, 2.5, .7, 0, 6.05, 11, wall);
  box(46, .45, 30, 0, 7.45, -4, dark);
  box(42, 6, 26, 0, 10.6, -6, wall); box(43, .4, 27, 0, 13.8, -6, dark);
  for (const x of [-17, -10, -3, 4, 11, 18]) box(4, 2.2, .15, x, 10.7, 7.05, glass);
  box(6.5, 3, .12, 0, 2.05, 10.9, glass);
  box(1, 5, .25, -25, 4.2, 8, red); box(4, 1, .25, -25, 4.2, 8.03, red);
  box(10, 1.2, 2, -11, .95, 2, dark); // reception
  for (const x of [5, 9, 13]) { box(2.7, .3, 1.2, x, .8, 5, dark); box(2.7, 1, .25, x, 1.35, 5.55, dark); }
  const canvas = document.createElement('canvas'); canvas.width=512; canvas.height=128;
  const c = canvas.getContext('2d'); if (c) { c.fillStyle='#b91c1c';c.fillRect(0,0,512,128);c.fillStyle='#fff';c.font='bold 34px sans-serif';c.textAlign='center';c.fillText('ANTALYA ŞEHİR HASTANESİ',256,55);c.font='bold 25px sans-serif';c.fillText('ACİL SERVİS · 7/24',256,95); }
  const texture = new THREE.CanvasTexture(canvas); const label = new THREE.MeshBasicMaterial({map:texture}); resources.push(texture,label);
  box(24, 2, .3, 0, 6.5, 11.5, label);
  const x=HOSPITAL.x,z=HOSPITAL.z;
  colliders.push({ minX:x-23,maxX:x+23,minZ:z-19.4,maxZ:z-18.6 },
    { minX:x-23.4,maxX:x-22.6,minZ:z-19,maxZ:z+11 }, { minX:x+22.6,maxX:x+23.4,minZ:z-19,maxZ:z+11 },
    { minX:x-23,maxX:x-3.5,minZ:z+10.6,maxZ:z+11.4 }, { minX:x+3.5,maxX:x+23,minZ:z+10.6,maxZ:z+11.4 },
    { minX:x-16,maxX:x-6,minZ:z+1,maxZ:z+3 });
  return g;
}
