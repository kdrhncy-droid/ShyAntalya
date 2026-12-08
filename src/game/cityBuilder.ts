import { buildSafetyPlaces, isSafetyDriveway } from './buildings/publicSafety';
import { POLICE_STATION, UNDERGROUND_DEALER } from './interactions/security';
import { buildHospital, HOSPITAL, isHospitalDriveway } from './buildings/hospital';
import { buildOuterDistricts } from './districts/outerDistrictsBuilder';
import { getRoadFacing } from './details/roadFacing';
import * as THREE from 'three';
import {
  ANTALYA_APARTMENTS,
  ANTALYA_MALLS,
  ANTALYA_SHOPS,
  AUTO_SHOWROOM,
  CAREER_JOBS,
  EDS_RADAR_ZONES,
  FUEL_STATIONS,
  HIGHWAY_CORRIDORS,
  HIGHWAY_EXITS,
  REAL_ESTATE_OFFICE,
  ROAD_WIDTH,
  ROAD_X,
  ROAD_Z,
  SANAYI_WORKSHOP,
  VEHICLES,
} from './antalyaData';
import { buildPedestrian, buildTrafficCar, PedestrianRig } from './vehicleBuilder';
import {
  ApartmentListing,
  HighwayExit,
  MallDefinition,
  ShopDefinition,
  TrafficVehicleType,
  Vec2,
  VehicleId,
} from './types';
import { buildPhase2AntalyaLandmarks } from './phase2Builder';
import { buildPhase3OuterDistrictTerminals } from './phase3Builder';
import {
  ANTALYA_AUTO_GALLERIES,
  ANTALYA_RESIDENTIAL_SITES,
  ANTALYA_SANAYI_COMPLEXES,
} from './buildings/buildingsData';
import {
  buildAdditionalAutoGalleries,
  buildAuthenticDoguGarajiComplex,
  buildExpandedFuelStationLot,
  buildMultiShopSanayiComplexes,
} from './buildings/buildingsBuilder';
import {
  buildWalledResidentialSitesAndGardens,
  filterNonOverlappingLamps,
} from './details/cityDetailsBuilder';

export type BoxCollider = BuildingCollider;

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  vehiclesOnly?: boolean;
  lockedId?: string;
}

export interface TrafficLightMaterials {
  nsRed: THREE.MeshStandardMaterial;
  nsYellow: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewYellow: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
}

export interface WorldShopInstance {
  shop: ShopDefinition;
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  cashierArm: THREE.Object3D;
  doorPos: Vec2;
  shelfWorldPos: Vec2;
  cashierWorldPos: Vec2;
  insideBounds: BuildingCollider;
  openProgress: number;
}

export interface WorldRealEstateInstance {
  doorPivot: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  doorPos: Vec2;
  brokerWorldPos: Vec2;
  insideBounds: BuildingCollider;
  openProgress: number;
}

export interface WorldAutoShowroomInstance {
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  doorPos: Vec2;
  dealerWorldPos: Vec2;
  displayVehicles: Array<{
    vehicleId: VehicleId;
    worldPos: Vec2;
  }>;
  insideBounds: BuildingCollider;
  openProgress: number;
}

export interface WorldSanayiWorkshopInstance {
  shutterDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  doorPos: Vec2;
  ekspertizWorldPos: Vec2;
  boyaWorldPos: Vec2;
  yikamaWorldPos: Vec2;
  insideBounds: BuildingCollider;
  openProgress: number;
}

export interface WorldApartmentInstance {
  apt: ApartmentListing;
  lobbyLeftDoor: THREE.Object3D;
  lobbyRightDoor: THREE.Object3D;
  flatDoorPivot: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  lobbyDoorPos: Vec2;
  flatDoorWorldPos: Vec2;
  bedWorldPos: Vec2;
  neighborWorldPos: Vec2;
  insideBounds: BuildingCollider;
  lobbyOpenProgress: number;
  flatOpenProgress: number;
  residentNpcs: Array<{
    rig: PedestrianRig;
    kind: 'child' | 'neighbor_greet';
    minX: number;
    maxX: number;
    localX: number;
    localZ: number;
    dir: 1 | -1;
    phase: number;
  }>;
}

export interface WorldMallInstance {
  mall: MallDefinition;
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
  doorPos: Vec2;
  insideBounds: BuildingCollider;
  openProgress: number;
}

export interface AntalyaWorldAssets {
  worldGroup: THREE.Group;
  colliders: BuildingCollider[];
  routeTexture: THREE.CanvasTexture;
  seaMesh: THREE.Mesh;
  nightFacadeMats: THREE.MeshStandardMaterial[];
  lampBulbMat: THREE.MeshStandardMaterial;
  lampPoolMat: THREE.MeshBasicMaterial;
  trafficLightMats: TrafficLightMaterials;
  shopInstances: WorldShopInstance[];
  realEstateInstance: WorldRealEstateInstance;
  autoShowroomInstance: WorldAutoShowroomInstance;
  sanayiWorkshopInstance: WorldSanayiWorkshopInstance;
  apartmentInstances: WorldApartmentInstance[];
  mallInstances: WorldMallInstance[];
  disposables: Array<{ dispose: () => void }>;
}

function localToWorldVec2(
  originX: number,
  originZ: number,
  rotY: number,
  lx: number,
  lz: number
): Vec2 {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: originX + lx * c + lz * s,
    z: originZ - lx * s + lz * c,
  };
}

function pushLocalCollider(
  colliders: BuildingCollider[],
  originX: number,
  originZ: number,
  rotY: number,
  lx1: number,
  lx2: number,
  lz1: number,
  lz2: number,
  opts?: { vehiclesOnly?: boolean; lockedId?: string }
): BuildingCollider {
  const p1 = localToWorldVec2(originX, originZ, rotY, lx1, lz1);
  const p2 = localToWorldVec2(originX, originZ, rotY, lx2, lz2);
  const col: BuildingCollider = {
    minX: Math.min(p1.x, p2.x),
    maxX: Math.max(p1.x, p2.x),
    minZ: Math.min(p1.z, p2.z),
    maxZ: Math.max(p1.z, p2.z),
    vehiclesOnly: opts?.vehiclesOnly,
    lockedId: opts?.lockedId,
  };
  colliders.push(col);
  return col;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#333842';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle curb gutter strip along road shoulders
  ctx.fillStyle = '#474E5B';
  ctx.fillRect(0, 0, 10, 256);
  ctx.fillRect(246, 0, 10, 256);

  // Subtle darkened tire wear bands along left & right driving lanes
  ctx.fillStyle = 'rgba(18, 22, 28, 0.24)';
  ctx.fillRect(46, 0, 42, 256);
  ctx.fillRect(168, 0, 42, 256);

  // Realistic asphalt aggregate micro-grain
  for (let i = 0; i < 2600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const v = 42 + ((i * 29) % 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp solid white road edge lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.84)';
  ctx.fillRect(11, 0, 4, 256);
  ctx.fillRect(241, 0, 4, 256);

  // Turkish boulevard dashed center line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  for (let y = 12; y < 256; y += 64) {
    ctx.fillRect(125, y, 6, 36);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSidewalkTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#CEC5B5';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle natural Antalya travertine stone variation
  for (let i = 0; i < 900; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(110,98,80,0.09)';
    ctx.fillRect(x, y, 6, 6);
  }

  ctx.strokeStyle = 'rgba(95, 88, 76, 0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFacadeTexture(
  baseHex: string,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stucco plaster texture
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(30,41,59,0.05)';
    ctx.fillRect((i * 89) % 256, (i * 47) % 256, 4, 3);
  }

  const cols = 4;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const y = 12 + r * 61;
    // Horizontal floor slab band & subtle drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(0, y + 48, 256, 4);
    ctx.fillStyle = accentHex;
    ctx.fillRect(6, y + 36, 244, 10);

    for (let col = 0; col < cols; col++) {
      const x = 16 + col * 60;
      if (r === rows - 1) {
        // Ground-floor Turkish commercial vitrin / shop window
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(x - 4, y + 2, 46, 44);
        ctx.fillStyle = '#385978';
        ctx.fillRect(x - 1, y + 5, 40, 38);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
        ctx.fillRect(x + 2, y + 7, 13, 34);
      } else {
        // Apartment window with balcony rail & Antalya AC outdoor unit (Klima)
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(x, y, 36, 35);
        ctx.fillStyle = '#2A435C';
        ctx.fillRect(x + 3, y + 3, 30, 29);
        // Window reflection + center mullion
        ctx.fillStyle = '#6285A6';
        ctx.fillRect(x + 5, y + 5, 11, 25);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(x + 17, y + 3, 2, 29);

        // Balcony railing bars on alternate columns
        if ((r + col) % 2 === 0) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
          ctx.fillRect(x - 4, y + 26, 44, 2);
          for (let b = 0; b <= 40; b += 8) {
            ctx.fillRect(x - 3 + b, y + 26, 2, 11);
          }
        } else {
          // Miniature white outdoor AC compressor unit
          ctx.fillStyle = '#F1F5F9';
          ctx.fillRect(x + 38, y + 18, 12, 10);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x + 40, y + 20, 6, 6);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createWindowEmissiveTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 4; r++) {
    const y = 16 + r * 60;
    for (let col = 0; col < 4; col++) {
      if ((r * 5 + col * 3) % 5 === 0) continue;
      const x = 18 + col * 60;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#FFE08A' : '#FFCA6B';
      ctx.fillRect(x + 4, y + 4, 28, 26);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createRadialGlowTexture(innerHex: string, midHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.42, midHex);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShopSignTexture(
  text: string,
  bg: string,
  fg: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = fg;
  let fontSize = 46;
  ctx.font = `bold ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  while (fontSize > 24 && ctx.measureText(text).width > 452) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66, 452);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createChevronRouteTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  ctx.fillStyle = 'rgba(37, 99, 235, 0.85)';
  ctx.fillRect(14, 0, 100, 256);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(14, 0, 6, 256);
  ctx.fillRect(108, 0, 6, 256);

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 36; y < 256; y += 84) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(64, y + 30);
    ctx.lineTo(94, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildYivliMinare(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#D6C7B2', roughness: 0.85 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#B4533C', roughness: 0.78 });
  const tileMat = new THREE.MeshStandardMaterial({
    color: '#0891B2',
    roughness: 0.25,
    metalness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.45,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    roughness: 0.2,
    metalness: 0.85,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(7.6, 8.2, 7.6), stoneMat);
  base.position.y = 4.1;
  base.castShadow = true;
  g.add(base);

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 3.8, 8), brickMat);
  mid.position.y = 10.1;
  g.add(mid);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 22, 12), brickMat);
  core.position.y = 22.8;
  g.add(core);

  const fluteGeo = new THREE.CylinderGeometry(0.48, 0.56, 21.5, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, brickMat);
    flute.position.set(Math.cos(a) * 1.9, 22.7, Math.sin(a) * 1.9);
    g.add(flute);
  }

  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 1.2, 16), tileMat);
  band1.position.y = 13.5;
  g.add(band1);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 1.0, 16), tileMat);
  band2.position.y = 32;
  g.add(band2);

  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 2.2, 1.9, 16), stoneMat);
  balcony.position.y = 33.8;
  g.add(balcony);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 5.6, 12), brickMat);
  upper.position.y = 37.2;
  g.add(upper);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 6.2, 12), roofMat);
  cone.position.y = 43.1;
  g.add(cone);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.4, 8), goldMat);
  finial.position.y = 47.2;
  g.add(finial);

  return g;
}

/**
 * Authentic Roman Hadrian's Gate (Üç Kapılar) in Kaleiçi, Antalya:
 * 3 semicircular vaulted marble archways built with curved stone voussoirs,
 * 4 pairs of freestanding fluted Corinthian columns on carved pedestals (front & back),
 * ornate multi-tiered entablature & projecting cornice, cobblestone passage, and flanking stone towers!
 */
function buildHadrianGate(): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#EFE6D5', roughness: 0.68 });
  const warmMarbleMat = new THREE.MeshStandardMaterial({ color: '#DFD0B5', roughness: 0.74 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#C2B092', roughness: 0.88 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#9E8C72', roughness: 0.92 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#C4A87C', roughness: 0.62 });
  const cobbleMat = new THREE.MeshStandardMaterial({ color: '#8C8275', roughness: 0.94 });

  // Historic cobblestone passage plaza beneath the 3 arches
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(32, 0.24, 14), cobbleMat);
  plaza.position.set(0, 0.12, 0);
  g.add(plaza);

  // 4 Massive Marble Piers defining the 3 equal vaulted arch openings (arch centers at x = -5.6, 0, +5.6)
  const pierXs = [-8.4, -2.8, 2.8, 8.4];
  for (const px of pierXs) {
    // Pier plinth base + lower body up to arch springing height (y = 5.4m)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 4.2), warmMarbleMat);
    plinth.position.set(px, 0.65, 0);
    g.add(plinth);

    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.75, 4.6, 3.6), marbleMat);
    pier.position.set(px, 3.4, 0);
    pier.castShadow = true;
    g.add(pier);

    // Impost molding cap where arches spring from
    const impost = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 3.9), trimMat);
    impost.position.set(px, 5.75, 0);
    g.add(impost);

    // Freestanding Corinthian columns on tall carved pedestals on BOTH front (+Z) and back (-Z)!
    for (const sz of [-1, 1]) {
      const colZ = sz * 2.55;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.85, 1.18), warmMarbleMat);
      ped.position.set(px, 1.05, colZ);
      g.add(ped);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 12), marbleMat);
      shaft.position.set(px, 5.05, colZ);
      shaft.castShadow = true;
      g.add(shaft);

      // Ornate Corinthian capital + projecting entablature block above each column
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.34, 0.72, 8), trimMat);
      cap.position.set(px, 8.45, colZ);
      g.add(cap);

      const projBlock = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.65, 1.45), marbleMat);
      projBlock.position.set(px, 9.6, colZ);
      g.add(projBlock);
    }
  }

  // 3 Semicircular Roman Stone Archways (Üç Kapılar!) constructed from radial voussoir segments + spandrels
  const archCenters = [-5.6, 0, 5.6];
  const archR = 1.92;
  const springY = 5.85;
  const segCount = 11;
  for (const cx of archCenters) {
    for (let i = 0; i < segCount; i++) {
      const a = ((i + 0.5) / segCount) * Math.PI;
      const vx = cx + Math.cos(a) * archR;
      const vy = springY + Math.sin(a) * archR;
      const voussoir = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 3.62), warmMarbleMat);
      voussoir.position.set(vx, vy, 0);
      voussoir.rotation.z = a - Math.PI / 2;
      g.add(voussoir);
    }
    // Spandrel wall fill above the upper arch curve up to the main entablature
    for (const side of [-1, 1]) {
      const spandrel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.35, 3.5), marbleMat);
      spandrel.position.set(cx + side * 1.98, 7.65, 0);
      g.add(spandrel);
    }
  }

  // Continuous Upper Roman Entablature, Carved Frieze & Stepped Projecting Cornice
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(19.6, 1.1, 4.1), marbleMat);
  architrave.position.set(0, 8.65, 0);
  g.add(architrave);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(19.9, 0.95, 4.35), trimMat);
  frieze.position.set(0, 9.65, 0);
  g.add(frieze);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.65, 5.1), marbleMat);
  cornice.position.set(0, 10.45, 0);
  g.add(cornice);

  const attic = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.95, 3.7), warmMarbleMat);
  attic.position.set(0, 11.2, 0);
  g.add(attic);

  // Flanking Historic Stone Towers (Left Roman Ashlar Tower + Right Seljuk-Restored Crenellated Tower)
  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 12.6, 6.8), stoneMat);
  leftTower.position.set(-13.2, 6.3, 0);
  leftTower.castShadow = true;
  g.add(leftTower);
  const leftBand = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.6, 7.2), darkStoneMat);
  leftBand.position.set(-13.2, 12.6, 0);
  g.add(leftBand);

  const rightTower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 14.4, 6.8), stoneMat);
  rightTower.position.set(13.2, 7.2, 0);
  rightTower.castShadow = true;
  g.add(rightTower);
  const rightUpper = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.2, 6.6), darkStoneMat);
  rightUpper.position.set(13.2, 13.4, 0);
  g.add(rightUpper);
  for (const bx of [-2.4, 0, 2.4]) {
    for (const bz of [-2.8, 2.8]) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.8), stoneMat);
      merlon.position.set(13.2 + bx, 14.9, bz);
      g.add(merlon);
    }
  }

  return g;
}

/**
 * Massive Flagship MarkAntalya AVM (Muratpaşa / 100. Yıl - Kazım Özalp):
 * Huge multi-story stepped bronze-and-turquoise glass shopping mall spanning a full Antalya city block,
 * walkable glazed entrance vestibule with animated sliding doors, Antray tram rail & tram on east boulevard,
 * grand travertine plaza, and huge illuminated MARKANTALYA rooftop signs!
 */
function buildMarkAntalyaMall(
  mall: MallDefinition,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): {
  group: THREE.Group;
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const plazaMat = new THREE.MeshStandardMaterial({ color: '#DCD4C6', roughness: 0.84 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: '#1E242E',
    roughness: 0.42,
    metalness: 0.48,
  });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: '#EAE2D5', roughness: 0.62 });
  const glassCurtainMat = new THREE.MeshPhysicalMaterial({
    color: '#0EA5E9',
    emissive: '#0369A1',
    emissiveIntensity: 0.22,
    roughness: 0.12,
    metalness: 0.55,
    clearcoat: 0.75,
  });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#BAE6FD',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.18,
    roughness: 0.1,
    transparent: true,
    opacity: 0.56,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#D97706',
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.6,
  });
  const atriumLightMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  interiorLights.push(atriumLightMat);

  // Grand tiled MarkAntalya pedestrian plaza spanning almost the entire city block
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(92, 0.28, 82), plazaMat);
  plaza.position.set(0, 0.14, 0);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Massive Main 4-Story Mall Body (recessed slightly at front entrance for walkable glazed vestibule)
  const mainMass = new THREE.Mesh(new THREE.BoxGeometry(76, 19, 54), warmStoneMat);
  mainMass.position.set(0, 9.78, -4);
  mainMass.castShadow = true;
  mainMass.receiveShadow = true;
  g.add(mainMass);

  // Upper facade overhangs above the ground-floor walkable entrance (y = 4.6..20.5)
  const frontOverhang = new THREE.Mesh(new THREE.BoxGeometry(76, 15.2, 6), warmStoneMat);
  frontOverhang.position.set(0, 12.2, 26);
  g.add(frontOverhang);

  for (const sx of [-24, 24]) {
    const flank = new THREE.Mesh(new THREE.BoxGeometry(28, 4.8, 6), warmStoneMat);
    flank.position.set(sx, 2.5, 26);
    g.add(flank);
  }

  // Iconic MarkAntalya Stepped Horizontal Glass & Dark Bronze Cantilevered Facade Bands!
  for (let fl = 0; fl < 4; fl++) {
    const fy = 3.2 + fl * 4.4;
    const expand = fl === 3 ? 2.4 : fl === 2 ? 1.4 : 0.6;
    if (fl > 0) {
      const glassBand = new THREE.Mesh(
        new THREE.BoxGeometry(76.8 + expand, 2.55, 58.8 + expand),
        glassCurtainMat
      );
      glassBand.position.set(0, fy, -2);
      g.add(glassBand);
    }

    const bronzeSlab = new THREE.Mesh(
      new THREE.BoxGeometry(77.8 + expand, 1.05, 59.8 + expand),
      darkBronzeMat
    );
    bronzeSlab.position.set(0, fy + 1.85, -2);
    g.add(bronzeSlab);
  }

  // Sculpted Rooftop Glass Atrium Dome & Architectural Crown
  const crown = new THREE.Mesh(new THREE.BoxGeometry(58, 3.8, 38), darkBronzeMat);
  crown.position.set(0, 21.1, -2);
  g.add(crown);
  const skylight = new THREE.Mesh(new THREE.BoxGeometry(46, 1.4, 28), glassCurtainMat);
  skylight.position.set(0, 23.4, -2);
  g.add(skylight);

  // Glowing Amber Vertical Architectural Rib Columns along the front facade
  for (const rx of [-32, -16, 16, 32]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.1, 19.8, 1.2), goldAccentMat);
    rib.position.set(rx, 10.2, 29.2);
    g.add(rib);
  }

  // Grand Walkable South Entrance Atrium Portal + Animated Sliding Glass Doors (z = +29)
  const portalCanopy = new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 7.5), darkBronzeMat);
  portalCanopy.position.set(0, 5.4, 31.2);
  g.add(portalCanopy);

  const atriumFloor = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.3 })
  );
  atriumFloor.position.set(0, 0.25, 25);
  detailGroup.add(atriumFloor);

  const atriumWall = new THREE.Mesh(new THREE.BoxGeometry(20, 4.6, 0.4), warmStoneMat);
  atriumWall.position.set(0, 2.5, 22.8);
  detailGroup.add(atriumWall);

  const atriumLed = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 3.8), atriumLightMat);
  atriumLed.position.set(0, 4.5, 25.5);
  detailGroup.add(atriumLed);

  const directoryTex = createShopSignTexture(
    `${mall.shortTitle} · KÜLTÜR & ALIŞVERİŞ`,
    '#0F172A',
    mall.accentColor,
    maxAniso
  );
  disposables.push(directoryTex);
  const directoryMat = new THREE.MeshStandardMaterial({
    map: directoryTex,
    emissive: '#FFFFFF',
    emissiveMap: directoryTex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 0.35), directoryMat);
  kiosk.position.set(0, 1.8, 23.15);
  detailGroup.add(kiosk);

  const ringGeo = new THREE.RingGeometry(1.1, 1.5, 24);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(ringGeo);
  const kioskRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  kioskRing.position.set(0, 0.34, 25.5);
  detailGroup.add(kioskRing);

  for (const fx of [-6.4, 6.4]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 0.18), doorGlassMat);
    sideGlass.position.set(fx, 2.3, 28.8);
    g.add(sideGlass);
  }
  const leftDoor = new THREE.Group();
  leftDoor.position.set(-1.35, 0.28, 28.8);
  const ldPane = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.8, 0.14), doorGlassMat);
  ldPane.position.set(0, 1.9, 0);
  const ldFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 0.2), darkBronzeMat);
  ldFrame.position.set(0, 3.85, 0);
  leftDoor.add(ldPane, ldFrame);
  g.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(1.35, 0.28, 28.8);
  const rdPane = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.8, 0.14), doorGlassMat);
  rdPane.position.set(0, 1.9, 0);
  const rdFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.18, 0.2), darkBronzeMat);
  rdFrame.position.set(0, 3.85, 0);
  rightDoor.add(rdPane, rdFrame);
  g.add(rightDoor);

  // Secondary Grand Entrance facing Cumhuriyet Cd. (+X east side)
  const eastCanopy = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.9, 22), darkBronzeMat);
  eastCanopy.position.set(41.5, 6.2, -2);
  g.add(eastCanopy);

  // Iconic Antalya AntRay Tram Tracks & Parked Nostaljik/Modern Tram on East Plaza Edge!
  const railMat = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.75, roughness: 0.35 });
  for (const rx of [42.6, 44.2]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 76), railMat);
    rail.position.set(rx, 0.3, 0);
    g.add(rail);
  }
  const tramBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.1, 16.5),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.38 })
  );
  tramBody.position.set(43.4, 1.95, 10);
  detailGroup.add(tramBody);
  const tramBand = new THREE.Mesh(
    new THREE.BoxGeometry(2.66, 0.95, 15.8),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35 })
  );
  tramBand.position.set(43.4, 2.35, 10);
  detailGroup.add(tramBand);

  // Towering Glowing "MARKANTALYA AVM" Rooftop Signage on 3 Major Street Facades!
  const mallSignTex = createShopSignTexture('MARKANTALYA AVM', '#111827', '#FACC15', maxAniso);
  disposables.push(mallSignTex);
  const mallSignMat = new THREE.MeshStandardMaterial({
    map: mallSignTex,
    emissive: '#FACC15',
    emissiveMap: mallSignTex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const signSouth = new THREE.Mesh(new THREE.BoxGeometry(28, 4.4, 0.55), mallSignMat);
  signSouth.position.set(0, 22.8, 28.8);
  g.add(signSouth);

  const signNorth = new THREE.Mesh(new THREE.BoxGeometry(28, 4.4, 0.55), mallSignMat);
  signNorth.position.set(0, 22.8, -32.8);
  signNorth.rotation.y = Math.PI;
  g.add(signNorth);

  const signEast = new THREE.Mesh(new THREE.BoxGeometry(26, 4.4, 0.55), mallSignMat);
  signEast.position.set(39.8, 22.8, -2);
  signEast.rotation.y = Math.PI / 2;
  g.add(signEast);

  const planterMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
  const bushMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.82 });
  for (const px of [-20, 20]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 2.8), planterMat);
    planter.position.set(px, 0.72, 34.5);
    g.add(planter);
    const bush = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.85, 2.0), bushMat);
    bush.position.set(px, 1.38, 34.5);
    g.add(bush);
  }

  g.add(detailGroup);
  return { group: g, leftDoor, rightDoor, detailGroup, interiorLights };
}

/**
 * Colorful Children's Neighborhood Playground Set (Kaydırak + Salıncak + Tahterevalli)
 * placed inside Antalya's landscaped Park Squares!
 */
function buildPlaygroundSet(): THREE.Group {
  const g = new THREE.Group();
  const matRed = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.48 });
  const matYellow = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
  const matBlue = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.48 });
  const matGreen = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.52 });
  const matSteel = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.35, metalness: 0.65 });
  const safetyPadMat = new THREE.MeshStandardMaterial({ color: '#C2410C', roughness: 0.92 });

  // Soft rubber safety surface pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(15, 0.12, 11), safetyPadMat);
  pad.position.set(0, 0.06, 0);
  g.add(pad);

  // 1. Slide (Kaydırak) with climbing tower, roof & yellow sloped chute
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 1.9), matBlue);
  tower.position.set(-4.2, 1.35, -1.6);
  g.add(tower);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.2, 4), matRed);
  roof.position.set(-4.2, 3.25, -1.6);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 3.6), matYellow);
  chute.position.set(-4.2, 1.32, 0.85);
  chute.rotation.x = 0.58;
  g.add(chute);

  // 2. Swing Set (Salıncak) A-frame + 2 hanging seats
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.8, 8), matRed);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(2.4, 3.0, -1.5);
  g.add(topBar);
  for (const sx of [0.1, 4.7]) {
    for (const sz of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.3, 6), matYellow);
      leg.position.set(sx, 1.55, -1.5 + sz);
      leg.rotation.x = sz > 0 ? -0.34 : 0.34;
      g.add(leg);
    }
  }
  for (const seatX of [1.5, 3.3]) {
    for (const cOff of [-0.28, 0.28]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 4), matSteel);
      chain.position.set(seatX + cOff, 1.9, -1.5);
      g.add(chain);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.34), matBlue);
    seat.position.set(seatX, 0.8, -1.5);
    g.add(seat);
  }

  // 3. Seesaw (Tahterevalli)
  const pivot = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.55), matSteel);
  pivot.position.set(2.2, 0.42, 2.6);
  g.add(pivot);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.44), matGreen);
  plank.position.set(2.2, 0.82, 2.6);
  plank.rotation.z = 0.14;
  g.add(plank);

  return g;
}

function buildSaatKulesi(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#C7BA9E', roughness: 0.86 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.3 });
  const dialMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.25 });
  const handMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4 });

  const bastion = new THREE.Mesh(new THREE.BoxGeometry(7.8, 5.8, 7.8), stoneMat);
  bastion.position.y = 2.9;
  g.add(bastion);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 12.0, 5.2), stoneMat);
  shaft.position.y = 11.4;
  g.add(shaft);

  const dialGeo = new THREE.CylinderGeometry(1.25, 1.25, 0.16, 16);
  const dirs = [
    [0, 14.0, 2.65, Math.PI / 2, 0],
    [0, 14.0, -2.65, Math.PI / 2, 0],
    [2.65, 14.0, 0, 0, Math.PI / 2],
    [-2.65, 14.0, 0, 0, Math.PI / 2],
  ];
  for (const [x, y, z, rx, rz] of dirs) {
    const dial = new THREE.Mesh(dialGeo, dialMat);
    dial.position.set(x, y, z);
    dial.rotation.set(rx, 0, rz);
    g.add(dial);
  }

  const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.0, 4), roofMat);
  cap.position.y = 19.4;
  cap.rotation.y = Math.PI / 4;
  g.add(cap);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6), handMat);
  spire.position.y = 22.1;
  g.add(spire);

  return g;
}

/**
 * Off-Road 07 Akaryakıt Station built on its own paved corner forecourt lot (zero overlap with roads!)
 */
function buildFuelStationLot(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const forecourtMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.86 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.82 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.32, metalness: 0.22 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const pumpMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.4 });
  const kioskMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0EA5E9',
    emissive: '#38BDF8',
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });

  // Wide drive-in paved forecourt apron connecting smoothly inside the corner parcel
  const apron = new THREE.Mesh(new THREE.BoxGeometry(30, 0.16, 26), forecourtMat);
  apron.position.set(0, 0.08, 0);
  apron.receiveShadow = true;
  g.add(apron);

  // Raised concrete pump island pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 9.6), padMat);
  pad.position.set(0, 0.18, 0);
  g.add(pad);

  // Tall yellow canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.15, 10.2), canopyMat);
  canopy.position.set(0, 5.2, 0);
  canopy.castShadow = true;
  g.add(canopy);

  for (const [px, pz] of [
    [-5.6, -3.2],
    [5.6, -3.2],
    [-5.6, 3.2],
    [5.6, 3.2],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.9, 8), pillarMat);
    p.position.set(px, 2.55, pz);
    g.add(p);
  }

  // Two fuel dispenser islands with clear drive-through lanes between them
  for (const px of [-2.4, 2.4]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.9, 0.72), pumpMat);
    pump.position.set(px, 1.15, 0);
    g.add(pump);
  }

  // Back convenience market kiosk (well behind pump lanes)
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(12, 3.8, 5.2), kioskMat);
  kiosk.position.set(0, 2.0, -9.2);
  g.add(kiosk);
  const kioskWin = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.8, 0.18), glassMat);
  kioskWin.position.set(0, 2.0, -6.55);
  g.add(kioskWin);

  // Glowing 07 AKARYAKIT signs on front & back of canopy
  const signTex = createShopSignTexture('07 AKARYAKIT', '#111827', '#FACC15', maxAniso);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FACC15',
    emissiveMap: signTex,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const signFront = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.95, 0.18), signMat);
  signFront.position.set(0, 5.2, 5.16);
  g.add(signFront);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.95, 0.18), signMat);
  signBack.position.set(0, 5.2, -5.16);
  g.add(signBack);

  // Tall roadside price totem pole
  const totem = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.8, 0.45), pumpMat);
  totem.position.set(11.5, 3.5, 9.2);
  g.add(totem);
  const totemTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.5), canopyMat);
  totemTop.position.set(11.5, 6.4, 9.2);
  g.add(totemTop);

  return g;
}

function buildAkvaryumLandmark(): THREE.Group {
  const g = new THREE.Group();
  const waveMat = new THREE.MeshStandardMaterial({
    color: '#0EA5E9',
    roughness: 0.22,
    metalness: 0.25,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.45 });
  const hall = new THREE.Mesh(new THREE.BoxGeometry(36, 9.5, 18), whiteMat);
  hall.position.y = 4.75;
  g.add(hall);

  const roofWave = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.2, 38, 16, 1, false, 0, Math.PI),
    waveMat
  );
  roofWave.rotation.z = Math.PI / 2;
  roofWave.position.y = 9.4;
  g.add(roofWave);

  return g;
}

/**
 * Authentic Lara TerraCity AVM (Fener/Tekelioğlu Cd.):
 * Warm limestone travertine base, vertical cedar louver ribs, angled glazed central atrium,
 * rooftop garden dining terrace, and walkable animated sliding glass entrance!
 */
function buildTerraCityMall(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): {
  group: THREE.Group;
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#EAE0D0', roughness: 0.68 });
  const cedarMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.72 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.45,
  });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#BAE6FD',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.18,
    roughness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 1.0,
  });
  interiorLights.push(ledMat);

  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(74, 0.24, 58),
    new THREE.MeshStandardMaterial({ color: '#D6CFC2', roughness: 0.85 })
  );
  plaza.position.set(0, 0.12, 0);
  g.add(plaza);

  const base = new THREE.Mesh(new THREE.BoxGeometry(58, 16.5, 36), stoneMat);
  base.position.set(0, 8.4, -3);
  base.castShadow = true;
  g.add(base);

  const upperOverhang = new THREE.Mesh(new THREE.BoxGeometry(58, 12.2, 6), stoneMat);
  upperOverhang.position.set(0, 10.6, 18);
  g.add(upperOverhang);
  for (const sx of [-18.5, 18.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(21, 4.6, 6), stoneMat);
    pier.position.set(sx, 2.5, 18);
    g.add(pier);
  }

  // Timber Louver Fins across the upper front & sides
  for (let lx = -25; lx <= 25; lx += 3.2) {
    if (Math.abs(lx) < 8) continue;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11.2, 1.0), cedarMat);
    fin.position.set(lx, 10.4, 21.1);
    g.add(fin);
  }

  const atrium = new THREE.Mesh(new THREE.BoxGeometry(24, 18.5, 38), glassMat);
  atrium.position.set(0, 9.5, -1);
  g.add(atrium);

  const pergola = new THREE.Mesh(new THREE.BoxGeometry(44, 0.5, 18), bronzeMat);
  pergola.position.set(0, 17.6, -3);
  g.add(pergola);

  // Walkable Vestibule & Animated Sliding Doors (z = +20.8)
  const vestibuleWall = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 0.4), stoneMat);
  vestibuleWall.position.set(0, 2.4, 15.2);
  detailGroup.add(vestibuleWall);
  const vLed = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 3.2), ledMat);
  vLed.position.set(0, 4.4, 18);
  detailGroup.add(vLed);
  const tcRingGeo = new THREE.RingGeometry(1.0, 1.4, 22);
  tcRingGeo.rotateX(-Math.PI / 2);
  disposables.push(tcRingGeo);
  const tcRing = new THREE.Mesh(
    tcRingGeo,
    new THREE.MeshBasicMaterial({ color: '#34D399', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  tcRing.position.set(0, 0.3, 18.0);
  detailGroup.add(tcRing);

  const leftDoor = new THREE.Group();
  leftDoor.position.set(-1.3, 0.24, 20.8);
  leftDoor.add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.6, 0.14), doorGlassMat));
  leftDoor.children[0].position.y = 1.8;
  g.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(1.3, 0.24, 20.8);
  rightDoor.add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.6, 0.14), doorGlassMat));
  rightDoor.children[0].position.y = 1.8;
  g.add(rightDoor);

  const signTex = createShopSignTexture('TERRACITY AVM', '#0F172A', '#34D399', maxAniso);
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#34D399',
    emissiveMap: signTex,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(18, 3.1, 0.35), signMat);
  sign.position.set(0, 16.4, 21.4);
  g.add(sign);

  g.add(detailGroup);
  return { group: g, leftDoor, rightDoor, detailGroup, interiorLights };
}

/**
 * Authentic Konyaaltı 5M Migros AVM (Arapsuyu / Atatürk Blv.):
 * Wide white horizontal mall complex with sweeping signature orange cantilevered space-frame roof canopy,
 * curved glass atrium, outdoor Konyaaltı palm plaza, and animated sliding glass entrance!
 */
function build5MMigrosMall(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): {
  group: THREE.Group;
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  detailGroup: THREE.Group;
  interiorLights: THREE.MeshStandardMaterial[];
} {
  const g = new THREE.Group();
  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const plazaMat = new THREE.MeshStandardMaterial({ color: '#E2DDD3', roughness: 0.85 });
  const whiteFacade = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 });
  const orangeCanopyMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#EA580C',
    emissiveIntensity: 0.18,
    roughness: 0.38,
  });
  const darkTrim = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.2,
    roughness: 0.12,
  });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#BAE6FD',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FDE68A',
    emissiveIntensity: 1.0,
  });
  interiorLights.push(ledMat);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(84, 0.24, 70), plazaMat);
  plaza.position.set(0, 0.12, 0);
  g.add(plaza);

  const body = new THREE.Mesh(new THREE.BoxGeometry(66, 13.5, 42), whiteFacade);
  body.position.set(0, 6.95, -4);
  body.castShadow = true;
  g.add(body);

  const upperFront = new THREE.Mesh(new THREE.BoxGeometry(66, 8.8, 6), whiteFacade);
  upperFront.position.set(0, 9.2, 20);
  g.add(upperFront);
  for (const sx of [-21, 21]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(24, 4.6, 6), whiteFacade);
    pier.position.set(sx, 2.5, 20);
    g.add(pier);
  }

  // Sweeping Signature 5M Migros Orange Cantilever Canopy & Skylight Drum
  const wingCanopy = new THREE.Mesh(new THREE.BoxGeometry(72, 1.35, 16), orangeCanopyMat);
  wingCanopy.position.set(0, 14.3, 12);
  g.add(wingCanopy);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(12, 13, 3.8, 16), glassMat);
  drum.position.set(0, 15.2, -4);
  g.add(drum);

  for (const px of [-9, 9]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 13.6, 10), darkTrim);
    col.position.set(px, 6.8, 22.8);
    g.add(col);
  }

  const vestibuleWall = new THREE.Mesh(new THREE.BoxGeometry(18, 4.5, 0.4), whiteFacade);
  vestibuleWall.position.set(0, 2.4, 17);
  detailGroup.add(vestibuleWall);
  const vLed = new THREE.Mesh(new THREE.BoxGeometry(13, 0.12, 3.5), ledMat);
  vLed.position.set(0, 4.4, 19.6);
  detailGroup.add(vLed);
  const migRingGeo = new THREE.RingGeometry(1.0, 1.4, 22);
  migRingGeo.rotateX(-Math.PI / 2);
  disposables.push(migRingGeo);
  const migRing = new THREE.Mesh(
    migRingGeo,
    new THREE.MeshBasicMaterial({ color: '#F97316', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  migRing.position.set(0, 0.3, 19.8);
  detailGroup.add(migRing);

  const leftDoor = new THREE.Group();
  leftDoor.position.set(-1.3, 0.24, 22.8);
  leftDoor.add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.6, 0.14), doorGlassMat));
  leftDoor.children[0].position.y = 1.8;
  g.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(1.3, 0.24, 22.8);
  rightDoor.add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.6, 0.14), doorGlassMat));
  rightDoor.children[0].position.y = 1.8;
  g.add(rightDoor);

  const signTex = createShopSignTexture('5M MİGROS AVM', '#F97316', '#FFFFFF', maxAniso);
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FDBA74',
    emissiveMap: signTex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(22, 3.4, 0.4), signMat);
  sign.position.set(0, 15.8, 20.4);
  g.add(sign);

  g.add(detailGroup);
  return { group: g, leftDoor, rightDoor, detailGroup, interiorLights };
}

/**
 * Authentic Turkish Karayolları Overhead Highway Exit Portal (D650 / D400)
 * preparing city edges for future intercity expansion.
 */
function buildHighwayExitGantry(
  exit: HighwayExit,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.72, roughness: 0.35 });
  const greenTex = createShopSignTexture(
    `${exit.routeCode}  ·  ${exit.destinations}`,
    '#065F46',
    '#F8FAFC',
    maxAniso
  );
  disposables.push(greenTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: greenTex,
    emissive: '#10B981',
    emissiveMap: greenTex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  for (const sx of [-9.4, 9.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 8.2, 8), steelMat);
    col.position.set(sx, 4.1, 0);
    g.add(col);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.65, 0.65), steelMat);
  truss.position.set(0, 7.9, 0);
  g.add(truss);

  const signFront = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.35, 0.25), signMat);
  signFront.position.set(0, 8.1, 0.45);
  g.add(signFront);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.35, 0.25), signMat);
  signBack.position.set(0, 8.1, -0.45);
  signBack.rotation.y = Math.PI;
  g.add(signBack);

  return g;
}

/**
 * Historic Kaleiçi Ottoman "Cumba" House with stone base, overhanging timber-framed upper bay,
 * terracotta tiled roof & warm lantern glow.
 */
function buildKaleiciCumbaHouse(
  w: number,
  d: number,
  h: number,
  facadeHex: string,
  trimHex: string
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#C9B99B', roughness: 0.88 });
  const upperMat = new THREE.MeshStandardMaterial({ color: facadeHex, roughness: 0.75 });
  const woodMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#B4533C', roughness: 0.76 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    emissive: '#FDE68A',
    emissiveIntensity: 0.35,
  });

  const baseH = h * 0.46;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), stoneMat);
  base.position.y = baseH * 0.5;
  base.castShadow = true;
  g.add(base);

  // Overhanging upper Ottoman bay ("Cumba")
  const upperH = h * 0.54;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, upperH, d + 0.9), upperMat);
  upper.position.y = baseH + upperH * 0.5;
  upper.castShadow = true;
  g.add(upper);

  for (const bz of [-d * 0.5 - 0.35, d * 0.5 + 0.35]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.22, 0.25), woodMat);
    beam.position.set(0, baseH, bz);
    g.add(beam);
    for (const wx of [-w * 0.25, w * 0.25]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.14), winMat);
      win.position.set(wx, baseH + upperH * 0.52, bz + Math.sign(bz) * 0.14);
      g.add(win);
    }
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.8, 4), roofMat);
  roof.position.y = h + 1.35;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  return g;
}

function buildHidirlikTower(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#C2AD8D', roughness: 0.88 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#9D896B', roughness: 0.92 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(11.5, 5.2, 11.5), darkStoneMat);
  base.position.y = 2.6;
  base.castShadow = true;
  g.add(base);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 10.2, 16), stoneMat);
  drum.position.y = 10.2;
  drum.castShadow = true;
  g.add(drum);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.6, 0.8, 16), darkStoneMat);
  rim.position.y = 15.6;
  g.add(rim);
  return g;
}

function buildOtogarTerminal(maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const hallMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.3 });
  const hall = new THREE.Mesh(new THREE.BoxGeometry(56, 10, 26), hallMat);
  hall.position.y = 5;
  g.add(hall);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(62, 1.4, 34), roofMat);
  canopy.position.y = 10.6;
  g.add(canopy);

  const signTex = createShopSignTexture('ANTALYA OTOGAR', '#1E1B4B', '#FACC15', maxAniso);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(18, 2.8, 0.3),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 11.4, 17.2);
  g.add(sign);
  return g;
}

function buildDudenWaterfall(): THREE.Group {
  const g = new THREE.Group();
  const cliffMat = new THREE.MeshStandardMaterial({ color: '#B49A78', roughness: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    emissive: '#38BDF8',
    emissiveIntensity: 0.28,
    roughness: 0.15,
  });
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 16), cliffMat);
  cliff.position.y = 6;
  g.add(cliff);

  const fall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 12.2, 1.8), waterMat);
  fall.position.set(0, 6.1, 8.5);
  g.add(fall);

  const foam = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.4, 0.45, 16), waterMat);
  foam.position.set(0, 0.22, 11.5);
  g.add(foam);
  return g;
}

/**
 * Complete 3D Antalyakart Bus Stop Shelter (concrete pad, 4 steel posts, full back + side glass walls,
 * cantilevered roof with ANTALYAKART sign, wooden bench, and red-white D totem pole).
 */
function buildBusStopShelter(signTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.65 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.15,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.78 });
  const redMat = new THREE.MeshStandardMaterial({
    color: '#DC2626',
    emissive: '#EF4444',
    emissiveIntensity: 0.28,
    roughness: 0.3,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FACC15',
    emissiveMap: signTex,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });

  // Raised concrete curb base pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 2.3), curbMat);
  pad.position.set(0, 0.11, 0);
  g.add(pad);

  // 4 solid steel vertical posts
  for (const [px, pz] of [
    [-2.4, -0.82],
    [2.4, -0.82],
    [-2.4, 0.72],
    [2.4, 0.72],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), steelMat);
    post.position.set(px, 1.52, pz);
    g.add(post);
  }

  // Cantilevered dark-steel roof + glowing ANTALYAKART fascia sign
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.18, 2.1), steelMat);
  roof.position.set(0, 2.88, -0.04);
  g.add(roof);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 0.08), signMat);
  fascia.position.set(0, 2.88, 1.03);
  g.add(fascia);

  // Full back glass wall + two side wind-shield glass panels with bottom kick plates
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.65, 2.25, 0.08), glassMat);
  backGlass.position.set(0, 1.56, -0.82);
  g.add(backGlass);
  const backKick = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.28, 0.12), steelMat);
  backKick.position.set(0, 0.36, -0.82);
  g.add(backKick);

  for (const sx of [-2.4, 2.4]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 1.45), glassMat);
    sideGlass.position.set(sx, 1.56, -0.05);
    g.add(sideGlass);
    const sideKick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 1.5), steelMat);
    sideKick.position.set(sx, 0.36, -0.05);
    g.add(sideKick);
  }

  // Interior waiting bench (seat + backrest + legs)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.56), woodMat);
  seat.position.set(0, 0.68, -0.42);
  g.add(seat);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 0.08), woodMat);
  backrest.position.set(0, 0.96, -0.68);
  g.add(backrest);
  for (const lx of [-1.4, 0, 1.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.42), steelMat);
    leg.position.set(lx, 0.42, -0.44);
    g.add(leg);
  }

  // Red & white "D" Bus Stop Totem Pole right beside the shelter
  const totemPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.1, 8), whiteMat);
  totemPole.position.set(3.25, 1.65, 0.4);
  g.add(totemPole);
  const totemBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.68, 0.14), redMat);
  totemBox.position.set(3.25, 2.95, 0.4);
  g.add(totemBox);
  const totemInner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.16), whiteMat);
  totemInner.position.set(3.25, 2.95, 0.4);
  g.add(totemInner);

  return g;
}

/**
 * Physical Antalya Career Branch Storefront (Kurye Şubesi, 07 Taksi Durağı, Lezzet Merkezi, Hal Lojistik)
 * where players can drive or walk right up to apply in person (+150 ₺ branch bonus!).
 */
function buildCareerBranchOffice(
  label: string,
  badgeColor: string,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: badgeColor,
    emissive: badgeColor,
    emissiveIntensity: 0.22,
    roughness: 0.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });

  // Paved plaza base
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.85 })
  );
  plaza.position.set(0, 0.09, 0);
  g.add(plaza);

  // Main modern office building shifted slightly back so front pad is open for drive-up!
  const building = new THREE.Mesh(new THREE.BoxGeometry(11.6, 6.2, 7.6), wallMat);
  building.position.set(0, 3.28, -2.6);
  building.castShadow = true;
  g.add(building);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 8.2), trimMat);
  roofTrim.position.set(0, 6.55, -2.6);
  g.add(roofTrim);

  // Colored brand awning & illuminated entrance glass
  const awning = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.35, 2.2), accentMat);
  awning.position.set(0, 3.55, 2.1);
  awning.rotation.x = 0.12;
  g.add(awning);

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.8, 0.2), glassMat);
  frontGlass.position.set(0, 1.7, 1.24);
  g.add(frontGlass);

  // Illuminated rooftop career sign board (front & back readable from boulevards)
  const signTex = createShopSignTexture(label, '#0F172A', badgeColor, maxAniso);
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: badgeColor,
    emissiveMap: signTex,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.85, 0.35), signMat);
  signBoard.position.set(0, 7.8, 1.15);
  g.add(signBoard);

  // Glowing ground interaction ring in front of the branch entrance
  const ringGeo = new THREE.RingGeometry(2.3, 3.1, 24);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(ringGeo);
  const ringMat = new THREE.MeshBasicMaterial({
    color: badgeColor,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, 0.22, 4.9);
  g.add(ring);

  return g;
}

/**
 * Seamless Walk-In Branded Turkish Market / Manav / 7-24 Tekel Bayi directly inside the live city block!
 * Features animated sliding glass doors (+Z), distance-culled 3D stocked aisles, beverage coolers,
 * checkout counter + cashier NPC, per-wall colliders, and adjacent neighbor buildings for Tekel Bayis!
 */
function buildWalkableShopStorefront(
  shop: ShopDefinition,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): WorldShopInstance {
  const g = new THREE.Group();
  g.position.set(shop.x, 0.22, shop.z);
  g.rotation.y = shop.facingRotY;

  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const isTekel = shop.category === 'tekel';
  const wallMat = new THREE.MeshStandardMaterial({
    color: isTekel ? '#F1F5F9' : '#F8FAFC',
    roughness: 0.62,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.42, metalness: 0.3 });
  const brandMat = new THREE.MeshStandardMaterial({
    color: shop.brandColor,
    emissive: shop.brandColor,
    emissiveIntensity: isTekel ? 0.35 : 0.14,
    roughness: 0.45,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: shop.accentColor, roughness: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.42 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: isTekel ? '#FDE047' : '#FFFBEB',
    emissiveIntensity: 1.25,
  });
  interiorLights.push(ledMat, brandMat);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.16,
    roughness: 0.12,
    transparent: true,
    opacity: 0.56,
  });

  // Sidewalk-flush paved exterior apron + interior tiled floor (z = -10.2 .. +4.8)
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.16, 15.2),
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.86 })
  );
  apron.position.set(0, 0.08, -2.8);
  apron.receiveShadow = true;
  g.add(apron);

  const tileFloor = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.06, 11.6), floorMat);
  tileFloor.position.set(0, 0.17, -4.3);
  tileFloor.receiveShadow = true;
  g.add(tileFloor);

  // Exterior Roof & Ceiling Slab (z = -10.2 .. +1.6)
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.32, 12.2), wallMat);
  ceiling.position.set(0, 4.95, -4.3);
  ceiling.castShadow = true;
  g.add(ceiling);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(15.0, 1.35, 12.5), brandMat);
  fascia.position.set(0, 5.65, -4.2);
  g.add(fascia);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(15.3, 0.32, 12.8), trimMat);
  roofCap.position.set(0, 6.45, -4.2);
  g.add(roofCap);

  // Open-plan Perimeter Walls: Back Wall, Left Wall, Right Wall, Front Side Showcase Walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.4, 4.8, 0.35), wallMat);
  backWall.position.set(0, 2.5, -10.15);
  backWall.castShadow = true;
  g.add(backWall);

  for (const sx of [-7.05, 7.05]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.8, 12.0), wallMat);
    sideWall.position.set(sx, 2.5, -4.3);
    sideWall.castShadow = true;
    g.add(sideWall);
  }

  for (const fx of [-4.55, 4.55]) {
    const frontWallLower = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.55, 0.32), accentMat);
    frontWallLower.position.set(fx, 0.42, 1.55);
    g.add(frontWallLower);
    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(4.9, 2.95, 0.14), glassMat);
    frontWin.position.set(fx, 2.15, 1.55);
    g.add(frontWin);
    const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.35, 0.32), wallMat);
    frontWallTop.position.set(fx, 4.25, 1.55);
    g.add(frontWallTop);
  }

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.45, 0.32), wallMat);
  doorHeader.position.set(0, 4.2, 1.55);
  g.add(doorHeader);

  // Animated Double Sliding Glass Entrance Doors at local z = +1.55
  const leftDoor = new THREE.Group();
  leftDoor.position.set(-0.98, 0.18, 1.55);
  const ldPane = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.1), glassMat);
  ldPane.position.set(0, 1.55, 0);
  const ldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.14), trimMat);
  ldTrim.position.set(0, 3.12, 0);
  leftDoor.add(ldPane, ldTrim);
  g.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(0.98, 0.18, 1.55);
  const rdPane = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.1, 0.1), glassMat);
  rdPane.position.set(0, 1.55, 0);
  const rdTrim = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.14), trimMat);
  rdTrim.position.set(0, 3.12, 0);
  rightDoor.add(rdPane, rdTrim);
  g.add(rightDoor);

  // Exterior & Interior Brand Signage
  const signTex = createShopSignTexture(
    shop.shortTitle,
    shop.brandColor,
    shop.accentColor,
    maxAniso
  );
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FFFFFF',
    emissiveMap: signTex,
    emissiveIntensity: isTekel ? 0.58 : 0.38,
    roughness: 0.3,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.25, 0.25), signMat);
  signBoard.position.set(0, 5.65, 2.15);
  g.add(signBoard);

  // Outdoor citrus / beverage display racks outside storefront flanks
  const crateWoodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.88 });
  const fruitMat = new THREE.MeshStandardMaterial({
    color: shop.category === 'greengrocer' ? '#F97316' : isTekel ? '#A855F7' : '#38BDF8',
    roughness: 0.55,
  });
  for (const cx of [-4.6, 4.6]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 1.05), crateWoodMat);
    crate.position.set(cx, 0.52, 2.35);
    g.add(crate);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.28, 0.85), fruitMat);
    stock.position.set(cx, 0.96, 2.35);
    g.add(stock);
  }

  // --- DISTANCE-CULLED INTERIOR FURNISHINGS (detailGroup) ---
  for (const lx of [-3.6, 3.6]) {
    for (const lz of [-7.0, -1.6]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.45), ledMat);
      strip.position.set(lx, 4.74, lz);
      detailGroup.add(strip);
    }
  }

  const backBanner = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.05, 0.14), signMat);
  backBanner.position.set(0, 3.85, -9.9);
  detailGroup.add(backBanner);

  // Stocked Gondola Aisles (local x = -4.2 and -0.4, z = -7.2..-2.6)
  const shelfFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55 });
  const prodColors = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#F97316', '#A855F7', '#F8FAFC'];
  const prodMats = prodColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
  const prodGeo = new THREE.BoxGeometry(0.32, 0.3, 0.26);
  disposables.push(prodGeo);

  for (const ax of [-4.2, -0.4]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 4.6), shelfFrameMat);
    rack.position.set(ax, 1.15, -4.9);
    detailGroup.add(rack);
    for (let tier = 0; tier < 3; tier++) {
      const py = 0.72 + tier * 0.54;
      for (let pz = -6.7; pz <= -3.1; pz += 0.65) {
        for (const side of [-0.55, 0.55]) {
          const item = new THREE.Mesh(
            prodGeo,
            prodMats[Math.abs(Math.round((ax + tier * 3 + pz * 2) * 5)) % prodMats.length]
          );
          item.position.set(ax + side, py, pz);
          detailGroup.add(item);
        }
      }
    }
  }

  // Back-Wall Glass-Front Cold Drink Coolers
  for (const cx of [-4.5, -1.5, 1.5]) {
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.45, 0.85), trimMat);
    cooler.position.set(cx, 1.4, -9.45);
    detailGroup.add(cooler);
    const cGlass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.05, 0.1), glassMat);
    cGlass.position.set(cx, 1.42, -8.98);
    detailGroup.add(cGlass);
  }

  // Checkout Counter + Register + Live Cashier NPC on Right Wing (local x = +4.4, z = -4.2)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 3.8), trimMat);
  counter.position.set(4.6, 0.68, -4.4);
  detailGroup.add(counter);
  const register = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.42), brandMat);
  register.position.set(4.6, 1.35, -3.4);
  detailGroup.add(register);

  const cashier = buildPedestrian(shop.brandColor, '#1E293B', '#E8B892', '#1F2937', {
    hasCap: true,
    capColor: shop.brandColor,
  });
  cashier.group.position.set(5.75, 0.2, -4.4);
  cashier.group.rotation.y = Math.PI / 2;
  detailGroup.add(cashier.group);

  // Subtle floor interaction rings inside the real store
  const addRing = (x: number, z: number, color: string) => {
    const rGeo = new THREE.RingGeometry(0.85, 1.2, 20);
    rGeo.rotateX(-Math.PI / 2);
    disposables.push(rGeo);
    const mesh = new THREE.Mesh(
      rGeo,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    mesh.position.set(x, 0.22, z);
    detailGroup.add(mesh);
  };
  const shelfLocal = { x: -2.2, z: -1.4 };
  const cashierLocal = { x: 2.8, z: -4.4 };
  addRing(shelfLocal.x, shelfLocal.z, '#FACC15');
  addRing(cashierLocal.x, cashierLocal.z, '#38BDF8');

  g.add(detailGroup);

  // If this is a 7/24 Tekel Bayi, add 2 realistic Antalya adjacent neighbor buildings flanking left & right!
  if (isTekel) {
    const nWallMat1 = new THREE.MeshStandardMaterial({ color: '#EFE5D5', roughness: 0.78 });
    const nWallMat2 = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.75 });
    const nRoofMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6 });
    const nWinMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      emissive: '#FDE68A',
      emissiveIntensity: 0.35,
    });
    const tekelNeonTex = createShopSignTexture('7/24 AÇIK TEKEL', '#3B0764', '#FACC15', maxAniso);
    disposables.push(tekelNeonTex);
    const neonSign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.95, 0.2),
      new THREE.MeshStandardMaterial({
        map: tekelNeonTex,
        emissive: '#FACC15',
        emissiveMap: tekelNeonTex,
        emissiveIntensity: 0.85,
      })
    );
    neonSign.position.set(0, 7.1, 1.9);
    g.add(neonSign);

    for (const [nx, nh, nMat] of [
      [-13.4, 13.5, nWallMat1],
      [13.4, 15.2, nWallMat2],
    ] as Array<[number, number, THREE.MeshStandardMaterial]>) {
      const nb = new THREE.Mesh(new THREE.BoxGeometry(10.8, nh, 11.4), nMat);
      nb.position.set(nx, nh * 0.5 + 0.16, -4.3);
      nb.castShadow = true;
      g.add(nb);
      const nRoof = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.5, 12.0), nRoofMat);
      nRoof.position.set(nx, nh + 0.4, -4.3);
      g.add(nRoof);
      for (let fy = 4.6; fy < nh - 1; fy += 3.3) {
        for (const wx of [-2.8, 2.8]) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 0.16), nWinMat);
          w.position.set(nx + wx, fy, 1.44);
          g.add(w);
        }
      }
      pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, nx - 5.5, nx + 5.5, -10.2, 1.7);
    }
  }

  // World colliders for perimeter walls, shelves, vehicle-only threshold, and night-lock doorway
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -7.4, 7.4, -10.5, -9.8); // Back
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -7.4, -6.7, -10.4, 1.8); // Left
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, 6.7, 7.4, -10.4, 1.8); // Right
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -7.4, -1.9, 1.2, 1.85); // Front-L
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, 1.9, 7.4, 1.2, 1.85); // Front-R
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -1.9, 1.9, 1.2, 1.85, {
    vehiclesOnly: true,
  });
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -1.9, 1.9, 1.2, 1.85, {
    lockedId: shop.id,
  });
  // Interior aisle & checkout colliders
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -4.8, -3.6, -7.3, -2.5);
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, -1.0, 0.2, -7.3, -2.5);
  pushLocalCollider(colliders, shop.x, shop.z, shop.facingRotY, 3.9, 6.4, -6.5, -2.3);

  const insideBounds = pushLocalCollider([], shop.x, shop.z, shop.facingRotY, -6.9, 6.9, -9.9, 1.5);

  return {
    shop,
    leftDoor,
    rightDoor,
    detailGroup,
    interiorLights,
    cashierArm: cashier.rightArm,
    doorPos: localToWorldVec2(shop.x, shop.z, shop.facingRotY, 0, 1.9),
    shelfWorldPos: localToWorldVec2(shop.x, shop.z, shop.facingRotY, shelfLocal.x, shelfLocal.z),
    cashierWorldPos: localToWorldVec2(shop.x, shop.z, shop.facingRotY, cashierLocal.x, cashierLocal.z),
    insideBounds,
    openProgress: 0,
  };
}

/**
 * Seamless Walk-In 07 Akdeniz Emlak Office on Cumhuriyet Cd.
 * Features an animated hinged glass door, Fikret Karahan behind desk, and portfolio wall boards.
 */
function buildWalkableRealEstateOffice(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): WorldRealEstateInstance {
  const g = new THREE.Group();
  g.position.set(REAL_ESTATE_OFFICE.x, 0.22, REAL_ESTATE_OFFICE.z);
  g.rotation.y = REAL_ESTATE_OFFICE.facingRotY;

  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#064E3B', roughness: 0.42, metalness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.72 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#DDD6C7', roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FEF3C7',
    emissiveIntensity: 1.2,
  });
  interiorLights.push(ledMat, goldMat);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#A7F3D0',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.16,
    roughness: 0.12,
    transparent: true,
    opacity: 0.58,
  });

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.16, 13.8),
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.86 })
  );
  apron.position.set(0, 0.08, -2.5);
  apron.receiveShadow = true;
  g.add(apron);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.06, 10.6), floorMat);
  floor.position.set(0, 0.17, -3.8);
  floor.receiveShadow = true;
  g.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.32, 11.2), wallMat);
  ceiling.position.set(0, 4.95, -3.8);
  ceiling.castShadow = true;
  g.add(ceiling);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.35, 11.5), trimMat);
  fascia.position.set(0, 5.65, -3.7);
  g.add(fascia);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.6, 4.8, 0.35), wallMat);
  backWall.position.set(0, 2.5, -9.1);
  g.add(backWall);
  for (const sx of [-6.65, 6.65]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.8, 11.0), wallMat);
    sideWall.position.set(sx, 2.5, -3.8);
    g.add(sideWall);
  }

  for (const fx of [-4.05, 4.05]) {
    const fLow = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.55, 0.3), trimMat);
    fLow.position.set(fx, 0.42, 1.55);
    g.add(fLow);
    const win = new THREE.Mesh(new THREE.BoxGeometry(4.9, 2.9, 0.14), glassMat);
    win.position.set(fx, 2.15, 1.55);
    g.add(win);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.35, 0.3), wallMat);
    fTop.position.set(fx, 4.25, 1.55);
    g.add(fTop);
  }

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.45, 0.3), wallMat);
  doorHeader.position.set(0, 4.2, 1.55);
  g.add(doorHeader);

  // Animated Hinged Swinging Glass Door (pivoting cleanly around left jamb x = -1.35, z = 1.55)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.35, 0.18, 1.55);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.05, 0.12), glassMat);
  doorLeaf.position.set(1.32, 1.52, 0);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.22), goldMat);
  doorHandle.position.set(2.38, 1.45, 0);
  doorPivot.add(doorLeaf, doorHandle);
  g.add(doorPivot);

  const signTex = createShopSignTexture('07 AKDENİZ EMLAK', '#064E3B', '#FACC15', maxAniso);
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FFFFFF',
    emissiveMap: signTex,
    emissiveIntensity: 0.38,
    roughness: 0.3,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.25, 0.25), signMat);
  signBoard.position.set(0, 5.65, 2.12);
  g.add(signBoard);

  // Interior Details
  for (const lx of [-3.0, 3.0]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.45), ledMat);
    lamp.position.set(lx, 4.74, -4.0);
    detailGroup.add(lamp);
  }
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 1.25), woodMat);
  desk.position.set(0, 0.65, -5.8);
  detailGroup.add(desk);
  const broker = buildPedestrian('#065F46', '#1E293B', '#E8B892', '#451A03', {
    hasBeard: true,
    hasGlasses: true,
  });
  broker.group.position.set(0, 0.2, -7.2);
  detailGroup.add(broker.group);

  for (const bx of [-3.6, 0, 3.6]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.65, 0.14), goldMat);
    board.position.set(bx, 2.4, -8.85);
    detailGroup.add(board);
  }

  const ringGeo = new THREE.RingGeometry(0.95, 1.35, 22);
  ringGeo.rotateX(-Math.PI / 2);
  disposables.push(ringGeo);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: '#FACC15', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.position.set(0, 0.22, -3.8);
  detailGroup.add(ring);

  g.add(detailGroup);

  const rx = REAL_ESTATE_OFFICE.x;
  const rz = REAL_ESTATE_OFFICE.z;
  const rRot = REAL_ESTATE_OFFICE.facingRotY;
  pushLocalCollider(colliders, rx, rz, rRot, -6.9, 6.9, -9.4, -8.8);
  pushLocalCollider(colliders, rx, rz, rRot, -6.9, -6.3, -9.3, 1.8);
  pushLocalCollider(colliders, rx, rz, rRot, 6.3, 6.9, -9.3, 1.8);
  pushLocalCollider(colliders, rx, rz, rRot, -6.9, -1.5, 1.2, 1.85);
  pushLocalCollider(colliders, rx, rz, rRot, 1.5, 6.9, 1.2, 1.85);
  pushLocalCollider(colliders, rx, rz, rRot, -1.5, 1.5, 1.2, 1.85, { vehiclesOnly: true });
  pushLocalCollider(colliders, rx, rz, rRot, -1.5, 1.5, 1.2, 1.85, { lockedId: 'emlak_07' });
  pushLocalCollider(colliders, rx, rz, rRot, -2.3, 2.3, -6.6, -5.0);

  const insideBounds = pushLocalCollider([], rx, rz, rRot, -6.5, 6.5, -8.9, 1.5);

  return {
    doorPivot,
    detailGroup,
    interiorLights,
    doorPos: localToWorldVec2(rx, rz, rRot, 0, 1.9),
    brokerWorldPos: localToWorldVec2(rx, rz, rRot, 0, -3.8),
    insideBounds,
    openProgress: 0,
  };
}

/**
 * Multi-story Walkable Antalya Residential Apartment Building:
 * Walk straight through the animated sliding glass lobby doors (Lobby w/ elevator, stairs, mailboxes,
 * neighbor NPCs & playing child) -> pass through the animated hinged wooden Private Flat Door ->
 * enter your furnished Daire (Salon, Kitchen, Bed for sleeping with [E])!
 */
function buildWalkableApartmentBuilding(
  apt: ApartmentListing,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): WorldApartmentInstance {
  const g = new THREE.Group();
  g.position.set(apt.x, 0.22, apt.z);
  g.rotation.y = apt.facingRotY;

  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: apt.facadeColor, roughness: 0.72 });
  const interiorWallMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: apt.accentColor, roughness: 0.48 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
  const lobbyFloorMat = new THREE.MeshStandardMaterial({ color: '#DDD6C7', roughness: 0.45 });
  const parquetMat = new THREE.MeshStandardMaterial({ color: '#B48454', roughness: 0.52 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.65 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.25, metalness: 0.72 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 });
  const sheetMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.82 });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: '#FEF3C7',
    emissiveIntensity: 1.15,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    emissive: '#FDE68A',
    emissiveIntensity: 0.28,
    roughness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    emissive: '#FEF3C7',
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.56,
    roughness: 0.12,
  });
  interiorLights.push(ledMat, winMat);

  // Sidewalk apron & interior Lobby/Flat floor slabs (z = -10.8 .. +4.6)
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(16.2, 0.16, 15.8),
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.85 })
  );
  apron.position.set(0, 0.08, -3.2);
  apron.receiveShadow = true;
  g.add(apron);

  const lobbyFloor = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.06, 5.2), lobbyFloorMat);
  lobbyFloor.position.set(0, 0.17, -1.0);
  lobbyFloor.receiveShadow = true;
  g.add(lobbyFloor);

  const flatFloor = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.06, 7.6), parquetMat);
  flatFloor.position.set(0, 0.17, -7.2);
  flatFloor.receiveShadow = true;
  g.add(flatFloor);

  // Ground-Floor Open-Plan Structural Shell (y = 0.2 .. 3.7m)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 3.6, 0.35), wallMat);
  backWall.position.set(0, 1.95, -10.9);
  g.add(backWall);

  for (const sx of [-7.0, 7.0]) {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 12.7), wallMat);
    sWall.position.set(sx, 1.95, -4.6);
    g.add(sWall);
  }

  for (const fx of [-4.4, 4.4]) {
    const fWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 0.35), wallMat);
    fWall.position.set(fx, 1.95, 1.6);
    g.add(fWall);
  }
  const lobbyHeader = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.9, 0.35), wallMat);
  lobbyHeader.position.set(0, 3.3, 1.6);
  g.add(lobbyHeader);

  // Animated Sliding Glass Lobby Entrance Doors (local z = +1.6)
  const lobbyLeftDoor = new THREE.Group();
  lobbyLeftDoor.position.set(-0.92, 0.18, 1.6);
  const lldPane = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.75, 0.1), glassMat);
  lldPane.position.set(0, 1.38, 0);
  lobbyLeftDoor.add(lldPane);
  g.add(lobbyLeftDoor);

  const lobbyRightDoor = new THREE.Group();
  lobbyRightDoor.position.set(0.92, 0.18, 1.6);
  const lrdPane = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.75, 0.1), glassMat);
  lrdPane.position.set(0, 1.38, 0);
  lobbyRightDoor.add(lrdPane);
  g.add(lobbyRightDoor);

  // Lobby <-> Private Flat Partition Wall at local z = -3.4 with Animated Swinging Wooden Flat Door!
  for (const px of [-4.15, 4.15]) {
    const pWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.5, 0.28), interiorWallMat);
    pWall.position.set(px, 1.9, -3.4);
    g.add(pWall);
  }
  const flatDoorHeader = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.28), interiorWallMat);
  flatDoorHeader.position.set(0, 3.15, -3.4);
  g.add(flatDoorHeader);

  const flatDoorPivot = new THREE.Group();
  flatDoorPivot.position.set(-0.95, 0.18, -3.4);
  const woodenDoor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.48, 0.12), woodDoorMat);
  woodenDoor.position.set(0.94, 1.24, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), steelMat);
  knob.position.set(1.68, 1.15, 0.1);
  flatDoorPivot.add(woodenDoor, knob);
  g.add(flatDoorPivot);

  // Upper Apartment Stories Resting Above Ground Floor (y = 3.7m up to totalHeight)
  const stories = apt.hasSeaView ? 5 : 4;
  const upperHeight = (stories - 1) * 3.3 + 0.6;
  const body = new THREE.Mesh(new THREE.BoxGeometry(14.3, upperHeight, 12.9), wallMat);
  body.position.set(0, 3.72 + upperHeight * 0.5, -4.65);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.55, 13.5), accentMat);
  roofCap.position.set(0, 3.72 + upperHeight + 0.25, -4.65);
  g.add(roofCap);

  // Rooftop Antalya solar water heater (Güneş Enerjisi)
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 2.2, 8), steelMat);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(2.4, 3.72 + upperHeight + 1.15, -4.2);
  g.add(tank);

  for (let fl = 1; fl < stories; fl++) {
    const fy = 2.0 + fl * 3.25;
    for (const wx of [-4.2, 0, 4.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 0.14), winMat);
      win.position.set(wx, fy, 1.84);
      g.add(win);
      if (apt.hasBalcony && wx !== 0) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.05), wallMat);
        slab.position.set(wx, fy - 0.82, 2.3);
        g.add(slab);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 0.08), darkMat);
        rail.position.set(wx, fy - 0.42, 2.8);
        g.add(rail);
      }
    }
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.24, 2.2), accentMat);
  canopy.position.set(0, 3.15, 2.55);
  g.add(canopy);

  const signTex = createShopSignTexture(
    apt.buildingName.toUpperCase(),
    '#0F172A',
    apt.accentColor,
    maxAniso
  );
  disposables.push(signTex);
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.95, 0.2),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: '#FFFFFF',
      emissiveMap: signTex,
      emissiveIntensity: 0.32,
      roughness: 0.35,
    })
  );
  signMesh.position.set(0, 3.85, 1.88);
  g.add(signMesh);

  // --- DISTANCE-CULLED APARTMENT INTERIOR (Lobby + Private Flat) ---
  for (const lz of [-8.2, -5.0, -0.8]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.42), ledMat);
    lamp.position.set(0, 3.6, lz);
    detailGroup.add(lamp);
  }

  // Lobby: Elevator, Mailboxes & Lobby Stairs
  const elevator = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 2.1), steelMat);
  elevator.position.set(6.75, 1.4, -0.6);
  detailGroup.add(elevator);
  const mailboxes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.4, 1.8), steelMat);
  mailboxes.position.set(6.72, 1.4, 0.8);
  detailGroup.add(mailboxes);
  for (let st = 0; st < 4; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.55), lobbyFloorMat);
    step.position.set(-5.6, 0.28 + st * 0.22, 0.4 - st * 0.52);
    detailGroup.add(step);
  }

  // Lobby Resident Neighbor NPC + Playing Child!
  const neighborGreet = buildPedestrian('#0284C7', '#1E293B', '#E8B892', '#451A03', {
    hasBeard: true,
    hasGlasses: true,
  });
  neighborGreet.group.position.set(-3.4, 0.2, -1.2);
  neighborGreet.group.rotation.y = -Math.PI / 3;
  detailGroup.add(neighborGreet.group);

  const lobbyChild = buildPedestrian('#FACC15', '#2563EB', '#F2CBA5', '#451A03', {
    isChild: true,
    hasCap: true,
    capColor: '#EF4444',
  });
  lobbyChild.group.position.set(2.2, 0.2, -1.0);
  detailGroup.add(lobbyChild.group);

  const residentNpcs: WorldApartmentInstance['residentNpcs'] = [
    {
      rig: neighborGreet,
      kind: 'neighbor_greet',
      minX: -3.5,
      maxX: -3.3,
      localX: -3.4,
      localZ: -1.2,
      dir: 1,
      phase: 0,
    },
    {
      rig: lobbyChild,
      kind: 'child',
      minX: 1.5,
      maxX: 5.2,
      localX: 2.2,
      localZ: -1.0,
      dir: 1,
      phase: 0.7,
    },
  ];

  // Private Flat Furnishings (Salon, Rug, TV, Kitchen, Double Bed)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 2.8), accentMat);
  rug.position.set(-3.6, 0.21, -7.2);
  detailGroup.add(rug);

  const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 2.8), sofaMat);
  sofa.position.set(-6.0, 0.54, -7.2);
  detailGroup.add(sofa);
  const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 1.5), woodDoorMat);
  coffeeTbl.position.set(-4.0, 0.39, -7.2);
  detailGroup.add(coffeeTbl);
  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 2.0), woodDoorMat);
  tvStand.position.set(-1.6, 0.44, -7.2);
  detailGroup.add(tvStand);
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 1.5), darkMat);
  tvScreen.position.set(-1.6, 1.15, -7.2);
  detailGroup.add(tvScreen);

  const kitchen = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.9, 1.0), interiorWallMat);
  kitchen.position.set(1.2, 0.62, -10.15);
  detailGroup.add(kitchen);
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.05, 0.95), steelMat);
  fridge.position.set(-1.5, 1.2, -10.15);
  detailGroup.add(fridge);

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 2.0), woodDoorMat);
  bedFrame.position.set(5.4, 0.38, -7.8);
  detailGroup.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.85), sheetMat);
  mattress.position.set(5.4, 0.7, -7.8);
  detailGroup.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.27, 1.88), accentMat);
  blanket.position.set(5.1, 0.71, -7.8);
  detailGroup.add(blanket);

  const bedRingGeo = new THREE.RingGeometry(0.85, 1.2, 20);
  bedRingGeo.rotateX(-Math.PI / 2);
  disposables.push(bedRingGeo);
  const bedRing = new THREE.Mesh(
    bedRingGeo,
    new THREE.MeshBasicMaterial({ color: '#10B981', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  bedRing.position.set(3.2, 0.22, -7.8);
  detailGroup.add(bedRing);

  g.add(detailGroup);

  // Per-wall colliders leaving lobby entrance + central private flat doorway 100% walkable!
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -7.3, 7.3, -11.2, -10.6); // Back
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -7.3, -6.7, -11.1, 1.8); // Left
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, 6.7, 7.3, -11.1, 1.8); // Right
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -7.3, -1.8, 1.3, 1.85); // Front-L
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, 1.8, 7.3, 1.3, 1.85); // Front-R
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -1.8, 1.8, 1.3, 1.85, {
    vehiclesOnly: true,
  });
  // Partition wall between Lobby & Flat (door gap -1.0..+1.0 is open!)
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -7.0, -1.2, -3.65, -3.15);
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, 1.2, 7.0, -3.65, -3.15);
  // Furniture colliders
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -6.7, -5.2, -8.8, -5.6);
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -2.1, -1.0, -8.4, -6.0);
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, 4.1, 6.8, -9.0, -6.6);
  pushLocalCollider(colliders, apt.x, apt.z, apt.facingRotY, -2.2, 3.3, -10.8, -9.5);

  const insideBounds = pushLocalCollider([], apt.x, apt.z, apt.facingRotY, -6.8, 6.8, -10.6, 1.5);

  return {
    apt,
    lobbyLeftDoor,
    lobbyRightDoor,
    flatDoorPivot,
    detailGroup,
    interiorLights,
    lobbyDoorPos: localToWorldVec2(apt.x, apt.z, apt.facingRotY, 0, 1.9),
    flatDoorWorldPos: localToWorldVec2(apt.x, apt.z, apt.facingRotY, 0, -3.4),
    bedWorldPos: localToWorldVec2(apt.x, apt.z, apt.facingRotY, 3.2, -7.8),
    neighborWorldPos: localToWorldVec2(apt.x, apt.z, apt.facingRotY, -2.6, -1.2),
    insideBounds,
    lobbyOpenProgress: 0,
    flatOpenProgress: 0,
    residentNpcs,
  };
}

/**
 * Walk-In 07 Akdeniz Oto Galeri & Showroom (Lara entrance x=156, z=-80).
 * Features animated sliding glass showroom doors, 5 live 3D display vehicles on illuminated podiums,
 * and Galeri Sahibi Murat Aksoy behind the sales desk for live bargaining & cockpit testing!
 */
function buildWalkableAutoShowroom(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): WorldAutoShowroomInstance {
  const sx = AUTO_SHOWROOM.x;
  const sz = AUTO_SHOWROOM.z;
  const sRot = AUTO_SHOWROOM.facingRotY;

  const g = new THREE.Group();
  g.position.set(sx, 0.22, sz);
  g.rotation.y = sRot;

  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45, metalness: 0.35 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.28, metalness: 0.18 });
  const podiumMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#0EA5E9',
    emissive: '#0284C7',
    emissiveIntensity: 0.32,
    roughness: 0.35,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#F0F9FF',
    emissiveIntensity: 1.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    emissive: '#E0F2FE',
    emissiveIntensity: 0.18,
    roughness: 0.1,
    transparent: true,
    opacity: 0.48,
  });
  interiorLights.push(ledMat, podiumMat, accentMat);

  // Exterior plaza & polished showroom floor (22m wide x 15m deep)
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(24.0, 0.16, 17.5),
    new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.8 })
  );
  apron.position.set(0, 0.08, -3.2);
  apron.receiveShadow = true;
  g.add(apron);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.08, 14.2), floorMat);
  floor.position.set(0, 0.17, -4.5);
  floor.receiveShadow = true;
  g.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.42, 15.0), wallMat);
  roof.position.set(0, 5.45, -4.5);
  roof.castShadow = true;
  g.add(roof);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(22.8, 1.35, 15.4), accentMat);
  fascia.position.set(0, 6.25, -4.4);
  g.add(fascia);

  // Perimeter structural walls & full-height panoramic glass facade
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(21.8, 5.3, 0.38), innerWallMat);
  backWall.position.set(0, 2.75, -11.5);
  g.add(backWall);

  for (const wx of [-10.75, 10.75]) {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.3, 14.6), wallMat);
    sWall.position.set(wx, 2.75, -4.5);
    g.add(sWall);
  }

  for (const fx of [-6.4, 6.4]) {
    const fLow = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.48, 0.32), wallMat);
    fLow.position.set(fx, 0.38, 2.55);
    g.add(fLow);
    const fGlass = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.8, 0.14), glassMat);
    fGlass.position.set(fx, 2.52, 2.55);
    g.add(fGlass);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.0, 0.32), wallMat);
    fTop.position.set(fx, 4.92, 2.55);
    g.add(fTop);
  }

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 0.32), wallMat);
  doorHeader.position.set(0, 4.72, 2.55);
  g.add(doorHeader);

  // Animated Double Sliding Glass Entrance Doors at local z = +2.55
  const leftDoor = new THREE.Group();
  leftDoor.position.set(-1.05, 0.18, 2.55);
  const ldMesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.6, 0.12), glassMat);
  ldMesh.position.set(0, 1.8, 0);
  leftDoor.add(ldMesh);
  g.add(leftDoor);

  const rightDoor = new THREE.Group();
  rightDoor.position.set(1.05, 0.18, 2.55);
  const rdMesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.6, 0.12), glassMat);
  rdMesh.position.set(0, 1.8, 0);
  rightDoor.add(rdMesh);
  g.add(rightDoor);

  const signTex = createShopSignTexture('07 OTO GALERİ & SHOWROOM', '#0F172A', '#38BDF8', maxAniso);
  disposables.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(14.2, 1.45, 0.28),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: '#FFFFFF',
      emissiveMap: signTex,
      emissiveIntensity: 0.48,
      roughness: 0.3,
    })
  );
  signBoard.position.set(0, 6.28, 3.25);
  g.add(signBoard);

  // --- DISTANCE-CULLED SHOWROOM INTERIOR (5 Live Display Vehicles + Dealer Desk) ---
  for (const lx of [-6.5, 0, 6.5]) {
    for (const lz of [-8.2, -2.0]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.55), ledMat);
      strip.position.set(lx, 5.2, lz);
      detailGroup.add(strip);
    }
  }

  // Dealer Sales Desk & Murat Aksoy NPC at back center (local x = 0, z = -8.4)
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.96, 1.25),
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 })
  );
  desk.position.set(0, 0.65, -8.8);
  detailGroup.add(desk);

  const dealerNpc = buildPedestrian('#0284C7', '#0F172A', '#E8B892', '#1E293B', {
    hasBeard: true,
    hasGlasses: true,
  });
  dealerNpc.group.position.set(0, 0.2, -10.1);
  detailGroup.add(dealerNpc.group);

  const dealerRingGeo = new THREE.RingGeometry(0.95, 1.35, 22);
  dealerRingGeo.rotateX(-Math.PI / 2);
  disposables.push(dealerRingGeo);
  const dealerRing = new THREE.Mesh(
    dealerRingGeo,
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  dealerRing.position.set(0, 0.23, -7.2);
  detailGroup.add(dealerRing);

  // 5 Display Vehicles on Showroom Podiums
  const displaySpecs: Array<{
    id: VehicleId;
    lx: number;
    lz: number;
    rotY: number;
    color: string;
    vType: TrafficVehicleType;
  }> = [
    { id: 'moto_scooter', lx: -6.8, lz: -1.6, rotY: 0.45, color: '#EF4444', vType: 'hatchback' },
    { id: 'moto_maxi', lx: -6.8, lz: -6.8, rotY: 0.35, color: '#1E3A8A', vType: 'hatchback' },
    { id: 'doblo', lx: 6.6, lz: -1.6, rotY: -0.42, color: '#F1F5F9', vType: 'van' },
    { id: 'panelvan', lx: 6.6, lz: -7.2, rotY: -0.35, color: '#E2E8F0', vType: 'minibus' },
    { id: 'kamyonet', lx: -1.8, lz: -3.6, rotY: 0.25, color: '#FACC15', vType: 'van' },
  ];

  const displayVehicles: WorldAutoShowroomInstance['displayVehicles'] = [];
  for (const sp of displaySpecs) {
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.14, 20), podiumMat);
    podium.position.set(sp.lx, 0.24, sp.lz);
    detailGroup.add(podium);

    if (sp.id === 'moto_scooter' || sp.id === 'moto_maxi') {
      // Compact 3D display motorcycle model on podium
      const motoGroup = new THREE.Group();
      motoGroup.position.set(sp.lx, 0.32, sp.lz);
      motoGroup.rotation.y = sp.rotY;
      const bodyMat = new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.32, metalness: 0.35 });
      const tireMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.85 });
      const boxMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.45 });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.65, 1.55), bodyMat);
      frame.position.set(0, 0.55, 0);
      const wheelF = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12), tireMat);
      wheelF.rotation.z = Math.PI / 2;
      wheelF.position.set(0, 0.32, -0.68);
      const wheelR = wheelF.clone();
      wheelR.position.set(0, 0.32, 0.68);
      const topBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.54), boxMat);
      topBox.position.set(0, 1.04, 0.56);
      motoGroup.add(frame, wheelF, wheelR, topBox);
      detailGroup.add(motoGroup);
    } else {
      const car = buildTrafficCar(sp.color, false, sp.vType === 'van', sp.vType);
      car.position.set(sp.lx, 0.32, sp.lz);
      car.rotation.y = sp.rotY;
      car.scale.setScalar(0.84);
      detailGroup.add(car);
    }

    displayVehicles.push({
      vehicleId: sp.id,
      worldPos: localToWorldVec2(sx, sz, sRot, sp.lx, sp.lz),
    });
  }

  g.add(detailGroup);

  // Per-wall colliders leaving front sliding doors (+Z) open for walk-in
  pushLocalCollider(colliders, sx, sz, sRot, -11.0, 11.0, -11.8, -11.1); // Back
  pushLocalCollider(colliders, sx, sz, sRot, -11.0, -10.3, -11.7, 2.8); // Left
  pushLocalCollider(colliders, sx, sz, sRot, 10.3, 11.0, -11.7, 2.8); // Right
  pushLocalCollider(colliders, sx, sz, sRot, -11.0, -2.1, 2.2, 2.9); // Front-L
  pushLocalCollider(colliders, sx, sz, sRot, 2.1, 11.0, 2.2, 2.9); // Front-R
  pushLocalCollider(colliders, sx, sz, sRot, -2.1, 2.1, 2.2, 2.9, { vehiclesOnly: true });
  pushLocalCollider(colliders, sx, sz, sRot, -2.1, 2.1, 2.2, 2.9, { lockedId: AUTO_SHOWROOM.id });

  const insideBounds = pushLocalCollider([], sx, sz, sRot, -10.5, 10.5, -11.2, 2.6);

  return {
    leftDoor,
    rightDoor,
    detailGroup,
    interiorLights,
    doorPos: localToWorldVec2(sx, sz, sRot, 0, 2.8),
    dealerWorldPos: localToWorldVec2(sx, sz, sRot, 0, -7.2),
    displayVehicles,
    insideBounds,
    openProgress: 0,
  };
}

/**
 * Walk-In & Drive-Up Akdeniz Sanayi Sitesi · Ekspertiz, Kaporta/Boya/Cam Filmi & Köpüklü Yıkama (Kepez x=180, z=-275).
 * Features an animated roll-up steel industrial shutter door, hydraulic Ekspertiz lift, paint/tint booth,
 * and outdoor foaming car wash bay!
 */
function buildWalkableSanayiWorkshop(
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): WorldSanayiWorkshopInstance {
  const wx = SANAYI_WORKSHOP.x;
  const wz = SANAYI_WORKSHOP.z;
  const wRot = SANAYI_WORKSHOP.facingRotY;

  const g = new THREE.Group();
  g.position.set(wx, 0.22, wz);
  g.rotation.y = wRot;

  const detailGroup = new THREE.Group();
  const interiorLights: THREE.MeshStandardMaterial[] = [];

  const brickMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.55 });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#D97706',
    emissiveIntensity: 0.28,
    roughness: 0.4,
  });
  const liftMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45, metalness: 0.4 });
  const washMat = new THREE.MeshStandardMaterial({
    color: '#06B6D4',
    emissive: '#0891B2',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#FEF3C7',
    emissiveIntensity: 1.3,
  });
  interiorLights.push(ledMat, yellowMat, washMat);

  // Industrial concrete apron (26m wide x 18m deep)
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(26.5, 0.16, 18.2),
    new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.88 })
  );
  apron.position.set(0, 0.08, -2.5);
  apron.receiveShadow = true;
  g.add(apron);

  // Main 2-bay Sanayi Workshop Hall (left & center x = -11..+6, z = -10.5..+2.2)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.38, 13.0), steelMat);
  roof.position.set(-2.2, 5.25, -4.2);
  roof.castShadow = true;
  g.add(roof);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(18.0, 1.25, 13.4), yellowMat);
  fascia.position.set(-2.2, 5.95, -4.1);
  g.add(fascia);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17.4, 5.1, 0.38), brickMat);
  backWall.position.set(-2.2, 2.65, -10.5);
  g.add(backWall);

  for (const sx of [-10.8, 6.4]) {
    const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.1, 12.8), brickMat);
    sWall.position.set(sx, 2.65, -4.2);
    g.add(sWall);
  }

  for (const fx of [-8.2, 3.8]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.1, 0.38), brickMat);
    pillar.position.set(fx, 2.65, 2.1);
    g.add(pillar);
  }
  const header = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.3, 0.38), steelMat);
  header.position.set(-2.2, 4.55, 2.1);
  g.add(header);

  // Animated Roll-Up Industrial Steel Shutter Door (Kepenk) at local x = -2.2, z = +2.1
  const shutterDoor = new THREE.Group();
  shutterDoor.position.set(-2.2, 0.18, 2.1);
  const shutterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 3.75, 0.16),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.65 })
  );
  shutterMesh.position.set(0, 1.88, 0);
  shutterDoor.add(shutterMesh);
  g.add(shutterDoor);

  const signTex = createShopSignTexture('AKDENİZ SANAYİ · EKSPERTİZ & MODİFİYE', '#1E293B', '#FACC15', maxAniso);
  disposables.push(signTex);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(14.5, 1.35, 0.26),
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: '#FFFFFF',
      emissiveMap: signTex,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  signBoard.position.set(-2.2, 6.0, 2.75);
  g.add(signBoard);

  // Right-side Outdoor Foaming Car Wash Bay (Köpüklü Oto Yıkama Peronu at local x = +9.6, z = -3.2)
  const washCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 8.8), washMat);
  washCanopy.position.set(9.6, 4.2, -3.2);
  g.add(washCanopy);
  for (const px of [7.1, 12.1]) {
    for (const pz of [-6.8, 0.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.1, 0.24), steelMat);
      post.position.set(px, 2.1, pz);
      g.add(post);
    }
  }

  // --- DISTANCE-CULLED WORKSHOP INTERIOR (Ekspertiz Hydraulic Lift + Cemal Usta + Paint/Tint Booth) ---
  for (const lx of [-6.2, 1.8]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.5), ledMat);
    lamp.position.set(lx, 4.95, -4.5);
    detailGroup.add(lamp);
  }

  // Hydraulic 2-Post Ekspertiz Lift on Left Bay (local x = -6.2, z = -4.6)
  for (const px of [-7.8, -4.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.6, 0.38), liftMat);
    post.position.set(px, 1.95, -4.6);
    detailGroup.add(post);
  }
  const rampL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 4.2), yellowMat);
  rampL.position.set(-7.1, 0.32, -4.6);
  const rampR = rampL.clone();
  rampR.position.set(-5.3, 0.32, -4.6);
  detailGroup.add(rampL, rampR);

  // Cemal Usta NPC & Tool Cabinets at Center-Right Bay (local x = +2.2, z = -5.0)
  const toolBench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 0.95), liftMat);
  toolBench.position.set(2.2, 0.68, -9.4);
  detailGroup.add(toolBench);

  const cemalUsta = buildPedestrian('#1D4ED8', '#0F172A', '#E8B892', '#334155', {
    hasCap: true,
    capColor: '#F59E0B',
    hasBeard: true,
  });
  cemalUsta.group.position.set(2.2, 0.2, -7.8);
  detailGroup.add(cemalUsta.group);

  const addZoneRing = (lx: number, lz: number, color: string) => {
    const rGeo = new THREE.RingGeometry(1.1, 1.55, 22);
    rGeo.rotateX(-Math.PI / 2);
    disposables.push(rGeo);
    const ring = new THREE.Mesh(
      rGeo,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
    );
    ring.position.set(lx, 0.23, lz);
    detailGroup.add(ring);
  };
  addZoneRing(-6.2, -4.6, '#EF4444'); // Ekspertiz & Tamir Lift
  addZoneRing(2.2, -4.6, '#FACC15'); // Boya, Cam Filmi, Jant & Özel Plaka
  addZoneRing(9.6, -3.2, '#06B6D4'); // Köpüklü Oto Yıkama

  g.add(detailGroup);

  // Colliders for Sanayi walls (leaving the wide 6.6m roll-up shutter opening open for BOTH cars and on-foot!)
  pushLocalCollider(colliders, wx, wz, wRot, -11.0, 6.6, -10.8, -10.1); // Back
  pushLocalCollider(colliders, wx, wz, wRot, -11.0, -10.4, -10.7, 2.4); // Left
  pushLocalCollider(colliders, wx, wz, wRot, 6.1, 6.7, -10.7, 2.4); // Right
  pushLocalCollider(colliders, wx, wz, wRot, -11.0, -5.5, 1.8, 2.45); // Front-L pillar
  pushLocalCollider(colliders, wx, wz, wRot, 1.1, 6.6, 1.8, 2.45); // Front-R pillar
  pushLocalCollider(colliders, wx, wz, wRot, -5.5, 1.1, 1.8, 2.45, { lockedId: SANAYI_WORKSHOP.id });

  const insideBounds = pushLocalCollider([], wx, wz, wRot, -10.6, 12.4, -10.2, 4.2);

  return {
    shutterDoor,
    detailGroup,
    interiorLights,
    doorPos: localToWorldVec2(wx, wz, wRot, -2.2, 2.5),
    ekspertizWorldPos: localToWorldVec2(wx, wz, wRot, -6.2, -4.6),
    boyaWorldPos: localToWorldVec2(wx, wz, wRot, 2.2, -4.6),
    yikamaWorldPos: localToWorldVec2(wx, wz, wRot, 9.6, -3.2),
    insideBounds,
    openProgress: 0,
  };
}

/**
 * Builds the 3 drivable Intercity Highway Extensions beyond the 11x11 city boundary:
 * 1) West D400 Kemer Coastal Highway (x = -600 .. -1180, z = 220) with 3 illuminated Kemer Tunnels,
 *    Toros cliff wall, Beldibi Rest Stop, and Kemer Clock Tower & Marina turnaround!
 * 2) East D400 Serik - Belek - Manavgat Highway (x = +600 .. +1180, z = -110) with Serik Köfteci Rest Stop!
 * 3) North D650 Kepez Varyantı - Çubuk Beli - Burdur Highway (x = 0, z = -550 .. -1080) with Seyir Rest Stop!
 */
function buildIntercityHighways(
  worldGroup: THREE.Group,
  asphaltTex: THREE.CanvasTexture,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>,
  colliders: BuildingCollider[]
): void {
  const rockMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.9 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.65 });
  const tunnelLightMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#FACC15',
    emissiveIntensity: 1.5,
  });
  const barrierMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.5, metalness: 0.35 });
  const restWallMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.6 });
  const restRoofMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.5 });

  // Helper to build a roadside Dinlenme Tesisi (Mola & Köfteci & Yıkama)
  const addRestStopFacility = (x: number, z: number, rotY: number, title: string) => {
    const rg = new THREE.Group();
    rg.position.set(x, 0.08, z);
    rg.rotation.y = rotY;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
    );
    pad.position.set(0, 0.08, 0);
    rg.add(pad);

    const bldg = new THREE.Mesh(new THREE.BoxGeometry(14, 4.4, 7.5), restWallMat);
    bldg.position.set(0, 2.3, -3.2);
    rg.add(bldg);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.45, 8.6), restRoofMat);
    roof.position.set(0, 4.65, -3.2);
    rg.add(roof);

    const signTex = createShopSignTexture(title, '#0F172A', '#FACC15', maxAniso);
    disposables.push(signTex);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(12.5, 1.25, 0.25),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: '#FACC15',
        emissiveMap: signTex,
        emissiveIntensity: 0.45,
      })
    );
    sign.position.set(0, 5.5, 0.8);
    rg.add(sign);

    const ringGeo = new THREE.RingGeometry(2.2, 3.0, 24);
    ringGeo.rotateX(-Math.PI / 2);
    disposables.push(ringGeo);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: '#22C55E', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.position.set(0, 0.22, 3.5);
    rg.add(ring);

    worldGroup.add(rg);
  };

  // 1. WEST D400 KEMER HIGHWAY (x = -600 .. -1180, z = 220) + 3 KEMER TUNNELS
  const westLen = 580;
  const westTex = asphaltTex.clone();
  westTex.needsUpdate = true;
  westTex.repeat.set(1, westLen / 16);
  disposables.push(westTex);
  const westRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH + 2, westLen),
    new THREE.MeshStandardMaterial({ map: westTex, roughness: 0.8 })
  );
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.rotation.z = Math.PI / 2;
  westRoad.position.set(-890, 0.045, 220);
  worldGroup.add(westRoad);

  // 3 Illuminated Kemer Tunnels along D400 West (x = -710, -810, -980)
  for (const [tIdx, tx] of [
    [1, -710],
    [2, -805],
    [3, -985],
  ] as Array<[number, number]>) {
    const tg = new THREE.Group();
    tg.position.set(tx, 0.05, 220);

    const tLen = 56;
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(tLen, 6.6, 1.6), concreteMat);
    leftWall.position.set(0, 3.3, -9.2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(tLen, 6.6, 1.6), concreteMat);
    rightWall.position.set(0, 3.3, 9.2);
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(tLen, 1.4, 20.2), concreteMat);
    ceiling.position.set(0, 7.1, 0);
    const mountainOver = new THREE.Mesh(new THREE.ConeGeometry(34, 42, 6), rockMat);
    mountainOver.position.set(0, 26, -6);
    tg.add(leftWall, rightWall, ceiling, mountainOver);

    // Warm yellow tunnel ceiling lights
    for (let lx = -22; lx <= 22; lx += 11) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.8), tunnelLightMat);
      lamp.position.set(lx, 6.3, 0);
      tg.add(lamp);
    }

    const portalTex = createShopSignTexture(`KEMER TÜNELİ - ${tIdx} · 110 KM/S`, '#064E3B', '#FACC15', maxAniso);
    disposables.push(portalTex);
    const portalSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 1.35, 11.5),
      new THREE.MeshStandardMaterial({
        map: portalTex,
        emissive: '#FACC15',
        emissiveMap: portalTex,
        emissiveIntensity: 0.45,
      })
    );
    portalSign.position.set(tLen * 0.5 + 0.2, 7.2, 0);
    tg.add(portalSign);

    worldGroup.add(tg);
    colliders.push({ minX: tx - tLen * 0.5, maxX: tx + tLen * 0.5, minZ: 220 - 10.2, maxZ: 220 - 8.3 });
    colliders.push({ minX: tx - tLen * 0.5, maxX: tx + tLen * 0.5, minZ: 220 + 8.3, maxZ: 220 + 10.2 });
  }

  addRestStopFacility(-880, 196, 0, 'BELDİBİ SAHİL DİNLENME TESİSİ');

  // Kemer White Clock Tower & Marina Plaza at x = -1115, z = 220
  const kemerTower = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 18, 4.4),
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 })
  );
  kemerTower.position.set(-1128, 9.0, 220);
  const kemerSpire = new THREE.Mesh(
    new THREE.ConeGeometry(3.3, 5.2, 4),
    new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.4 })
  );
  kemerSpire.position.set(-1128, 20.6, 220);
  worldGroup.add(kemerTower, kemerSpire);

  // 2. EAST D400 SERİK – BELEK – MANAVGAT HIGHWAY (x = +600 .. +1180, z = -110)
  const eastRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH + 2, westLen),
    new THREE.MeshStandardMaterial({ map: westTex, roughness: 0.8 })
  );
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.rotation.z = Math.PI / 2;
  eastRoad.position.set(890, 0.045, -110);
  worldGroup.add(eastRoad);

  for (let gx = 640; gx <= 1140; gx += 50) {
    const railN = new THREE.Mesh(new THREE.BoxGeometry(38, 0.7, 0.35), barrierMat);
    railN.position.set(gx, 0.4, -119.5);
    const railS = railN.clone();
    railS.position.set(gx, 0.4, -100.5);
    worldGroup.add(railN, railS);
  }
  addRestStopFacility(880, -134, 0, 'SERİK KÖFTECİ & DİNLENME TESİSİ');

  // Serik-Belek Tourism Arch & Alanya Sign at x = +1120, z = -110
  const serikTex = createShopSignTexture('SERİK · BELEK · MANAVGAT · ALANYA', '#065F46', '#F8FAFC', maxAniso);
  disposables.push(serikTex);
  const serikSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 2.2, 14),
    new THREE.MeshStandardMaterial({ map: serikTex, emissive: '#10B981', emissiveMap: serikTex, emissiveIntensity: 0.4 })
  );
  serikSign.position.set(1125, 6.4, -110);
  worldGroup.add(serikSign);

  // 3. NORTH D650 KEPEZ VARYANTI – ÇUBUK BELİ – BURDUR HIGHWAY (x = 0, z = -550 .. -1080)
  const northLen = 530;
  const northRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH + 2, northLen),
    new THREE.MeshStandardMaterial({ map: westTex, roughness: 0.8 })
  );
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, 0.045, -815);
  worldGroup.add(northRoad);

  addRestStopFacility(24, -830, -Math.PI / 2, 'KEPEZ SEYİR & ÇUBUK BELİ TESİSİ');
}


function buildEdsRadarGantry(
  limitKmh: number,
  maxAniso: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.38, metalness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45 });
  const redLedMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#EF4444',
    emissiveIntensity: 1.5,
  });

  // Two side columns outside the 14m road width
  for (const sx of [-7.6, 7.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 6.8, 8), metalMat);
    col.position.set(sx, 3.4, 0);
    g.add(col);
  }
  // Overhead beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.42, 0.45), metalMat);
  beam.position.set(0, 6.6, 0);
  g.add(beam);

  // Glowing EDS speed limit sign
  const edsTex = createShopSignTexture(`EDS · ${limitKmh} KM/S`, '#111827', '#FACC15', maxAniso);
  disposables.push(edsTex);
  const edsMat = new THREE.MeshStandardMaterial({
    map: edsTex,
    emissive: '#FACC15',
    emissiveMap: edsTex,
    emissiveIntensity: 0.42,
    roughness: 0.3,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 0.24), edsMat);
  sign.position.set(0, 6.7, 0.28);
  g.add(sign);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 0.24), edsMat);
  signBack.position.set(0, 6.7, -0.28);
  signBack.rotation.y = Math.PI;
  g.add(signBack);

  // Dual speed camera pods with glowing red lens LEDs
  for (const cx of [-3.6, 3.6]) {
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.72), darkMat);
    cam.position.set(cx, 6.2, 0);
    g.add(cam);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), redLedMat);
    led.position.set(cx, 6.18, 0.38);
    g.add(led);
  }

  return g;
}

export function buildAntalyaWorld(renderer: THREE.WebGLRenderer): AntalyaWorldAssets {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldGroup = new THREE.Group();
  const colliders: BuildingCollider[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const asphaltTex = createAsphaltTexture(maxAniso);
  const sidewalkTex = createSidewalkTexture(maxAniso);
  const routeTexture = createChevronRouteTexture(maxAniso);
  const lampPoolTex = createRadialGlowTexture('rgba(255, 224, 140, 0.55)', 'rgba(255, 184, 72, 0.20)');
  disposables.push(asphaltTex, sidewalkTex, routeTexture, lampPoolTex);

  // 1. Massive Mediterranean Ground Plane (3600m x 3600m for expanded 11x11 Antalya metropolis)
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#D8CEBC',
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5600, 5600), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Long Hurma–Konyaaltı & Lara–Kundu Sandy Beach Strip + Turquoise Mediterranean Sea (South z > 558)
  const beachMat = new THREE.MeshStandardMaterial({ color: '#E9D5A1', roughness: 0.94 });
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(3400, 64), beachMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.01, 588);
  beach.receiveShadow = true;
  worldGroup.add(beach);

  const seaMat = new THREE.MeshStandardMaterial({
    color: '#0891B2',
    roughness: 0.16,
    metalness: 0.22,
  });
  const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(4200, 1150), seaMat);
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.set(0, -0.01, 1175);
  worldGroup.add(seaMesh);

  // Distant Toros Dağları & Beydağları Mountain Ring framing the 11x11 Antalya basin
  const mountainMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.92 });
  const snowPeakMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.85 });
  const mountainSpecs = [
    { x: -860, z: -760, r: 240, h: 215 },
    { x: -500, z: -840, r: 265, h: 255 },
    { x: -130, z: -860, r: 250, h: 225 },
    { x: 240, z: -850, r: 265, h: 240 },
    { x: 610, z: -800, r: 245, h: 210 },
    { x: 920, z: -660, r: 230, h: 195 },
    { x: -940, z: -320, r: 235, h: 205 },
    { x: -950, z: 120, r: 225, h: 185 },
    { x: -920, z: 510, r: 210, h: 165 },
  ];
  for (const m of mountainSpecs) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(m.r, m.h, 7), mountainMat);
    cone.position.set(m.x, m.h * 0.45, m.z);
    worldGroup.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(m.r * 0.28, m.h * 0.28, 7), snowPeakMat);
    cap.position.set(m.x, m.h * 0.78, m.z);
    worldGroup.add(cap);
  }

  // 3. 9x9 Wide Antalya Boulevards (roadWidth = 14m, crisp two-way lanes)
  const roadWidth = ROAD_WIDTH;
  const roadLengthX = ROAD_X[ROAD_X.length - 1] - ROAD_X[0] + roadWidth;
  const roadLengthZ = ROAD_Z[ROAD_Z.length - 1] - ROAD_Z[0] + roadWidth;

  for (const rz of ROAD_Z) {
    const texH = asphaltTex.clone();
    texH.needsUpdate = true;
    texH.repeat.set(1, roadLengthX / 16);
    disposables.push(texH);

    const matH = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texH,
      roughness: 0.82,
    });
    const meshH = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLengthX), matH);
    meshH.rotation.x = -Math.PI / 2;
    meshH.rotation.z = Math.PI / 2;
    meshH.position.set(0, 0.04, rz);
    meshH.receiveShadow = true;
    worldGroup.add(meshH);
  }

  for (const rx of ROAD_X) {
    const texV = asphaltTex.clone();
    texV.needsUpdate = true;
    texV.repeat.set(1, roadLengthZ / 16);
    disposables.push(texV);

    const matV = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texV,
      roughness: 0.82,
    });
    const meshV = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLengthZ), matV);
    meshV.rotation.x = -Math.PI / 2;
    meshV.position.set(rx, 0.045, 0);
    meshV.receiveShadow = true;
    worldGroup.add(meshV);
  }

  // Clean dark asphalt intersections (InstancedMesh -> 1 draw call for all 49 intersections!)
  const interMat = new THREE.MeshStandardMaterial({ color: '#363A43', roughness: 0.84 });
  const interGeo = new THREE.PlaneGeometry(roadWidth + 0.4, roadWidth + 0.4);
  interGeo.rotateX(-Math.PI / 2);
  const interInst = new THREE.InstancedMesh(interGeo, interMat, ROAD_X.length * ROAD_Z.length);
  const dummy = new THREE.Object3D();
  let interIdx = 0;
  for (const rx of ROAD_X) {
    for (const rz of ROAD_Z) {
      dummy.position.set(rx, 0.055, rz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      interInst.setMatrixAt(interIdx++, dummy.matrix);
    }
  }
  interInst.instanceMatrix.needsUpdate = true;
  interInst.receiveShadow = true;
  worldGroup.add(interInst);

  // 4. Facade Materials + Window Night Glow
  const palettePairs: Array<[string, string]> = [
    ['#F5EDE0', '#D9C8B2'], // Warm Antalya cream
    ['#E8D5C4', '#C4A484'], // Sandstone terracotta
    ['#E2E8F0', '#94A3B8'], // Modern Lara glass-concrete
    ['#F4E2D0', '#E07A5F'], // Kaleiçi coral-terracotta
    ['#DBEAFE', '#60A5FA'], // Coastal Konyaaltı sky-trim
    ['#F3ECE1', '#475569'], // Muratpaşa commercial
  ];
  const windowGlowTex = createWindowEmissiveTexture(maxAniso);
  windowGlowTex.repeat.set(2, 2);
  disposables.push(windowGlowTex);

  const facadeMats = palettePairs.map(([base, accent]) => {
    const tex = createFacadeTexture(base, accent, maxAniso);
    tex.repeat.set(2, 2);
    disposables.push(tex);
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissive: new THREE.Color('#FFD685'),
      emissiveMap: windowGlowTex,
      emissiveIntensity: 0,
      roughness: 0.72,
    });
  });

  const roofTileMat = new THREE.MeshStandardMaterial({ color: '#B4533C', roughness: 0.78 });
  const flatRoofMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.85 });
  const parkGrassMat = new THREE.MeshStandardMaterial({ color: '#4D7C4E', roughness: 0.92 });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sidewalkTex,
    roughness: 0.88,
  });
  sidewalkTex.repeat.set(8, 8);

  const awningColors = ['#16A34A', '#DC2626', '#2563EB', '#EA580C', '#0D9488'];
  const awningMats = awningColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })
  );

  // Collect instanced meshes across all 36 city blocks for ultra-fast mobile/WebGL rendering!
  const sidewalkMatrices: THREE.Matrix4[] = [];
  const parkMatrices: THREE.Matrix4[] = [];
  const buildingMatricesByMat: THREE.Matrix4[][] = facadeMats.map(() => []);
  const flatRoofMatrices: THREE.Matrix4[] = [];
  const pitchedRoofMatrices: THREE.Matrix4[] = [];
  const penthouseMatrices: THREE.Matrix4[] = [];
  const solarPanelMatrices: THREE.Matrix4[] = [];
  const solarTankMatrices: THREE.Matrix4[] = [];
  const balconyMatrices: THREE.Matrix4[] = [];
  const parkBenchMatrices: THREE.Matrix4[] = [];
  const parkPathMatrices: THREE.Matrix4[] = [];
  const flowerBedMatrices: THREE.Matrix4[] = [];
  const cypressPositions: Array<[number, number]> = [];
  const parkFountainCenters: Array<[number, number]> = [];
  const citrusTreePositions: Array<[number, number]> = [];
  const awningMatricesByMat: THREE.Matrix4[][] = awningMats.map(() => []);

  const shopInstances: WorldShopInstance[] = [];
  const apartmentInstances: WorldApartmentInstance[] = [];
  const mallInstances: WorldMallInstance[] = [];

  // Helper: check if a candidate building footprint overlaps any off-road fuel station, career branch, shop, real estate or apartment lot
  const overlapsFuelStation = (x: number, z: number, halfW: number, halfD: number) => {
    for (const fs of FUEL_STATIONS) {
      if (Math.abs(x - fs.x) < halfW + 22 && Math.abs(z - fs.z) < halfD + 20) {
        return true;
      }
    }
    return false;
  };

  const overlapsCareerBranch = (x: number, z: number, halfW: number, halfD: number) => {
    for (const cb of CAREER_JOBS) {
      if (Math.abs(x - cb.x) < halfW + 14 && Math.abs(z - cb.z) < halfD + 14) {
        return true;
      }
    }
    return false;
  };

  const overlapsShop = (x: number, z: number, halfW: number, halfD: number) => {
    for (const sh of ANTALYA_SHOPS) {
      const pad = sh.category === 'tekel' ? 21 : 14;
      if (Math.abs(x - sh.x) < halfW + pad && Math.abs(z - sh.z) < halfD + pad) {
        return true;
      }
    }
    return false;
  };

  const overlapsRealEstate = (x: number, z: number, halfW: number, halfD: number) =>
    Math.abs(x - REAL_ESTATE_OFFICE.x) < halfW + 14 &&
    Math.abs(z - REAL_ESTATE_OFFICE.z) < halfD + 14;

  const overlapsShowroom = (x: number, z: number, halfW: number, halfD: number) => {
    for (const gal of ANTALYA_AUTO_GALLERIES) {
      if (Math.abs(x - gal.x) < halfW + 22 && Math.abs(z - gal.z) < halfD + 24) {
        return true;
      }
    }
    return false;
  };

  const overlapsSanayi = (x: number, z: number, halfW: number, halfD: number) => {
    for (const sc of ANTALYA_SANAYI_COMPLEXES) {
      if (Math.abs(x - sc.x) < halfW + 38 && Math.abs(z - sc.z) < halfD + 44) {
        return true;
      }
    }
    return false;
  };

  const overlapsResidentialSite = (x: number, z: number, halfW: number, halfD: number) => {
    for (const site of ANTALYA_RESIDENTIAL_SITES) {
      if (
        Math.abs(x - site.x) < halfW + site.width * 0.5 + 4 &&
        Math.abs(z - site.z) < halfD + site.depth * 0.5 + 4
      ) {
        return true;
      }
    }
    return false;
  };

  const overlapsApartment = (x: number, z: number, halfW: number, halfD: number) => {
    for (const apt of ANTALYA_APARTMENTS) {
      if (Math.abs(x - apt.x) < halfW + 15 && Math.abs(z - apt.z) < halfD + 15) {
        return true;
      }
    }
    return false;
  };

  let blockCounter = 0;
  for (let xi = 0; xi < ROAD_X.length - 1; xi++) {
    for (let zi = 0; zi < ROAD_Z.length - 1; zi++) {
      const x1 = ROAD_X[xi] + roadWidth * 0.5 + 1.4;
      const x2 = ROAD_X[xi + 1] - roadWidth * 0.5 - 1.4;
      const z1 = ROAD_Z[zi] + roadWidth * 0.5 + 1.4;
      const z2 = ROAD_Z[zi + 1] - roadWidth * 0.5 - 1.4;
      const cx = (x1 + x2) * 0.5;
      const cz = (z1 + z2) * 0.5;
      const bw = x2 - x1;
      const bd = z2 - z1;

      // Sidewalk platform for this city block
      dummy.position.set(cx, 0.12, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw, 0.24, bd);
      dummy.updateMatrix();
      sidewalkMatrices.push(dummy.matrix.clone());

      // Signature Antalya Landmark Blocks (aligned to 11x11 boulevard indices where index 5 is x=0 / z=0)
      const isMarkAntalyaBlock = xi === 4 && zi === 4; // (-120..0, -110..0) Massive MarkAntalya AVM!
      const isKaleiciBlock = xi === 5 && zi === 6; // (0..120, 110..220) Üçkapılar + Deep Kaleiçi Maze + Yivli Minare
      const isKaleiciSouthBlock = xi === 5 && zi === 7; // (0..120, 220..330) Deep Kaleiçi South + Hıdırlık Kulesi + Yat Limanı Terrace
      const isSaatBlock = xi === 5 && zi === 5; // (0..120, 0..110) Saat Kulesi & Doğu Garajı
      const isAkvaryumBlock = xi === 3 && zi === 6; // (-240..-120, 110..220) Konyaaltı Akvaryum
      const is5MMigrosBlock = xi === 2 && zi === 6; // (-360..-240, 110..220) 5M Migros AVM!
      const isTerraCityBlock = xi === 6 && zi === 5; // (120..240, 0..110) Lara TerraCity AVM
      const isOtogarBlock = xi === 4 && zi === 2; // (-120..0, -330..-220) Kepez Otogar

      if ([POLICE_STATION, UNDERGROUND_DEALER].some(place => Math.abs(cx - place.x) < 1 && Math.abs(cz - place.z) < 1)) {
        continue; // Both blocks are built as dedicated facilities below.
      }

      if (Math.abs(cx - HOSPITAL.x) < 1 && Math.abs(cz - HOSPITAL.z) < 1) {
        worldGroup.add(buildHospital(colliders, disposables));
        continue;
      }

      if (isMarkAntalyaBlock) {
        const mallDef = ANTALYA_MALLS[0];
        const built = buildMarkAntalyaMall(mallDef, maxAniso, disposables);
        built.group.position.set(cx, 0.24, cz);
        worldGroup.add(built.group);

        // Colliders around MarkAntalya leaving south glazed vestibule walkable!
        colliders.push({ minX: cx - 39, maxX: cx + 39, minZ: cz - 32, maxZ: cz + 23 });
        colliders.push({ minX: cx - 39, maxX: cx - 10, minZ: cz + 22, maxZ: cz + 29.5 });
        colliders.push({ minX: cx + 10, maxX: cx + 39, minZ: cz + 22, maxZ: cz + 29.5 });
        colliders.push({ minX: cx - 10, maxX: cx + 10, minZ: cz + 28.4, maxZ: cz + 29.4, vehiclesOnly: true });
        colliders.push({ minX: cx - 10, maxX: cx + 10, minZ: cz + 28.4, maxZ: cz + 29.4, lockedId: mallDef.id });

        mallInstances.push({
          mall: mallDef,
          leftDoor: built.leftDoor,
          rightDoor: built.rightDoor,
          detailGroup: built.detailGroup,
          interiorLights: built.interiorLights,
          doorPos: { x: cx, z: cz + 29.6 },
          insideBounds: { minX: cx - 10, maxX: cx + 10, minZ: cz + 22.8, maxZ: cz + 29.8 },
          openProgress: 0,
        });
        continue;
      }

      if (isKaleiciBlock) {
        // Cobblestone Kaleiçi Ground Plaza
        const cobbleGround = new THREE.Mesh(
          new THREE.BoxGeometry(bw - 1, 0.08, bd - 1),
          new THREE.MeshStandardMaterial({ color: '#9D9282', roughness: 0.92 })
        );
        cobbleGround.position.set(cx, 0.27, cz);
        cobbleGround.receiveShadow = true;
        worldGroup.add(cobbleGround);

        // Iconic Open 3-Arched Hadrian's Gate (Üç Kapılar) at North Kaleiçi Entrance (x=54, z=129)
        const gateX = cx - 6;
        const gateZ = cz - 36;
        const gate = buildHadrianGate();
        gate.position.set(gateX, 0.24, gateZ);
        worldGroup.add(gate);

        // Colliders ONLY on the 4 Roman marble piers & flanking towers — all 3 arches 100% open to walk under!
        for (const px of [-8.4, -2.8, 2.8, 8.4]) {
          colliders.push({
            minX: gateX + px - 1.05,
            maxX: gateX + px + 1.05,
            minZ: gateZ - 2.3,
            maxZ: gateZ + 2.3,
          });
        }
        colliders.push({ minX: gateX - 16.8, maxX: gateX - 9.7, minZ: gateZ - 3.6, maxZ: gateZ + 3.6 });
        colliders.push({ minX: gateX + 9.7, maxX: gateX + 16.8, minZ: gateZ - 3.6, maxZ: gateZ + 3.6 });

        // Historic Yivli Minare landmark overlooking Kaleiçi square
        const yivli = buildYivliMinare();
        yivli.position.set(cx + 24, 0.24, cz + 14);
        worldGroup.add(yivli);
        colliders.push({ minX: cx + 20, maxX: cx + 28, minZ: cz + 10, maxZ: cz + 18 });

        // Deep Winding Kaleiçi Ottoman "Cumba" House Maze (clear of apt_kaleici @ 32,142 & taksi @ 94,132 & gate!)
        const cumbaSpecs: Array<[number, number, number, number, number, string, string]> = [
          [cx - 32, cz + 14, 11, 10, 8.5, '#F8F0E3', '#78350F'],
          [cx - 14, cz - 10, 10, 12, 8.8, '#F4E4D0', '#5C2D0C'],
          [cx - 14, cz + 28, 12, 10, 8.2, '#F7EFE2', '#78350F'],
          [cx + 12, cz - 14, 11, 10, 9.0, '#EFE0C9', '#6B3410'],
          [cx + 6, cz + 30, 12, 11, 8.6, '#F4E4D0', '#78350F'],
          [cx + 34, cz - 6, 10, 12, 9.2, '#F8F0E3', '#5C2D0C'],
          [cx + 34, cz + 30, 11, 10, 8.4, '#EFE0C9', '#78350F'],
          [cx - 32, cz + 34, 10, 10, 8.0, '#F7EFE2', '#6B3410'],
        ];
        for (const [hx, hz, hw, hd, hh, fc, tc] of cumbaSpecs) {
          const house = buildKaleiciCumbaHouse(hw, hd, hh, fc, tc);
          house.position.set(hx, 0.26, hz);
          worldGroup.add(house);
          colliders.push({
            minX: hx - hw * 0.5 - 0.5,
            maxX: hx + hw * 0.5 + 0.5,
            minZ: hz - hd * 0.5 - 0.5,
            maxZ: hz + hd * 0.5 + 0.5,
          });
        }

        // Citrus garden & stone archway inside Hesapçı Sokak
        citrusTreePositions.push([cx - 2, cz + 8], [cx + 16, cz + 2], [cx - 22, cz + 22]);
        continue;
      }

      if (isKaleiciSouthBlock) {
        // Deep Kaleiçi South Quarter (Hıdırlık Kulesi + Ottoman Cumba Alleys + Yat Limanı View)
        const cobbleGround = new THREE.Mesh(
          new THREE.BoxGeometry(bw - 1, 0.08, bd - 1),
          new THREE.MeshStandardMaterial({ color: '#9D9282', roughness: 0.92 })
        );
        cobbleGround.position.set(cx, 0.27, cz);
        cobbleGround.receiveShadow = true;
        worldGroup.add(cobbleGround);

        const hidirlik = buildHidirlikTower();
        hidirlik.position.set(cx + 22, 0.28, cz + 20);
        worldGroup.add(hidirlik);
        colliders.push({ minX: cx + 16, maxX: cx + 28, minZ: cz + 14, maxZ: cz + 26 });

        const southCumbas: Array<[number, number, number, number, number, string, string]> = [
          [cx - 26, cz - 26, 12, 10, 8.5, '#F8F0E3', '#78350F'],
          [cx + 4, cz - 24, 11, 11, 8.8, '#F4E4D0', '#5C2D0C'],
          [cx + 32, cz - 20, 12, 10, 9.0, '#EFE0C9', '#6B3410'],
          [cx - 10, cz - 2, 11, 12, 8.4, '#F7EFE2', '#78350F'],
          [cx + 22, cz - 2, 10, 10, 8.6, '#F4E4D0', '#78350F'],
          [cx - 10, cz + 26, 12, 10, 8.2, '#F8F0E3', '#5C2D0C'],
        ];
        for (const [hx, hz, hw, hd, hh, fc, tc] of southCumbas) {
          const house = buildKaleiciCumbaHouse(hw, hd, hh, fc, tc);
          house.position.set(hx, 0.28, hz);
          worldGroup.add(house);
          colliders.push({
            minX: hx - hw * 0.5 - 0.5,
            maxX: hx + hw * 0.5 + 0.5,
            minZ: hz - hd * 0.5 - 0.5,
            maxZ: hz + hd * 0.5 + 0.5,
          });
        }
        citrusTreePositions.push([cx + 4, cz + 18], [cx - 28, cz + 4]);
        continue;
      }

      if (isSaatBlock) {
        const saat = buildSaatKulesi();
        saat.position.set(cx - 4, 0.24, cz - 26);
        worldGroup.add(saat);

        // Authentic Doğu Garajı Kültür & Ticaret Merkezi + Nekropol Müzesi + Otobüs Peronları
        const doguComplex = buildAuthenticDoguGarajiComplex(maxAniso, disposables);
        doguComplex.position.set(cx + 18, 0.24, cz - 10);
        worldGroup.add(doguComplex);

        // Muratpaşa plaza building on south-east side (keeping 32,32 clear for Emlak!)
        dummy.position.set(cx + 10, 0.24 + 9.5, cz + 22);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(32, 19, 20);
        dummy.updateMatrix();
        buildingMatricesByMat[0].push(dummy.matrix.clone());

        colliders.push({ minX: cx - 9, maxX: cx + 1, minZ: cz - 31, maxZ: cz - 21 });
        colliders.push({ minX: cx - 2, maxX: cx + 38, minZ: cz - 26.5, maxZ: cz + 4.5 });
        colliders.push({ minX: cx - 6.5, maxX: cx + 26.5, minZ: cz + 11.5, maxZ: cz + 32.5 });
        continue;
      }

      if (isAkvaryumBlock) {
        const aq = buildAkvaryumLandmark();
        aq.position.set(cx, 0.24, cz);
        worldGroup.add(aq);
        colliders.push({ minX: cx - 19, maxX: cx + 19, minZ: cz - 10, maxZ: cz + 10 });
        continue;
      }

      if (is5MMigrosBlock) {
        const mallDef = ANTALYA_MALLS[1];
        const built = build5MMigrosMall(maxAniso, disposables);
        built.group.position.set(cx, 0.24, cz);
        worldGroup.add(built.group);

        colliders.push({ minX: cx - 34, maxX: cx + 34, minZ: cz - 26, maxZ: cz + 17 });
        colliders.push({ minX: cx - 34, maxX: cx - 9, minZ: cz + 16, maxZ: cz + 23.5 });
        colliders.push({ minX: cx + 9, maxX: cx + 34, minZ: cz + 16, maxZ: cz + 23.5 });
        colliders.push({ minX: cx - 9, maxX: cx + 9, minZ: cz + 22.4, maxZ: cz + 23.4, vehiclesOnly: true });
        colliders.push({ minX: cx - 9, maxX: cx + 9, minZ: cz + 22.4, maxZ: cz + 23.4, lockedId: mallDef.id });

        mallInstances.push({
          mall: mallDef,
          leftDoor: built.leftDoor,
          rightDoor: built.rightDoor,
          detailGroup: built.detailGroup,
          interiorLights: built.interiorLights,
          doorPos: { x: cx, z: cz + 23.4 },
          insideBounds: { minX: cx - 9, maxX: cx + 9, minZ: cz + 17.0, maxZ: cz + 23.6 },
          openProgress: 0,
        });
        continue;
      }

      if (isTerraCityBlock) {
        const mallDef = ANTALYA_MALLS[2];
        const built = buildTerraCityMall(maxAniso, disposables);
        built.group.position.set(cx, 0.24, cz);
        worldGroup.add(built.group);

        colliders.push({ minX: cx - 30, maxX: cx + 30, minZ: cz - 22, maxZ: cz + 15.2 });
        colliders.push({ minX: cx - 30, maxX: cx - 8, minZ: cz + 15, maxZ: cz + 21.5 });
        colliders.push({ minX: cx + 8, maxX: cx + 30, minZ: cz + 15, maxZ: cz + 21.5 });
        colliders.push({ minX: cx - 8, maxX: cx + 8, minZ: cz + 20.4, maxZ: cz + 21.4, vehiclesOnly: true });
        colliders.push({ minX: cx - 8, maxX: cx + 8, minZ: cz + 20.4, maxZ: cz + 21.4, lockedId: mallDef.id });

        mallInstances.push({
          mall: mallDef,
          leftDoor: built.leftDoor,
          rightDoor: built.rightDoor,
          detailGroup: built.detailGroup,
          interiorLights: built.interiorLights,
          doorPos: { x: cx, z: cz + 21.4 },
          insideBounds: { minX: cx - 8, maxX: cx + 8, minZ: cz + 15.2, maxZ: cz + 21.6 },
          openProgress: 0,
        });
        continue;
      }

      if (isOtogarBlock) {
        const oto = buildOtogarTerminal(maxAniso);
        oto.position.set(cx, 0.24, cz);
        worldGroup.add(oto);
        colliders.push({ minX: cx - 29, maxX: cx + 29, minZ: cz - 14, maxZ: cz + 14 });
        continue;
      }

      // Standard big Antalya city block: 2x2 perimeter apartments OR lush landscaped Antalya Park Square!
      const isParkSquare =
        (xi + zi) % 4 === 0 &&
        !overlapsFuelStation(cx, cz, 28, 24) &&
        !overlapsCareerBranch(cx, cz, 28, 24) &&
        !overlapsShop(cx, cz, 28, 24) &&
        !overlapsRealEstate(cx, cz, 28, 24) &&
        !overlapsShowroom(cx, cz, 28, 24) &&
        !overlapsSanayi(cx, cz, 28, 24) &&
        !overlapsApartment(cx, cz, 28, 24);
      if (isParkSquare) {
        dummy.position.set(cx, 0.26, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(bw - 10, 0.1, bd - 10);
        dummy.updateMatrix();
        parkMatrices.push(dummy.matrix.clone());

        // Cross-shaped stone walking promenades & central fountain plaza
        dummy.position.set(cx, 0.32, cz);
        dummy.scale.set(bw - 8, 0.06, 5.2);
        dummy.updateMatrix();
        parkPathMatrices.push(dummy.matrix.clone());

        dummy.position.set(cx, 0.32, cz);
        dummy.scale.set(5.2, 0.06, bd - 8);
        dummy.updateMatrix();
        parkPathMatrices.push(dummy.matrix.clone());

        parkFountainCenters.push([cx, cz]);

        // Decorative Antalya flower beds around the central plaza
        for (const [fx, fz] of [
          [-11, -11],
          [11, -11],
          [-11, 11],
          [11, 11],
        ]) {
          dummy.position.set(cx + fx, 0.42, cz + fz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(6.5, 0.28, 4.2);
          dummy.updateMatrix();
          flowerBedMatrices.push(dummy.matrix.clone());
        }

        // Tall Mediterranean Cypress trees (Selvi) at park corners & orange citrus trees along paths
        for (const [tx, tz] of [
          [-30, -24],
          [30, -24],
          [-30, 24],
          [30, 24],
          [-26, 0],
          [26, 0],
        ]) {
          cypressPositions.push([cx + tx, cz + tz]);
        }

        for (const [ox, oz] of [
          [-20, -15],
          [20, -15],
          [-20, 15],
          [20, 15],
          [0, -22],
          [0, 22],
        ]) {
          citrusTreePositions.push([cx + ox, cz + oz]);
        }
        for (const [bxOff, bzOff, rotY] of [
          [-9.5, -4, Math.PI / 2],
          [9.5, 4, -Math.PI / 2],
          [-4, -9.5, 0],
          [4, 9.5, Math.PI],
        ]) {
          dummy.position.set(cx + bxOff, 0.62, cz + bzOff);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.set(2.4, 0.45, 0.72);
          dummy.updateMatrix();
          parkBenchMatrices.push(dummy.matrix.clone());
        }

        // Neighborhood Children's Playground (Kaydırak + Salıncak + Tahterevalli) in park corner!
        const playground = buildPlaygroundSet();
        playground.position.set(cx + 22, 0.3, cz + 18);
        worldGroup.add(playground);
        continue;
      }

      const subOffsets: Array<[number, number]> = [
        [-bw * 0.25, -bd * 0.24],
        [bw * 0.25, -bd * 0.24],
        [-bw * 0.25, bd * 0.24],
        [bw * 0.25, bd * 0.24],
      ];

      for (let s = 0; s < subOffsets.length; s++) {
        blockCounter++;
        const [ox, oz] = subOffsets[s];
        const bx = cx + ox;
        const bz = cz + oz;
        const w = 24 + ((blockCounter * 5) % 9);
        const d = 21 + ((blockCounter * 7) % 8);

        // Never place a generic building on top of an off-road 07 Akaryakıt station, Career Branch, Market, Real Estate, Showroom, Sanayi or Rentable Apartment!
        if (
          overlapsFuelStation(bx, bz, w * 0.5, d * 0.5) ||
          overlapsCareerBranch(bx, bz, w * 0.5, d * 0.5) ||
          overlapsShop(bx, bz, w * 0.5, d * 0.5) ||
          overlapsRealEstate(bx, bz, w * 0.5, d * 0.5) ||
          overlapsShowroom(bx, bz, w * 0.5, d * 0.5) ||
          overlapsSanayi(bx, bz, w * 0.5, d * 0.5) ||
          overlapsResidentialSite(bx, bz, w * 0.5, d * 0.5) ||
          overlapsApartment(bx, bz, w * 0.5, d * 0.5)
        ) {
          continue;
        }

        // District-authentic building heights (low-rise historic Kaleiçi, taller modern Lara & Kundu)
        const isKaleiciZone = xi >= 4 && xi <= 5 && zi >= 6;
        const isLaraZone = xi >= 6 && zi >= 4;
        const baseH = isKaleiciZone ? 9 : isLaraZone ? 16 : 12;
        const h = baseH + ((blockCounter * 11) % (isKaleiciZone ? 7 : 15));

        const matIdx = isKaleiciZone
          ? blockCounter % 2 === 0
            ? 3
            : 1
          : isLaraZone
          ? 2 + (blockCounter % 2) * 2
          : blockCounter % facadeMats.length;

        dummy.position.set(bx, 0.24 + h * 0.5, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        buildingMatricesByMat[matIdx].push(dummy.matrix.clone());

        if (isKaleiciZone || (zi === 9 && s >= 2)) {
          dummy.position.set(bx, 0.24 + h + 2.1, bz);
          dummy.rotation.set(0, Math.PI / 4, 0);
          dummy.scale.set(Math.max(w, d) * 0.72, 4.2, Math.max(w, d) * 0.72);
          dummy.updateMatrix();
          pitchedRoofMatrices.push(dummy.matrix.clone());
        } else {
          dummy.position.set(bx, 0.24 + h + 0.35, bz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(w + 0.6, 0.7, d + 0.6);
          dummy.updateMatrix();
          flatRoofMatrices.push(dummy.matrix.clone());

          // Architectural rooftop stairwell penthouse
          const roofTopY = 0.24 + h + 0.7;
          dummy.position.set(bx - w * 0.16, roofTopY + 1.35, bz - d * 0.14);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(Math.min(6.4, w * 0.26), 2.7, Math.min(5.6, d * 0.25));
          dummy.updateMatrix();
          penthouseMatrices.push(dummy.matrix.clone());

          // Iconic Antalya rooftop solar water heaters (Güneş Enerjisi) facing south!
          for (const sxOff of [w * 0.16, -w * 0.02]) {
            const spx = bx + sxOff;
            const spz = bz + d * 0.18;
            dummy.position.set(spx, roofTopY + 0.9, spz);
            dummy.rotation.set(0.48, 0, 0);
            dummy.scale.set(2.4, 0.12, 2.0);
            dummy.updateMatrix();
            solarPanelMatrices.push(dummy.matrix.clone());

            dummy.position.set(spx, roofTopY + 1.65, spz - 0.85);
            dummy.rotation.set(0, 0, Math.PI / 2);
            dummy.scale.set(0.45, 2.3, 0.45);
            dummy.updateMatrix();
            solarTankMatrices.push(dummy.matrix.clone());
          }
        }

        // Ground-floor shop awning facing the adjacent street + projecting upper apartment balconies
        const awningMatIdx = blockCounter % awningMats.length;
        const faceSign = oz >= 0 ? 1 : -1;
        dummy.position.set(bx, 3.3, bz + faceSign * (d * 0.5 + 0.9));
        dummy.rotation.set(faceSign * 0.22, 0, 0);
        dummy.scale.set(w * 0.72, 0.32, 1.9);
        dummy.updateMatrix();
        awningMatricesByMat[awningMatIdx].push(dummy.matrix.clone());

        if (h >= 12) {
          for (let bf = 6.2; bf < h - 1.5; bf += 3.6) {
            dummy.position.set(bx, bf, bz + faceSign * (d * 0.5 + 0.55));
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(w * 0.56, 0.52, 1.1);
            dummy.updateMatrix();
            balconyMatrices.push(dummy.matrix.clone());
          }
        }

        colliders.push({
          minX: bx - w * 0.5 - 0.6,
          maxX: bx + w * 0.5 + 0.6,
          minZ: bz - d * 0.5 - 0.6,
          maxZ: bz + d * 0.5 + 0.6,
        });
      }
    }
  }

  // Commit batched InstancedMeshes for Sidewalks, Parks, Buildings, Roofs & Awnings!
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPyr = new THREE.ConeGeometry(1, 1, 4);
  disposables.push(unitBox, unitPyr);

  const buildInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    mats: THREE.Matrix4[],
    castShadow = false,
    receiveShadow = false
  ) => {
    if (mats.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    im.computeBoundingSphere();
    worldGroup.add(im);
  };

  buildInst(unitBox, sidewalkMat, sidewalkMatrices, false, true);
  buildInst(unitBox, parkGrassMat, parkMatrices, false, true);
  facadeMats.forEach((mat, i) =>
    buildInst(unitBox, mat, buildingMatricesByMat[i], true, true)
  );
  buildInst(unitBox, flatRoofMat, flatRoofMatrices);
  buildInst(unitPyr, roofTileMat, pitchedRoofMatrices);
  buildInst(unitBox, new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.78 }), penthouseMatrices);
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#1E3A5F', roughness: 0.22, metalness: 0.55 }),
    solarPanelMatrices
  );
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10);
  disposables.push(unitCyl);
  buildInst(
    unitCyl,
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.25, metalness: 0.75 }),
    solarTankMatrices
  );
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.82 }),
    parkBenchMatrices
  );
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#D6CFC2', roughness: 0.86 }),
    parkPathMatrices,
    false,
    true
  );
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.75 }),
    flowerBedMatrices
  );
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 }),
    balconyMatrices,
    true,
    true
  );
  awningMats.forEach((mat, i) => buildInst(unitBox, mat, awningMatricesByMat[i]));

  // Landscaped Mediterranean Fountains in Park Squares
  const fountainStoneMat = new THREE.MeshStandardMaterial({ color: '#E5DDD0', roughness: 0.72 });
  const fountainWaterMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.28,
    roughness: 0.14,
  });
  for (const [fx, fz] of parkFountainCenters) {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.85, 8), fountainStoneMat);
    basin.position.set(fx, 0.65, fz);
    worldGroup.add(basin);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.15, 8), fountainWaterMat);
    pool.position.set(fx, 1.05, fz);
    worldGroup.add(pool);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 2.3, 8), fountainStoneMat);
    pillar.position.set(fx, 1.85, fz);
    worldGroup.add(pillar);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.35, 8), fountainWaterMat);
    jet.position.set(fx, 3.4, fz);
    worldGroup.add(jet);
    colliders.push({ minX: fx - 4.8, maxX: fx + 4.8, minZ: fz - 4.8, maxZ: fz + 4.8 });
  }

  // Tall Slender Mediterranean Cypress Trees (Selvi Ağaçları)
  if (cypressPositions.length > 0) {
    const cyTrunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 2.2, 6);
    const cyConeGeo = new THREE.ConeGeometry(1.35, 7.4, 7);
    disposables.push(cyTrunkGeo, cyConeGeo);
    const cyTrunkMat = new THREE.MeshStandardMaterial({ color: '#6B4226', roughness: 0.9 });
    const cyFoliageMat = new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.78 });
    const cyTrunks = new THREE.InstancedMesh(cyTrunkGeo, cyTrunkMat, cypressPositions.length);
    const cyCones = new THREE.InstancedMesh(cyConeGeo, cyFoliageMat, cypressPositions.length);
    cypressPositions.forEach(([cxp, czp], i) => {
      dummy.position.set(cxp, 1.2, czp);
      dummy.rotation.set(0, i * 0.5, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cyTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cxp, 5.4, czp);
      dummy.scale.set(1, 1 + (i % 3) * 0.12, 1);
      dummy.updateMatrix();
      cyCones.setMatrixAt(i, dummy.matrix);
    });
    cyTrunks.instanceMatrix.needsUpdate = true;
    cyCones.instanceMatrix.needsUpdate = true;
    worldGroup.add(cyTrunks, cyCones);
  }

  // Antalya Citrus Orange Trees (Portakal Ağaçları) inside parks & Kaleiçi square
  if (citrusTreePositions.length > 0) {
    const cTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.6, 7);
    const cCrownGeo = new THREE.DodecahedronGeometry(1.85, 0);
    const cFruitGeo = new THREE.SphereGeometry(0.24, 6, 6);
    disposables.push(cTrunkGeo, cCrownGeo, cFruitGeo);
    const cTrunkMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.9 });
    const cCrownMat = new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.75 });
    const cFruitMat = new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.4 });

    const cTrunks = new THREE.InstancedMesh(cTrunkGeo, cTrunkMat, citrusTreePositions.length);
    const cCrowns = new THREE.InstancedMesh(cCrownGeo, cCrownMat, citrusTreePositions.length);
    const cFruits = new THREE.InstancedMesh(cFruitGeo, cFruitMat, citrusTreePositions.length * 4);

    citrusTreePositions.forEach(([tx, tz], i) => {
      dummy.position.set(tx, 1.4, tz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cTrunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 3.6, tz);
      dummy.scale.set(1.05, 0.92, 1.05);
      dummy.updateMatrix();
      cCrowns.setMatrixAt(i, dummy.matrix);

      for (let o = 0; o < 4; o++) {
        const ang = (o / 4) * Math.PI * 2 + i;
        dummy.position.set(tx + Math.cos(ang) * 1.4, 3.3 + (o % 2) * 0.55, tz + Math.sin(ang) * 1.4);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        cFruits.setMatrixAt(i * 4 + o, dummy.matrix);
      }
    });
    cTrunks.instanceMatrix.needsUpdate = true;
    cCrowns.instanceMatrix.needsUpdate = true;
    cFruits.instanceMatrix.needsUpdate = true;
    worldGroup.add(cTrunks, cCrowns, cFruits);
  }

  // Zebra Crosswalks (Yaya Geçitleri) on all 4 approaches to major Antalya intersections
  const crosswalkMats: THREE.Matrix4[] = [];
  for (const rx of ROAD_X) {
    for (const rz of ROAD_Z) {
      for (let s = -2; s <= 2; s++) {
        // North & South approaches
        for (const sz of [-9.4, 9.4]) {
          dummy.position.set(rx + s * 2.1, 0.064, rz + sz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.85, 0.02, 3.0);
          dummy.updateMatrix();
          crosswalkMats.push(dummy.matrix.clone());
        }
        // East & West approaches
        for (const sx of [-9.4, 9.4]) {
          dummy.position.set(rx + sx, 0.064, rz + s * 2.1);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(3.0, 0.02, 0.85);
          dummy.updateMatrix();
          crosswalkMats.push(dummy.matrix.clone());
        }
      }
    }
  }
  buildInst(
    unitBox,
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.8 }),
    crosswalkMats
  );

  // Live Working 3-Color NS & EW Cantilever Traffic Lights at key Antalya intersections!
  const tlPostMats: THREE.Matrix4[] = [];
  const tlArmMats: THREE.Matrix4[] = [];
  const tlBoxMats: THREE.Matrix4[] = [];
  const nsRedMats: THREE.Matrix4[] = [];
  const nsYellowMats: THREE.Matrix4[] = [];
  const nsGreenMats: THREE.Matrix4[] = [];
  const ewRedMats: THREE.Matrix4[] = [];
  const ewYellowMats: THREE.Matrix4[] = [];
  const ewGreenMats: THREE.Matrix4[] = [];

  for (let xi = 1; xi < ROAD_X.length - 1; xi++) {
    for (let zi = 1; zi < ROAD_Z.length - 1; zi++) {
      const rx = ROAD_X[xi];
      const rz = ROAD_Z[zi];

      // 1. North-South Gantry on SW corner facing both North & South traffic
      const nsPx = rx - 8.4;
      const nsPz = rz + 8.4;
      dummy.position.set(nsPx, 3.2, nsPz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.24, 6.4, 0.24);
      dummy.updateMatrix();
      tlPostMats.push(dummy.matrix.clone());

      dummy.position.set(nsPx + 2.6, 6.15, nsPz);
      dummy.scale.set(5.4, 0.2, 0.2);
      dummy.updateMatrix();
      tlArmMats.push(dummy.matrix.clone());

      const nsHeadX = nsPx + 4.5;
      dummy.position.set(nsHeadX, 5.65, nsPz);
      dummy.scale.set(0.58, 1.55, 0.44);
      dummy.updateMatrix();
      tlBoxMats.push(dummy.matrix.clone());

      for (const faceZ of [0.23, -0.23]) {
        dummy.position.set(nsHeadX, 6.12, nsPz + faceZ);
        dummy.scale.set(0.32, 0.32, 0.08);
        dummy.updateMatrix();
        nsRedMats.push(dummy.matrix.clone());

        dummy.position.set(nsHeadX, 5.65, nsPz + faceZ);
        dummy.updateMatrix();
        nsYellowMats.push(dummy.matrix.clone());

        dummy.position.set(nsHeadX, 5.18, nsPz + faceZ);
        dummy.updateMatrix();
        nsGreenMats.push(dummy.matrix.clone());
      }

      // 2. East-West Gantry on NE corner facing both East & West traffic
      const ewPx = rx + 8.4;
      const ewPz = rz - 8.4;
      dummy.position.set(ewPx, 3.2, ewPz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.24, 6.4, 0.24);
      dummy.updateMatrix();
      tlPostMats.push(dummy.matrix.clone());

      dummy.position.set(ewPx, 6.15, ewPz + 2.6);
      dummy.scale.set(0.2, 0.2, 5.4);
      dummy.updateMatrix();
      tlArmMats.push(dummy.matrix.clone());

      const ewHeadZ = ewPz + 4.5;
      dummy.position.set(ewPx, 5.65, ewHeadZ);
      dummy.scale.set(0.44, 1.55, 0.58);
      dummy.updateMatrix();
      tlBoxMats.push(dummy.matrix.clone());

      for (const faceX of [0.23, -0.23]) {
        dummy.position.set(ewPx + faceX, 6.12, ewHeadZ);
        dummy.scale.set(0.08, 0.32, 0.32);
        dummy.updateMatrix();
        ewRedMats.push(dummy.matrix.clone());

        dummy.position.set(ewPx + faceX, 5.65, ewHeadZ);
        dummy.updateMatrix();
        ewYellowMats.push(dummy.matrix.clone());

        dummy.position.set(ewPx + faceX, 5.18, ewHeadZ);
        dummy.updateMatrix();
        ewGreenMats.push(dummy.matrix.clone());
      }
    }
  }

  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.65 });
  buildInst(unitBox, darkMetalMat, tlPostMats);
  buildInst(unitBox, darkMetalMat, tlArmMats);
  buildInst(unitBox, new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.5 }), tlBoxMats);

  const trafficLightMats: TrafficLightMaterials = {
    nsRed: new THREE.MeshStandardMaterial({ color: '#7F1D1D', emissive: '#EF4444', emissiveIntensity: 0.08 }),
    nsYellow: new THREE.MeshStandardMaterial({ color: '#713F12', emissive: '#FACC15', emissiveIntensity: 0.08 }),
    nsGreen: new THREE.MeshStandardMaterial({ color: '#14532D', emissive: '#22C55E', emissiveIntensity: 1.8 }),
    ewRed: new THREE.MeshStandardMaterial({ color: '#7F1D1D', emissive: '#EF4444', emissiveIntensity: 1.8 }),
    ewYellow: new THREE.MeshStandardMaterial({ color: '#713F12', emissive: '#FACC15', emissiveIntensity: 0.08 }),
    ewGreen: new THREE.MeshStandardMaterial({ color: '#14532D', emissive: '#22C55E', emissiveIntensity: 0.08 }),
  };

  buildInst(unitBox, trafficLightMats.nsRed, nsRedMats);
  buildInst(unitBox, trafficLightMats.nsYellow, nsYellowMats);
  buildInst(unitBox, trafficLightMats.nsGreen, nsGreenMats);
  buildInst(unitBox, trafficLightMats.ewRed, ewRedMats);
  buildInst(unitBox, trafficLightMats.ewYellow, ewYellowMats);
  buildInst(unitBox, trafficLightMats.ewGreen, ewGreenMats);

  // Complete 3D Antalyakart Bus Stop Shelters (Tam Otobüs Durakları) along major boulevards
  const busSignTex = createShopSignTexture('ANTALYAKART · DURAK', '#0F172A', '#FACC15', maxAniso);
  disposables.push(busSignTex);
  const busStopSpots: Array<[number, number, number]> = [
    [-58, -9.8, 0],
    [58, 9.8, Math.PI],
    [-180, 9.8, Math.PI],
    [180, -9.8, 0],
    [-300, 9.8, Math.PI],
    [300, -9.8, 0],
    [-9.8, 32, Math.PI / 2],
    [9.8, -56, -Math.PI / 2],
    [-9.8, 165, Math.PI / 2],
    [-180, 540.2, 0],
    [60, 540.2, 0],
    [300, 540.2, 0],
    [-420, 540.2, 0],
    [180, 119.8, Math.PI],
  ];
  for (const [sx, sz, rotY] of busStopSpots) {
    const shelter = buildBusStopShelter(busSignTex);
    shelter.position.set(sx, 0.2, sz);
    shelter.rotation.y = rotY;
    worldGroup.add(shelter);
  }

  // Overhead EDS Speed Radar Gantries (EDS Hız Koridorları)
  for (const eds of EDS_RADAR_ZONES) {
    const arch = buildEdsRadarGantry(eds.limitKmh, maxAniso, disposables);
    arch.position.set(eds.x, 0, eds.z);
    if (eds.axis === 'x') {
      arch.rotation.y = Math.PI / 2;
    }
    worldGroup.add(arch);
  }

  // 4 Physical Antalya Career Branch Storefronts (Şubeye giderek işe başvurma noktaları!)
  for (const job of CAREER_JOBS) {
    const branch = buildCareerBranchOffice(
      job.companyTitle.toUpperCase(),
      job.badgeColor,
      maxAniso,
      disposables
    );
    branch.position.set(job.x, 0.22, job.z);
    if (job.id === 'kurye') branch.rotation.y = Math.PI / 2;
    else if (job.id === 'taksi') branch.rotation.y = Math.PI;
    else if (job.id === 'yemek') branch.rotation.y = Math.PI / 2;
    else if (job.id === 'lojistik') branch.rotation.y = Math.PI;
    worldGroup.add(branch);

    colliders.push({
      minX: job.x - 5.2,
      maxX: job.x + 5.2,
      minZ: job.z - 5.2,
      maxZ: job.z + 5.2,
    });
  }

  // 9 Walkable Branded Antalya Markets, Manav & 7/24 Tekel Bayileri (with flanking neighbor buildings!)
  for (const shop of ANTALYA_SHOPS) {
    const inst = buildWalkableShopStorefront(shop, maxAniso, disposables, colliders);
    worldGroup.add(inst.detailGroup.parent!);
    shopInstances.push(inst);
  }

  // Walkable 07 Akdeniz Emlak Office on Cumhuriyet Cd.
  const realEstateInstance = buildWalkableRealEstateOffice(maxAniso, disposables, colliders);
  worldGroup.add(realEstateInstance.detailGroup.parent!);

  // Walkable 07 Akdeniz Oto Galeri & Showroom in Lara (x=156, z=-80)
  const autoShowroomInstance = buildWalkableAutoShowroom(maxAniso, disposables, colliders);
  worldGroup.add(autoShowroomInstance.detailGroup.parent!);

  // Walkable & Drive-Up Akdeniz Sanayi Sitesi · Ekspertiz & Modifiye in Kepez (x=180, z=-275)
  const sanayiWorkshopInstance = buildWalkableSanayiWorkshop(maxAniso, disposables, colliders);
  worldGroup.add(sanayiWorkshopInstance.detailGroup.parent!);

  // 6 Walkable Antalya Residential Apartment Buildings (Lobby -> Flat Door -> Furnished Daire!)
  for (const apt of ANTALYA_APARTMENTS) {
    const aptInst = buildWalkableApartmentBuilding(apt, maxAniso, disposables, colliders);
    worldGroup.add(aptInst.detailGroup.parent!);
    apartmentInstances.push(aptInst);
  }

  // 3 Intercity Highway Exit Overhead Portals (D650 North, D400 West, D400 East) + Extended Highway Corridors & Tunnels!
  for (const exit of HIGHWAY_EXITS) {
    const gantry = buildHighwayExitGantry(exit, maxAniso, disposables);
    gantry.position.set(exit.x, 0.04, exit.z);
    gantry.rotation.y = exit.rotY;
    worldGroup.add(gantry);
  }
  buildIntercityHighways(worldGroup, asphaltTex, maxAniso, disposables, colliders);

  // Parked Realistic Varied Roadside Vehicles (07 Taksi, SUV, Hatchback, Dolmuş, Sedan, Büyükşehir Otobüs)
  const parkedCarSpecs: Array<[number, number, number, string, TrafficVehicleType]> = [
    [-8.2, 55, 0, '#E2E8F0', 'suv'],
    [8.2, 55, Math.PI, '#FACC15', 'taxi'],
    [-34, 8.2, -Math.PI / 2, '#DC2626', 'hatchback'],
    [50, -8.2, Math.PI / 2, '#1D4ED8', 'sedan'],
    [-174, 8.2, -Math.PI / 2, '#F8FAFC', 'minibus'],
    [162, -8.2, Math.PI / 2, '#64748B', 'suv'],
    [-8.2, 175, 0, '#FACC15', 'taxi'],
    [8.2, -35, Math.PI, '#334155', 'hatchback'],
    [-78, 541.4, Math.PI / 2, '#0EA5E9', 'suv'],
    [94, 541.4, Math.PI / 2, '#F8FAFC', 'bus'],
    [-310, 541.4, Math.PI / 2, '#FACC15', 'taxi'],
    [320, 541.4, Math.PI / 2, '#10B981', 'sedan'],
  ];
  for (const [px, pz, rotY, col, vType] of parkedCarSpecs) {
    const parked = buildTrafficCar(col, vType === 'taxi', vType === 'van', vType);
    parked.position.set(px, 0.06, pz);
    parked.rotation.y = rotY;
    worldGroup.add(parked);
  }

  // Hurma–Konyaaltı & Lara Beach Umbrellas & Wooden Sea Pier (Konyaaltı İskelesi)
  const umbrellaPoleMats: THREE.Matrix4[] = [];
  const umbrellaTopMats: THREE.Matrix4[] = [];
  for (let bx = -560; bx <= 560; bx += 26) {
    for (const bz of [578, 594]) {
      dummy.position.set(bx + (bz % 7), 1.35, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.08, 2.7, 0.08);
      dummy.updateMatrix();
      umbrellaPoleMats.push(dummy.matrix.clone());

      dummy.position.set(bx + (bz % 7), 2.75, bz);
      dummy.scale.set(2.3, 0.75, 2.3);
      dummy.updateMatrix();
      umbrellaTopMats.push(dummy.matrix.clone());
    }
  }
  buildInst(unitBox, new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 }), umbrellaPoleMats);
  const umbTopGeo = new THREE.ConeGeometry(1, 1, 7);
  disposables.push(umbTopGeo);
  const umbInst = new THREE.InstancedMesh(
    umbTopGeo,
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.6 }),
    umbrellaTopMats.length
  );
  const umbColors = ['#0EA5E9', '#F59E0B', '#EF4444', '#10B981', '#F8FAFC'];
  const umbTint = new THREE.Color();
  umbrellaTopMats.forEach((m, i) => {
    umbInst.setMatrixAt(i, m);
    umbTint.set(umbColors[i % umbColors.length]);
    umbInst.setColorAt(i, umbTint);
  });
  umbInst.instanceMatrix.needsUpdate = true;
  if (umbInst.instanceColor) umbInst.instanceColor.needsUpdate = true;
  worldGroup.add(umbInst);

  // Wooden Konyaaltı Pier jutting into the Mediterranean
  const pierWoodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.85 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.45, 52), pierWoodMat);
  pierDeck.position.set(-180, 0.95, 634);
  worldGroup.add(pierDeck);
  const pierHead = new THREE.Mesh(new THREE.BoxGeometry(15, 0.48, 12), pierWoodMat);
  pierHead.position.set(-180, 0.96, 662);
  worldGroup.add(pierHead);

  // 5. Off-Road Expanded 07 Akaryakıt Fuel Station Complexes + Düden Coastal Waterfall Landmark
  for (const fs of FUEL_STATIONS) {
    const station = buildExpandedFuelStationLot(maxAniso);
    station.position.set(fs.x, 0.24, fs.z);
    const facing = getRoadFacing(fs);
    station.rotation.y = facing.rotation;
    // Extend the local +Z entrance to the edge of the nearest road.
    const length = Math.max(0, facing.distance - ROAD_WIDTH / 2 - 22);
    if (length > 0) {
      const geometry = new THREE.BoxGeometry(18, 0.15, length + 1);
      const material = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
      disposables.push(geometry, material);
      const connection = new THREE.Mesh(geometry, material);
      connection.position.set(0, 0.075, 22 + length / 2);
      station.add(connection);
    }
    worldGroup.add(station);
    // Rotate the market footprint together with the station.
    const corners = [[-13.4, -13.8], [7.2, -13.8], [-13.4, -6.8], [7.2, -6.8]]
      .map(([x, z]) => ({ x: fs.x + x * Math.cos(facing.rotation) + z * Math.sin(facing.rotation),
                          z: fs.z - x * Math.sin(facing.rotation) + z * Math.cos(facing.rotation) }));
    colliders.push({
      minX: Math.min(...corners.map((p) => p.x)), maxX: Math.max(...corners.map((p) => p.x)),
      minZ: Math.min(...corners.map((p) => p.z)), maxZ: Math.max(...corners.map((p) => p.z)),
    });
  }

  const duden = buildDudenWaterfall();
  duden.position.set(345, 0, 568);
  worldGroup.add(duden);

  // 6. Iconic Antalya Palm Trees (InstancedMesh along Sahil Yolu, Atatürk Cd. & Cumhuriyet Cd.)
  const palmPositions: Array<[number, number, number]> = [];
  for (let x = -580; x <= 580; x += 28) {
    palmPositions.push([x, 561, 0.92 + ((Math.abs(x) * 13) % 24) * 0.01]);
    const nearV = ROAD_X.some((rx) => Math.abs(x - rx) < 13);
    if (!nearV) {
      palmPositions.push([x, 9.6, 0.9 + ((Math.abs(x) * 7) % 18) * 0.01]);
      palmPositions.push([x, -9.6, 0.94 + ((Math.abs(x) * 11) % 18) * 0.01]);
      palmPositions.push([x, 119.6, 0.92]);
    }
  }
  for (let z = -530; z <= 530; z += 30) {
    const nearH = ROAD_Z.some((rz) => Math.abs(z - rz) < 13);
    if (!nearH) {
      palmPositions.push([-9.6, z, 0.96]);
      palmPositions.push([9.6, z, 1.02]);
      palmPositions.push([-249.6, z, 0.98]);
      palmPositions.push([249.6, z, 0.94]);
    }
  }

  // Keep the ambulance/vehicle driveway unobstructed by roadside furniture.
  for (let i = palmPositions.length - 1; i >= 0; i--) {
    if (isHospitalDriveway(palmPositions[i][0], palmPositions[i][1]) || isSafetyDriveway(palmPositions[i][0], palmPositions[i][1])) palmPositions.splice(i, 1);
  }
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 6.4, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8C6239', roughness: 0.92 });
  const frondGeo = new THREE.BoxGeometry(0.64, 0.14, 3.2);
  const crownMat = new THREE.MeshStandardMaterial({ color: '#1E824C', roughness: 0.72 });
  disposables.push(trunkGeo, frondGeo);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmPositions.length);
  const frondsPerPalm = 6;
  const crownInst = new THREE.InstancedMesh(
    frondGeo,
    crownMat,
    palmPositions.length * frondsPerPalm
  );
  const tint = new THREE.Color();

  palmPositions.forEach(([px, pz, scale], idx) => {
    dummy.position.set(px, 3.2 * scale, pz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.set(0, idx * 1.1, 0.04);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    const crownY = 6.3 * scale;
    for (let f = 0; f < frondsPerPalm; f++) {
      const a = (f / frondsPerPalm) * Math.PI * 2 + (idx % 3) * 0.35;
      const dist = 1.48 * scale;
      dummy.position.set(
        px + Math.sin(a) * dist,
        crownY - 0.18 * scale,
        pz + Math.cos(a) * dist
      );
      dummy.rotation.set(0.38, a, 0);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      const instIdx = idx * frondsPerPalm + f;
      crownInst.setMatrixAt(instIdx, dummy.matrix);
      tint.setHSL(0.36 + ((idx + f) % 4) * 0.014, 0.58, 0.28 + (f % 3) * 0.04);
      crownInst.setColorAt(instIdx, tint);
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  worldGroup.add(trunkInst, crownInst);

  // 7. Streetlamps + Soft Warm Night Asphalt Light Pools along all 11x11 avenues (InstancedMesh)
  // Filtered against all palm trees so no streetlamp ever intersects a palm tree!
  const rawLampObjs: Array<{ x: number; z: number }> = [];
  for (const rz of ROAD_Z) {
    for (let x = -580; x <= 580; x += 48) {
      if (!ROAD_X.some((rx) => Math.abs(x - rx) < 12)) {
        rawLampObjs.push({ x, z: rz - 8.2 });
      }
    }
  }
  for (const rx of ROAD_X) {
    for (let z = -530; z <= 530; z += 52) {
      if (!ROAD_Z.some((rz) => Math.abs(z - rz) < 12)) {
        rawLampObjs.push({ x: rx + 8.2, z });
      }
    }
  }
  const treePositions = [
    ...palmPositions.map(([x, z]) => ({ x, z })),
    ...cypressPositions.map(([x, z]) => ({ x, z })),
    ...citrusTreePositions.map(([x, z]) => ({ x, z })),
  ];
  const filteredLamps = filterNonOverlappingLamps(rawLampObjs, treePositions, 4.8)
    .filter(lamp => !isHospitalDriveway(lamp.x, lamp.z) && !isSafetyDriveway(lamp.x, lamp.z));
  const lampPositions: Array<[number, number]> = filteredLamps.map((l) => [l.x, l.z]);

  const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6.8, 6);
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.45,
    metalness: 0.6,
  });
  const bulbGeo = new THREE.SphereGeometry(0.32, 8, 8);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#FBBF24',
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const poolGeo = new THREE.PlaneGeometry(14, 14);
  poolGeo.rotateX(-Math.PI / 2);
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: lampPoolTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(poleGeo, bulbGeo, poolGeo);

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampPositions.length);
  const poolInst = new THREE.InstancedMesh(poolGeo, lampPoolMat, lampPositions.length);

  lampPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 3.4, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 6.9, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 0.075, lz);
    dummy.updateMatrix();
    poolInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poolInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  poolInst.computeBoundingSphere();
  worldGroup.add(poleInst, bulbInst, poolInst);

  // 8. Phase 2 Signature Antalya Scenic & Historic Landmarks (Kaleiçi Yat Limanı, Konyaaltı Varyant, Kepez Düden Şelalesi)
  buildSafetyPlaces(worldGroup, disposables, colliders);
  buildPhase2AntalyaLandmarks(worldGroup);

  // 9. Phase 3 Outer Antalya District Terminals & Intercity Hubs (Kemer/Kumluca D400, Serik/Alanya D400, Korkuteli/Çubuk Beli D650)
  buildPhase3OuterDistrictTerminals(worldGroup);
  buildOuterDistricts(worldGroup, disposables, colliders);

  // 10. Step 1 Overhaul: 3 Multi-Shop Sanayi Complexes, 3 Multi-Tier Auto Galleries & 8 Walled Residential Gated Communities (Siteler)
  buildMultiShopSanayiComplexes(worldGroup, maxAniso, disposables, colliders);
  buildAdditionalAutoGalleries(worldGroup, maxAniso, disposables);
  buildWalledResidentialSitesAndGardens(worldGroup, {
    geometries: disposables as unknown as THREE.BufferGeometry[],
    materials: disposables as unknown as THREE.Material[],
    textures: disposables as unknown as THREE.Texture[],
  }, colliders);

  return {
    worldGroup,
    colliders,
    routeTexture,
    seaMesh,
    nightFacadeMats: facadeMats,
    lampBulbMat,
    lampPoolMat,
    trafficLightMats,
    shopInstances,
    realEstateInstance,
    autoShowroomInstance,
    sanayiWorkshopInstance,
    apartmentInstances,
    mallInstances,
    disposables,
  };
}
