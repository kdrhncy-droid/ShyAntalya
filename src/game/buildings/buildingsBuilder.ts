import * as THREE from 'three';
import { ANTALYA_AUTO_GALLERIES, ANTALYA_SANAYI_COMPLEXES } from './buildingsData';

export function createBuildingSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string,
  maxAniso: number = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 56);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(subtitle, 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an expanded, large-scale 07 Akaryakıt Fuel Station Complex:
 * - 38m x 30m paved forecourt + entry/exit driveway aprons
 * - Massive 6-pump double-island yellow/navy canopy
 * - Tall illuminated LED Fuel Price Totem (BENZİN / MOTORİN / LPG)
 * - 2-story 07 Market & Espresso Kafe building
 * - Automatic Car Wash Tunnel & Air/Water Service Station
 */
export function buildExpandedFuelStationLot(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const forecourtMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.8 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#EAB308',
    roughness: 0.3,
    metalness: 0.25,
  });
  const canopyTrimMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.4,
  });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.38 });
  const pumpMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.35,
    metalness: 0.45,
  });
  const pumpAccentMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#D97706',
    emissiveIntensity: 0.3,
  });
  const kioskMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0EA5E9',
    emissive: '#38BDF8',
    emissiveIntensity: 0.28,
    roughness: 0.18,
  });
  const washMat = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.4 });

  // 1. Expanded 38m x 30m paved forecourt + road connection driveway apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 30), forecourtMat);
  apron.position.set(0, 0.08, 0);
  apron.receiveShadow = true;
  g.add(apron);

  const driveway = new THREE.Mesh(new THREE.BoxGeometry(22, 0.15, 10), forecourtMat);
  driveway.position.set(0, 0.075, 18);
  driveway.receiveShadow = true;
  g.add(driveway);

  // 2. Massive 22m x 13m high canopy with dark navy fascia & glowing underside lights
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(22.4, 1.25, 13.4), canopyMat);
  canopy.position.set(-2.5, 5.6, 1.2);
  canopy.castShadow = true;
  g.add(canopy);

  const canopyTopTrim = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.42, 13.8), canopyTrimMat);
  canopyTopTrim.position.set(-2.5, 6.3, 1.2);
  g.add(canopyTopTrim);

  // 6 sturdy canopy pillars & 6 fuel dispenser pumps across 2 parallel islands
  for (const px of [-9.5, -2.5, 4.5]) {
    const islandPad = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 10.6), padMat);
    islandPad.position.set(px, 0.18, 1.2);
    g.add(islandPad);

    for (const pz of [-2.4, 4.8]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 5.4, 8), pillarMat);
      pillar.position.set(px, 2.75, pz);
      g.add(pillar);

      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.1, 0.8), pumpMat);
      pump.position.set(px, 1.25, pz * 0.55 + 0.6);
      g.add(pump);

      const pumpHeader = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.84), pumpAccentMat);
      pumpHeader.position.set(px, 2.2, pz * 0.55 + 0.6);
      g.add(pumpHeader);
    }
  }

  // 3. Large 2-Story 07 Market & Kafe Building at the rear (-Z)
  const marketBldg = new THREE.Mesh(new THREE.BoxGeometry(20, 5.4, 6.8), kioskMat);
  marketBldg.position.set(-3.2, 2.7, -10.4);
  marketBldg.castShadow = true;
  g.add(marketBldg);

  const marketGlass = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.4, 0.2), glassMat);
  marketGlass.position.set(-3.2, 1.7, -6.95);
  g.add(marketGlass);

  // 4. Dedicated Automatic Car Wash Tunnel Bay on the right (+X)
  const washBay = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 11.5), washMat);
  washBay.position.set(13.2, 2.2, -3.5);
  washBay.castShadow = true;
  g.add(washBay);

  const washBrushL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 3.6, 10),
    new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.6 })
  );
  washBrushL.position.set(11.1, 2.0, 1.2);
  const washBrushR = washBrushL.clone();
  washBrushR.position.set(15.3, 2.0, 1.2);
  g.add(washBrushL, washBrushR);

  // 5. Tall Roadside Fuel Price Totem Pylon
  const totemBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 0.7), canopyTrimMat);
  totemBody.position.set(14.8, 3.8, 10.5);
  g.add(totemBody);

  const totemTex = createBuildingSignTexture(
    '07 AKARYAKIT · 7/24',
    'MOTORİN · BENZİN · OTO YIKAMA',
    '#0F172A',
    '#FACC15',
    maxAniso
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: totemTex,
    emissive: '#FACC15',
    emissiveMap: totemTex,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  const frontSign = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.25, 0.25), signMat);
  frontSign.position.set(-2.5, 5.7, 8.0);
  g.add(frontSign);

  const backSign = frontSign.clone();
  backSign.position.set(-2.5, 5.7, -5.6);
  backSign.rotation.y = Math.PI;
  g.add(backSign);

  return g;
}

/**
 * Builds the authentic Antalya Doğu Garajı Complex:
 * - Stepped terracotta & stone Doğu Garajı Kültür ve Ticaret Merkezi
 * - Glass-roofed Antalya Nekropol Müzesi archaeological pavilion
 * - Doğu Garajı City Bus & Minibus Terminal Bays with parked buses & asphalt bus loop
 * - AntRay Tramway Platform canopy along Ali Çetinkaya Cd.
 */
export function buildAuthenticDoguGarajiComplex(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();

  const plazaMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.82 });
  const busApronMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.86 });
  const stoneFacadeMat = new THREE.MeshStandardMaterial({ color: '#D6CFC2', roughness: 0.78 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.7 });
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    transparent: true,
    opacity: 0.52,
    roughness: 0.14,
    metalness: 0.1,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.38,
    metalness: 0.65,
  });

  // 1. Massive 44m x 38m Open Public Plaza & Asphalt Bus Terminal Loop
  const plazaBase = new THREE.Mesh(new THREE.BoxGeometry(44, 0.18, 38), plazaMat);
  plazaBase.position.set(0, 0.09, 0);
  plazaBase.receiveShadow = true;
  g.add(plazaBase);

  const busLoop = new THREE.Mesh(new THREE.BoxGeometry(42, 0.2, 14), busApronMat);
  busLoop.position.set(0, 0.11, -13);
  busLoop.receiveShadow = true;
  g.add(busLoop);

  // 2. Stepped Doğu Garajı Kültür & Ticaret Merkezi Amphitheater Complex
  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(28, 4.2, 16), stoneFacadeMat);
  tier1.position.set(-5, 2.2, 5);
  tier1.castShadow = true;
  g.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(22, 3.8, 12), terracottaMat);
  tier2.position.set(-5, 6.2, 6);
  tier2.castShadow = true;
  g.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 8.5), stoneFacadeMat);
  tier3.position.set(-5, 9.7, 7);
  tier3.castShadow = true;
  g.add(tier3);

  // 3. Antalya Nekropol Müzesi Protective Glass Canopy & Sunken Archaeological Columns
  const nekropolFrame = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.4, 15.5), steelMat);
  nekropolFrame.position.set(14, 4.8, 5);
  g.add(nekropolFrame);

  const nekropolGlass = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassDomeMat);
  nekropolGlass.scale.set(6.4, 4.6, 7.4);
  nekropolGlass.position.set(14, 0.4, 5);
  g.add(nekropolGlass);

  for (const [cx, cz] of [
    [11, 1],
    [17, 1],
    [11, 9],
    [17, 9],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 3.6, 10), stoneFacadeMat);
    col.position.set(cx, 1.9, cz);
    g.add(col);
  }

  // 4. Doğu Garajı Bus & Dolmuş Peron Canopy + 2 Parked Red-White Antalya City Buses
  const peronCanopy = new THREE.Mesh(new THREE.BoxGeometry(26, 0.45, 5.2), steelMat);
  peronCanopy.position.set(-6, 4.4, -10.5);
  g.add(peronCanopy);

  const busBodyMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4 });
  const busStripeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  for (const bx of [-12, 2]) {
    const bus = new THREE.Group();
    bus.position.set(bx, 0.2, -14.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.2, 2.8, 2.65), busBodyMat);
    body.position.y = 1.6;
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.9, 2.7), busStripeMat);
    roofStripe.position.y = 2.4;
    bus.add(body, roofStripe);
    g.add(bus);
  }

  // AntRay platform at the avenue edge, with a canopy and platform name.
  const tramPlatform = new THREE.Mesh(new THREE.BoxGeometry(5, 0.35, 23), plazaMat);
  tramPlatform.position.set(35, 0.18, 0);
  const tramRoof = new THREE.Mesh(new THREE.BoxGeometry(5, 0.35, 16), steelMat);
  tramRoof.position.set(35, 3.8, 0);
  g.add(tramPlatform, tramRoof);
  for (const z of [-6, 6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.8, 0.25), steelMat);
    post.position.set(33, 1.9, z);
    g.add(post);
  }

  // 5. Illuminated Main complex signs
  const mainSignTex = createBuildingSignTexture(
    'DOĞU GARAJI KÜLTÜR & TİCARET MERKEZİ',
    'NEKROPOL MÜZESİ · ANTRAY & OTOBÜS PERONLARI',
    '#881337',
    '#FDE047',
    maxAniso
  );
  disposables.push(mainSignTex);
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(20, 2.4, 0.35),
    new THREE.MeshStandardMaterial({
      map: mainSignTex,
      emissive: '#FACC15',
      emissiveMap: mainSignTex,
      emissiveIntensity: 0.38,
    })
  );
  mainSign.position.set(-5, 12.4, 3.2);
  g.add(mainSign);

  const backSign = mainSign.clone();
  backSign.position.set(-5, 12.4, 10.8);
  backSign.rotation.y = Math.PI;
  g.add(backSign);

  return g;
}

/**
 * Builds the 3 multi-shop Sanayi Sitesi complexes across Antalya:
 * - Expands Akdeniz Sanayi Sitesi (180, -275) with adjacent specialist blocks (Lastikçi, Oto Elektrik, Kaporta/Boya, Egzoz/Yedek Parça), asphalt internal streets, open-hood cars on jacks, tire stacks, and mechanics!
 * - Builds Antalya Eski Sanayi Çarşısı (-55, -165) and Kepez/Varsak Ticari Sanayi Sitesi (-275, -385) with full driveways.
 */
export function buildMultiShopSanayiComplexes(
  worldGroup: THREE.Group,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: { minX: number; maxX: number; minZ: number; maxZ: number }[],
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'AntalyaMultiShopSanayiComplexes';

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.9 });
  const jackMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4, metalness: 0.5 });

  const subShopBlocks = [
    {
      title: '07 TOROS LASTİKÇİ & ROT-BALANS',
      subtitle: 'MİCHELİN · LASSA · JANT DÜZELTME',
      bg: '#0C4A6E',
      accent: '#38BDF8',
      offsetX: -24,
      offsetZ: -2,
      carColor: 0x0284c7,
    },
    {
      title: 'AKDENİZ OTO ELEKTRİK & AKÜ',
      subtitle: 'XENON FAR · MARŞ-ŞARJ · ECU YAZILIM',
      bg: '#1E3A8A',
      accent: '#FACC15',
      offsetX: 24,
      offsetZ: -2,
      carColor: 0x10b981,
    },
    {
      title: 'FIRIN BOYA, KAPORTA & EGZOZ',
      subtitle: 'METALİK BOYA · CAM FİLMİ · ÖZEL PLAKA',
      bg: '#064E3B',
      accent: '#34D399',
      offsetX: -24,
      offsetZ: 18,
      carColor: 0xf97316,
    },
    {
      title: '07 YEDEK PARÇA & AĞIR BAKIM',
      subtitle: 'ŞANZIMAN · FREN · TURBO REVİZYON',
      bg: '#7C2D12',
      accent: '#FDBA74',
      offsetX: 24,
      offsetZ: 18,
      carColor: 0xe11d48,
    },
    {
      title: 'CEMAL USTA MOTOR & MEKANİK',
      subtitle: 'MOTOR · FREN · ŞANZIMAN',
      bg: '#78350F', accent: '#FBBF24', offsetX: -24, offsetZ: -22, carColor: 0x64748b,
    },
    {
      title: '07 MODİFİYE & OTO KUAFÖR',
      subtitle: 'MODİFİYE · KÖPÜKLÜ YIKAMA',
      bg: '#164E63', accent: '#67E8F9', offsetX: 24, offsetZ: -22, carColor: 0x8b5cf6,
    },
  ];

  for (const complex of ANTALYA_SANAYI_COMPLEXES) {
    const cg = new THREE.Group();
    cg.position.set(complex.x, 0.24, complex.z);

    // Wide Asphalt Internal Sanayi Street & Driveway connecting North-South to the avenues
    const streetApron = new THREE.Mesh(new THREE.BoxGeometry(72, 0.14, 96), asphaltMat);
    streetApron.position.set(0, 0.07, 0);
    streetApron.receiveShadow = true;
    cg.add(streetApron);

    // Entry Arch Gantry at the driveway entrance (+Z side facing road)
    const archTex = createBuildingSignTexture(
      complex.name.toUpperCase(),
      'LASTİK · ELEKTRİK · MOTOR · BOYA · EGZOZ · YIKAMA [E]',
      '#0F172A',
      '#FACC15',
      maxAniso
    );
    disposables.push(archTex);
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(20, 2.1, 0.35),
      new THREE.MeshStandardMaterial({
        map: archTex,
        emissive: '#FACC15',
        emissiveMap: archTex,
        emissiveIntensity: 0.4,
      })
    );
    archSign.position.set(0, 6.2, 36);
    cg.add(archSign);

    for (const px of [-9.5, 9.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 8), roofMat);
      post.position.set(px, 3.1, 36);
      cg.add(post);
    }

    // Six specialist workshops face the central vehicle lane.
    for (const sb of subShopBlocks) {
      const bldg = new THREE.Group();
      bldg.position.set(sb.offsetX, 0.12, sb.offsetZ);
      bldg.rotation.y = sb.offsetX < 0 ? Math.PI / 2 : -Math.PI / 2;

      const shell = new THREE.Mesh(new THREE.BoxGeometry(15, 4.8, 10), wallMat);
      shell.position.set(0, 2.4, -2);
      shell.castShadow = true;
      bldg.add(shell);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.4, 11.2), roofMat);
      roof.position.set(0, 4.95, -1.6);
      bldg.add(roof);

      // Open Workshop Bay Interior Dark Recess
      const bayOpen = new THREE.Mesh(
        new THREE.BoxGeometry(11.5, 3.6, 0.3),
        new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.9 })
      );
      bayOpen.position.set(0, 1.8, 3.05);
      bldg.add(bayOpen);

      const signTex = createBuildingSignTexture(sb.title, sb.subtitle, sb.bg, sb.accent, maxAniso);
      disposables.push(signTex);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(14.2, 1.45, 0.28),
        new THREE.MeshStandardMaterial({
          map: signTex,
          emissive: sb.accent,
          emissiveMap: signTex,
          emissiveIntensity: 0.35,
        })
      );
      sign.position.set(0, 5.8, 3.2);
      bldg.add(sign);

      // Parked Car Being Repaired with Open Hood + Tire Stacks + Red Hydraulic Jack in front of bay
      const repairCar = new THREE.Group();
      repairCar.position.set(0, 0.35, 6.4);
      const carMat = new THREE.MeshStandardMaterial({
        color: sb.carColor,
        roughness: 0.35,
        metalness: 0.25,
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.75, 4.2), carMat);
      chassis.position.y = 0.55;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 2.1), carMat);
      cabin.position.set(0, 1.2, -0.3);
      // Popped open hood angled upward!
      const openHood = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 1.25), carMat);
      openHood.position.set(0, 1.25, 1.35);
      openHood.rotation.x = -0.65;
      repairCar.add(chassis, cabin, openHood);
      bldg.add(repairCar);

      // Stacked Tires & Red Tool Cabinet beside the bay
      for (let t = 0; t < 4; t++) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10), tireMat);
        tire.position.set(-6.2, 0.2 + t * 0.27, 4.2);
        bldg.add(tire);
      }
      const toolChest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.7), jackMat);
      toolChest.position.set(6.0, 0.75, 4.2);
      bldg.add(toolChest);

      // A mechanic stands alongside each repair bay.
      const mechanic = new THREE.Group();
      const workwear = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
      const skin = new THREE.MeshStandardMaterial({ color: '#d9a077', roughness: 0.85 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.4), workwear);
      torso.position.y = 1.15;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 6), skin);
      head.position.y = 1.95;
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.35), workwear);
      legs.position.y = 0.38;
      mechanic.add(torso, head, legs);
      mechanic.position.set(3.5, 0, 5);
      bldg.add(mechanic);
      disposables.push(workwear, skin);

      // The building body is solid; the central lane remains open.
      const shellX = complex.x + sb.offsetX + (sb.offsetX < 0 ? -2 : 2);
      colliders.push({ minX: shellX - 5, maxX: shellX + 5,
        minZ: complex.z + sb.offsetZ - 7.5, maxZ: complex.z + sb.offsetZ + 7.5 });
      cg.add(bldg);
    }

    // If this is one of the 2 additional Sanayi complexes, add a central main hall + interactive green ring
    if (complex.id !== 'sanayi_akdeniz') {
      const centerHall = new THREE.Mesh(new THREE.BoxGeometry(18, 5.2, 12), wallMat);
      centerHall.position.set(0, 2.6, -16);
      centerHall.castShadow = true;
      cg.add(centerHall);

      const ringGeo = new THREE.RingGeometry(3.2, 4.2, 28);
      ringGeo.rotateX(-Math.PI / 2);
      disposables.push(ringGeo);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: '#F59E0B',
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        })
      );
      ring.position.set(0, 0.22, -6);
      cg.add(ring);
    }

    group.add(cg);
  }

  worldGroup.add(group);
  return group;
}

/**
 * Builds the 2 additional Multi-Tier Auto Galleries + road-connected driveways for all 3 Galleries:
 * 1. Kardeşler Oto Alım-Satım (Küçük Esnaf Galerisi, Kepez x = -165, z = -248, facing z = -220)
 * 2. Akdeniz Premier Motors (Büyük Lüks VIP Showroom, Lara x = 275, z = 192, facing z = 220)
 * 3. Asphalt driveway connecting 07 Akdeniz Oto Galeri (156, -80) directly to the road at z = -110
 */
export function buildAdditionalAutoGalleries(
  worldGroup: THREE.Group,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'AntalyaMultiTierAutoGalleries';

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
  const containerMat = new THREE.MeshStandardMaterial({ color: '#FEF3C7', roughness: 0.65 });
  const vipWallMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.3,
    metalness: 0.5,
  });
  const vipGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.48,
    roughness: 0.12,
  });

  // 0. Road-Connected Asphalt Driveway for Main 07 Oto Galeri (156, -80 -> road z = -110)
  const mainGalleryDriveway = new THREE.Mesh(new THREE.BoxGeometry(22, 0.15, 28), asphaltMat);
  mainGalleryDriveway.position.set(156, 0.32, -94);
  mainGalleryDriveway.receiveShadow = true;
  group.add(mainGalleryDriveway);

  // 1. KÜÇÜK ESNAF OTO GALERİSİ (Kardeşler Oto Alım-Satım, x = -165, z = -248, facing +Z road z = -220)
  const esnafDef = ANTALYA_AUTO_GALLERIES[1];
  const esnafGroup = new THREE.Group();
  esnafGroup.position.set(esnafDef.x, 0.24, esnafDef.z);
  esnafGroup.rotation.y = esnafDef.facingRotY;

  const esnafLot = new THREE.Mesh(new THREE.BoxGeometry(28, 0.16, 42), asphaltMat);
  esnafLot.position.set(0, 0.08, 10);
  esnafLot.receiveShadow = true;
  esnafGroup.add(esnafLot);

  // Cozy 1-story Esnaf Container Office at the back of the lot
  const office = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 5.5), containerMat);
  office.position.set(0, 1.7, -6);
  office.castShadow = true;
  esnafGroup.add(office);

  const esnafTex = createBuildingSignTexture(
    'KARDEŞLER OTO ALIM-SATIM',
    'KÜÇÜK ESNAF GALERİSİ · %18 UCUZ 2. EL & TAKAS [E]',
    '#78350F',
    '#FACC15',
    maxAniso
  );
  disposables.push(esnafTex);
  const esnafSign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.8, 0.3),
    new THREE.MeshStandardMaterial({
      map: esnafTex,
      emissive: '#FACC15',
      emissiveMap: esnafTex,
      emissiveIntensity: 0.4,
    })
  );
  esnafSign.position.set(0, 4.5, -3.2);
  esnafGroup.add(esnafSign);

  // 4 Parked Second-Hand Cars in the open-air Esnaf lot facing the road
  const esnafColors = [0xdc2626, 0xf8fafc, 0x0284c7, 0xd97706];
  for (let i = 0; i < 4; i++) {
    const cx = -9 + i * 6;
    const car = new THREE.Group();
    car.position.set(cx, 0.2, 2.5);
    const cMat = new THREE.MeshStandardMaterial({ color: esnafColors[i], roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 4.1), cMat);
    body.position.y = 0.55;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 2.0), cMat);
    cab.position.set(0, 1.2, -0.2);
    car.add(body, cab);
    esnafGroup.add(car);
  }

  const ringGeo = new THREE.RingGeometry(2.8, 3.6, 28);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(ringGeo);
  const esnafRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  esnafRing.position.set(0, 0.24, 9.5);
  esnafGroup.add(esnafRing);

  group.add(esnafGroup);

  // 2. BÜYÜK LÜKS & VIP SHOWROOM PLAZA (Akdeniz Premier Motors, x = 275, z = 192, facing +Z road z = 220)
  const vipDef = ANTALYA_AUTO_GALLERIES[2];
  const vipGroup = new THREE.Group();
  vipGroup.position.set(vipDef.x, 0.24, vipDef.z);
  vipGroup.rotation.y = vipDef.facingRotY;

  const vipLot = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 44), asphaltMat);
  vipLot.position.set(0, 0.08, 10);
  vipLot.receiveShadow = true;
  vipGroup.add(vipLot);

  // Grand 2-Story Panoramic Glass Showroom Hall
  const vipBack = new THREE.Mesh(new THREE.BoxGeometry(32, 8.6, 14), vipWallMat);
  vipBack.position.set(0, 4.3, -4);
  vipBack.castShadow = true;
  vipGroup.add(vipBack);

  const vipGlass = new THREE.Mesh(new THREE.BoxGeometry(30.4, 7.2, 0.35), vipGlassMat);
  vipGlass.position.set(0, 3.8, 3.1);
  vipGroup.add(vipGlass);

  const vipTex = createBuildingSignTexture(
    'AKDENİZ PREMIER MOTORS · VIP PLAZA',
    'LÜKS SHOWROOM · ÜCRETSİZ SEVİYE-1 MOTOR & SÜSPANSİYON PAKETİ [E]',
    '#0F172A',
    '#38BDF8',
    maxAniso
  );
  disposables.push(vipTex);
  const vipSign = new THREE.Mesh(
    new THREE.BoxGeometry(24, 2.3, 0.35),
    new THREE.MeshStandardMaterial({
      map: vipTex,
      emissive: '#38BDF8',
      emissiveMap: vipTex,
      emissiveIntensity: 0.45,
    })
  );
  vipSign.position.set(0, 9.8, 3.2);
  vipGroup.add(vipSign);

  const vipRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  vipRing.position.set(0, 0.24, 11.5);
  vipGroup.add(vipRing);

  group.add(vipGroup);

  worldGroup.add(group);
  return group;
}
