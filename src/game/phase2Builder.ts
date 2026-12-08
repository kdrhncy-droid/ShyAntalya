import * as THREE from 'three';
import { SCENIC_LANDMARKS } from './phase2Data';

function createLandmarkSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  accentColor: string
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
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 60);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(subtitle, 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3 signature Phase 2 Antalya scenic & historic landmarks in modular 3D:
 * 1. Kaleiçi Yat Limanı & Mermerli İskelesi (stone breakwater, wooden pier, 3 moored Mediterranean tour boats)
 * 2. Konyaaltı Varyant Seyir Terası (falez cliffside observation terrace, glass balustrades, pergolas, Antalya flags)
 * 3. Kepez Düden Şelalesi Tabiat Parkı (limestone cliff face, cascading turquoise waterfall, wooden viewing bridge, pine grove)
 */
export function buildPhase2AntalyaLandmarks(worldGroup: THREE.Group): THREE.Group {
  const landmarksGroup = new THREE.Group();
  landmarksGroup.name = 'Phase2AntalyaLandmarks';

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.88,
  });
  const woodDeckMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.8,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a1e,
    roughness: 0.82,
  });
  const whiteHullMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.12,
  });
  const navyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    roughness: 0.4,
  });
  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.46,
    roughness: 0.15,
  });
  const waterfallFoamMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const waterfallMistMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // ---------------------------------------------------------------------------
  // 1. KALEİÇİ YAT LİMANI & MERMERLİ İSKELESİ (x = 55, z = 540)
  // ---------------------------------------------------------------------------
  const marinaDef = SCENIC_LANDMARKS[0];
  const marinaGroup = new THREE.Group();
  marinaGroup.position.set(marinaDef.x, 0, marinaDef.z);

  // Historic Roman-era stone harbor quay wall & promenade
  const quayBase = new THREE.Mesh(new THREE.BoxGeometry(56, 2.2, 16), stoneMat);
  quayBase.position.set(0, 0.3, -4);
  quayBase.receiveShadow = true;
  marinaGroup.add(quayBase);

  // Wooden harbor pier extending into the Mediterranean water
  const mainPier = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 32), woodDeckMat);
  mainPier.position.set(0, 0.8, 18);
  mainPier.receiveShadow = true;
  marinaGroup.add(mainPier);

  // Pier wooden posts & mooring bollards
  for (const px of [-4.2, 4.2]) {
    for (let pz = 6; pz <= 32; pz += 6.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.8, 8), darkWoodMat);
      post.position.set(px, 0.4, pz);
      marinaGroup.add(post);
    }
  }

  // 3 Moored Mediterranean Gulet / Tour Boats along the marina pier
  const boatOffsets = [
    { x: -12, z: 16, rotY: 0.12, canopyHex: 0x0284c7 },
    { x: 12, z: 18, rotY: -0.08, canopyHex: 0xd97706 },
    { x: -12, z: 29, rotY: 0.05, canopyHex: 0x059669 },
  ];
  for (const b of boatOffsets) {
    const boat = new THREE.Group();
    boat.position.set(b.x, 0.15, b.z);
    boat.rotation.y = b.rotY;

    const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 13.5), whiteHullMat);
    hull.position.y = 0.55;
    hull.castShadow = true;
    boat.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.32, 13.6), navyTrimMat);
    stripe.position.y = 0.95;
    boat.add(stripe);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.6, 6.8), whiteHullMat);
    cabin.position.set(0, 1.85, -0.5);
    cabin.castShadow = true;
    boat.add(cabin);

    const canopyMat = new THREE.MeshStandardMaterial({ color: b.canopyHex, roughness: 0.65 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 8.2), canopyMat);
    canopy.position.set(0, 2.75, -0.2);
    boat.add(canopy);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.5, 8), darkWoodMat);
    mast.position.set(0, 3.8, 2.4);
    boat.add(mast);

    marinaGroup.add(boat);
  }

  // Marina Entrance Sign Arch
  const marinaSignTex = createLandmarkSignTexture(
    'KALEİÇİ YAT LİMANI',
    'MERMERLİ İSKELESİ · 07 TEKNE TURU',
    '#0C4A6E',
    '#38BDF8'
  );
  const marinaSign = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 2.5, 0.35),
    new THREE.MeshBasicMaterial({ map: marinaSignTex })
  );
  marinaSign.position.set(0, 4.4, -10);
  marinaGroup.add(marinaSign);

  for (const sx of [-4.2, 4.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.5, 0.55), stoneMat);
    pillar.position.set(sx, 2.25, -10);
    marinaGroup.add(pillar);
  }

  landmarksGroup.add(marinaGroup);

  // ---------------------------------------------------------------------------
  // 2. KONYAALTI VARYANT SEYİR TERASI (x = -215, z = 515)
  // ---------------------------------------------------------------------------
  const varyantDef = SCENIC_LANDMARKS[1];
  const varyantGroup = new THREE.Group();
  varyantGroup.position.set(varyantDef.x, 0, varyantDef.z);

  // Elevated travertine falez observation terrace deck
  const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(36, 1.6, 20), stoneMat);
  terraceDeck.position.set(0, 0.8, 0);
  terraceDeck.receiveShadow = true;
  varyantGroup.add(terraceDeck);

  // Glass sea-facing safety balustrade along southern edge
  const southGlass = new THREE.Mesh(new THREE.BoxGeometry(35, 1.3, 0.2), glassRailMat);
  southGlass.position.set(0, 2.25, 9.7);
  varyantGroup.add(southGlass);

  // Wooden shade pergola & viewing benches
  for (const px of [-10, 0, 10]) {
    const pergolaRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 5.2), woodDeckMat);
    pergolaRoof.position.set(px, 4.4, 2);
    pergolaRoof.castShadow = true;
    varyantGroup.add(pergolaRoof);

    for (const cx of [-3.1, 3.1]) {
      for (const cz of [-2.1, 2.1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.0, 0.32), darkWoodMat);
        col.position.set(px + cx, 2.9, 2 + cz);
        varyantGroup.add(col);
      }
    }

    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 1.1), woodDeckMat);
    bench.position.set(px, 1.85, 5.5);
    varyantGroup.add(bench);
  }

  const varyantSignTex = createLandmarkSignTexture(
    'KONYAALTI VARYANT SEYİR TERASI',
    'BEYDAĞLARI & AKDENİZ PANORAMA NOKTASI',
    '#1E293B',
    '#F59E0B'
  );
  const varyantSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 2.5, 0.35),
    new THREE.MeshBasicMaterial({ map: varyantSignTex })
  );
  varyantSign.position.set(0, 5.2, -8.5);
  varyantGroup.add(varyantSign);

  for (const sx of [-4.6, 4.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 5.2, 10), darkWoodMat);
    post.position.set(sx, 2.6, -8.5);
    varyantGroup.add(post);
  }

  landmarksGroup.add(varyantGroup);

  // ---------------------------------------------------------------------------
  // 3. KEPEZ DÜDEN ŞELALESİ TABİAT PARKI (x = 310, z = -265)
  // ---------------------------------------------------------------------------
  const dudenDef = SCENIC_LANDMARKS[2];
  const dudenGroup = new THREE.Group();
  dudenGroup.position.set(dudenDef.x, 0, dudenDef.z);

  // Turquoise waterfall basin pool
  const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(17, 18, 0.7, 24), stoneMat);
  poolRim.position.set(0, 0.35, 0);
  dudenGroup.add(poolRim);

  const poolWater = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 0.82, 24), waterfallFoamMat);
  poolWater.position.set(0, 0.42, 0);
  dudenGroup.add(poolWater);

  // Natural travertine rock cliff face on the north side of the pool
  const cliffCenter = new THREE.Mesh(new THREE.BoxGeometry(22, 13.5, 8), stoneMat);
  cliffCenter.position.set(0, 6.75, -12);
  cliffCenter.castShadow = true;
  dudenGroup.add(cliffCenter);

  const cliffLeft = new THREE.Mesh(new THREE.BoxGeometry(9, 10.5, 9), stoneMat);
  cliffLeft.position.set(-13, 5.25, -10);
  cliffLeft.castShadow = true;
  dudenGroup.add(cliffLeft);

  const cliffRight = new THREE.Mesh(new THREE.BoxGeometry(9, 11, 9), stoneMat);
  cliffRight.position.set(13, 5.5, -10);
  cliffRight.castShadow = true;
  dudenGroup.add(cliffRight);

  // 3 Cascading turquoise waterfall streams & splash mist
  for (const wx of [-4.5, 0, 4.5]) {
    const stream = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.6, 1.2), waterfallFoamMat);
    stream.position.set(wx, 6.5, -7.8);
    dudenGroup.add(stream);

    const foam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 1.1, 14), waterfallMistMat);
    foam.position.set(wx, 0.9, -6.5);
    dudenGroup.add(foam);
  }

  // Wooden pedestrian viewing bridge across the southern side of the pool
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.45, 4.2), woodDeckMat);
  bridgeDeck.position.set(0, 1.35, 11.5);
  dudenGroup.add(bridgeDeck);

  const bridgeRailN = new THREE.Mesh(new THREE.BoxGeometry(24, 1.0, 0.22), darkWoodMat);
  bridgeRailN.position.set(0, 2.0, 9.5);
  dudenGroup.add(bridgeRailN);

  const bridgeRailS = new THREE.Mesh(new THREE.BoxGeometry(24, 1.0, 0.22), darkWoodMat);
  bridgeRailS.position.set(0, 2.0, 13.5);
  dudenGroup.add(bridgeRailS);

  const dudenSignTex = createLandmarkSignTexture(
    'KEPEZ DÜDEN ŞELALESİ',
    'DOĞAL TABİAT PARKI & MESİRE ALANI',
    '#064E3B',
    '#34D399'
  );
  const dudenSign = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2.4, 0.35),
    new THREE.MeshBasicMaterial({ map: dudenSignTex })
  );
  dudenSign.position.set(0, 4.6, 16.5);
  dudenGroup.add(dudenSign);

  for (const sx of [-4.4, 4.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 10), darkWoodMat);
    post.position.set(sx, 2.3, 16.5);
    dudenGroup.add(post);
  }

  landmarksGroup.add(dudenGroup);

  worldGroup.add(landmarksGroup);
  return landmarksGroup;
}
