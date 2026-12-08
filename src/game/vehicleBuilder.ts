import { buildExteriorDriver } from './vehicles/exteriorDriver';
import * as THREE from 'three';
import { VEHICLE_MAP } from './antalyaData';
import { TrafficVehicleType, VehicleId } from './types';

export interface CockpitArmRig {
  shoulderLocal: THREE.Vector3;
  upperLength: number;
  lowerLength: number;
  upperArm: THREE.Group;
  forearm: THREE.Group;
  handGroup: THREE.Group;
  poleHint: THREE.Vector3;
}

export interface CockpitRig {
  group: THREE.Group;
  eyeLocalPos: THREE.Vector3;
  steeringWheelPivot: THREE.Object3D;
  leftWheelGripMarker: THREE.Object3D;
  rightWheelGripMarker: THREE.Object3D;
  gearKnobMarker: THREE.Object3D;
  phoneHoldLocalPos: THREE.Vector3;
  leftArm: CockpitArmRig;
  rightArm: CockpitArmRig;
  phoneMesh: THREE.Group;
  gasPedalPivot: THREE.Object3D;
  brakePedalPivot: THREE.Object3D;
  clutchPedalPivot: THREE.Object3D;
  rightFootPivot: THREE.Object3D;
  speedNeedlePivot: THREE.Object3D;
  rpmNeedlePivot: THREE.Object3D;
  gearLeverPivot: THREE.Object3D;
  wiperPivots: THREE.Object3D[];
  gaugeBacklightMat: THREE.MeshStandardMaterial;
  screenMat: THREE.MeshStandardMaterial;
}

export interface ProceduralVehicleRig {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  exteriorCabinGroup: THREE.Group;
  riderGroup?: THREE.Group;
  driverDoorPivot: THREE.Object3D;
  cockpit: CockpitRig;
  isMotorcycle: boolean;
  frontWheels: THREE.Object3D[];
  rearWheels: THREE.Object3D[];
  brakeLights: THREE.Mesh[];
  headlightBeamMat: THREE.MeshBasicMaterial;
  headlightFlareMat: THREE.SpriteMaterial;
  taillightPoolMat: THREE.MeshBasicMaterial;
  headlightMats: THREE.MeshStandardMaterial[];
  disposables: Array<{ dispose: () => void }>;
}

export type CourierHeldPropType = 'water' | 'drink' | 'snack' | 'bag';

export interface CourierCharacterRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  parcelMesh: THREE.Mesh;
  phoneMesh: THREE.Group;
  heldProps: Record<CourierHeldPropType, THREE.Object3D>;
  disposables: Array<{ dispose: () => void }>;
}

// Reusable zero-GC scratch vectors for analytical 2-bone arm IK
const _ikUp = new THREE.Vector3(0, 1, 0);
const _ikAxis = new THREE.Vector3();
const _ikBend = new THREE.Vector3();
const _ikElbow = new THREE.Vector3();
const _ikDirU = new THREE.Vector3();
const _ikDirL = new THREE.Vector3();

/**
 * Exact 2-bone analytical IK solver (Law of Cosines) anchoring the driver's shoulder
 * solidly to the seated torso and placing elbow + forearm + hand seamlessly onto targetLocal
 * (steering wheel rim, gear knob, or 3D smartphone) with zero detachment or floating cuffs!
 */
export function poseCockpitArm(
  arm: CockpitArmRig,
  targetLocal: THREE.Vector3,
  handRollRad = 0,
  handTargetQuat?: THREE.Quaternion
): void {
  const L1 = arm.upperLength;
  const L2 = arm.lowerLength;
  _ikAxis.subVectors(targetLocal, arm.shoulderLocal);
  const rawDist = _ikAxis.length();
  const maxReach = L1 + L2 - 0.006;
  const minReach = Math.abs(L1 - L2) + 0.04;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));

  if (rawDist > 1e-4) {
    _ikAxis.multiplyScalar(1 / rawDist);
  } else {
    _ikAxis.set(0, 0, -1);
  }

  // Orthogonalize elbow bend hint relative to shoulder->target axis
  const dot = arm.poleHint.dot(_ikAxis);
  _ikBend.copy(arm.poleHint).addScaledVector(_ikAxis, -dot);
  if (_ikBend.lengthSq() < 1e-5) {
    _ikBend.set(0, -1, 0);
  } else {
    _ikBend.normalize();
  }

  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _ikElbow
    .copy(arm.shoulderLocal)
    .addScaledVector(_ikAxis, L1 * cosA)
    .addScaledVector(_ikBend, L1 * sinA);

  // Upper arm: shoulder -> elbow
  arm.upperArm.position.copy(arm.shoulderLocal);
  _ikDirU.subVectors(_ikElbow, arm.shoulderLocal).normalize();
  arm.upperArm.quaternion.setFromUnitVectors(_ikUp, _ikDirU);

  // Forearm: elbow -> target wrist
  arm.forearm.position.copy(_ikElbow);
  _ikDirL.subVectors(targetLocal, _ikElbow).normalize();
  arm.forearm.quaternion.setFromUnitVectors(_ikUp, _ikDirL);

  // Hand placed flush at wrist tip; when a rim/handlebar grip quaternion is provided,
  // lock the hand rotation directly to the wheel rim or motorcycle grip tangent!
  arm.handGroup.position.copy(_ikElbow).addScaledVector(_ikDirL, L2);
  if (handTargetQuat) {
    arm.handGroup.quaternion.copy(handTargetQuat);
  } else {
    arm.handGroup.quaternion.setFromUnitVectors(_ikUp, _ikDirL);
    if (Math.abs(handRollRad) > 1e-4) {
      arm.handGroup.rotateY(handRollRad);
    }
  }
}

export interface PedestrianAppearance {
  isChild?: boolean;
  hasCap?: boolean;
  capColor?: string;
  hasGlasses?: boolean;
  hasBeard?: boolean;
  hasHijab?: boolean;
  hijabColor?: string;
  hasBackpack?: boolean;
  backpackColor?: string;
  bagColor?: string;
}

export interface PedestrianRig {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  bagMesh: THREE.Group;
}

function createTurkishPlateTexture(plateText: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 38, 64);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TR', 19, 42);

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(plateText, 145, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createHeadlightPoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  const drawBeam = (srcX: number, spreadX: number, reachY: number, peakAlpha: number) => {
    ctx.save();
    ctx.translate(srcX, 502);
    ctx.scale(spreadX, reachY);
    const grad = ctx.createRadialGradient(0, 0, 0.02, 0, -0.45, 0.92);
    grad.addColorStop(0.0, `rgba(255, 252, 232, ${peakAlpha})`);
    grad.addColorStop(0.24, `rgba(255, 244, 204, ${peakAlpha * 0.62})`);
    grad.addColorStop(0.56, `rgba(255, 228, 165, ${peakAlpha * 0.24})`);
    grad.addColorStop(0.84, `rgba(255, 214, 140, ${peakAlpha * 0.06})`);
    grad.addColorStop(1.0, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -0.46, 0.56, 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawBeam(100, 118, 430, 0.52);
  drawBeam(156, 134, 490, 0.56);

  for (const bx of [104, 152]) {
    const nearGrad = ctx.createRadialGradient(bx, 496, 2, bx, 468, 46);
    nearGrad.addColorStop(0, 'rgba(255, 253, 240, 0.58)');
    nearGrad.addColorStop(0.5, 'rgba(255, 240, 195, 0.18)');
    nearGrad.addColorStop(1, 'rgba(255, 240, 195, 0)');
    ctx.fillStyle = nearGrad;
    ctx.fillRect(bx - 55, 415, 110, 97);
  }

  ctx.globalCompositeOperation = 'destination-in';
  const maskY = ctx.createLinearGradient(0, 0, 0, 512);
  maskY.addColorStop(0, 'rgba(0,0,0,0)');
  maskY.addColorStop(0.18, 'rgba(0,0,0,1)');
  maskY.addColorStop(0.96, 'rgba(0,0,0,1)');
  maskY.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = maskY;
  ctx.fillRect(0, 0, 256, 512);

  const maskX = ctx.createLinearGradient(0, 0, 256, 0);
  maskX.addColorStop(0, 'rgba(0,0,0,0)');
  maskX.addColorStop(0.14, 'rgba(0,0,0,1)');
  maskX.addColorStop(0.86, 'rgba(0,0,0,1)');
  maskX.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = maskX;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLampGlowTexture(coreRgba: string, midRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  grad.addColorStop(0, coreRgba);
  grad.addColorStop(0.35, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createInstrumentClusterTexture(vehicleId: VehicleId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const isRetro = vehicleId === 'sahin';
  const isTruck = vehicleId === 'kamyonet';
  const accent = isRetro ? '#34D399' : isTruck ? '#F59E0B' : '#38BDF8';
  const dialBg = isRetro ? '#0C1712' : isTruck ? '#14110B' : '#111622';
  const rimCol = isRetro ? '#374151' : isTruck ? '#78350F' : '#334155';

  ctx.fillStyle = isRetro ? '#080D0B' : '#0B0E14';
  ctx.fillRect(0, 0, 512, 256);

  const drawDial = (
    cx: number,
    cy: number,
    r: number,
    labels: string[],
    unit: string,
    redlineStartIdx?: number
  ) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = dialBg;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = rimCol;
    ctx.stroke();

    const startDeg = 145;
    const endDeg = 395;
    const steps = labels.length - 1;
    for (let i = 0; i <= steps * 2; i++) {
      const frac = i / (steps * 2);
      const ang = ((startDeg + frac * (endDeg - startDeg)) * Math.PI) / 180;
      const major = i % 2 === 0;
      const isRed = redlineStartIdx !== undefined && i / 2 >= redlineStartIdx;
      const rOuter = r - 9;
      const rInner = major ? r - 22 : r - 16;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.strokeStyle = isRed ? '#EF4444' : major ? '#F8FAFC' : '#64748B';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.stroke();

      if (major) {
        const lbl = labels[i / 2];
        const rTxt = r - 38;
        ctx.fillStyle = isRed ? '#F87171' : isRetro ? '#A7F3D0' : '#E2E8F0';
        ctx.font = 'bold 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
      }
    }

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unit, cx, cy + 44);
  };

  drawDial(138, 134, 98, ['0', '20', '40', '60', '80', '100', '120', '140'], 'km/sa');
  drawDial(374, 134, 98, ['0', '1', '2', '3', '4', '5', '6', '7'], 'x1000 RPM', 6);

  // Center digital trip / model readout
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(222, 162, 68, 38);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(222, 162, 68, 38);
  ctx.fillStyle = accent;
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  const badge =
    vehicleId === 'sahin'
      ? 'SAHIN'
      : vehicleId === 'doblo'
      ? 'DOBLO'
      : vehicleId === 'panelvan'
      ? 'TRANSIT'
      : vehicleId === 'moto_scooter'
      ? '125CC'
      : vehicleId === 'moto_maxi'
      ? 'MAXI 250'
      : vehicleId === 'hatchback' ? 'HATCH' : vehicleId === 'suv' ? 'SUV' : 'NPR 07';
  ctx.fillText(badge, 256, 186);

  // Fuel & temp mini bars
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(236, 94, 40, 6);
  ctx.fillStyle = '#10B981';
  ctx.fillRect(236, 114, 40, 6);
  if (isTruck) {
    ctx.fillStyle = '#F97316';
    ctx.fillRect(236, 134, 40, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMultimediaScreenTexture(vehicleId: VehicleId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  if (vehicleId === 'sahin') {
    // Classic 90s Tofaş cassette/FM radio faceplate!
    ctx.fillStyle = '#14171D';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(16, 18, 224, 48);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 18, 224, 48);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('FM 97.4 ANTALYA', 28, 49);
    // Cassette deck slot & buttons
    ctx.fillStyle = '#272C36';
    ctx.fillRect(46, 86, 164, 24);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(62, 92, 132, 12);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(22 + i * 36, 126, 28, 18);
    }
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 6;
    for (let i = 32; i < 256; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 160);
      ctx.stroke();
    }
    for (let j = 28; j < 160; j += 44) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(256, j);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 152);
    ctx.lineTo(128, 68);
    ctx.lineTo(210, 68);
    ctx.stroke();

    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(10, 10, 170, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('07 ANTALYA GPS', 20, 30);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPhoneScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 280;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F131A';
  ctx.fillRect(0, 0, 160, 280);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(12, 16, 136, 34);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('ANTALYA 07', 26, 38);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(12, 64, 136, 78);
  ctx.strokeStyle = '#3B82F6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(40, 130);
  ctx.lineTo(80, 96);
  ctx.lineTo(124, 96);
  ctx.stroke();
  ctx.fillStyle = '#10B981';
  ctx.fillRect(12, 156, 136, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('KARİYER & İŞLER', 22, 183);
  ctx.fillStyle = '#252B37';
  ctx.fillRect(12, 212, 136, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function build3DSmartphone(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const phone = new THREE.Group();
  const tex = createPhoneScreenTexture();
  disposables.push(tex);
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35, metalness: 0.65 });
  const screenMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: '#93C5FD',
    emissiveMap: tex,
    emissiveIntensity: 0.85,
    roughness: 0.12,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.165, 0.012), bodyMat);
  phone.add(chassis);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.15), screenMat);
  screen.position.z = 0.0068;
  phone.add(screen);
  return phone;
}

/**
 * Builds an articulated 2-bone courier arm (upper arm + elbow + forearm with navy sleeve &
 * yellow reflective bands/cuff + sculpted 5-finger gripping hand).
 */
function buildArticulatedCockpitArm(
  side: -1 | 1,
  shoulderLocal: THREE.Vector3,
  sleeveMat: THREE.Material,
  vestMat: THREE.Material,
  skinMat: THREE.Material
): CockpitArmRig {
  const upperLength = 0.27;
  const lowerLength = 0.26;

  // Upper Arm (+Y from shoulder 0 -> upperLength)
  const upperArm = new THREE.Group();
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), vestMat);
  upperArm.add(shoulderCap);
  const upperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, upperLength, 10),
    sleeveMat
  );
  upperMesh.position.y = upperLength * 0.5;
  upperArm.add(upperMesh);
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), sleeveMat);
  elbowJoint.position.y = upperLength;
  upperArm.add(elbowJoint);

  // Forearm (+Y from elbow 0 -> lowerLength)
  const forearm = new THREE.Group();
  const foreMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.027, 0.035, lowerLength - 0.02, 10),
    sleeveMat
  );
  foreMesh.position.y = (lowerLength - 0.02) * 0.5;
  forearm.add(foreMesh);

  // Mid-forearm reflective yellow stripe (matching courier jacket)
  const midBand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.033, 0.024, 10), vestMat);
  midBand.position.y = lowerLength * 0.45;
  forearm.add(midBand);

  // Clean flush yellow wrist cuff snugly wrapping the wrist (no floating gap!)
  const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.030, 0.034, 10), vestMat);
  wristCuff.position.y = lowerLength - 0.022;
  forearm.add(wristCuff);

  // Anatomically Accurate 5-Finger Rim-Hugging Hand!
  // Local frame:
  //   +Y = wrist -> knuckles (reaching forward onto rim/handlebar)
  //   -side * X = palm interior facing the rim tube / handlebar grip
  //   +Z = thumb side (points UP along car steering rim under Rx(-90°), INWARD on moto handlebars!)
  const handGroup = new THREE.Group();
  const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), skinMat);
  handGroup.add(wristBall);

  // Palm slab resting smoothly on outer-rear curve of wheel rim
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.056, 0.048), skinMat);
  palm.position.set(0, 0.032, 0);
  handGroup.add(palm);

  // Rounded knuckle ridge at rim front-outer edge
  const knuckles = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.046, 8), skinMat);
  knuckles.rotation.x = Math.PI / 2;
  knuckles.position.set(-side * 0.005, 0.059, 0);
  handGroup.add(knuckles);

  // 4 distinct curled fingers (Index at +0.017 down to Pinky at -0.017) wrapping cleanly around the 37mm torus rim!
  for (let fi = 0; fi < 4; fi++) {
    const zOff = 0.017 - fi * 0.0113; // Index (+0.017, top) -> Pinky (-0.017, bottom)
    const fThick = fi === 3 ? 0.0086 : 0.0098;
    const fLen = fi === 1 || fi === 2 ? 0.031 : fi === 0 ? 0.028 : 0.024;

    // Proximal phalanx arcing cleanly over the outer-front of the rim tube
    const prox = new THREE.Mesh(new THREE.BoxGeometry(fLen, fThick, fThick), skinMat);
    prox.position.set(-side * (0.016 + fLen * 0.24), 0.068, zOff);
    prox.rotation.z = side * 0.22;
    handGroup.add(prox);

    // Middle + distal phalanx curling around the front & into the inner side of the rim!
    const mid = new THREE.Mesh(new THREE.BoxGeometry(fThick, fLen * 0.78, fThick * 0.94), skinMat);
    mid.position.set(-side * (0.032 + fLen * 0.28), 0.057, zOff);
    mid.rotation.z = -side * 0.12;
    handGroup.add(mid);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(fLen * 0.56, fThick * 0.88, fThick * 0.88), skinMat);
    tip.position.set(-side * (0.027 + fLen * 0.14), 0.044, zOff);
    tip.rotation.z = -side * 0.35;
    handGroup.add(tip);
  }

  // Opposable thumb on the +Z side resting naturally UPWARD along the front-inner face of the wheel rim!
  const thumbBase = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.024, 0.016), skinMat);
  thumbBase.position.set(-side * 0.012, 0.036, 0.024);
  thumbBase.rotation.x = 0.58;
  thumbBase.rotation.z = side * 0.28;
  handGroup.add(thumbBase);

  const thumbTip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.024, 0.013), skinMat);
  thumbTip.position.set(-side * 0.021, 0.044, 0.039);
  thumbTip.rotation.x = 0.88;
  thumbTip.rotation.z = side * 0.42;
  handGroup.add(thumbTip);

  return {
    shoulderLocal: shoulderLocal.clone(),
    upperLength,
    lowerLength,
    upperArm,
    forearm,
    handGroup,
    poleHint: new THREE.Vector3(side * 0.65, -0.82, 0.25).normalize(),
  };
}

/**
 * Full 360-Degree Per-Vehicle 3D POV Cockpit Interior:
 * Distinct dashboard & trim per Turkish vehicle (Şahin '96, Doblo '21, Transit '14, NPR '24),
 * full seated driver body + legs + feet + animated pedals, 2-bone IK arms + 5-finger hands,
 * animated gear shifter, 3D smartphone, sun visors, door armrests, coffee cup, stalks & mirrors!
 */
function buildCockpitInterior(
  vehicleId: VehicleId,
  wheelRadius: number,
  bodyColor: string,
  disposables: Array<{ dispose: () => void }>
): CockpitRig {
  const group = new THREE.Group();
  const isSahin = vehicleId === 'sahin';
  const isDoblo = vehicleId === 'doblo';
  const isTruck = vehicleId === 'kamyonet';
  const isHighCab = !isSahin && vehicleId !== 'hatchback';

  const cabW = isTruck ? 1.94 : vehicleId === 'panelvan' ? 1.84 : isDoblo ? 1.72 : 1.66;
  const halfW = cabW * 0.5;
  const baseY = wheelRadius + (isTruck ? 0.72 : isHighCab ? 0.56 : 0.34);
  const eyeY = baseY + (isTruck ? 0.62 : 0.56);
  const eyeX = isTruck ? -0.44 : -0.38;
  const eyeZ = 0.26;
  const eyeLocalPos = new THREE.Vector3(eyeX, eyeY, eyeZ);

  // Per-vehicle authentic cabin color palettes
  const dashColor = isSahin ? '#1F2127' : isDoblo ? '#202632' : isTruck ? '#1C2026' : vehicleId === 'hatchback' ? '#30353b' : vehicleId === 'suv' ? '#1c2734' : '#252B36';
  const trimColor = isSahin ? '#6B3E26' : isDoblo ? '#64748B' : isTruck ? '#CA8A04' : vehicleId === 'hatchback' ? '#ae3d32' : vehicleId === 'suv' ? '#9c8c72' : '#3B4252';
  const seatColor = isSahin ? '#5C5549' : isDoblo ? '#2B3445' : isTruck ? '#232830' : '#2E3440';
  const roofColor = isSahin ? '#D6CFC2' : '#CBD5E1';

  const dashMat = new THREE.MeshStandardMaterial({ color: dashColor, roughness: 0.85, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.55, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.88 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: '#14171F', roughness: 0.72, metalness: 0.1 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: '#151820', roughness: 0.96 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.92 });
  const seatBolsterMat = new THREE.MeshStandardMaterial({ color: '#191D26', roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#E8B892', roughness: 0.65 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.52 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.82 });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    emissive: '#1E293B',
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.92,
  });
  const glassTintMat = new THREE.MeshPhysicalMaterial({
    color: '#94C5E8',
    transparent: true,
    opacity: 0.08,
    roughness: 0.06,
    metalness: 0.1,
    depthWrite: false,
  });
  const bodyInnerMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45 });

  // 0. Complete Floor Pan, Footwell Carpet & Animated 3D Pedals (Debriyaj / Fren / Gaz!)
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.08, 0.06, 1.85), carpetMat);
  floorPan.position.set(0, baseY - 0.36, -0.06);
  group.add(floorPan);

  const footMat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.015, 0.55), leatherMat);
  footMat.position.set(eyeX, baseY - 0.325, -0.45);
  group.add(footMat);

  const buildPedal = (px: number, w: number, h: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(px, baseY - 0.05, -0.78);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.018), chromeMat);
    arm.position.set(0, -0.11, 0.02);
    arm.rotation.x = 0.28;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.016), leatherMat);
    pad.position.set(0, -0.22, 0.06);
    pad.rotation.x = -0.35;
    pivot.add(arm, pad);
    group.add(pivot);
    return pivot;
  };
  const clutchPedalPivot = buildPedal(eyeX - 0.14, 0.055, 0.068);
  const brakePedalPivot = buildPedal(eyeX - 0.02, 0.068, 0.068);
  const gasPedalPivot = buildPedal(eyeX + 0.11, 0.048, 0.105);

  // 1. Per-Vehicle Sculpted Dashboard, Accent Trim Strip, Glovebox & Lower Firewall
  const firewall = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 0.58, 0.08), dashMat);
  firewall.position.set(0, baseY - 0.08, -0.88);
  group.add(firewall);

  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.06, 0.26, 0.54), dashMat);
  dashTop.position.set(0, baseY + 0.18, -0.66);
  group.add(dashTop);

  // Per-vehicle distinctive trim strip across dashboard (Woodgrain in Şahin, Brushed Silver in Doblo, Amber in NPR!)
  const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.042, 0.025), trimMat);
  trimStrip.position.set(0, baseY + 0.16, -0.39);
  group.add(trimStrip);

  // Passenger glovebox & grab handle
  const glovebox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.03), seatBolsterMat);
  glovebox.position.set(halfW - 0.36, baseY + 0.04, -0.395);
  group.add(glovebox);
  const gloveHandle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.02), chromeMat);
  gloveHandle.position.set(halfW - 0.36, baseY + 0.1, -0.376);
  group.add(gloveHandle);

  // Elevated sculpted gauge binnacle hood directly in clear sightline through upper steering wheel!
  const binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.23, 0.34), dashMat);
  binnacle.position.set(eyeX, baseY + 0.365, -0.59);
  group.add(binnacle);

  // 2. Per-Vehicle Live Instrument Cluster (Full Unobstructed Speedometer & Tachometer + 3D Red Needles!)
  const gaugeTex = createInstrumentClusterTexture(vehicleId);
  disposables.push(gaugeTex);
  const gaugeEmissiveHex = isSahin ? '#6EE7B7' : isTruck ? '#FBBF24' : '#E0F2FE';
  const gaugeBacklightMat = new THREE.MeshStandardMaterial({
    map: gaugeTex,
    emissive: gaugeEmissiveHex,
    emissiveMap: gaugeTex,
    emissiveIntensity: 0.58,
    roughness: 0.35,
  });
  const gaugeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.185), gaugeBacklightMat);
  gaugeFace.position.set(eyeX, baseY + 0.355, -0.412);
  gaugeFace.rotation.x = -0.15;
  group.add(gaugeFace);

  const needleMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
  const needleGeo = new THREE.BoxGeometry(0.007, 0.056, 0.005);
  needleGeo.translate(0, 0.023, 0);
  const capGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.008, 10);
  capGeo.rotateX(Math.PI / 2);
  disposables.push(needleGeo, capGeo);

  const speedNeedlePivot = new THREE.Group();
  speedNeedlePivot.position.set(eyeX - 0.097, baseY + 0.352, -0.405);
  speedNeedlePivot.rotation.x = -0.15;
  speedNeedlePivot.add(new THREE.Mesh(needleGeo, needleMat));
  speedNeedlePivot.add(new THREE.Mesh(capGeo, chromeMat));
  group.add(speedNeedlePivot);

  const rpmNeedlePivot = new THREE.Group();
  rpmNeedlePivot.position.set(eyeX + 0.097, baseY + 0.352, -0.405);
  rpmNeedlePivot.rotation.x = -0.15;
  rpmNeedlePivot.add(new THREE.Mesh(needleGeo, needleMat));
  rpmNeedlePivot.add(new THREE.Mesh(capGeo, chromeMat));
  group.add(rpmNeedlePivot);

  // 3. Center Console: Multimedia / Retro Radio, Climate Knobs, Cupholder + Turkish Coffee Cup & Gear Shifter
  const screenTex = createMultimediaScreenTexture(vehicleId);
  disposables.push(screenTex);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: isSahin ? '#34D399' : '#60A5FA',
    emissiveMap: screenTex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.03), leatherMat);
  screenBezel.position.set(0.06, baseY + 0.24, -0.41);
  screenBezel.rotation.x = -0.16;
  group.add(screenBezel);
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), screenMat);
  screenPlane.position.set(0.06, baseY + 0.24, -0.393);
  screenPlane.rotation.x = -0.16;
  group.add(screenPlane);

  // AC Air vents & climate dials & red hazard button
  for (const vx of [-halfW + 0.18, -0.12, 0.25, halfW - 0.18]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.025), leatherMat);
    vent.position.set(vx, baseY + 0.26, -0.405);
    group.add(vent);
  }
  for (const dx of [-0.02, 0.06, 0.14]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), chromeMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(dx, baseY + 0.07, -0.395);
    group.add(dial);
  }
  const hazardBtn = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.028, 0.02),
    new THREE.MeshStandardMaterial({ color: '#DC2626', emissive: '#EF4444', emissiveIntensity: 0.4 })
  );
  hazardBtn.position.set(0.06, baseY + 0.115, -0.398);
  group.add(hazardBtn);

  // Center Tunnel, Cupholder + Takeaway Coffee Cup & Vehicle-Specific Gear Shifter!
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.95), dashMat);
  tunnel.position.set(0.04, baseY - 0.2, -0.12);
  group.add(tunnel);

  // Cupholder with Antalya takeaway coffee cup on console
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.026, 0.095, 12),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.65 })
  );
  cupBody.position.set(0.09, baseY - 0.02, -0.02);
  const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.038, 0.014, 12), leatherMat);
  cupLid.position.set(0.09, baseY + 0.032, -0.02);
  group.add(cupBody, cupLid);

  // Gear lever location: Doblo has authentic elevated dash-mounted gear pod; Şahin/Transit/NPR floor/cab-mounted!
  const gearBaseX = isDoblo ? 0.04 : 0.02;
  const gearBaseY = isDoblo ? baseY + 0.08 : isTruck ? baseY - 0.08 : baseY - 0.06;
  const gearBaseZ = isDoblo ? -0.35 : -0.22;
  const leverLen = isDoblo ? 0.13 : isTruck ? 0.29 : 0.21;

  const boot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.08, 8), leatherMat);
  boot.position.set(gearBaseX, gearBaseY + 0.03, gearBaseZ);
  group.add(boot);

  const gearLeverPivot = new THREE.Group();
  gearLeverPivot.position.set(gearBaseX, gearBaseY + 0.02, gearBaseZ);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, leverLen, 8), chromeMat);
  shaft.position.y = leverLen * 0.5;
  gearLeverPivot.add(shaft);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.029, 12, 10), leatherMat);
  knob.position.y = leverLen + 0.015;
  gearLeverPivot.add(knob);
  const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 10), chromeMat);
  knobCap.position.y = leverLen + 0.04;
  gearLeverPivot.add(knobCap);

  // Target marker right on the gear knob so the driver's right hand grabs it during gear shift!
  const gearKnobMarker = new THREE.Object3D();
  gearKnobMarker.position.set(0.02, leverLen + 0.015, 0.03);
  gearLeverPivot.add(gearKnobMarker);
  group.add(gearLeverPivot);

  // Handbrake lever next to gear shifter
  const hbLever = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.24), leatherMat);
  hbLever.position.set(-0.04, baseY - 0.02, 0.06);
  hbLever.rotation.x = 0.28;
  group.add(hbLever);

  // 4. Steering Column, Signal/Wiper Stalks, Ignition Key & Rotating Steering Wheel!
  const wheelTilt = isTruck ? -0.66 : isDoblo ? -0.4 : -0.34;
  const wheelRadiusRing = isTruck ? 0.195 : 0.172;

  const steeringColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.26, 10), dashMat);
  steeringColumn.rotation.x = Math.PI / 2 + wheelTilt;
  steeringColumn.position.set(eyeX, baseY + 0.195, -0.36);
  group.add(steeringColumn);

  // Left turn-signal stalk & right wiper stalk + ignition key
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.13, 6), leatherMat);
    stalk.rotation.z = sx * 1.35;
    stalk.position.set(eyeX + sx * 0.1, baseY + 0.225, -0.33);
    group.add(stalk);
  }
  const ignKey = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.008), leatherMat);
  ignKey.position.set(eyeX + 0.07, baseY + 0.18, -0.33);
  group.add(ignKey);

  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.position.set(eyeX, baseY + 0.235, -0.255);
  steeringWheelPivot.rotation.x = wheelTilt;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadiusRing, 0.0185, 12, 28), leatherMat);
  steeringWheelPivot.add(rim);
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.042, 0.042), vestMat);
  topMark.position.set(0, wheelRadiusRing, 0);
  steeringWheelPivot.add(topMark);

  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(wheelRadiusRing * 0.84, 0.03, 0.017), trimMat);
  spokeL.position.set(-wheelRadiusRing * 0.48, -0.01, -0.005);
  const spokeR = new THREE.Mesh(new THREE.BoxGeometry(wheelRadiusRing * 0.84, 0.03, 0.017), trimMat);
  spokeR.position.set(wheelRadiusRing * 0.48, -0.01, -0.005);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.034, wheelRadiusRing * 0.84, 0.017), trimMat);
  spokeB.position.set(0, -wheelRadiusRing * 0.52, -0.005);
  const hornBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.032, 14), dashMat);
  hornBoss.rotation.x = Math.PI / 2;
  const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 16), chromeMat);
  hornRing.position.z = 0.018;
  steeringWheelPivot.add(spokeL, spokeR, spokeB, hornBoss, hornRing);

  // Left & Right Steering Rim Grip Markers rotated Rx(-90°) so:
  //   hand +Y reaches straight forward onto the black torus rim,
  //   hand palm (-side*X) hugs the outer rim surface and 4 fingers curl smoothly around the inner rim,
  //   hand thumb (+Z) rests naturally UPWARD along the 9:00 and 3:00 steering rim at ALL steer angles!
  const leftWheelGripMarker = new THREE.Object3D();
  leftWheelGripMarker.position.set(-wheelRadiusRing - 0.016, -0.008, 0.052);
  leftWheelGripMarker.rotation.set(-Math.PI / 2, 0, 0);
  steeringWheelPivot.add(leftWheelGripMarker);

  const rightWheelGripMarker = new THREE.Object3D();
  rightWheelGripMarker.position.set(wheelRadiusRing + 0.016, -0.008, 0.052);
  rightWheelGripMarker.rotation.set(-Math.PI / 2, 0, 0);
  steeringWheelPivot.add(rightWheelGripMarker);
  group.add(steeringWheelPivot);

  // 5. FULL SEATED DRIVER BODY (Torso + Yellow Courier Vest + Seatbelt + Thighs + Knees + Shins + Feet!)
  const driverBody = new THREE.Group();
  // Torso resting comfortably against the driver's backrest (below eye level so it NEVER blocks forward view!)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.22), sleeveMat);
  torso.position.set(eyeX, baseY + 0.09, 0.22);
  torso.rotation.x = -0.14;
  driverBody.add(torso);

  // Bright yellow courier reflective vest over torso
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.395, 0.37, 0.235), vestMat);
  vest.position.set(eyeX, baseY + 0.08, 0.215);
  vest.rotation.x = -0.14;
  driverBody.add(vest);

  // Diagonal black seatbelt strap across chest
  const seatbelt = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.52, 0.015), leatherMat);
  seatbelt.position.set(eyeX + 0.01, baseY + 0.1, 0.095);
  seatbelt.rotation.z = 0.52;
  seatbelt.rotation.x = -0.14;
  driverBody.add(seatbelt);

  // Seated Pelvis + Left & Right Thighs + Knees + Shins + Sneakers
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.28), pantsMat);
  pelvis.position.set(eyeX, baseY - 0.1, 0.16);
  driverBody.add(pelvis);

  const rightFootPivot = new THREE.Group();
  rightFootPivot.position.set(eyeX + 0.11, baseY - 0.27, -0.52);

  for (const sx of [-1, 1]) {
    const legX = eyeX + sx * 0.11;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 10), pantsMat);
    thigh.rotation.x = Math.PI / 2 - 0.14;
    thigh.position.set(legX, baseY - 0.11, -0.06);
    driverBody.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), pantsMat);
    knee.position.set(legX, baseY - 0.13, -0.27);
    driverBody.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 6, 10), pantsMat);
    shin.rotation.x = 0.72;
    shin.position.set(legX, baseY - 0.23, -0.41);
    driverBody.add(shin);

    if (sx === -1) {
      const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.21), shoeMat);
      leftShoe.position.set(legX, baseY - 0.3, -0.56);
      leftShoe.rotation.x = -0.35;
      driverBody.add(leftShoe);
    } else {
      const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.21), shoeMat);
      rightShoe.position.set(0, -0.02, -0.04);
      rightShoe.rotation.x = -0.38;
      rightFootPivot.add(rightShoe);
    }
  }
  driverBody.add(rightFootPivot);
  group.add(driverBody);

  // Articulated 2-Bone IK Left & Right Arms firmly anchored to seated driver shoulders!
  const leftShoulder = new THREE.Vector3(eyeX - 0.21, baseY + 0.26, 0.19);
  const rightShoulder = new THREE.Vector3(eyeX + 0.21, baseY + 0.26, 0.19);
  const leftArm = buildArticulatedCockpitArm(-1, leftShoulder, sleeveMat, vestMat, skinMat);
  const rightArm = buildArticulatedCockpitArm(1, rightShoulder, sleeveMat, vestMat, skinMat);
  group.add(
    leftArm.upperArm,
    leftArm.forearm,
    leftArm.handGroup,
    rightArm.upperArm,
    rightArm.forearm,
    rightArm.handGroup
  );

  // 3D Smartphone held clearly in the open left-center of the POV viewport (right alongside compact right-docked Phone HUD!)
  const phoneMesh = build3DSmartphone(disposables);
  phoneMesh.position.set(-0.036, 0.075, 0.008);
  phoneMesh.rotation.set(0.32, 0.18, -0.25);
  phoneMesh.visible = false;
  rightArm.handGroup.add(phoneMesh);

  const phoneHoldLocalPos = new THREE.Vector3(eyeX + 0.02, eyeY - 0.17, eyeZ - 0.34);

  // 6. Complete 360-Degree Cabin Enclosure (A/B Pillars, Roof Headliner, Sun Visors, Doors, Armrests, Mirrors)
  const wsSlope = isTruck ? 0.24 : isDoblo ? 0.44 : 0.56;
  const pillarGeo = new THREE.BoxGeometry(0.09, 0.9, 0.1);
  for (const sx of [-1, 1]) {
    // A-pillar
    const aPillar = new THREE.Mesh(pillarGeo, dashMat);
    aPillar.position.set(sx * (halfW - 0.03), baseY + 0.64, -0.62);
    aPillar.rotation.x = wsSlope;
    aPillar.rotation.z = -sx * 0.06;
    group.add(aPillar);

    // B-pillar behind front seats
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.14), dashMat);
    bPillar.position.set(sx * (halfW - 0.02), baseY + 0.46, 0.48);
    group.add(bPillar);

    // Roof side rail connecting A-pillar to B-pillar
    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.15), roofMat);
    roofRail.position.set(sx * (halfW - 0.04), baseY + 0.97, 0.05);
    group.add(roofRail);

    // Inner side door card + padded armrest + window switch pod + speaker grille (offset cleanly inside exterior door skin — zero z-fighting!)
    const doorCard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 1.18), dashMat);
    doorCard.position.set(sx * (halfW - 0.035), baseY - 0.03, -0.06);
    group.add(doorCard);

    const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.92), seatMat);
    doorTrim.position.set(sx * (halfW - 0.068), baseY + 0.08, -0.05);
    group.add(doorTrim);

    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.052, 0.52), leatherMat);
    armrest.position.set(sx * (halfW - 0.085), baseY + 0.02, -0.02);
    group.add(armrest);

    const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.014, 12), leatherMat);
    speaker.rotation.z = Math.PI / 2;
    speaker.position.set(sx * (halfW - 0.068), baseY - 0.16, -0.44);
    group.add(speaker);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.042, 1.18), bodyInnerMat);
    sill.position.set(sx * (halfW - 0.035), baseY + 0.285, -0.06);
    group.add(sill);

    const innerHandle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.11), chromeMat);
    innerHandle.position.set(sx * (halfW - 0.075), baseY + 0.19, -0.25);
    group.add(innerHandle);

    // Subtle tinted side door window glass
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.58), glassTintMat);
    sideGlass.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    sideGlass.position.set(sx * (halfW - 0.01), baseY + 0.62, -0.02);
    group.add(sideGlass);

    // Side wing mirrors visible through left & right door windows
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), dashMat);
    mirrorArm.position.set(sx * (halfW + 0.11), baseY + 0.35, -0.54);
    group.add(mirrorArm);
    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.06), bodyInnerMat);
    mirrorHousing.position.set(sx * (halfW + 0.2), baseY + 0.38, -0.54);
    group.add(mirrorHousing);
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), mirrorGlassMat);
    mirrorFace.name = sx < 0 ? 'live-mirror-left' : 'live-mirror-right';
    mirrorFace.position.set(sx * (halfW + 0.2), baseY + 0.38, -0.508);
    mirrorFace.rotation.y = -sx * 0.18;
    group.add(mirrorFace);

    // Left & Right Sun Visors
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.16), roofMat);
    visor.position.set(sx * 0.38, baseY + 0.91, -0.34);
    visor.rotation.x = 0.22;
    group.add(visor);
  }

  // Full Roof Headliner + Overhead Dome Lamp + Commercial Parcel Shelf (Doblo / Panelvan / Kamyonet)
  const headliner = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.06, 1.38), roofMat);
  headliner.position.set(0, baseY + 1.0, 0.08);
  group.add(headliner);

  const domeLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.02, 0.09),
    new THREE.MeshStandardMaterial({ color: '#FEF3C7', emissive: '#FDE68A', emissiveIntensity: 0.45 })
  );
  domeLamp.position.set(0, baseY + 0.96, -0.08);
  group.add(domeLamp);

  if (isHighCab) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.05, 0.28), dashMat);
    shelf.position.set(0, baseY + 0.92, -0.36);
    group.add(shelf);
  }

  // Windshield glass pane + animated wipers
  const wsPane = new THREE.Mesh(new THREE.PlaneGeometry(cabW - 0.1, 0.8), glassTintMat);
  wsPane.position.set(0, baseY + 0.63, -0.66);
  wsPane.rotation.x = wsSlope;
  group.add(wsPane);

  const wiperPivots: THREE.Object3D[] = [];
  for (const wx of [-0.56, 0.05]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, baseY + 0.32, -0.82);
    pivot.rotation.x = wsSlope;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.015, 0.016), leatherMat);
    arm.position.set(0.24, 0.02, 0);
    pivot.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.012), trimMat);
    blade.position.set(0.32, 0.028, 0.008);
    pivot.add(blade);
    group.add(pivot);
    wiperPivots.push(pivot);
  }

  // Interior Rearview Mirror (Dikiz Aynası)
  const mirrorStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), dashMat);
  mirrorStalk.position.set(0, baseY + 0.9, -0.46);
  group.add(mirrorStalk);
  const rvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.075, 0.025), dashMat);
  rvFrame.position.set(0, baseY + 0.84, -0.45);
  group.add(rvFrame);
  const rvGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.058), mirrorGlassMat);
  rvGlass.name = 'live-mirror-center';
  rvGlass.position.set(0, baseY + 0.84, -0.436);
  group.add(rvGlass);

  // 7. Sculpted Driver & Front Passenger Seats + Rear Cabin Bulkhead
  for (const sx of [eyeX, -eyeX + 0.04]) {
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.54), seatMat);
    cushion.position.set(sx, baseY - 0.18, 0.16);
    group.add(cushion);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.13), seatMat);
    backrest.position.set(sx, baseY + 0.18, 0.42);
    backrest.rotation.x = -0.14;
    group.add(backrest);

    for (const bx of [-0.24, 0.24]) {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.18), seatBolsterMat);
      bolster.position.set(sx + bx, baseY + 0.14, 0.37);
      bolster.rotation.x = -0.14;
      group.add(bolster);
    }

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.11), seatBolsterMat);
    headrest.position.set(sx, baseY + 0.6, 0.46);
    group.add(headrest);
  }

  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.06, 1.38, 0.08), dashMat);
  rearWall.position.set(0, baseY + 0.32, 0.72);
  group.add(rearWall);

  // Initialize neutral rim-aligned hand grip pose on steering wheel right away
  group.updateMatrixWorld(true);
  const initL = new THREE.Vector3();
  const initR = new THREE.Vector3();
  const initQL = new THREE.Quaternion();
  const initQR = new THREE.Quaternion();
  const invCockpitQ = new THREE.Quaternion();
  group.getWorldQuaternion(invCockpitQ).invert();
  leftWheelGripMarker.getWorldPosition(initL);
  rightWheelGripMarker.getWorldPosition(initR);
  leftWheelGripMarker.getWorldQuaternion(initQL).premultiply(invCockpitQ);
  rightWheelGripMarker.getWorldQuaternion(initQR).premultiply(invCockpitQ);
  group.worldToLocal(initL);
  group.worldToLocal(initR);
  poseCockpitArm(leftArm, initL, 0, initQL);
  poseCockpitArm(rightArm, initR, 0, initQR);

  group.visible = false;

  return {
    group,
    eyeLocalPos,
    steeringWheelPivot,
    leftWheelGripMarker,
    rightWheelGripMarker,
    gearKnobMarker,
    phoneHoldLocalPos,
    leftArm,
    rightArm,
    phoneMesh,
    gasPedalPivot,
    brakePedalPivot,
    clutchPedalPivot,
    rightFootPivot,
    speedNeedlePivot,
    rpmNeedlePivot,
    gearLeverPivot,
    wiperPivots,
    gaugeBacklightMat,
    screenMat,
  };
}

/**
 * Dedicated 3D Motorcycle Handlebar POV Cockpit (turning handlebars, brake levers, stalk mirrors,
 * central scooter speedometer/RPM pod, tinted windscreen, seated rider knees, and 2-bone IK hands on grips!).
 */
function buildMotorcycleCockpit(
  vehicleId: VehicleId,
  bodyColor: string,
  disposables: Array<{ dispose: () => void }>
): CockpitRig {
  const group = new THREE.Group();
  const isMaxi = vehicleId === 'moto_maxi';
  const eyeLocalPos = new THREE.Vector3(0, isMaxi ? 1.48 : 1.44, 0.18);

  const darkMat = new THREE.MeshStandardMaterial({ color: '#141820', roughness: 0.72, metalness: 0.18 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.22 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.2, metalness: 0.88 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#0F131A', roughness: 0.94 });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    emissive: '#1E293B',
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.92,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    depthWrite: false,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.52 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#E8B892', roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.88 });

  // Turning Handlebar Assembly (pivots around local Y when steering left/right!)
  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.position.set(0, isMaxi ? 1.06 : 1.02, -0.44);

  // Center handlebar cowl & windshield
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.22), bodyMat);
  cowl.position.set(0, 0.02, -0.05);
  steeringWheelPivot.add(cowl);

  const screenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, isMaxi ? 0.34 : 0.22, 0.02), visorMat);
  screenGlass.position.set(0, isMaxi ? 0.24 : 0.18, -0.14);
  screenGlass.rotation.x = 0.36;
  steeringWheelPivot.add(screenGlass);

  // Live Scooter Instrument Gauge Pod
  const gaugeTex = createInstrumentClusterTexture(vehicleId);
  disposables.push(gaugeTex);
  const gaugeBacklightMat = new THREE.MeshStandardMaterial({
    map: gaugeTex,
    emissive: '#38BDF8',
    emissiveMap: gaugeTex,
    emissiveIntensity: 0.65,
    roughness: 0.28,
  });
  const gaugeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.13), gaugeBacklightMat);
  gaugeFace.position.set(0, 0.095, -0.01);
  gaugeFace.rotation.x = -0.68;
  steeringWheelPivot.add(gaugeFace);

  const needleMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
  const needleGeo = new THREE.BoxGeometry(0.005, 0.04, 0.004);
  needleGeo.translate(0, 0.016, 0);
  disposables.push(needleGeo);

  const speedNeedlePivot = new THREE.Group();
  speedNeedlePivot.position.set(-0.064, 0.098, -0.004);
  speedNeedlePivot.rotation.x = -0.68;
  speedNeedlePivot.add(new THREE.Mesh(needleGeo, needleMat));
  steeringWheelPivot.add(speedNeedlePivot);

  const rpmNeedlePivot = new THREE.Group();
  rpmNeedlePivot.position.set(0.064, 0.098, -0.004);
  rpmNeedlePivot.rotation.x = -0.68;
  rpmNeedlePivot.add(new THREE.Mesh(needleGeo, needleMat));
  steeringWheelPivot.add(rpmNeedlePivot);

  // Left & Right Handlebars, Rubber Grips, Brake Levers, Switch Pods & Wing Mirrors!
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(sx * 0.24, 0.02, 0.03);
    steeringWheelPivot.add(bar);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.14, 12), rubberMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx * 0.34, 0.02, 0.03);
    steeringWheelPivot.add(grip);

    const switchPod = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.052, 0.055), darkMat);
    switchPod.position.set(sx * 0.24, 0.024, 0.03);
    steeringWheelPivot.add(switchPod);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.016), chromeMat);
    lever.position.set(sx * 0.32, 0.015, -0.025);
    lever.rotation.y = sx * 0.18;
    steeringWheelPivot.add(lever);

    // Stalk Mirror
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.18, 6), darkMat);
    stalk.position.set(sx * 0.26, 0.12, 0.01);
    stalk.rotation.z = -sx * 0.32;
    steeringWheelPivot.add(stalk);

    const mShell = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.03), darkMat);
    mShell.position.set(sx * 0.33, 0.21, 0.01);
    mShell.rotation.y = -sx * 0.16;
    steeringWheelPivot.add(mShell);

    const mFace = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.068), mirrorGlassMat);
    mFace.name = sx < 0 ? 'live-mirror-left' : 'live-mirror-right';
    mFace.position.set(sx * 0.33, 0.21, 0.027);
    mFace.rotation.y = -sx * 0.16;
    steeringWheelPivot.add(mFace);
  }

  // Exact Handlebar Grip Markers: palms face DOWN onto grips, fingers curl forward/under, thumbs INWARD!
  const leftWheelGripMarker = new THREE.Object3D();
  leftWheelGripMarker.position.set(-0.34, 0.042, 0.085);
  const mLeft = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(1, 0, 0)
  );
  leftWheelGripMarker.quaternion.setFromRotationMatrix(mLeft);
  steeringWheelPivot.add(leftWheelGripMarker);

  const rightWheelGripMarker = new THREE.Object3D();
  rightWheelGripMarker.position.set(0.34, 0.042, 0.085);
  const mRight = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-1, 0, 0)
  );
  rightWheelGripMarker.quaternion.setFromRotationMatrix(mRight);
  steeringWheelPivot.add(rightWheelGripMarker);

  group.add(steeringWheelPivot);

  // Seated Rider Knees & Torso Vest visible when looking down
  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.22), vestMat);
  riderTorso.position.set(0, 1.0, 0.16);
  riderTorso.rotation.x = -0.18;
  group.add(riderTorso);

  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 6, 8), pantsMat);
    thigh.rotation.x = Math.PI / 2 - 0.2;
    thigh.position.set(sx * 0.15, 0.78, -0.06);
    group.add(thigh);
  }

  // 2-Bone IK Arms gripping the motorcycle handlebars!
  const leftArm = buildArticulatedCockpitArm(
    -1,
    new THREE.Vector3(-0.22, 1.18, 0.14),
    sleeveMat,
    vestMat,
    skinMat
  );
  const rightArm = buildArticulatedCockpitArm(
    1,
    new THREE.Vector3(0.22, 1.18, 0.14),
    sleeveMat,
    vestMat,
    skinMat
  );
  group.add(
    leftArm.upperArm,
    leftArm.forearm,
    leftArm.handGroup,
    rightArm.upperArm,
    rightArm.forearm,
    rightArm.handGroup
  );

  const phoneMesh = build3DSmartphone(disposables);
  phoneMesh.position.set(-0.036, 0.075, 0.008);
  phoneMesh.rotation.set(0.32, 0.18, -0.25);
  phoneMesh.visible = false;
  rightArm.handGroup.add(phoneMesh);

  const phoneHoldLocalPos = new THREE.Vector3(0.02, eyeLocalPos.y - 0.17, eyeLocalPos.z - 0.34);

  // Dummy pivots for shared CockpitRig interface compatibility
  const dummyPivot = new THREE.Object3D();
  const gearLeverPivot = new THREE.Group();
  const gearKnobMarker = new THREE.Object3D();
  gearLeverPivot.add(gearKnobMarker);
  group.add(dummyPivot, gearLeverPivot);

  const screenMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4 });

  group.updateMatrixWorld(true);
  const initL = new THREE.Vector3();
  const initR = new THREE.Vector3();
  const initQL = new THREE.Quaternion();
  const initQR = new THREE.Quaternion();
  const invQ = new THREE.Quaternion();
  group.getWorldQuaternion(invQ).invert();
  leftWheelGripMarker.getWorldPosition(initL);
  rightWheelGripMarker.getWorldPosition(initR);
  leftWheelGripMarker.getWorldQuaternion(initQL).premultiply(invQ);
  rightWheelGripMarker.getWorldQuaternion(initQR).premultiply(invQ);
  group.worldToLocal(initL);
  group.worldToLocal(initR);
  poseCockpitArm(leftArm, initL, 0, initQL);
  poseCockpitArm(rightArm, initR, 0, initQR);

  group.visible = false;

  return {
    group,
    eyeLocalPos,
    steeringWheelPivot,
    leftWheelGripMarker,
    rightWheelGripMarker,
    gearKnobMarker,
    phoneHoldLocalPos,
    leftArm,
    rightArm,
    phoneMesh,
    gasPedalPivot: dummyPivot,
    brakePedalPivot: dummyPivot,
    clutchPedalPivot: dummyPivot,
    rightFootPivot: dummyPivot,
    speedNeedlePivot,
    rpmNeedlePivot,
    gearLeverPivot,
    wiperPivots: [],
    gaugeBacklightMat,
    screenMat,
  };
}

/**
 * Detailed 3D Turkish Courier Motorcycle (125cc Scooter & 250cc Maxi-Scooter)
 * with thermal 07 KURYE delivery top-box, spinning spoked wheels, LED lights, and 3D helmeted rider!
 */
function buildPlayerMotorcycle(
  vehicleId: VehicleId,
  bodyHex: string,
  rimHex: string,
  customTintHex?: string,
  customPlateText?: string
): ProceduralVehicleRig {
  const def = VEHICLE_MAP[vehicleId];
  const isMaxi = vehicleId === 'moto_maxi';
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  const exteriorCabinGroup = new THREE.Group();
  chassisGroup.add(exteriorCabinGroup);
  group.add(chassisGroup);

  const frontWheels: THREE.Object3D[] = [];
  const rearWheels: THREE.Object3D[] = [];
  const brakeLights: THREE.Mesh[] = [];
  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.26,
    metalness: 0.24,
    clearcoat: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.42 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#151922', roughness: 0.84 });
  const seatMat = new THREE.MeshStandardMaterial({ color: '#1E2430', roughness: 0.9 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.16, metalness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#11151C', roughness: 0.94 });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimHex, roughness: 0.22, metalness: 0.82 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.85,
    roughness: 0.12,
  });
  headlightMats.push(headMat);
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#DC2626',
    emissive: '#EF4444',
    emissiveIntensity: 0.55,
    roughness: 0.24,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: customTintHex || '#0F172A',
    roughness: 0.08,
    metalness: 0.65,
    transparent: true,
    opacity: 0.72,
  });

  // Ground contact shadow
  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(def.width * 1.65, def.length * 1.25),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.06;
  group.add(shadowPlane);

  const wheelR = isMaxi ? 0.31 : 0.27;
  const frontZ = isMaxi ? -0.78 : -0.72;
  const rearZ = isMaxi ? 0.76 : 0.68;

  // Main scooter body panels (step-through floorboard / maxi tunnel + side fairings + front apron)
  const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.96), darkMat);
  floorboard.position.set(0, wheelR + 0.06, -0.04);
  chassisGroup.add(floorboard);

  if (isMaxi) {
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.78), bodyMat);
    tunnel.position.set(0, wheelR + 0.22, -0.08);
    chassisGroup.add(tunnel);
  }

  // Front sculpted leg shield / fairing nose
  const frontFairing = new THREE.Mesh(
    new THREE.BoxGeometry(isMaxi ? 0.54 : 0.46, isMaxi ? 0.68 : 0.62, 0.34),
    bodyMat
  );
  frontFairing.position.set(0, wheelR + 0.44, frontZ + 0.16);
  frontFairing.rotation.x = 0.24;
  frontFairing.castShadow = true;
  chassisGroup.add(frontFairing);

  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.44), bodyMat);
  frontFender.position.set(0, wheelR * 2 + 0.04, frontZ + 0.02);
  chassisGroup.add(frontFender);

  // Rear body fairing & contoured 2-up leather saddle
  const rearBody = new THREE.Mesh(
    new THREE.BoxGeometry(isMaxi ? 0.5 : 0.44, 0.36, isMaxi ? 0.98 : 0.86),
    bodyMat
  );
  rearBody.position.set(0, wheelR + 0.34, 0.36);
  rearBody.castShadow = true;
  chassisGroup.add(rearBody);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.78), seatMat);
  saddle.position.set(0, wheelR + 0.56, 0.22);
  chassisGroup.add(saddle);

  // Front telescopic fork tubes & exterior handlebar (hidden in POV because cockpit renders turning handlebars!)
  for (const sx of [-0.11, 0.11]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.64, 8), chromeMat);
    fork.position.set(sx, wheelR + 0.28, frontZ + 0.08);
    fork.rotation.x = 0.26;
    chassisGroup.add(fork);
  }
  const extBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 8), darkMat);
  extBar.rotation.z = Math.PI / 2;
  extBar.position.set(0, wheelR + 0.78, frontZ + 0.26);
  exteriorCabinGroup.add(extBar);

  const extWindscreen = new THREE.Mesh(new THREE.BoxGeometry(0.4, isMaxi ? 0.36 : 0.22, 0.03), visorMat);
  extWindscreen.position.set(0, wheelR + (isMaxi ? 0.94 : 0.88), frontZ + 0.14);
  extWindscreen.rotation.x = 0.36;
  exteriorCabinGroup.add(extWindscreen);

  // Chrome side exhaust muffler
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.56, 10), chromeMat);
  muffler.rotation.x = Math.PI / 2 - 0.14;
  muffler.position.set(0.24, wheelR + 0.08, rearZ - 0.06);
  chassisGroup.add(muffler);

  // Iconic Bright Yellow Thermal "07 KURYE" Rear Delivery Top-Box!
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.38), darkMat);
  rack.position.set(0, wheelR + 0.56, rearZ + 0.06);
  chassisGroup.add(rack);

  const topBoxMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.42 });
  const topBox = new THREE.Mesh(
    new THREE.BoxGeometry(isMaxi ? 0.54 : 0.48, isMaxi ? 0.48 : 0.44, isMaxi ? 0.52 : 0.46),
    topBoxMat
  );
  topBox.position.set(0, wheelR + 0.82, rearZ + 0.1);
  topBox.castShadow = true;
  chassisGroup.add(topBox);

  const boxBand = new THREE.Mesh(
    new THREE.BoxGeometry(isMaxi ? 0.56 : 0.5, 0.09, isMaxi ? 0.54 : 0.48),
    accentMat
  );
  boxBand.position.set(0, wheelR + 0.84, rearZ + 0.1);
  chassisGroup.add(boxBand);

  // 3D Helmeted Courier Rider (in dedicated riderGroup so hidden when dismounted, exiting, or in POV!)
  const riderGroup = new THREE.Group();
  chassisGroup.add(riderGroup);
  const vestMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.52 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  const helmetMat = new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', roughness: 0.18, clearcoat: 0.7 });

  const rTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.25), vestMat);
  rTorso.position.set(0, wheelR + 0.92, 0.16);
  rTorso.rotation.x = -0.22;
  riderGroup.add(rTorso);

  const rHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), helmetMat);
  rHelmet.position.set(0, wheelR + 1.32, 0.08);
  riderGroup.add(rHelmet);

  const rVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.14), visorMat);
  rVisor.position.set(0, wheelR + 1.32, -0.05);
  riderGroup.add(rVisor);

  for (const sx of [-1, 1]) {
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.56, 8), jacketMat);
    rArm.position.set(sx * 0.25, wheelR + 0.94, -0.14);
    rArm.rotation.x = 1.18;
    rArm.rotation.z = -sx * 0.22;
    riderGroup.add(rArm);

    const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.52, 8), pantsMat);
    rLeg.position.set(sx * 0.18, wheelR + 0.44, -0.06);
    rLeg.rotation.x = -0.42;
    riderGroup.add(rLeg);
  }

  // Headlight, Taillight, Ground Light Pools & Turkish TR 07 Plate
  const beamPoolTex = createHeadlightPoolTexture();
  const flareTex = createLampGlowTexture('rgba(255, 253, 232, 0.95)', 'rgba(255, 232, 165, 0.35)');
  const tailPoolTex = createLampGlowTexture('rgba(239, 68, 68, 0.52)', 'rgba(220, 38, 38, 0.16)');
  disposables.push(beamPoolTex, flareTex, tailPoolTex);

  const headlightBeamMat = new THREE.MeshBasicMaterial({
    map: beamPoolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 24), headlightBeamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.088, -def.length * 0.5 - 11.6);
  beamPlane.renderOrder = 3;
  group.add(beamPlane);

  const taillightPoolMat = new THREE.MeshBasicMaterial({
    map: tailPoolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const tailPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.8), taillightPoolMat);
  tailPool.rotation.x = -Math.PI / 2;
  tailPool.position.set(0, 0.086, def.length * 0.5 + 1.4);
  tailPool.renderOrder = 3;
  group.add(tailPool);

  const headlightFlareMat = new THREE.SpriteMaterial({
    map: flareTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), headMat);
  hlMesh.position.set(0, wheelR + 0.56, frontZ - 0.03);
  chassisGroup.add(hlMesh);

  const flare = new THREE.Sprite(headlightFlareMat);
  flare.position.set(0, wheelR + 0.56, frontZ - 0.14);
  flare.scale.set(1.3, 1.3, 1);
  chassisGroup.add(flare);

  const tlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.07), tailMat.clone());
  tlMesh.position.set(0, wheelR + 0.42, rearZ + 0.12);
  brakeLights.push(tlMesh);
  chassisGroup.add(tlMesh);

  const plateTex = createTurkishPlateTexture(customPlateText || def.plate);
  disposables.push(plateTex);
  const rearPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.14),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  rearPlate.position.set(0, wheelR + 0.24, rearZ + 0.16);
  chassisGroup.add(rearPlate);

  // Front & Rear Spoked Motorcycle Wheels
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.13, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.145, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.155, wheelR * 1.15, 0.036);
  disposables.push(wheelGeo, rimGeo, spokeGeo);

  for (const [wz, isFront] of [
    [frontZ, true],
    [rearZ, false],
  ] as Array<[number, boolean]>) {
    const pivot = new THREE.Group();
    pivot.position.set(0, wheelR, wz);
    const spin = new THREE.Group();
    spin.add(new THREE.Mesh(wheelGeo, tireMat));
    spin.add(new THREE.Mesh(rimGeo, darkMat));
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (s / 5) * Math.PI;
      spin.add(sp);
    }
    pivot.add(spin);
    group.add(pivot);
    if (isFront) frontWheels.push(pivot);
    else rearWheels.push(pivot);
  }

  const driverDoorPivot = new THREE.Group();
  const cockpit = buildMotorcycleCockpit(vehicleId, bodyHex, disposables);
  chassisGroup.add(cockpit.group);

  return {
    group,
    chassisGroup,
    exteriorCabinGroup,
    riderGroup,
    driverDoorPivot,
    cockpit,
    isMotorcycle: true,
    frontWheels,
    rearWheels,
    brakeLights,
    headlightBeamMat,
    headlightFlareMat,
    taillightPoolMat,
    headlightMats,
    disposables,
  };
}

/**
 * Authentic, multi-part Turkish courier vehicles pivoted at bottom-center (-Z forward).
 * Supports both 4-wheel Turkish vehicles and agile 2-wheel courier motorcycles!
 */
export function buildPlayerVehicle(
  vehicleId: VehicleId,
  customPaintHex?: string,
  customRimHex?: string,
  customTintHex?: string,
  customPlateText?: string
): ProceduralVehicleRig {
  const def = VEHICLE_MAP[vehicleId];
  const bodyHex = customPaintHex || def.bodyColor;
  const rimHex = customRimHex || '#CBD5E1';
  if (def.vehicleKind === 'moto') {
    return buildPlayerMotorcycle(vehicleId, bodyHex, rimHex, customTintHex, customPlateText);
  }
  const group = new THREE.Group();
  const chassisGroup = new THREE.Group();
  const exteriorCabinGroup = new THREE.Group();
  chassisGroup.add(exteriorCabinGroup);
  group.add(chassisGroup);

  const frontWheels: THREE.Object3D[] = [];
  const rearWheels: THREE.Object3D[] = [];
  const brakeLights: THREE.Mesh[] = [];
  const headlightMats: THREE.MeshStandardMaterial[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.3,
    metalness: 0.18,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.58,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.46,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: customTintHex || '#668ca1',
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: customTintHex ? 0.62 : 0.35,
    depthWrite: false,
    clearcoat: 0.7,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#161A22',
    roughness: 0.82,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.16,
    metalness: 0.92,
  });
  const amberSignalMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#F59E0B',
    emissiveIntensity: 0.38,
    roughness: 0.24,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.75,
    roughness: 0.14,
  });
  headlightMats.push(headMat);
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#DC2626',
    emissive: '#EF4444',
    emissiveIntensity: 0.48,
    roughness: 0.26,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#14171E', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimHex,
    roughness: 0.22,
    metalness: 0.82,
  });
  const caliperMat = new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.4 });

  // Ground contact shadow
  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(def.width * 1.44, def.length * 1.18),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.06;
  group.add(shadowPlane);

  const wheelRadius = vehicleId === 'kamyonet' ? 0.44 : vehicleId === 'panelvan' ? 0.39 : 0.34;
  const axleZFront = -def.length * 0.32;
  const axleZRear = def.length * 0.32;

  // Lower rocker skirts & dark wheel arch fenders on all 4 corners
  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(def.width - 0.06, 0.14, def.length - 0.24),
    trimMat
  );
  skirt.position.set(0, wheelRadius * 0.68, 0);
  chassisGroup.add(skirt);

  for (const sx of [-1, 1]) {
    for (const wz of [axleZFront, axleZRear]) {
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, wheelRadius * 2.18), trimMat);
      arch.position.set(sx * (def.width * 0.5 - 0.02), wheelRadius + 0.12, wz);
      chassisGroup.add(arch);
    }
    // Side protective rub strip
    const rub = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, def.length * 0.72), trimMat);
    rub.position.set(sx * (def.width * 0.5 + 0.008), wheelRadius + 0.32, 0.04);
    chassisGroup.add(rub);
  }

  // Hinged Driver's Left Door (swings open smoothly on exit/enter!)
  const driverDoorPivot = new THREE.Group();
  const doorLen = vehicleId === 'sahin' ? 1.06 : 1.12;
  const doorH = vehicleId === 'sahin' || vehicleId === 'hatchback' ? 0.62 : 0.76;
  const doorZFront = vehicleId === 'kamyonet' ? -2.42 : -0.78;
  driverDoorPivot.position.set(-def.width * 0.5, wheelRadius + 0.14, doorZFront);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH, doorLen), bodyMat);
  doorPanel.position.set(0.02, doorH * 0.5, doorLen * 0.5);
  driverDoorPivot.add(doorPanel);

  const doorRub = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, doorLen * 0.92), trimMat);
  doorRub.position.set(0.015, 0.24, doorLen * 0.5);
  driverDoorPivot.add(doorRub);

  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.16), chromeMat);
  doorHandle.position.set(-0.025, doorH - 0.14, doorLen * 0.78);
  driverDoorPivot.add(doorHandle);

  // Upper door window frame + mirror mounted right onto the swinging door!
  const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, doorLen * 0.82), glassMat);
  doorWin.position.set(0.04, doorH + 0.21, doorLen * 0.52);
  driverDoorPivot.add(doorWin);

  const doorMirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), trimMat);
  doorMirror.position.set(-0.1, doorH + 0.08, 0.18);
  driverDoorPivot.add(doorMirror);
  exteriorCabinGroup.add(driverDoorPivot);

  if (vehicleId === 'sahin') {
    // 1. TOFAŞ ŞAHİN S '96 — Iconic realistic 3-box Turkish sedan
    // Hood + sculpted front nose (stays visible in POV!)
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.54, 1.48), bodyMat);
    hood.position.set(0, wheelRadius + 0.36, -1.38);
    hood.castShadow = true;
    chassisGroup.add(hood);

    // Subtle hood power bulge
    const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 1.24), bodyMat);
    hoodRidge.position.set(0, wheelRadius + 0.65, -1.36);
    chassisGroup.add(hoodRidge);

    // Mid body & classic square trunk
    const midLower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.58, 1.56), bodyMat);
    midLower.position.set(0, wheelRadius + 0.38, 0.1);
    exteriorCabinGroup.add(midLower);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.54, 1.26), bodyMat);
    trunk.position.set(0, wheelRadius + 0.36, 1.48);
    trunk.castShadow = true;
    chassisGroup.add(trunk);

    // Cabin greenhouse (hidden in POV so cockpit shows cleanly)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 1.94), glassMat);
    cabin.position.set(0, wheelRadius + 0.94, 0.16);
    cabin.castShadow = true;
    exteriorCabinGroup.add(cabin);
    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.09, 1.94), bodyMat);
    cabinRoof.position.set(0, wheelRadius + 1.24, 0.16);
    exteriorCabinGroup.add(cabinRoof);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.1), glassMat);
    windshield.position.set(0, wheelRadius + 0.9, -0.79);
    windshield.rotation.x = -0.44;
    exteriorCabinGroup.add(windshield);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 0.1), glassMat);
    rearGlass.position.set(0, wheelRadius + 0.9, 1.12);
    rearGlass.rotation.x = 0.42;
    exteriorCabinGroup.add(rearGlass);

    const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.58), glassMat);
    sideWinR.position.set(0.81, wheelRadius + 0.94, 0.18);
    exteriorCabinGroup.add(sideWinR);

    // B-pillars & rear quarter window bars
    for (const sx of [-1, 1]) {
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.11), trimMat);
      bPillar.position.set(sx * 0.81, wheelRadius + 0.94, 0.24);
      exteriorCabinGroup.add(bPillar);
    }

    // Signature Şahin S slatted radiator grille + chrome center emblem + lower air dam
    const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.26, 0.08), trimMat);
    grilleBg.position.set(0, wheelRadius + 0.4, -2.14);
    chassisGroup.add(grilleBg);
    for (const gy of [-0.06, 0.0, 0.06]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.024, 0.095), chromeMat);
      slat.position.set(0, wheelRadius + 0.4 + gy, -2.145);
      chassisGroup.add(slat);
    }
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), chromeMat);
    emblem.position.set(0, wheelRadius + 0.4, -2.155);
    chassisGroup.add(emblem);

    // Right door handles & right mirror
    for (const hz of [-0.04, 0.82]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.16), chromeMat);
      handle.position.set(0.91, wheelRadius + 0.56, hz);
      chassisGroup.add(handle);
    }
    const rightMirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), trimMat);
    rightMirror.position.set(0.98, wheelRadius + 0.72, -0.6);
    chassisGroup.add(rightMirror);

    // Black Şahin S trunk lip spoiler + chrome exhaust + roof antenna
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.22), trimMat);
    spoiler.position.set(0, wheelRadius + 0.68, 2.02);
    chassisGroup.add(spoiler);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(-0.56, wheelRadius * 0.6, 2.18);
    chassisGroup.add(exhaust);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.58, 6), trimMat);
    antenna.position.set(-0.56, wheelRadius + 1.46, 0.82);
    antenna.rotation.x = 0.25;
    exteriorCabinGroup.add(antenna);
  } else if (vehicleId === 'doblo') {
    // 2. DOBLO CARGO '21 — High-roof Turkish light commercial van
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 1.18), bodyMat);
    hood.position.set(0, wheelRadius + 0.44, -1.68);
    hood.castShadow = true;
    chassisGroup.add(hood);

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.76, 3.2), bodyMat);
    lowerBody.position.set(0, wheelRadius + 0.46, 0.54);
    exteriorCabinGroup.add(lowerBody);

    const cargoRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.78, 2.05), bodyMat);
    cargoRoof.position.set(0, wheelRadius + 1.2, 1.09);
    cargoRoof.castShadow = true;
    exteriorCabinGroup.add(cargoRoof);
    const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.09, 1.1), bodyMat);
    frontRoof.position.set(0, wheelRadius + 1.61, -0.48);
    exteriorCabinGroup.add(frontRoof);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.68, 0.1), glassMat);
    ws.position.set(0, wheelRadius + 1.16, -1.06);
    ws.rotation.x = -0.36;
    exteriorCabinGroup.add(ws);

    const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 1.05), glassMat);
    sideWinR.position.set(0.94, wheelRadius + 1.16, -0.42);
    exteriorCabinGroup.add(sideWinR);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 1.78), trimMat);
    rail.position.set(0, wheelRadius + 0.88, 1.12);
    chassisGroup.add(rail);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.18, 2.75), accentMat);
    stripe.position.set(0, wheelRadius + 0.56, 0.68);
    chassisGroup.add(stripe);

    for (const sx of [-0.74, 0.74]) {
      const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.55), trimMat);
      rBar.position.set(sx, wheelRadius + 1.62, 0.72);
      exteriorCabinGroup.add(rBar);
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.3, 0.09), trimMat);
    grille.position.set(0, wheelRadius + 0.48, -2.26);
    chassisGroup.add(grille);
    const rightMirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.14), trimMat);
    rightMirror.position.set(1.04, wheelRadius + 1.04, -0.88);
    chassisGroup.add(rightMirror);
  } else if (vehicleId === 'panelvan') {
    // 3. TRANSIT PANELVAN '14 — Tall long-wheelbase panelvan
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.86, 1.2), bodyMat);
    hood.position.set(0, wheelRadius + 0.58, -2.02);
    hood.castShadow = true;
    chassisGroup.add(hood);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.85, 4.18), bodyMat);
    hull.position.set(0, wheelRadius + 0.57, 0.48);
    hull.castShadow = true;
    exteriorCabinGroup.add(hull);
    const cargoUpper = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.97, 2.65), bodyMat);
    cargoUpper.position.set(0, wheelRadius + 1.48, 1.25);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 1.55), bodyMat);
    cabRoof.position.set(0, wheelRadius + 1.98, -0.92);
    exteriorCabinGroup.add(cargoUpper, cabRoof);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 0.12), glassMat);
    ws.position.set(0, wheelRadius + 1.4, -1.58);
    ws.rotation.x = -0.32;
    exteriorCabinGroup.add(ws);

    const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 1.06), glassMat);
    sideWinR.position.set(1.06, wheelRadius + 1.38, -0.95);
    exteriorCabinGroup.add(sideWinR);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.13, 0.24, 3.8), accentMat);
    stripe.position.set(0, wheelRadius + 0.64, 0.5);
    chassisGroup.add(stripe);

    const bigGrille = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.48, 0.1), trimMat);
    bigGrille.position.set(0, wheelRadius + 0.56, -2.63);
    chassisGroup.add(bigGrille);

    const rightMirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.16), trimMat);
    rightMirror.position.set(1.18, wheelRadius + 1.24, -1.42);
    chassisGroup.add(rightMirror);
  } else if (vehicleId === 'hatchback' || vehicleId === 'suv') {
    const suv = vehicleId === 'suv';
    const lower = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.08, suv ? 0.72 : 0.56, def.length - 0.3), bodyMat);
    lower.position.set(0, wheelRadius + (suv ? 0.48 : 0.37), 0);
    lower.castShadow = true; exteriorCabinGroup.add(lower);
    const roofY = wheelRadius + (suv ? 1.48 : 1.18);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.22, suv ? 0.70 : 0.56, 2.0), glassMat);
    cabin.position.set(0, roofY - 0.35, 0.10); exteriorCabinGroup.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(def.width - 0.22, 0.10, 2.0), bodyMat);
    roof.position.set(0, roofY, 0.10); exteriorCabinGroup.add(roof);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, suv ? 0.72 : 0.58, 0.12), trimMat);
      pillar.position.set(side * (def.width / 2 - 0.1), roofY - 0.35, 0.25); exteriorCabinGroup.add(pillar);
      if (suv) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 1.9), trimMat);
        rail.position.set(side * 0.72, roofY + 0.10, 0.10); exteriorCabinGroup.add(rail);
      }
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(def.width * 0.62, 0.22, 0.08), trimMat);
    grille.position.set(0, wheelRadius + 0.45, -def.length / 2 + 0.12); chassisGroup.add(grille);
  } else {
    // 4. NPR KAMYONET '24 — Flat-nose Turkish box truck
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.75, 1.76), bodyMat);
    cab.position.set(0, wheelRadius + 0.52, -2.04);
    cab.castShadow = true;
    exteriorCabinGroup.add(cab);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 1.76), bodyMat);
    cabRoof.position.set(0, wheelRadius + 1.85, -2.04);
    const rearCab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.0, 0.12), bodyMat);
    rearCab.position.set(0, wheelRadius + 1.3, -1.2);
    exteriorCabinGroup.add(cabRoof, rearCab);

    const deflector = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.62, 1.24), bodyMat);
    deflector.position.set(0, wheelRadius + 1.98, -1.78);
    deflector.rotation.x = 0.28;
    exteriorCabinGroup.add(deflector);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 0.12), glassMat);
    ws.position.set(0, wheelRadius + 1.34, -2.92);
    exteriorCabinGroup.add(ws);

    const truckGrille = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.44, 0.1), trimMat);
    truckGrille.position.set(0, wheelRadius + 0.64, -2.93);
    chassisGroup.add(truckGrille);

    const cargoBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 2.28, 3.92),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 })
    );
    cargoBox.position.set(0, wheelRadius + 1.44, 0.92);
    cargoBox.castShadow = true;
    chassisGroup.add(cargoBox);

    const boxBand = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 3.94), accentMat);
    boxBand.position.set(0, wheelRadius + 1.2, 0.92);
    chassisGroup.add(boxBand);

    for (const sx of [-0.72, 0, 0.72]) {
      const topLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), amberSignalMat);
      topLamp.position.set(sx, wheelRadius + 2.52, -0.96);
      chassisGroup.add(topLamp);
    }
  }

  // Front & rear sculpted bumpers with fog light recesses
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(def.width + 0.06, 0.24, 0.26),
    trimMat
  );
  frontBumper.position.set(0, wheelRadius + 0.1, -def.length * 0.5);
  chassisGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(def.width + 0.06, 0.24, 0.26),
    trimMat
  );
  rearBumper.position.set(0, wheelRadius + 0.1, def.length * 0.5);
  chassisGroup.add(rearBumper);

  // Realistic ground-projected twin headlight pool + soft headlamp lens flares + rear tail glow
  const beamPoolTex = createHeadlightPoolTexture();
  const flareTex = createLampGlowTexture('rgba(255, 253, 232, 0.95)', 'rgba(255, 232, 165, 0.35)');
  const tailPoolTex = createLampGlowTexture('rgba(239, 68, 68, 0.52)', 'rgba(220, 38, 38, 0.16)');
  disposables.push(beamPoolTex, flareTex, tailPoolTex);

  const headlightBeamMat = new THREE.MeshBasicMaterial({
    map: beamPoolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const headlightBeamPlane = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 30), headlightBeamMat);
  headlightBeamPlane.rotation.x = -Math.PI / 2;
  headlightBeamPlane.position.set(0, 0.088, -def.length * 0.5 - 14.6);
  headlightBeamPlane.renderOrder = 3;
  group.add(headlightBeamPlane);

  const taillightPoolMat = new THREE.MeshBasicMaterial({
    map: tailPoolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const taillightPool = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.2), taillightPoolMat);
  taillightPool.rotation.x = -Math.PI / 2;
  taillightPool.position.set(0, 0.086, def.length * 0.5 + 1.9);
  taillightPool.renderOrder = 3;
  group.add(taillightPool);

  const headlightFlareMat = new THREE.SpriteMaterial({
    map: flareTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), headMat);
    hl.position.set(sx * (def.width * 0.34), wheelRadius + 0.38, -def.length * 0.5 - 0.01);
    chassisGroup.add(hl);

    // Lower bumper fog light
    const fog = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.06), headMat);
    fog.position.set(sx * (def.width * 0.36), wheelRadius + 0.1, -def.length * 0.5 - 0.11);
    chassisGroup.add(fog);

    const flare = new THREE.Sprite(headlightFlareMat);
    flare.position.set(sx * (def.width * 0.34), wheelRadius + 0.38, -def.length * 0.5 - 0.14);
    flare.scale.set(1.5, 1.5, 1);
    chassisGroup.add(flare);

    const turnSig = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.09), amberSignalMat);
    turnSig.position.set(sx * (def.width * 0.45), wheelRadius + 0.38, -def.length * 0.5);
    chassisGroup.add(turnSig);

    // Tricolor Turkish tail lamp cluster (red brake + amber blinker + white reverse lens)
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), tailMat.clone());
    tl.position.set(sx * (def.width * 0.36), wheelRadius + 0.38, def.length * 0.5 + 0.01);
    brakeLights.push(tl);
    chassisGroup.add(tl);

    const revL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.085), reverseLightMat);
    revL.position.set(sx * (def.width * 0.24), wheelRadius + 0.38, def.length * 0.5 + 0.01);
    chassisGroup.add(revL);
  }

  // Authentic Turkish TR 07 front & rear license plates
  const plateTex = createTurkishPlateTexture(customPlateText || def.plate);
  disposables.push(plateTex);
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.2), plateMat);
  rearPlate.position.set(0, wheelRadius + 0.32, def.length * 0.5 + 0.06);
  chassisGroup.add(rearPlate);

  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.19), plateMat);
  frontPlate.position.set(0, wheelRadius + 0.12, -def.length * 0.5 - 0.14);
  frontPlate.rotation.y = Math.PI;
  chassisGroup.add(frontPlate);

  // 4 Detailed 5-Spoke Alloy Wheels with brake calipers!
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.27, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimBarrelGeo = new THREE.CylinderGeometry(wheelRadius * 0.62, wheelRadius * 0.62, 0.28, 14);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.29, wheelRadius * 1.12, 0.065);
  const capGeo = new THREE.CylinderGeometry(wheelRadius * 0.22, wheelRadius * 0.22, 0.3, 10);
  capGeo.rotateZ(Math.PI / 2);
  disposables.push(wheelGeo, rimBarrelGeo, spokeGeo, capGeo);

  const trackX = def.width * 0.5 - 0.04;
  const wheelPositions: Array<[number, number, boolean]> = [
    [-trackX, axleZFront, true],
    [trackX, axleZFront, true],
    [-trackX, axleZRear, false],
    [trackX, axleZRear, false],
  ];

  for (const [wx, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wheelRadius, wz);
    const spinGroup = new THREE.Group();
    spinGroup.add(new THREE.Mesh(wheelGeo, tireMat));
    spinGroup.add(new THREE.Mesh(rimBarrelGeo, trimMat));
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (s / 5) * Math.PI;
      spinGroup.add(sp);
    }
    spinGroup.add(new THREE.Mesh(capGeo, chromeMat));
    pivot.add(spinGroup);

    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), caliperMat);
    cal.position.set(0, 0.06, isFront ? 0.1 : -0.1);
    pivot.add(cal);

    group.add(pivot);
    if (isFront) frontWheels.push(pivot);
    else rearWheels.push(pivot);
  }

  const riderGroup = buildExteriorDriver(vehicleId, wheelRadius, disposables);
  chassisGroup.add(riderGroup);

  // Build Full 3D POV Cockpit Interior inside chassisGroup!
  const cockpit = buildCockpitInterior(vehicleId, wheelRadius, bodyHex, disposables);
  chassisGroup.add(cockpit.group);

  return {
    group,
    chassisGroup,
    exteriorCabinGroup,
    riderGroup,
    driverDoorPivot,
    cockpit,
    isMotorcycle: false,
    frontWheels,
    rearWheels,
    brakeLights,
    headlightBeamMat,
    headlightFlareMat,
    taillightPoolMat,
    headlightMats,
    disposables,
  };
}

/**
 * Composite 3D Antalya Courier Character (for on-foot walking & door exit/enter animation!)
 * Pivoted at bottom-center; forward is -Z.
 */
export function buildCourierCharacter(): CourierCharacterRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  const vestMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#E8B892', roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.6 });
  const boxMat = new THREE.MeshStandardMaterial({ color: '#C28E5C', roughness: 0.82 });

  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  group.add(shadow);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.78, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.21), pantsMat);
  lLegMesh.position.y = -0.36;
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.3), shoeMat);
  lShoe.position.set(0, -0.72, -0.04);
  leftLeg.add(lLegMesh, lShoe);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.78, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.21), pantsMat);
  rLegMesh.position.y = -0.36;
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.12, 0.3), shoeMat);
  rShoe.position.set(0, -0.72, -0.04);
  rightLeg.add(rLegMesh, rShoe);
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.64, 0.28), vestMat);
  torso.position.y = 1.1;
  group.add(torso);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.3), shirtMat);
  collar.position.y = 1.38;
  group.add(collar);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), shirtMat);
  pack.position.set(0, 1.12, 0.22);
  group.add(pack);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.48;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat);
  head.position.y = 0.16;
  headGroup.add(head);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.14, 0.36), capMat);
  cap.position.set(0, 0.33, -0.02);
  headGroup.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.18), capMat);
  brim.position.set(0, 0.28, -0.24);
  headGroup.add(brim);
  group.add(headGroup);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.34, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), shirtMat);
  lArmMesh.position.y = -0.24;
  const lCuff = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.08, 0.175), vestMat);
  lCuff.position.y = -0.44;
  const lBand = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.055, 0.172), vestMat);
  lBand.position.y = -0.25;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.12), skinMat);
  lHand.position.y = -0.53;
  leftArm.add(lArmMesh, lCuff, lBand, lHand);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.34, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.16), shirtMat);
  rArmMesh.position.y = -0.24;
  const rCuff = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.08, 0.175), vestMat);
  rCuff.position.y = -0.44;
  const rBand = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.055, 0.172), vestMat);
  rBand.position.y = -0.25;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.12), skinMat);
  rHand.position.y = -0.53;
  const phoneMesh = build3DSmartphone(disposables);
  phoneMesh.scale.setScalar(1.35);
  phoneMesh.position.set(-0.04, -0.56, -0.07);
  phoneMesh.rotation.set(-0.85, 0.15, 0);
  phoneMesh.visible = false;

  // 3D Handheld Market Consumables & Shopping Bag (shown visibly in courier's right hand!)
  const waterGroup = new THREE.Group();
  const bottleMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  const labelMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.45 });
  const capBlueMat = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.4 });
  const bottleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.19, 10), bottleMat);
  const bottleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.045, 10), bottleMat);
  bottleNeck.position.y = 0.115;
  const bottleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 10), capBlueMat);
  bottleCap.position.y = 0.15;
  const bottleLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.068, 10), labelMat);
  bottleLabel.position.y = 0.01;
  waterGroup.add(bottleBody, bottleNeck, bottleCap, bottleLabel);
  waterGroup.position.set(0.0, -0.56, -0.09);
  waterGroup.rotation.set(-0.35, 0, 0);
  waterGroup.visible = false;

  const drinkGroup = new THREE.Group();
  const cupMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.35, metalness: 0.2 });
  const lidMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.16, 10), cupMat);
  const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.049, 0.018, 10), lidMat);
  cupLid.position.y = 0.086;
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), lidMat);
  straw.position.set(0.012, 0.125, -0.01);
  straw.rotation.z = -0.18;
  drinkGroup.add(cupBody, cupLid, straw);
  drinkGroup.position.set(0, -0.56, -0.09);
  drinkGroup.rotation.set(-0.32, 0, 0);
  drinkGroup.visible = false;

  const snackGroup = new THREE.Group();
  const simitMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.72 });
  const simitTorus = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 8, 16), simitMat);
  snackGroup.add(simitTorus);
  snackGroup.position.set(0, -0.57, -0.09);
  snackGroup.rotation.set(0.25, 0.55, 0);
  snackGroup.visible = false;

  const bagGroup = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.62 });
  const bagHandleMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.11), bagMat);
  bagBody.position.y = -0.17;
  const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.08), bagHandleMat);
  handleL.position.set(-0.04, -0.02, 0);
  const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.08), bagHandleMat);
  handleR.position.set(0.04, -0.02, 0);
  bagGroup.add(bagBody, handleL, handleR);
  bagGroup.position.set(0.02, -0.54, -0.03);
  bagGroup.visible = false;

  rightArm.add(rArmMesh, rCuff, rBand, rHand, phoneMesh, waterGroup, drinkGroup, snackGroup, bagGroup);
  group.add(rightArm);

  const parcelMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.36), boxMat);
  parcelMesh.position.set(0, 1.06, -0.36);
  parcelMesh.visible = false;
  group.add(parcelMesh);

  return {
    group,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    parcelMesh,
    phoneMesh,
    heldProps: {
      water: waterGroup,
      drink: drinkGroup,
      snack: snackGroup,
      bag: bagGroup,
    },
    disposables,
  };
}

function createTrafficSignTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 192, 48);
  ctx.fillStyle = fg;
  ctx.font = 'bold 26px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 96, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Detailed Multi-Type Antalya AI Traffic Fleet:
 * - 'taxi'      : Authentic 07 Antalya Sarı Taksi with glowing TAKSİ roof sign & checkered side stripe
 * - 'bus'       : Long Antalya Büyükşehir City Bus with KL08 amber LED board & panoramic windows
 * - 'minibus'   : White Antalya Dolmuş / Minibüs with turquoise stripe & roof route sign
 * - 'suv'       : Tall modern crossover SUV with roof rails & oversized wheels
 * - 'hatchback' : Compact urban hatchback with sloped rear hatch & lip spoiler
 * - 'van'       : Company Fleet Courier Van (07 KURYE livery)
 * - 'sedan'     : Classic 3-box Turkish sedan
 */
export function buildTrafficCar(
  colorHex: string,
  isTaxi = false,
  isCompanyVan = false,
  vehicleType?: TrafficVehicleType
): THREE.Group {
  const kind: TrafficVehicleType =
    vehicleType ?? (isCompanyVan ? 'van' : isTaxi ? 'taxi' : 'sedan');

  const g = new THREE.Group();
  const resolvedColor =
    kind === 'taxi'
      ? '#FACC15'
      : kind === 'van' || kind === 'minibus' || kind === 'bus'
      ? '#F8FAFC'
      : colorHex;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: resolvedColor,
    roughness: 0.34,
    metalness: 0.16,
    clearcoat: 0.42,
    clearcoatRoughness: 0.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#172234',
    roughness: 0.1,
    metalness: 0.62,
    clearcoat: 0.6,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#181C24', roughness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.2, metalness: 0.88 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.24, metalness: 0.8 });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.65,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#DC2626',
    emissive: '#EF4444',
    emissiveIntensity: 0.55,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#F59E0B',
    emissiveIntensity: 0.35,
  });
  const plateMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  const plateBlueMat = new THREE.MeshBasicMaterial({ color: '#1D4ED8' });

  const carLen =
    kind === 'bus'
      ? 8.2
      : kind === 'minibus'
      ? 5.3
      : kind === 'van'
      ? 4.45
      : kind === 'suv'
      ? 4.35
      : kind === 'hatchback'
      ? 3.65
      : 4.12;
  const carW =
    kind === 'bus' ? 2.34 : kind === 'minibus' ? 1.98 : kind === 'suv' ? 1.92 : kind === 'van' ? 1.88 : 1.78;
  const wheelR =
    kind === 'bus' ? 0.48 : kind === 'suv' || kind === 'minibus' ? 0.38 : kind === 'van' ? 0.35 : 0.32;

  // Lower rocker skirt + front & rear bumpers
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.08, 0.15, carLen - 0.22), trimMat);
  skirt.position.set(0, wheelR * 0.72, 0);
  g.add(skirt);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.04, 0.24, 0.24), trimMat);
  frontBumper.position.set(0, wheelR + 0.09, -carLen * 0.5);
  g.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.04, 0.24, 0.24), trimMat);
  rearBumper.position.set(0, wheelR + 0.09, carLen * 0.5);
  g.add(rearBumper);

  if (kind === 'bus') {
    // ANTALYA BÜYÜKŞEHİR CITY BUS (KL08 Konyaaltı - Lara)
    const lowerTurquoise = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.42 });
    const orangeAccent = new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.45 });

    const busHull = new THREE.Mesh(new THREE.BoxGeometry(carW, 2.35, carLen), bodyMat);
    busHull.position.set(0, wheelR + 1.24, 0);
    g.add(busHull);

    const skirtBand = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.03, 0.58, carLen - 0.1), lowerTurquoise);
    skirtBand.position.set(0, wheelR + 0.42, 0);
    g.add(skirtBand);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.04, 0.16, carLen - 0.06), orangeAccent);
    stripe.position.set(0, wheelR + 0.78, 0);
    g.add(stripe);

    // Panoramic tinted side & front windows
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.03, 0.96, carLen - 0.65), glassMat);
    sideGlass.position.set(0, wheelR + 1.56, 0.12);
    g.add(sideGlass);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.18, 1.38, 0.08), glassMat);
    frontGlass.position.set(0, wheelR + 1.36, -carLen * 0.5 - 0.01);
    g.add(frontGlass);

    // Glowing Amber LED Route Display "KL08 LARA"
    const ledTex = createTrafficSignTexture('KL08 LARA', '#090D16', '#F59E0B');
    const ledMat = new THREE.MeshStandardMaterial({
      map: ledTex,
      emissive: '#F59E0B',
      emissiveMap: ledTex,
      emissiveIntensity: 0.9,
    });
    const ledSign = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 0.09), ledMat);
    ledSign.position.set(0, wheelR + 2.16, -carLen * 0.5 - 0.01);
    g.add(ledSign);

    // Rooftop AC unit
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.26, 2.8), bodyMat);
    acPod.position.set(0, wheelR + 2.52, 0.2);
    g.add(acPod);
  } else if (kind === 'minibus') {
    // WHITE ANTALYA DOLMUŞ / MİNİBÜS
    const dolmusBlue = new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.45 });
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.78, 0.98), bodyMat);
    hood.position.set(0, wheelR + 0.48, -carLen * 0.5 + 0.52);
    g.add(hood);

    const body = new THREE.Mesh(new THREE.BoxGeometry(carW, 1.76, carLen - 0.95), bodyMat);
    body.position.set(0, wheelR + 0.96, 0.46);
    g.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.03, 0.24, carLen - 0.4), dolmusBlue);
    stripe.position.set(0, wheelR + 0.56, 0.16);
    g.add(stripe);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.16, 0.76, 0.1), glassMat);
    ws.position.set(0, wheelR + 1.32, -carLen * 0.5 + 0.94);
    ws.rotation.x = -0.32;
    g.add(ws);

    const sideWins = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.03, 0.68, carLen - 1.5), glassMat);
    sideWins.position.set(0, wheelR + 1.32, 0.52);
    g.add(sideWins);

    const routeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.22, 0.24),
      new THREE.MeshStandardMaterial({ color: '#0284C7', emissive: '#38BDF8', emissiveIntensity: 0.6 })
    );
    routeBoard.position.set(0, wheelR + 1.94, -carLen * 0.5 + 1.25);
    g.add(routeBoard);
  } else if (kind === 'van') {
    // Company Fleet Doblo/Panelvan Courier Vehicle!
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.68, 1.15), bodyMat);
    hood.position.set(0, wheelR + 0.42, -1.62);
    g.add(hood);

    const vanBody = new THREE.Mesh(new THREE.BoxGeometry(carW, 1.48, 3.16), bodyMat);
    vanBody.position.set(0, wheelR + 0.84, 0.52);
    g.add(vanBody);

    const stripeMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.04, 0.22, 2.9), stripeMat);
    stripe.position.set(0, wheelR + 0.56, 0.52);
    g.add(stripe);

    const roofSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.24, 0.34),
      new THREE.MeshStandardMaterial({ color: '#FACC15', emissive: '#F59E0B', emissiveIntensity: 0.55 })
    );
    roofSign.position.set(0, wheelR + 1.7, -0.35);
    g.add(roofSign);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.16, 0.64, 0.1), glassMat);
    ws.position.set(0, wheelR + 1.12, -1.06);
    ws.rotation.x = -0.34;
    g.add(ws);

    const sideWins = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.03, 0.5, 1.05), glassMat);
    sideWins.position.set(0, wheelR + 1.12, -0.42);
    g.add(sideWins);
  } else if (kind === 'suv') {
    // Modern Crossover SUV with roof rails & high stance
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.62, 1.32), bodyMat);
    hood.position.set(0, wheelR + 0.42, -1.44);
    g.add(hood);

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.68, 2.96), bodyMat);
    lowerBody.position.set(0, wheelR + 0.44, 0.64);
    g.add(lowerBody);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.18, 0.64, 2.66), bodyMat);
    cabin.position.set(0, wheelR + 1.06, 0.64);
    g.add(cabin);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.26, 0.58, 0.1), glassMat);
    ws.position.set(0, wheelR + 1.02, -0.72);
    ws.rotation.x = -0.42;
    g.add(ws);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.26, 0.52, 0.1), glassMat);
    rearGlass.position.set(0, wheelR + 1.04, 1.98);
    rearGlass.rotation.x = 0.22;
    g.add(rearGlass);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.14, 0.46, 2.24), glassMat);
    sideWin.position.set(0, wheelR + 1.04, 0.66);
    g.add(sideWin);

    for (const sx of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.15), chromeMat);
      rail.position.set(sx, wheelR + 1.42, 0.66);
      g.add(rail);
    }
  } else if (kind === 'hatchback') {
    // Compact Urban Hatchback
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.52, 1.12), bodyMat);
    hood.position.set(0, wheelR + 0.34, -1.24);
    g.add(hood);

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.58, 2.48), bodyMat);
    lowerBody.position.set(0, wheelR + 0.37, 0.52);
    g.add(lowerBody);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.18, 0.54, 2.02), bodyMat);
    cabin.position.set(0, wheelR + 0.9, 0.58);
    g.add(cabin);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.26, 0.5, 0.09), glassMat);
    ws.position.set(0, wheelR + 0.86, -0.5);
    ws.rotation.x = -0.48;
    g.add(ws);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.26, 0.48, 0.09), glassMat);
    rearGlass.position.set(0, wheelR + 0.88, 1.62);
    rearGlass.rotation.x = 0.36;
    g.add(rearGlass);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.14, 0.38, 1.68), glassMat);
    sideWin.position.set(0, wheelR + 0.89, 0.58);
    g.add(sideWin);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.22, 0.07, 0.18), trimMat);
    lip.position.set(0, wheelR + 1.18, 1.62);
    g.add(lip);
  } else {
    // Contoured 3-box Turkish Sedan OR Detailed 07 Antalya Sarı Taksi
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.52, 1.38), bodyMat);
    hood.position.set(0, wheelR + 0.34, -1.32);
    g.add(hood);

    const midBody = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.58, 1.62), bodyMat);
    midBody.position.set(0, wheelR + 0.37, 0.12);
    g.add(midBody);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.54, 1.06), bodyMat);
    trunk.position.set(0, wheelR + 0.35, 1.46);
    g.add(trunk);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.2, 0.52, 1.84), bodyMat);
    cabin.position.set(0, wheelR + 0.9, 0.14);
    g.add(cabin);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.28, 0.48, 0.09), glassMat);
    ws.position.set(0, wheelR + 0.86, -0.78);
    ws.rotation.x = -0.46;
    g.add(ws);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.28, 0.46, 0.09), glassMat);
    rearGlass.position.set(0, wheelR + 0.86, 1.06);
    rearGlass.rotation.x = 0.44;
    g.add(rearGlass);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.16, 0.38, 1.5), glassMat);
    sideWin.position.set(0, wheelR + 0.89, 0.14);
    g.add(sideWin);

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(carW - 0.13, 0.42, 0.11), trimMat);
    bPillar.position.set(0, wheelR + 0.89, 0.18);
    g.add(bPillar);

    if (kind === 'taxi') {
      // Illuminated "TAKSİ" roof box + crisp checkered door beltline!
      const taxiTex = createTrafficSignTexture('TAKSİ 07', '#FACC15', '#0F172A');
      const taxiSignMat = new THREE.MeshStandardMaterial({
        map: taxiTex,
        emissive: '#FACC15',
        emissiveMap: taxiTex,
        emissiveIntensity: 0.72,
      });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.26), taxiSignMat);
      sign.position.set(0, wheelR + 1.26, 0.04);
      g.add(sign);

      // Checkered black-yellow taxi side blocks
      for (let ci = -5; ci <= 5; ci++) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(carW + 0.035, 0.085, 0.16), trimMat);
        blk.position.set(0, wheelR + 0.47 + (ci % 2 === 0 ? 0.04 : -0.04), ci * 0.22);
        g.add(blk);
      }
    }
  }

  // Front grille, wing mirrors, wheel arches, headlights, tail lights & TR plates
  const grille = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.54, 0.24, 0.07), trimMat);
  grille.position.set(0, wheelR + 0.36, -carLen * 0.5 - 0.01);
  g.add(grille);
  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.48, 0.035, 0.085), chromeMat);
  grilleBar.position.set(0, wheelR + 0.36, -carLen * 0.5 - 0.02);
  g.add(grilleBar);

  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(kind === 'bus' ? 0.2 : 0.16, kind === 'bus' ? 0.28 : 0.1, 0.1),
      trimMat
    );
    mirror.position.set(
      sx * (carW * 0.5 + 0.08),
      wheelR + (kind === 'bus' ? 1.55 : kind === 'minibus' || kind === 'van' ? 1.05 : 0.68),
      kind === 'bus' ? -carLen * 0.5 + 0.1 : -carLen * 0.14
    );
    g.add(mirror);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.07), headMat);
    hl.position.set(sx * (carW * 0.34), wheelR + 0.36, -carLen * 0.5 - 0.01);
    g.add(hl);
    const sig = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.075), amberMat);
    sig.position.set(sx * (carW * 0.44), wheelR + 0.36, -carLen * 0.5 - 0.005);
    g.add(sig);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.07), tailMat);
    tl.position.set(sx * (carW * 0.35), wheelR + 0.4, carLen * 0.5 + 0.01);
    g.add(tl);
  }

  // Front & rear TR license plates
  for (const pz of [-carLen * 0.5 - 0.125, carLen * 0.5 + 0.125]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.02), plateMat);
    plate.position.set(0, wheelR + 0.12, pz);
    g.add(plate);
    const blue = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.025), plateBlueMat);
    blue.position.set(pz < 0 ? 0.24 : -0.24, wheelR + 0.12, pz);
    g.add(blue);
  }

  // 4 Detailed Alloy Wheels + Wheel Arches
  const wGeo = new THREE.CylinderGeometry(wheelR, wheelR, kind === 'bus' ? 0.3 : 0.24, 14);
  wGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, kind === 'bus' ? 0.32 : 0.26, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelR * 0.22, wheelR * 0.22, kind === 'bus' ? 0.34 : 0.28, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const axZ = carLen * 0.31;
  for (const [wx, wz] of [
    [-carW * 0.5 + 0.02, -axZ],
    [carW * 0.5 - 0.02, -axZ],
    [-carW * 0.5 + 0.02, axZ],
    [carW * 0.5 - 0.02, axZ],
  ]) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, wheelR * 2.15), trimMat);
    arch.position.set(wx, wheelR + 0.1, wz);
    g.add(arch);

    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(wx, wheelR, wz);
    g.add(w);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.position.set(wx, wheelR, wz);
    g.add(r);
    const h = new THREE.Mesh(hubGeo, chromeMat);
    h.position.set(wx, wheelR, wz);
    g.add(h);
  }

  return g;
}

/**
 * Animated Composite 3D Antalya Pedestrian with expressive face, accessories, and carry-out market bag.
 * Forward is -Z.
 */
export function buildPedestrian(
  shirtColor: string,
  pantsColor: string,
  skinColor: string,
  hairColor: string,
  appearance: PedestrianAppearance = {}
): PedestrianRig {
  const group = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.7 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  const eyeDarkMat = new THREE.MeshBasicMaterial({ color: '#0F172A' });
  const smileMat = new THREE.MeshBasicMaterial({ color: '#9F4A3C' });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.74, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.17), pantsMat);
  lLeg.position.y = -0.34;
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.24), shoeMat);
  lShoe.position.set(0, -0.68, -0.03);
  leftLeg.add(lLeg, lShoe);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.74, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.17), pantsMat);
  rLeg.position.y = -0.34;
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.24), shoeMat);
  rShoe.position.set(0, -0.68, -0.03);
  rightLeg.add(rLeg, rShoe);
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.24), shirtMat);
  torso.position.y = 1.04;
  group.add(torso);

  if (appearance.hasBackpack) {
    const bpMat = new THREE.MeshStandardMaterial({
      color: appearance.backpackColor ?? '#334155',
      roughness: 0.72,
    });
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.16), bpMat);
    bp.position.set(0, 1.06, 0.19);
    group.add(bp);
  }

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
  head.position.y = 1.52;
  group.add(head);

  // Expressive Face (-Z front)
  for (const ex of [-0.062, 0.062]) {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.012), eyeWhiteMat);
    sclera.position.set(ex, 1.545, -0.143);
    group.add(sclera);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.014), eyeDarkMat);
    pupil.position.set(ex, 1.543, -0.146);
    group.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.014), hairMat);
    brow.position.set(ex, 1.576, -0.144);
    group.add(brow);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.018, 0.012), smileMat);
  mouth.position.set(0, 1.448, -0.144);
  group.add(mouth);

  if (appearance.hasGlasses && !appearance.isChild) {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.2, metalness: 0.6 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.018), frameMat);
    bridge.position.set(0, 1.552, -0.152);
    group.add(bridge);
    for (const gx of [-0.062, 0.062]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.048, 0.018), frameMat);
      lens.position.set(gx, 1.545, -0.153);
      group.add(lens);
    }
  }

  if (appearance.hasBeard && !appearance.isChild) {
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.09, 0.24), hairMat);
    beard.position.set(0, 1.418, -0.028);
    group.add(beard);
  }

  if (appearance.hasHijab) {
    const hijabMat = new THREE.MeshStandardMaterial({
      color: appearance.hijabColor ?? '#F8FAFC',
      roughness: 0.72,
    });
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.31, 0.28), hijabMat);
    wrap.position.set(0, 1.535, 0.03);
    group.add(wrap);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.28), hijabMat);
    drape.position.set(0, 1.35, 0.02);
    group.add(drape);
  } else {
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.31), hairMat);
    hair.position.set(0, 1.66, 0.01);
    group.add(hair);

    if (appearance.hasCap) {
      const capMat = new THREE.MeshStandardMaterial({
        color: appearance.capColor ?? '#2563EB',
        roughness: 0.6,
      });
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.11, 0.32), capMat);
      crown.position.set(0, 1.68, 0);
      group.add(crown);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.15), capMat);
      brim.position.set(0, 1.635, -0.2);
      group.add(brim);
    }
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, 1.26, 0);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.13), shirtMat);
  lArm.position.y = -0.22;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), skinMat);
  lHand.position.y = -0.48;
  leftArm.add(lArm, lHand);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.26, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.48, 0.13), shirtMat);
  rArm.position.y = -0.22;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), skinMat);
  rHand.position.y = -0.48;

  // Carry-out Market Shopping Bag in right hand (toggled visible after shopping!)
  const bagMesh = new THREE.Group();
  const bagColorMat = new THREE.MeshStandardMaterial({
    color: appearance.bagColor ?? '#22C55E',
    roughness: 0.62,
  });
  const bagHandleMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
  const bagBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), bagColorMat);
  bagBox.position.y = -0.15;
  const bagLoop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.03), bagHandleMat);
  bagLoop.position.y = -0.02;
  bagMesh.add(bagBox, bagLoop);
  bagMesh.position.set(0.02, -0.49, 0);
  bagMesh.visible = false;

  rightArm.add(rArm, rHand, bagMesh);
  group.add(rightArm);

  if (appearance.isChild) {
    group.scale.set(0.72, 0.66, 0.72);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, bagMesh };
}
