import * as THREE from 'three';
import { ANTALYA_RESIDENTIAL_SITES } from '../buildings/buildingsData';

export interface PedestrianSidewalkSpec {
  axis: 'x' | 'z';
  fixed: number;
  min: number;
  max: number;
  speed: number;
}

/**
 * 60 strictly sidewalk-only pedestrian routes across Antalya.
 * Every route satisfies:
 * 1) |fixed - roadCoord| >= 9.6m for all ROAD_X / ROAD_Z (x: 120m, z: 110m aralıklarla)
 * 2) [min, max] remains strictly within a single city block (never crosses a road centerline).
 */
export const CITY_SIDEWALK_PEDESTRIAN_SPECS: PedestrianSidewalkSpec[] = [
  // Central 100. Yıl & Cumhuriyet Meydanı sidewalks (z = ±11, z = ±99)
  { axis: 'x', fixed: 11.2, min: -96, max: -14, speed: 1.55 },
  { axis: 'x', fixed: -11.2, min: -96, max: -14, speed: 1.65 },
  { axis: 'x', fixed: 11.2, min: 14, max: 96, speed: 1.72 },
  { axis: 'x', fixed: -11.2, min: 14, max: 96, speed: 1.48 },
  { axis: 'x', fixed: 11.2, min: 134, max: 206, speed: 1.60 },
  { axis: 'x', fixed: -11.2, min: 134, max: 206, speed: 1.52 },
  { axis: 'x', fixed: 11.2, min: -206, max: -134, speed: 1.68 },
  { axis: 'x', fixed: -11.2, min: -206, max: -134, speed: 1.58 },

  // Atatürk Caddesi & Kaleiçi / Üçkapılar sidewalks (x = ±11.2, x = 98.8, x = 121.2)
  { axis: 'z', fixed: 11.2, min: -96, max: -14, speed: 1.62 },
  { axis: 'z', fixed: -11.2, min: -96, max: -14, speed: 1.50 },
  { axis: 'z', fixed: 11.2, min: 14, max: 96, speed: 1.74 },
  { axis: 'z', fixed: -11.2, min: 14, max: 96, speed: 1.56 },
  { axis: 'z', fixed: 98.8, min: 14, max: 96, speed: 1.64 },
  { axis: 'z', fixed: 131.2, min: 14, max: 96, speed: 1.54 },
  { axis: 'z', fixed: 98.8, min: 124, max: 206, speed: 1.48 },
  { axis: 'z', fixed: 131.2, min: 124, max: 206, speed: 1.66 },

  // Sidewalks along z = 110 avenue (fixed at z = 98.8 and z = 121.2, NEVER 110.8!)
  { axis: 'x', fixed: 98.8, min: -96, max: -14, speed: 1.58 },
  { axis: 'x', fixed: 121.2, min: -96, max: -14, speed: 1.64 },
  { axis: 'x', fixed: 98.8, min: 14, max: 96, speed: 1.70 },
  { axis: 'x', fixed: 121.2, min: 14, max: 96, speed: 1.52 },
  { axis: 'x', fixed: 98.8, min: 134, max: 206, speed: 1.60 },
  { axis: 'x', fixed: 121.2, min: 134, max: 206, speed: 1.55 },
  { axis: 'x', fixed: 98.8, min: -206, max: -134, speed: 1.62 },
  { axis: 'x', fixed: 121.2, min: -206, max: -134, speed: 1.49 },

  // Sidewalks along z = -110 avenue (MarkAntalya, 07 Oto Galeri, Eski Sanayi)
  { axis: 'x', fixed: -98.8, min: -96, max: -14, speed: 1.66 },
  { axis: 'x', fixed: -121.2, min: -96, max: -14, speed: 1.54 },
  { axis: 'x', fixed: -98.8, min: 14, max: 96, speed: 1.61 },
  { axis: 'x', fixed: -121.2, min: 14, max: 96, speed: 1.57 },
  { axis: 'x', fixed: -98.8, min: 134, max: 206, speed: 1.68 },
  { axis: 'x', fixed: -121.2, min: 134, max: 206, speed: 1.52 },
  { axis: 'x', fixed: -98.8, min: -206, max: -134, speed: 1.59 },
  { axis: 'x', fixed: -121.2, min: -206, max: -134, speed: 1.63 },

  // Doğu Garajı Kültür & Ticaret Merkezi + Nekropol plaza pedestrians (block x: 124..206, z: -96..-14)
  { axis: 'x', fixed: -24.0, min: 130, max: 202, speed: 1.45 },
  { axis: 'z', fixed: 142.0, min: -92, max: -22, speed: 1.52 },
  { axis: 'z', fixed: 196.0, min: -92, max: -22, speed: 1.56 },

  // Akdeniz Sanayi Sitesi internal yard & sidewalk pedestrians (block x: 124..206, z: -316..-234)
  { axis: 'x', fixed: -231.2, min: 134, max: 204, speed: 1.50 },
  { axis: 'x', fixed: -275.0, min: 148, max: 202, speed: 1.38 },
  { axis: 'z', fixed: 142.0, min: -308, max: -236, speed: 1.44 },

  // Eski Sanayi Çarşısı internal yard pedestrians (block x: -96..-14, z: -206..-124)
  { axis: 'x', fixed: -165.0, min: -84, max: -26, speed: 1.42 },
  { axis: 'z', fixed: -28.0, min: -198, max: -130, speed: 1.51 },

  // Kepez & Varsak Sanayi + Kardeşler Küçük Esnaf Galeri pedestrians
  { axis: 'x', fixed: -341.2, min: -316, max: -254, speed: 1.54 },
  { axis: 'x', fixed: -231.2, min: -206, max: -134, speed: 1.48 },

  // Lara & Akdeniz Premier VIP Galeri sidewalks (block x: 234..316, z: 124..206)
  { axis: 'x', fixed: 208.8, min: 254, max: 316, speed: 1.62 },
  { axis: 'x', fixed: 231.2, min: 254, max: 316, speed: 1.56 },
  { axis: 'z', fixed: 228.8, min: 124, max: 206, speed: 1.65 },
  { axis: 'z', fixed: 208.8, min: 124, max: 206, speed: 1.58 },

  // Konyaaltı Beach & Sahil Bandı sidewalks (z = 231.2, z = 318.8, z = 341.2)
  { axis: 'x', fixed: 231.2, min: -316, max: -254, speed: 1.72 },
  { axis: 'x', fixed: 231.2, min: -206, max: -134, speed: 1.66 },
  { axis: 'x', fixed: 231.2, min: -96, max: -14, speed: 1.60 },
  { axis: 'x', fixed: 231.2, min: 14, max: 96, speed: 1.68 },
  { axis: 'x', fixed: 318.8, min: -206, max: -134, speed: 1.75 },
  { axis: 'x', fixed: 341.2, min: -206, max: -134, speed: 1.64 },
  { axis: 'x', fixed: 318.8, min: 134, max: 206, speed: 1.59 },
  { axis: 'x', fixed: 341.2, min: 134, max: 206, speed: 1.69 },

  // Dokuma, Kepez & Muratpaşa residential site sidewalks
  { axis: 'z', fixed: -208.8, min: -206, max: -124, speed: 1.57 },
  { axis: 'z', fixed: -228.8, min: -206, max: -124, speed: 1.51 },
  { axis: 'z', fixed: -208.8, min: 14, max: 96, speed: 1.63 },
  { axis: 'z', fixed: -228.8, min: 14, max: 96, speed: 1.55 },
  { axis: 'x', fixed: -208.8, min: -96, max: -14, speed: 1.61 },
  { axis: 'x', fixed: -231.2, min: 14, max: 96, speed: 1.53 },
];

/**
 * Removes any streetlamp position that falls within `minDistanceM` (default 4.8m)
 * of any palm tree or major driveway entrance so trees and streetlights never intersect.
 */
export function filterNonOverlappingLamps<T extends { x: number; z: number }>(
  lampPositions: T[],
  palmPositions: { x: number; z: number }[],
  minDistanceM = 4.8,
): T[] {
  const minDistSq = minDistanceM * minDistanceM;
  return lampPositions.filter((lamp) => {
    for (let i = 0; i < palmPositions.length; i++) {
      const p = palmPositions[i];
      const dx = lamp.x - p.x;
      const dz = lamp.z - p.z;
      if (dx * dx + dz * dz < minDistSq) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Builds the 8 Walled Residential Gated Communities (Siteler) across Antalya
 * with perimeter walls, wrought-iron railings, security gatehouses, barrier arms,
 * asphalt driveways connected to the avenue, parked tenant cars, swimming pools,
 * and landscaped gardens.
 */
export function buildWalledResidentialSitesAndGardens(
  worldGroup: THREE.Group,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] },
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number }[],
): void {
  const pillarCapMat = new THREE.MeshStandardMaterial({ color: 0xc27a58, roughness: 0.7 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  const drivewayMat = new THREE.MeshStandardMaterial({ color: 0x28303d, roughness: 0.9 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 });
  const poolBorderMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const boothMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const pergolaMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  const carPalette = [0xf8fafc, 0x1e293b, 0xdc2626, 0x2563eb, 0x94a3b8, 0xeab308];

  disposables.materials.push(
    pillarCapMat,
    railMat,
    drivewayMat,
    lineMat,
    grassMat,
    poolBorderMat,
    poolWaterMat,
    boothMat,
    pergolaMat,
  );

  for (let idx = 0; idx < ANTALYA_RESIDENTIAL_SITES.length; idx++) {
    const site = ANTALYA_RESIDENTIAL_SITES[idx];
    const g = new THREE.Group();
    g.position.set(site.x, 0.24, site.z);

    const wallMat = new THREE.MeshStandardMaterial({ color: site.wallColor, roughness: 0.85 });
    disposables.materials.push(wallMat);

    const W = site.width;
    const D = site.depth;
    const halfW = W / 2;
    const halfD = D / 2;

    // 1. Landscaped inner garden lawn
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 0.14, D - 1.2), grassMat);
    lawn.position.set(0, 0.07, 0);
    lawn.receiveShadow = true;
    g.add(lawn);

    // 2. Driveway connection toward site.drivewayPos
    const dx = site.drivewayPos.x - site.x;
    const dz = site.drivewayPos.z - site.z;
    const gateOnZ = Math.abs(dz) >= Math.abs(dx);
    const gateSign = gateOnZ ? Math.sign(dz || 1) : Math.sign(dx || 1);

    // Internal parking lot pad + driveway leading out to the road edge
    const apronLength = gateOnZ ? Math.abs(dz) + 12 : Math.abs(dx) + 12;
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(gateOnZ ? 9.5 : apronLength, 0.16, gateOnZ ? apronLength : 9.5),
      drivewayMat,
    );
    apron.position.set(
      gateOnZ ? 0 : (gateSign * apronLength) / 2,
      0.08,
      gateOnZ ? (gateSign * apronLength) / 2 : 0,
    );
    apron.receiveShadow = true;
    g.add(apron);

    // 3. Perimeter Compound Walls with a 9m security gate opening on the driveway side
    const wallH = 1.45;
    if (gateOnZ) {
      // Back wall (full)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, 0.45), wallMat);
      backWall.position.set(0, wallH / 2, -gateSign * halfD);
      g.add(backWall);

      // Left & Right walls (full)
      for (const s of [-1, 1]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH, D), wallMat);
        sideWall.position.set(s * halfW, wallH / 2, 0);
        g.add(sideWall);
      }

      // Front wall split around 9m gate
      const segW = (W - 9) / 2;
      for (const s of [-1, 1]) {
        const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, 0.45), wallMat);
        frontSeg.position.set(s * (halfW - segW / 2), wallH / 2, gateSign * halfD);
        g.add(frontSeg);
      }
    } else {
      // Top & bottom Z walls (full)
      for (const s of [-1, 1]) {
        const zWall = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, 0.45), wallMat);
        zWall.position.set(0, wallH / 2, s * halfD);
        g.add(zWall);
      }
      // Opposite X wall (full)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH, D), wallMat);
      backWall.position.set(-gateSign * halfW, wallH / 2, 0);
      g.add(backWall);

      // Front X wall split around 9m gate
      const segD = (D - 9) / 2;
      for (const s of [-1, 1]) {
        const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH, segD), wallMat);
        frontSeg.position.set(gateSign * halfW, wallH / 2, s * (halfD - segD / 2));
        g.add(frontSeg);
      }
    }

    // Corner decorative stone pillars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.85), pillarCapMat);
        pillar.position.set(sx * halfW, 0.95, sz * halfD);
        g.add(pillar);
      }
    }

    // 4. Security Gatehouse (`Güvenlik Kulübesi`) & Red/White Barrier Arm at the entrance
    const gateX = gateOnZ ? 5.6 : gateSign * (halfW - 1.5);
    const gateZ = gateOnZ ? gateSign * (halfD - 1.5) : 5.6;
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 2.4), boothMat);
    booth.position.set(gateX, 1.25, gateZ);
    g.add(booth);

    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    disposables.materials.push(barrierMat);
    const barrierArm = new THREE.Mesh(
      new THREE.BoxGeometry(gateOnZ ? 4.2 : 0.18, 0.15, gateOnZ ? 0.18 : 4.2),
      barrierMat,
    );
    barrierArm.position.set(
      gateOnZ ? 0 : gateSign * halfW,
      1.15,
      gateOnZ ? gateSign * halfD : 0,
    );
    g.add(barrierArm);

    // Apartment block in the rear of the compound, away from its gate and parking.
    const blockW = 14;
    const blockD = 12;
    const blockH = site.hasPool ? 14 : 11;
    const blockX = gateOnZ ? -W * 0.25 : -gateSign * W * 0.30;
    const blockZ = gateOnZ ? -gateSign * D * 0.30 : -D * 0.25;
    const blockMat = new THREE.MeshStandardMaterial({ color: site.wallColor, roughness: 0.8 });
    const windowMat = new THREE.MeshStandardMaterial({ color: '#47748c', roughness: 0.35, metalness: 0.15 });
    disposables.materials.push(blockMat, windowMat);
    const block = new THREE.Mesh(new THREE.BoxGeometry(blockW, blockH, blockD), blockMat);
    block.position.set(blockX, blockH / 2, blockZ);
    block.castShadow = true;
    g.add(block);
    const addCollider = (x: number, z: number, width: number, depth: number) => {
      colliders.push({ minX: site.x + x - width / 2, maxX: site.x + x + width / 2,
        minZ: site.z + z - depth / 2, maxZ: site.z + z + depth / 2 });
    };
    addCollider(blockX, blockZ, blockW, blockD);
    if (gateOnZ) {
      addCollider(0, -gateSign * halfD, W, 0.45);
      for (const side of [-1, 1]) {
        addCollider(side * halfW, 0, 0.45, D);
        const width = (W - 9) / 2;
        addCollider(side * (halfW - width / 2), gateSign * halfD, width, 0.45);
      }
    } else {
      addCollider(-gateSign * halfW, 0, 0.45, D);
      for (const side of [-1, 1]) {
        addCollider(0, side * halfD, W, 0.45);
        const depth = (D - 9) / 2;
        addCollider(gateSign * halfW, side * (halfD - depth / 2), 0.45, depth);
      }
    }
    for (let floor = 0; floor < Math.floor(blockH / 3); floor++) {
      for (const wx of [-4.5, 0, 4.5]) {
        const window = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 0.08), windowMat);
        window.position.set(blockX + wx, 2 + floor * 3, blockZ + blockD / 2 + 0.05);
        g.add(window);
      }
    }

    // 5. Swimming Pool (for luxury sites) & Wooden Pergola Kamelya
    if (site.hasPool) {
      const poolX = gateOnZ ? -W * 0.24 : 0;
      const poolZ = gateOnZ ? 0 : -D * 0.24;
      const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.22, 6.8), poolBorderMat);
      poolDeck.position.set(poolX, 0.11, poolZ);
      g.add(poolDeck);

      const poolWater = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 5.2), poolWaterMat);
      poolWater.position.set(poolX, 0.13, poolZ);
      g.add(poolWater);
    }

    // Wooden Kamelya / Gazebo in garden
    const gazeboX = gateOnZ ? W * 0.25 : 0;
    const gazeboZ = gateOnZ ? -gateSign * (D * 0.22) : D * 0.25;
    const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.2, 4), pergolaMat);
    gazeboRoof.position.set(gazeboX, 2.7, gazeboZ);
    gazeboRoof.rotation.y = Math.PI / 4;
    g.add(gazeboRoof);

    // 6. Site Parking Lot with Marked Bays & Parked Resident Cars
    if (site.parkedCarsCount > 0) {
      const lotX = gateOnZ ? W * 0.24 : -gateSign * (W * 0.22);
      const lotZ = gateOnZ ? gateSign * (D * 0.18) : -D * 0.24;
      const parkingPad = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.18, 7.5), drivewayMat);
      parkingPad.position.set(lotX, 0.09, lotZ);
      g.add(parkingPad);

      const carSlots = Math.min(4, site.parkedCarsCount);
      for (let c = 0; c < carSlots; c++) {
        const carX = lotX - ((carSlots - 1) * 3.6) / 2 + c * 3.6;
        const carMat = new THREE.MeshStandardMaterial({
          color: carPalette[(idx + c) % carPalette.length],
          roughness: 0.3,
          metalness: 0.4,
        });
        disposables.materials.push(carMat);
        const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 4.1), carMat);
        carBody.position.set(carX, 0.72, lotZ);
        carBody.castShadow = true;
        g.add(carBody);

        const carCabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 2.2), boothMat);
        carCabin.position.set(carX, 1.45, lotZ - 0.15);
        g.add(carCabin);
      }
    }

    worldGroup.add(g);
  }
}

/** Distribute walkers along each safe route rather than stacking them at its midpoint. */
export function distributeSidewalkPedestrians(specs: PedestrianSidewalkSpec[], perRoute = 2) {
  const count = Math.max(1, Math.min(4, Math.floor(perRoute)));
  return specs.flatMap(spec => Array.from({ length: count }, (_, index) => ({
    ...spec,
    pos: spec.min + (spec.max - spec.min) * (index + 1) / (count + 1),
    targetShopIndex: undefined,
  })));
}
