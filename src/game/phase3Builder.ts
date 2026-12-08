import * as THREE from 'three';

function createTerminalBannerTexture(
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
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 58);

  ctx.fillStyle = accentColor;
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(subtitle, 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 3 Phase 3 Outer Antalya District Logistics Terminals & Intercity Hubs in 3D:
 * 1. West D400 (`x = -880, z = 244` & ring at `(-880, 196)`): Kemer & Kumluca Sera Yaş Sebze Hali + Marina Kargo Deposu
 * 2. East D400 (`x = 880, z = -86` & ring at `(880, -134)`): Serik - Belek Turizm & Manavgat/Alanya Tropikal Lojistik Hangarı
 * 3. North D650 (`x = -26, z = -830` & ring at `(24, -830)`): Döşemealtı - Korkuteli Yayla & Çubuk Beli Şehirlerarası TIR Terminali
 */
export function buildPhase3OuterDistrictTerminals(worldGroup: THREE.Group): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Phase3OuterDistrictTerminals';

  const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const warehouseWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.62 });
  const glassRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.55,
    roughness: 0.18,
  });
  const orangeCrateMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  const greenCrateMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.4,
    metalness: 0.6,
  });
  const cyanGlowRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });

  // ---------------------------------------------------------------------------
  // 1. KEMER & KUMLUCA SAHİL LOJİSTİK & SERA HAL TERMİNALİ (D400 West, x = -880, z = 244)
  // ---------------------------------------------------------------------------
  const kemerHub = new THREE.Group();
  kemerHub.position.set(-880, 0.08, 244);

  const kemerPad = new THREE.Mesh(new THREE.BoxGeometry(30, 0.18, 18), padMat);
  kemerPad.position.set(0, 0.09, 0);
  kemerPad.receiveShadow = true;
  kemerHub.add(kemerPad);

  // Kumluca Glass-Roofed Greenhouse Produce Hall
  const greenhouseBase = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 9.5), warehouseWallMat);
  greenhouseBase.position.set(0, 2.2, 2.5);
  greenhouseBase.castShadow = true;
  kemerHub.add(greenhouseBase);

  const greenhouseRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 2.8, 4), glassRoofMat);
  greenhouseRoof.rotation.y = Math.PI / 4;
  greenhouseRoof.position.set(0, 5.6, 2.5);
  kemerHub.add(greenhouseRoof);

  // Stacked Citrus & Tomato Crates on the loading dock
  for (const cx of [-6.5, -2.5, 2.5, 6.5]) {
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.4), orangeCrateMat);
    crate1.position.set(cx, 0.75, -3.2);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.3), greenCrateMat);
    crate2.position.set(cx, 1.8, -3.2);
    kemerHub.add(crate1, crate2);
  }

  const kemerSignTex = createTerminalBannerTexture(
    'KEMER · KUMLUCA LOJİSTİK ÜSSÜ',
    'YAŞ SEBZE SERA HALİ & MARİNA KARGO [E]',
    '#0C4A6E',
    '#38BDF8'
  );
  const kemerSign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.2, 0.3),
    new THREE.MeshStandardMaterial({
      map: kemerSignTex,
      emissive: 0x38bdf8,
      emissiveMap: kemerSignTex,
      emissiveIntensity: 0.4,
    })
  );
  kemerSign.position.set(0, 6.4, -2.2);
  kemerSign.rotation.y = Math.PI;
  kemerHub.add(kemerSign);

  group.add(kemerHub);

  // Interactive Terminal Dispatch Ring at Beldibi / Kemer Rest Stop (-880, 196)
  const ringGeo = new THREE.RingGeometry(3.2, 4.1, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const kemerRing = new THREE.Mesh(ringGeo, cyanGlowRingMat);
  kemerRing.position.set(-880, 0.24, 199.5);
  group.add(kemerRing);

  // ---------------------------------------------------------------------------
  // 2. SERİK - BELEK & MANAVGAT/ALANYA TURİZM KARGO TERMİNALİ (D400 East, x = 880, z = -86)
  // ---------------------------------------------------------------------------
  const serikHub = new THREE.Group();
  serikHub.position.set(880, 0.08, -86);

  const serikPad = new THREE.Mesh(new THREE.BoxGeometry(30, 0.18, 18), padMat);
  serikPad.position.set(0, 0.09, 0);
  serikPad.receiveShadow = true;
  serikHub.add(serikPad);

  const serikHangar = new THREE.Mesh(new THREE.BoxGeometry(20, 4.8, 9.5), warehouseWallMat);
  serikHangar.position.set(0, 2.5, 2.5);
  serikHangar.castShadow = true;
  serikHub.add(serikHangar);

  const serikCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(21.4, 0.5, 11.2),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45 })
  );
  serikCanopy.position.set(0, 5.1, 2.0);
  serikHub.add(serikCanopy);

  const serikSignTex = createTerminalBannerTexture(
    'SERİK · BELEK · ALANYA TERMİNALİ',
    'TURİZM VIP KARGO & TROPİKAL HAL [E]',
    '#064E3B',
    '#34D399'
  );
  const serikSign = new THREE.Mesh(
    new THREE.BoxGeometry(16.5, 2.2, 0.3),
    new THREE.MeshStandardMaterial({
      map: serikSignTex,
      emissive: 0x10b981,
      emissiveMap: serikSignTex,
      emissiveIntensity: 0.4,
    })
  );
  serikSign.position.set(0, 6.5, -2.5);
  serikSign.rotation.y = Math.PI;
  serikHub.add(serikSign);

  group.add(serikHub);

  const serikRing = new THREE.Mesh(ringGeo, cyanGlowRingMat);
  serikRing.position.set(880, 0.24, -130.5);
  group.add(serikRing);

  // ---------------------------------------------------------------------------
  // 3. DÖŞEMEALTI - KORKUTELİ & ÇUBUK BELİ ŞEHİRLERARASI TERMİNAL (D650 North, x = -26, z = -830)
  // ---------------------------------------------------------------------------
  const korkuteliHub = new THREE.Group();
  korkuteliHub.position.set(-26, 0.08, -830);
  korkuteliHub.rotation.y = Math.PI / 2;

  const korkuteliPad = new THREE.Mesh(new THREE.BoxGeometry(30, 0.18, 18), padMat);
  korkuteliPad.position.set(0, 0.09, 0);
  korkuteliPad.receiveShadow = true;
  korkuteliHub.add(korkuteliPad);

  const coldDepot = new THREE.Mesh(new THREE.BoxGeometry(18, 4.6, 9), warehouseWallMat);
  coldDepot.position.set(0, 2.4, -2.5);
  coldDepot.castShadow = true;
  korkuteliHub.add(coldDepot);

  // Truck Weighbridge Canopy (Kantar)
  const kantarRoof = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 5.5), steelMat);
  kantarRoof.position.set(0, 4.6, 4.2);
  korkuteliHub.add(kantarRoof);
  for (const kx of [-4.4, 4.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 8), steelMat);
    post.position.set(kx, 2.3, 4.2);
    korkuteliHub.add(post);
  }

  const korkuteliSignTex = createTerminalBannerTexture(
    'KORKUTELİ & ÇUBUK BELİ TERMİNALİ',
    'SOĞUK ZİNCİR & BURDUR-ISPARTA KAPISI [E]',
    '#78350F',
    '#FBBF24'
  );
  const korkuteliSign = new THREE.Mesh(
    new THREE.BoxGeometry(16.5, 2.2, 0.3),
    new THREE.MeshStandardMaterial({
      map: korkuteliSignTex,
      emissive: 0xf59e0b,
      emissiveMap: korkuteliSignTex,
      emissiveIntensity: 0.4,
    })
  );
  korkuteliSign.position.set(0, 6.2, 2.2);
  korkuteliHub.add(korkuteliSign);

  group.add(korkuteliHub);

  const korkuteliRing = new THREE.Mesh(ringGeo, cyanGlowRingMat);
  korkuteliRing.position.set(20.5, 0.24, -830);
  group.add(korkuteliRing);

  worldGroup.add(group);
  return group;
}
