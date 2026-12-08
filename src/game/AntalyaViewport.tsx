import { remainingRouteDistance } from './navigation/routeDistance';
import { POLICE_EVENT, POLICE_PATROLS } from './interactions/security';
import { ACCIDENT_EVENT, sweptDistance } from './interactions/accidents';
import { PhoneCameraFeed, PHONE_CAMERA_EVENT, type PhoneCameraRequest } from './phone/camera';
import { RearViewMirrors } from './vehicles/rearViewMirrors';
import { HORN_EVENT, hearsHorn, requestHorn } from './interactions/horn';
import { steeringWheelTarget } from './vehicles/steering';
import { getOuterDistrictAt } from './districts/outerDistrictsData';
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ANTALYA_APARTMENTS,
  ANTALYA_MALLS,
  ANTALYA_SHOPS,
  AUTO_SHOWROOM,
  CAREER_JOBS,
  CITY_BOUNDS,
  EDS_RADAR_ZONES,
  FUEL_STATIONS,
  getDistrictAt,
  HIGHWAY_CORRIDORS,
  HIGHWAY_EXITS,
  REAL_ESTATE_OFFICE,
  RIGHT_LANE_OFFSET,
  ROAD_X,
  ROAD_Z,
  SANAYI_WORKSHOP,
} from './antalyaData';
import {
  ANTALYA_AUTO_GALLERIES,
  ANTALYA_SANAYI_COMPLEXES,
} from './buildings/buildingsData';
import { CITY_SIDEWALK_PEDESTRIAN_SPECS, distributeSidewalkPedestrians } from './details/cityDetailsBuilder';
import { soundEngine } from './audio';
import {
  buildAntalyaWorld,
  BuildingCollider,
  WorldApartmentInstance,
  WorldMallInstance,
  WorldShopInstance,
} from './cityBuilder';
import {
  computeAutoGear,
  computeProgressiveSteer,
  computeTurnGuidance,
  computeVehicleRpm,
  distance2D,
  findRoadPath,
  getDayNightLighting,
  getEffectiveClockMinutes,
  getHighwayCorridorAt,
  getOperatingStatus,
  getShopOperatingType,
  getStreetNameAt,
  getTrafficLightState,
  isWeatherRaining,
  offsetPathToRightLane,
  shiftManualGear,
  stepVehicleLongitudinal,
} from './rules';
import {
  ActiveDelivery,
  ApartmentListing,
  CameraMode,
  CareerId,
  ControlInputs,
  EffectiveVehicleStats,
  GameScreenState,
  GameSettings,
  GearValue,
  HeldItemId,
  LiveTelemetry,
  OuterHubId,
  ShopDefinition,
  ShopId,
  TrafficVehicleType,
  Vec2,
  VehicleId,
} from './types';
import { OUTER_DISTRICT_HUBS } from './phase3Data';
import {
  buildCourierCharacter,
  buildPedestrian,
  buildPlayerVehicle,
  buildTrafficCar,
  CourierHeldPropType,
  PedestrianAppearance,
  PedestrianRig,
  poseCockpitArm,
  ProceduralVehicleRig,
} from './vehicleBuilder';

export interface AntalyaViewportHandle {
  teleportToGarage: () => void;
  setFuel: (liters: number) => void;
  triggerInteract: () => void;
  toggleOnFoot: () => void;
  exitShop: () => void;
  exitApartment: () => void;
  shiftGear: (delta: -1 | 1) => void;
  toggleHeadlights: () => void;
  toggleWipers: () => void;
  resetPovLook: () => void;
}

interface AntalyaViewportProps {
  screenState: GameScreenState;
  tabletOpen: boolean;
  settingsOpen: boolean;
  shopModalOpen: boolean;
  realEstateModalOpen: boolean;
  showroomModalOpen: boolean;
  sanayiModalOpen: boolean;
  mallModalOpen: boolean;
  phase3ModalOpen: boolean;
  vehicleId: VehicleId;
  customPaintHex?: string;
  customRimHex?: string;
  customTintHex?: string;
  customPlateText?: string;
  heldItem: HeldItemId | null;
  rentedApartmentId: string | null;
  hiredDriversCount: number;
  vehicleStats: EffectiveVehicleStats;
  initialFuelL: number;
  gameClockMinutes: number;
  settings: GameSettings;
  activeDelivery: ActiveDelivery | null;
  branchWaypoint: Vec2 | null;
  cameraMode: CameraMode;
  touchInputsRef: React.MutableRefObject<ControlInputs>;
  controllerRef: React.MutableRefObject<AntalyaViewportHandle | null>;
  onTelemetry: (telemetry: LiveTelemetry) => void;
  onFuelChange: (fuelL: number) => void;
  onReachTarget: () => void;
  onCargoDamage: (damagePct: number) => void;
  onVehicleCollisionWear: (damagePct: number, dirtPct: number) => void;
  onToggleTablet: () => void;
  onTogglePause: () => void;
  onCycleCamera: () => void;
  onQuickRefuel: () => void;
  onEdsFine: (amount: number, radarName: string) => void;
  onInteractCareerBranch: (careerId: Exclude<CareerId, 'unemployed'>) => void;
  onOpenShopModal: (shopId: ShopId, zone: 'shelf' | 'cashier') => void;
  onOpenRealEstate: () => void;
  onOpenShowroom: (initialVehicleId?: VehicleId, galleryId?: string | null) => void;
  onOpenSanayi: (initialZone?: 'ekspertiz' | 'boya_modifiye' | 'yikama', complexId?: string | null) => void;
  onOpenMallModal: (mallId: string) => void;
  onOpenPhase3Modal: (hubId: OuterHubId | null) => void;
  onTakeHighwayRest: (restStopName: string) => void;
  onSleepAtHome: () => void;
  onConsumeHeldItem: () => void;
  onToggleFullMap: () => void;
  onNotify: (title: string, subtitle?: string) => void;
}

interface TrafficAgent {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  laneCoord: number;
  pos: number;
  dir: 1 | -1;
  baseSpeed: number;
  currentSpeed: number;
  isCompanyVan: boolean;
  hornTimer: number;
  previousX: number;
  previousZ: number;
}

interface PedestrianAgent {
  rig: PedestrianRig;
  axis: 'x' | 'z';
  fixedCoord: number;
  pos: number;
  minPos: number;
  maxPos: number;
  dir: 1 | -1;
  speed: number;
  walkPhase: number;
  mode: 'stroll' | 'entering_shop' | 'browsing_shop' | 'exiting_shop';
  targetShopIndex: number | null;
  worldX: number;
  worldZ: number;
  browseTimer: number;
  shopCooldown: number;
  hornTimer: number;
  hornX: number;
  hornZ: number;
  fallTimer: number;
}

// Reusable scratch math objects (Zero GC inside render loop)
const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _ikLeft = new THREE.Vector3();
const _ikRightWheel = new THREE.Vector3();
const _ikGear = new THREE.Vector3();
const _ikRightFinal = new THREE.Vector3();
const _cockpitInvMat = new THREE.Matrix4();
const _cockpitInvQ = new THREE.Quaternion();
const _ikQuatL = new THREE.Quaternion();
const _ikQuatR = new THREE.Quaternion();
const _skyCol = new THREE.Color();
const _fogCol = new THREE.Color();
const _sunCol = new THREE.Color();
const _hemiNightSky = new THREE.Color('#1E3A5F');
const _hemiNightGround = new THREE.Color('#0B1120');

function buildRouteRibbonGeometry(points: Vec2[], width: number = 2.5): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  if (points.length < 2) return geo;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vAccum = 0;
  let vertOffset = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.4) continue;

    const nx = (-dz / segLen) * (width * 0.5);
    const nz = (dx / segLen) * (width * 0.5);
    const y = 0.22;

    const v0 = vAccum / 5.5;
    vAccum += segLen;
    const v1 = vAccum / 5.5;

    positions.push(
      a.x - nx, y, a.z - nz,
      a.x + nx, y, a.z + nz,
      b.x - nx, y, b.z - nz,
      b.x + nx, y, b.z + nz
    );
    uvs.push(0, v0, 1, v0, 0, v1, 1, v1);
    indices.push(
      vertOffset, vertOffset + 1, vertOffset + 2,
      vertOffset + 1, vertOffset + 3, vertOffset + 2
    );
    vertOffset += 4;
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const AntalyaViewport: React.FC<AntalyaViewportProps> = ({
  screenState,
  tabletOpen,
  settingsOpen,
  shopModalOpen,
  realEstateModalOpen,
  showroomModalOpen,
  sanayiModalOpen,
  mallModalOpen,
  phase3ModalOpen,
  vehicleId,
  customPaintHex,
  customRimHex,
  customTintHex,
  customPlateText,
  heldItem,
  rentedApartmentId,
  hiredDriversCount,
  vehicleStats,
  initialFuelL,
  gameClockMinutes,
  settings,
  activeDelivery,
  branchWaypoint,
  cameraMode,
  touchInputsRef,
  controllerRef,
  onTelemetry,
  onFuelChange,
  onReachTarget,
  onCargoDamage,
  onVehicleCollisionWear,
  onToggleTablet,
  onTogglePause,
  onCycleCamera,
  onQuickRefuel,
  onEdsFine,
  onInteractCareerBranch,
  onOpenShopModal,
  onOpenRealEstate,
  onOpenShowroom,
  onOpenSanayi,
  onOpenMallModal,
  onOpenPhase3Modal,
  onTakeHighwayRest,
  onSleepAtHome,
  onConsumeHeldItem,
  onToggleFullMap,
  onNotify,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = React.useState(false);

  const propsRef = useRef({
    screenState,
    tabletOpen,
    settingsOpen,
    shopModalOpen,
    realEstateModalOpen,
    showroomModalOpen,
    sanayiModalOpen,
    mallModalOpen,
    phase3ModalOpen,
    vehicleId,
    customPaintHex,
    customRimHex,
    customTintHex,
    customPlateText,
    heldItem,
    rentedApartmentId,
    hiredDriversCount,
    vehicleStats,
    gameClockMinutes,
    settings,
    activeDelivery,
    branchWaypoint,
    cameraMode,
    onTelemetry,
    onFuelChange,
    onReachTarget,
    onCargoDamage,
    onVehicleCollisionWear,
    onToggleTablet,
    onTogglePause,
    onCycleCamera,
    onQuickRefuel,
    onEdsFine,
    onInteractCareerBranch,
    onOpenShopModal,
    onOpenRealEstate,
    onOpenShowroom,
    onOpenSanayi,
    onOpenMallModal,
    onOpenPhase3Modal,
    onTakeHighwayRest,
    onSleepAtHome,
    onConsumeHeldItem,
    onToggleFullMap,
    onNotify,
  });
  propsRef.current = {
    screenState,
    tabletOpen,
    settingsOpen,
    shopModalOpen,
    realEstateModalOpen,
    showroomModalOpen,
    sanayiModalOpen,
    mallModalOpen,
    phase3ModalOpen,
    vehicleId,
    customPaintHex,
    customRimHex,
    customTintHex,
    customPlateText,
    heldItem,
    rentedApartmentId,
    hiredDriversCount,
    vehicleStats,
    gameClockMinutes,
    settings,
    activeDelivery,
    branchWaypoint,
    cameraMode,
    onTelemetry,
    onFuelChange,
    onReachTarget,
    onCargoDamage,
    onVehicleCollisionWear,
    onToggleTablet,
    onTogglePause,
    onCycleCamera,
    onQuickRefuel,
    onEdsFine,
    onInteractCareerBranch,
    onOpenShopModal,
    onOpenRealEstate,
    onOpenShowroom,
    onOpenSanayi,
    onOpenMallModal,
    onOpenPhase3Modal,
    onTakeHighwayRest,
    onSleepAtHome,
    onConsumeHeldItem,
    onToggleFullMap,
    onNotify,
  };

  const fuelRef = useRef(initialFuelL);
  useEffect(() => {
    if (Math.abs(fuelRef.current - initialFuelL) > 1.5) {
      fuelRef.current = initialFuelL;
    }
  }, [initialFuelL]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.dataset.testid = 'antalya-canvas';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8ECAE6');
    const sceneFog = new THREE.Fog(
      '#A8D8EE',
      isSoftwareGl ? 130 : 165,
      isSoftwareGl ? 360 : 580
    );
    scene.fog = sceneFog;

    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmremGenerator.dispose();
    }

    const rearViewMirrors = new RearViewMirrors();
    const phoneCamera = new PhoneCameraFeed();
    let phoneCameraRequest: PhoneCameraRequest | null = null;
    const onPhoneCamera = (event: Event) => { phoneCameraRequest = (event as CustomEvent<PhoneCameraRequest | null>).detail; };
    window.addEventListener(PHONE_CAMERA_EVENT, onPhoneCamera);

    const camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      isSoftwareGl ? 390 : 1250
    );

    const hemi = new THREE.HemisphereLight('#BCE7FA', '#9A8366', 0.56);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFEED0', 1.32);
    sun.position.set(140, 180, 110);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 520;
    const d = 180;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight('#7DD3FC', 0.42);
    rimLight.position.set(-120, 80, -140);
    scene.add(rimLight);

    // Real automotive SpotLight casting warm beam onto buildings/palms ahead on GPU devices
    const carHeadSpot = !isSoftwareGl
      ? new THREE.SpotLight('#FFF4D2', 0, 56, 0.58, 0.72, 1.35)
      : null;
    const carHeadTarget = new THREE.Object3D();
    if (carHeadSpot) {
      scene.add(carHeadSpot);
      scene.add(carHeadTarget);
      carHeadSpot.target = carHeadTarget;
    }

    // Subtle starry sky dome visible at night
    const starPositions = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = 0.14 + ((i * 29) % 100) * 0.011;
      const r = 560;
      starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPositions[i * 3 + 1] = Math.sin(phi) * r + 40;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#F8FAFC',
      size: 2.8,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const world = buildAntalyaWorld(renderer);
    scene.add(world.worldGroup);

    // 3D Antalya Rain Streaks (LineSegments, 1 draw call, follows player smoothly when raining!)
    const rainCount = 340;
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 20;
      const rz = (Math.random() - 0.5) * 44;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.14;
      rainPositions[i * 6 + 4] = ry - 0.85;
      rainPositions[i * 6 + 5] = rz - 0.1;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: '#CBEAFE',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const rainPoints = new THREE.LineSegments(rainGeo, rainMat);
    rainPoints.visible = false;
    scene.add(rainPoints);

    // Build Player Vehicle (spawned cleanly in the RIGHT-HAND southbound lane of Cumhuriyet Cd.)
    let currentVehicleId: VehicleId = propsRef.current.vehicleId;
    let currentPaintHex = propsRef.current.customPaintHex;
    let currentRimHex = propsRef.current.customRimHex;
    let currentTintHex = propsRef.current.customTintHex;
    let currentPlateText = propsRef.current.customPlateText;
    let playerRig: ProceduralVehicleRig = buildPlayerVehicle(
      currentVehicleId,
      currentPaintHex,
      currentRimHex,
      currentTintHex,
      currentPlateText
    );
    const carState = {
      x: -RIGHT_LANE_OFFSET,
      z: 38,
      heading: Math.PI,
      speed: 0,
      prevSpeed: 0,
      throttleSmooth: 0,
      brakeSmooth: 0,
      reverseHoldSec: 0,
      steerAngle: 0,
      steeringWheelAngle: 0,
      wheelSpin: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      trauma: 0,
      collisionCooldown: 0,
      targetCooldown: 0,
      edsCooldown: 0,
      manualGear: 1 as GearValue,
      activeGear: 0 as GearValue,
      prevActiveGear: 0 as GearValue,
      gearShiftAnimTimer: 0,
      gearSoundCooldown: 0,
      phoneHoldBlend: 0,
      headlightsOn: propsRef.current.settings.timePreset === 'night',
      headlightsUserTouched: false,
      wipersOn: false,
      wiperPhase: 0,
      povLookYaw: 0,
      povLookPitch: 0,
      povTargetYaw: 0,
      povTargetPitch: 0,
      isDraggingLook: false,
      lastDragX: 0,
      lastDragY: 0,
    };
    playerRig.group.position.set(carState.x, 0, carState.z);
    playerRig.group.rotation.y = carState.heading;
    rearViewMirrors.attach(playerRig.cockpit.group);
    scene.add(playerRig.group);

    // Build On-Foot Courier Character
    const courierRig = buildCourierCharacter();
    courierRig.group.visible = false;
    scene.add(courierRig.group);

    const footState = {
      active: false,
      x: carState.x - 2.2,
      z: carState.z,
      heading: carState.heading,
      walkPhase: 0,
      stepDistAccum: 0,
      isSprinting: false,
      phoneHoldBlend: 0,
      fallTimer: 0,
      accidentCooldown: 0,
      policeWait: 0,
      policeCooldown: 0,
    };

    const doorAnim = {
      mode: 'idle' as 'idle' | 'exiting' | 'entering',
      t: 0,
      duration: 0.72,
      fromX: 0,
      fromZ: 0,
      toX: 0,
      toZ: 0,
      rpmSmooth: 0.9,
      gearPitchSmooth: 0,
      gearRollSmooth: 0,
    };

    // Detailed & Varied AI Traffic Fleet (Taxis, KL08 Buses, Dolmuş, SUVs, Hatchbacks, Sedans & Fleet Vans)
    const trafficPalette = ['#EF4444', '#F8FAFC', '#334155', '#3B82F6', '#F97316', '#10B981', '#E2E8F0'];
    const trafficAgents: TrafficAgent[] = [];
    const L = RIGHT_LANE_OFFSET;
    const trafficSpecs: Array<{
      axis: 'x' | 'z';
      lane: number;
      pos: number;
      dir: 1 | -1;
      speed: number;
      type: TrafficVehicleType;
      companyVan?: boolean;
    }> = [
      // Eastbound (+X -> lane = rz + L) & Westbound (-X -> lane = rz - L) across 11x11 boulevards
      { axis: 'x', lane: 0 + L, pos: -220, dir: 1, speed: 11.2, type: 'taxi' },
      { axis: 'x', lane: 0 - L, pos: 205, dir: -1, speed: 10.4, type: 'bus' },
      { axis: 'x', lane: 110 + L, pos: -80, dir: 1, speed: 9.8, type: 'minibus' },
      { axis: 'x', lane: 110 - L, pos: 165, dir: -1, speed: 10.6, type: 'suv' },
      { axis: 'x', lane: -110 + L, pos: -340, dir: 1, speed: 12.0, type: 'hatchback' },
      { axis: 'x', lane: -110 - L, pos: 115, dir: -1, speed: 11.5, type: 'taxi' },
      { axis: 'x', lane: 220 + L, pos: -160, dir: 1, speed: 9.5, type: 'sedan' },
      { axis: 'x', lane: 330 - L, pos: 260, dir: -1, speed: 11.0, type: 'taxi' },
      { axis: 'x', lane: 440 + L, pos: -420, dir: 1, speed: 10.2, type: 'bus' },
      { axis: 'x', lane: 550 - L, pos: 290, dir: -1, speed: 10.8, type: 'minibus' },
      { axis: 'x', lane: -220 + L, pos: 40, dir: 1, speed: 12.6, type: 'suv' },
      { axis: 'x', lane: -330 - L, pos: 380, dir: -1, speed: 12.2, type: 'hatchback' },
      { axis: 'x', lane: -550 + L, pos: -180, dir: 1, speed: 11.8, type: 'sedan' },
      // Southbound (+Z -> lane = rx - L) & Northbound (-Z -> lane = rx + L)
      { axis: 'z', lane: 0 + L, pos: 82, dir: -1, speed: 10.2, type: 'minibus' },
      { axis: 'z', lane: 120 - L, pos: -60, dir: 1, speed: 10.8, type: 'taxi' },
      { axis: 'z', lane: 120 + L, pos: 185, dir: -1, speed: 9.6, type: 'bus' },
      { axis: 'z', lane: -120 - L, pos: 95, dir: 1, speed: 11.0, type: 'taxi' },
      { axis: 'z', lane: -240 + L, pos: 220, dir: -1, speed: 10.5, type: 'hatchback' },
      { axis: 'z', lane: 240 - L, pos: -140, dir: 1, speed: 11.4, type: 'suv' },
      { axis: 'z', lane: 360 + L, pos: 110, dir: -1, speed: 9.8, type: 'taxi' },
      { axis: 'z', lane: -360 - L, pos: -120, dir: 1, speed: 10.9, type: 'sedan' },
      { axis: 'z', lane: -480 + L, pos: 210, dir: -1, speed: 11.2, type: 'minibus' },
      { axis: 'z', lane: 600 - L, pos: -220, dir: 1, speed: 11.6, type: 'suv' },
      // Player's Hired Company Fleet Vans (appear dynamically when drivers are hired!)
      { axis: 'x', lane: 0 + L, pos: 48, dir: 1, speed: 11.5, type: 'van', companyVan: true },
      { axis: 'z', lane: 0 + L, pos: -55, dir: -1, speed: 11.2, type: 'van', companyVan: true },
    ];
    trafficSpecs.forEach((sp, i) => {
      const mesh = buildTrafficCar(
        trafficPalette[(i + 1) % trafficPalette.length],
        sp.type === 'taxi',
        Boolean(sp.companyVan),
        sp.type
      );
      if (sp.axis === 'x') {
        mesh.position.set(sp.pos, 0, sp.lane);
        mesh.rotation.y = sp.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      } else {
        mesh.position.set(sp.lane, 0, sp.pos);
        mesh.rotation.y = sp.dir === 1 ? Math.PI : 0;
      }
      if (sp.companyVan) {
        mesh.visible = propsRef.current.hiredDriversCount > 0;
      }
      scene.add(mesh);
      trafficAgents.push({
        mesh,
        axis: sp.axis,
        laneCoord: sp.lane,
        pos: sp.pos,
        dir: sp.dir,
        baseSpeed: sp.speed,
        currentSpeed: sp.speed,
        isCompanyVan: Boolean(sp.companyVan),
        hornTimer: 0,
        previousX: mesh.position.x,
        previousZ: mesh.position.z,
      });
    });

    // Pedestrians use sidewalk-safe routes; shop detours remain disabled.
    const pedShirts = ['#EF4444', '#0EA5E9', '#10B981', '#F59E0B', '#F8FAFC', '#8B5CF6', '#EC4899', '#14B8A6'];
    const pedPants = ['#1E293B', '#334155', '#1E3A8A', '#475569'];
    const pedSkins = ['#E8B892', '#D9A077', '#F2CBA5'];
    const pedHairs = ['#1F2937', '#451A03', '#78350F', '#111827'];
    // Two independently animated pedestrians per road-safe route.
    const pedSpecs = distributeSidewalkPedestrians(CITY_SIDEWALK_PEDESTRIAN_SPECS);
    const appearances: PedestrianAppearance[] = [
      { hasCap: true, capColor: '#2563EB', hasGlasses: true, bagColor: '#DC2626' },
      { hasHijab: true, hijabColor: '#F8FAFC', bagColor: '#16A34A' },
      { hasBeard: true, hasGlasses: true, backpackColor: '#334155', hasBackpack: true, bagColor: '#F59E0B' },
      { hasCap: true, capColor: '#DC2626', bagColor: '#0EA5E9' },
      { hasHijab: true, hijabColor: '#FDE047', bagColor: '#F97316' },
      { hasBeard: true, bagColor: '#22C55E' },
      { hasGlasses: true, hasBackpack: true, backpackColor: '#1E3A8A', bagColor: '#8B5CF6' },
      { isChild: true, hasCap: true, capColor: '#FACC15', hasBackpack: true, backpackColor: '#0EA5E9' },
      { isChild: true, hasCap: true, capColor: '#EC4899' },
    ];
    const childSpecStartIdx = pedSpecs.length - 5;
    const pedestrians: PedestrianAgent[] = pedSpecs.map((ps, i) => {
      const appIdx =
        i >= childSpecStartIdx && i % 2 === 1
          ? 7 + (i % 2)
          : i % 7;
      const rig = buildPedestrian(
        pedShirts[i % pedShirts.length],
        pedPants[i % pedPants.length],
        pedSkins[i % pedSkins.length],
        pedHairs[i % pedHairs.length],
        appearances[appIdx]
      );
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const worldX = ps.axis === 'x' ? ps.pos : ps.fixed;
      const worldZ = ps.axis === 'x' ? ps.fixed : ps.pos;
      rig.group.position.set(worldX, 0.24, worldZ);
      rig.group.rotation.y =
        ps.axis === 'x'
          ? dir === 1
            ? -Math.PI / 2
            : Math.PI / 2
          : dir === 1
          ? Math.PI
          : 0;
      scene.add(rig.group);
      return {
        rig,
        axis: ps.axis,
        fixedCoord: ps.fixed,
        pos: ps.pos,
        minPos: ps.min,
        maxPos: ps.max,
        dir,
        speed: ps.speed,
        walkPhase: i * 1.1,
        mode: 'stroll',
        targetShopIndex: ps.targetShopIndex ?? null,
        worldX,
        worldZ,
        browseTimer: 0,
        shopCooldown: 6 + (i % 5) * 4,
        hornTimer: 0, hornX: 0, hornZ: 0, fallTimer: 0,
      };
    });

    // 3D Route Ribbon & Delivery Beacon
    const routeMat = new THREE.MeshBasicMaterial({
      map: world.routeTexture,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const routeMesh = new THREE.Mesh(new THREE.BufferGeometry(), routeMat);
    routeMesh.renderOrder = 3;
    scene.add(routeMesh);

    const beaconGroup = new THREE.Group();
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beaconBeamMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.6, 28), beaconRingMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.24;
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.2, 22, 16, 1, true),
      beaconBeamMat
    );
    beamMesh.position.y = 11.2;
    const diamondMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({
        color: '#FACC15',
        emissive: '#F59E0B',
        emissiveIntensity: 0.65,
        roughness: 0.2,
      })
    );
    diamondMesh.position.y = 4.5;
    beaconGroup.add(ringMesh, beamMesh, diamondMesh);
    beaconGroup.visible = false;
    scene.add(beaconGroup);

    // No isolated rooms anymore: all shops, Emlak & apartments are 100% seamless live-world interiors!
    const exitShop = () => {
      // Harmless compatibility helper if called by UI
    };

    const exitApartment = () => {
      // Harmless compatibility helper if called by UI
    };

    // Smooth choreographed Exit / Enter vehicle door animation
    const toggleOnFoot = () => {
      if (propsRef.current.screenState !== 'playing') return;
      if (doorAnim.mode !== 'idle') return;

      if (!footState.active) {
        if (Math.abs(carState.speed) > 4.2) {
          propsRef.current.onNotify('Önce yavaşla!', 'Araçtan inmek için hızını düşür.');
          return;
        }
        carState.speed = 0;
        carState.throttleSmooth = 0;
        carState.brakeSmooth = 0;
        const leftX = -Math.cos(carState.heading);
        const leftZ = Math.sin(carState.heading);
        const fwdX = -Math.sin(carState.heading);
        const fwdZ = -Math.cos(carState.heading);
        const isMoto = playerRig.isMotorcycle;
        const doorEdgeX = carState.x + leftX * (isMoto ? 0.55 : 1.12);
        const doorEdgeZ = carState.z + leftZ * (isMoto ? 0.55 : 1.12);
        const standOffset = isMoto ? 1.45 : 2.25;
        const standX = THREE.MathUtils.clamp(
          carState.x + leftX * standOffset,
          CITY_BOUNDS.minX,
          CITY_BOUNDS.maxX
        );
        const standZ = THREE.MathUtils.clamp(
          carState.z + leftZ * standOffset,
          CITY_BOUNDS.minZ,
          CITY_BOUNDS.maxZ
        );

        doorAnim.mode = 'exiting';
        doorAnim.t = 0;
        doorAnim.duration = isMoto ? 0.45 : 0.72;
        doorAnim.fromX = doorEdgeX;
        doorAnim.fromZ = doorEdgeZ;
        doorAnim.toX = standX;
        doorAnim.toZ = standZ;

        footState.x = standX;
        footState.z = standZ;
        footState.heading = carState.heading;
        courierRig.group.position.set(doorEdgeX, 0, doorEdgeZ);
        courierRig.group.scale.set(1, isMoto ? 0.92 : 0.76, 1);
        courierRig.group.rotation.y = carState.heading + Math.PI * 0.45;
        courierRig.group.visible = false;

        // If exiting from POV cockpit, place camera outside immediately so it never clips through roof!
        if (propsRef.current.cameraMode === 'pov') {
          camera.near = 0.5;
          camera.fov = 56;
          camera.updateProjectionMatrix();
          camera.position.set(
            carState.x + leftX * 4.8 - fwdX * 5.2,
            2.6,
            carState.z + leftZ * 4.8 - fwdZ * 5.2
          );
          camera.lookAt(doorEdgeX, 1.15, doorEdgeZ);
        }

        soundEngine.stopEngine();
        if (!isMoto) soundEngine.playDoor();
      } else {
        const distToCar = Math.hypot(footState.x - carState.x, footState.z - carState.z);
        if (distToCar > 6.5) {
          propsRef.current.onNotify('Aracına yaklaş', 'Araca binmek için biraz daha yaklaşmalısın.');
          return;
        }
        const isMoto = playerRig.isMotorcycle;
        const leftX = -Math.cos(carState.heading);
        const leftZ = Math.sin(carState.heading);
        doorAnim.mode = 'entering';
        doorAnim.t = 0;
        doorAnim.duration = isMoto ? 0.4 : 0.58;
        doorAnim.fromX = footState.x;
        doorAnim.fromZ = footState.z;
        doorAnim.toX = carState.x + leftX * (isMoto ? 0.55 : 1.12);
        doorAnim.toZ = carState.z + leftZ * (isMoto ? 0.55 : 1.12);
        if (!isMoto) soundEngine.playDoor();
      }
    };

    const shiftGearAction = (delta: -1 | 1) => {
      if (propsRef.current.screenState !== 'playing' || footState.active) return;
      if (propsRef.current.settings.transmissionMode !== 'manual') {
        propsRef.current.onNotify(
          'Otomatik Vites Aktif',
          'Manuel vites için Ayarlar > Şanzıman bölümünden Manuel seç.'
        );
        return;
      }
      const nextG = shiftManualGear(carState.manualGear, delta);
      if (nextG !== carState.manualGear) {
        carState.manualGear = nextG;
        carState.gearShiftAnimTimer = 0.55;
        soundEngine.playGearShift(delta > 0 ? 'up' : 'down');
        carState.gearSoundCooldown = 0.4;
      }
    };

    const toggleHeadlightsAction = () => {
      if (propsRef.current.screenState !== 'playing' || footState.active) return;
      carState.headlightsOn = !carState.headlightsOn;
      carState.headlightsUserTouched = true;
      soundEngine.playSwitchClick();
      propsRef.current.onNotify(
        carState.headlightsOn ? 'Farlar Açıldı' : 'Farlar Kapatıldı',
        'Kısayol: [L] tuşu'
      );
    };

    const toggleWipersAction = () => {
      if (propsRef.current.screenState !== 'playing' || footState.active || playerRig.isMotorcycle) return;
      carState.wipersOn = !carState.wipersOn;
      soundEngine.playSwitchClick();
      propsRef.current.onNotify(
        carState.wipersOn ? 'Silecekler Çalışıyor' : 'Silecekler Kapatıldı',
        'Kısayol: [K] tuşu'
      );
    };

    const resetPovLookAction = () => {
      carState.povTargetYaw = 0;
      carState.povTargetPitch = 0;
    };

    // POV Interior Freelook: Drag/Swipe anywhere on canvas to look Left/Right/Up/Down inside the cabin!
    const onPointerDown = (e: PointerEvent) => {
      if (
        propsRef.current.screenState !== 'playing' ||
        propsRef.current.cameraMode !== 'pov' ||
        propsRef.current.tabletOpen ||
        propsRef.current.settingsOpen ||
        footState.active ||
        doorAnim.mode !== 'idle'
      ) {
        return;
      }
      carState.isDraggingLook = true;
      carState.lastDragX = e.clientX;
      carState.lastDragY = e.clientY;
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic pointer events
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!carState.isDraggingLook) return;
      const dx = e.clientX - carState.lastDragX;
      const dy = e.clientY - carState.lastDragY;
      carState.lastDragX = e.clientX;
      carState.lastDragY = e.clientY;
      carState.povTargetYaw = THREE.MathUtils.clamp(carState.povTargetYaw + dx * 0.0076, -1.85, 1.85);
      carState.povTargetPitch = THREE.MathUtils.clamp(carState.povTargetPitch - dy * 0.0058, -0.68, 0.44);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!carState.isDraggingLook) return;
      carState.isDraggingLook = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };
    const onDoubleClick = () => {
      if (propsRef.current.cameraMode === 'pov') {
        resetPovLookAction();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') {
        if (e.code === 'Escape') {
          (e.target as HTMLElement).blur();
          propsRef.current.onTogglePause();
        }
        return;
      }
      const code = e.code;
      const modalBlocked =
        propsRef.current.tabletOpen ||
        propsRef.current.settingsOpen ||
        propsRef.current.shopModalOpen ||
        propsRef.current.realEstateModalOpen ||
        propsRef.current.showroomModalOpen ||
        propsRef.current.sanayiModalOpen ||
        propsRef.current.mallModalOpen;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        if (propsRef.current.screenState === 'playing' && !modalBlocked) {
          e.preventDefault();
        }
      }
      if (code === 'Tab' && propsRef.current.screenState === 'playing') {
        e.preventDefault();
        propsRef.current.onToggleTablet();
        return;
      }
      if ((code === 'Escape' || code === 'KeyP') && propsRef.current.screenState !== 'title') {
        e.preventDefault();
        propsRef.current.onTogglePause();
        return;
      }
      if (
        code === 'KeyF' &&
        propsRef.current.screenState === 'playing' &&
        !modalBlocked
      ) {
        e.preventDefault();
        toggleOnFoot();
        return;
      }
      if (code === 'KeyC' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        propsRef.current.onCycleCamera();
        return;
      }
      if (code === 'KeyL' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        toggleHeadlightsAction();
        return;
      }
      if (code === 'KeyK' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        toggleWipersAction();
        return;
      }
      if ((code === 'KeyQ' || code === 'KeyZ') && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        shiftGearAction(-1);
        return;
      }
      if ((code === 'KeyR' || code === 'KeyX') && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        if (propsRef.current.settings.transmissionMode === 'manual') {
          shiftGearAction(1);
        } else if (propsRef.current.cameraMode === 'pov') {
          resetPovLookAction();
        }
        return;
      }
      if (code === 'KeyG' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        propsRef.current.onConsumeHeldItem();
        return;
      }
      if (code === 'KeyH' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        if (footState.active) {
          propsRef.current.onConsumeHeldItem();
        } else {
          if (!e.repeat) requestHorn();
        }
      }
      if (code === 'KeyM' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        e.preventDefault();
        propsRef.current.onToggleFullMap();
        return;
      }
      if (code === 'KeyE' && propsRef.current.screenState === 'playing' && !modalBlocked) {
        controllerRef.current?.triggerInteract();
      }
      keys.add(code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const clearKeys = () => keys.clear();
    let lastHornAt = -Infinity;
    const onHorn = () => {
      const p = propsRef.current;
      if (p.screenState !== 'playing' || footState.active || p.tabletOpen || p.settingsOpen ||
          p.shopModalOpen || p.realEstateModalOpen || p.showroomModalOpen || p.sanayiModalOpen || p.mallModalOpen || p.phase3ModalOpen) return;
      const now = performance.now();
      if (now - lastHornAt < 300) return;
      lastHornAt = now;
      soundEngine.playHorn();
      const source = { x: carState.x, z: carState.z };
      for (const ped of pedestrians) {
        if (hearsHorn(source, { x: ped.worldX, z: ped.worldZ })) {
          ped.hornTimer = 2.2; ped.hornX = source.x; ped.hornZ = source.z;
        }
      }
      for (const ag of trafficAgents) {
        if (ag.mesh.visible && hearsHorn(source, ag.mesh.position, 20)) ag.hornTimer = 1.5;
      }
    };
    window.addEventListener(HORN_EVENT, onHorn);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let nearTargetFlag = false;
    let nearFuelFlag = false;
    let nearCareerBranchId: Exclude<CareerId, 'unemployed'> | null = null;
    let nearShopObj: ShopDefinition | null = null;
    let insideShopInst: WorldShopInstance | null = null;
    let nearInteriorZoneFlag: 'shelf' | 'cashier' | 'exit' | null = null;
    let nearRealEstateFlag = false;
    let nearApartmentObj: ApartmentListing | null = null;
    let insideAptInst: WorldApartmentInstance | null = null;
    let nearApartmentZoneFlag: 'hall_exit' | 'flat_door' | 'bed' | 'neighbor' | null = null;
    let nearClosedNoticeStr: string | null = null;
    let nearHighwayExitStr: string | null = null;
    let nearMallIdStr: string | null = null;
    let nearMallNameStr: string | null = null;
    let insideMallInst: WorldMallInstance | null = null;
    let nearAutoShowroomFlag = false;
    let insideAutoShowroomFlag = false;
    let nearShowroomVehicleIdVal: VehicleId | null = null;
    let nearGalleryIdVal: string | null = null;
    let nearSanayiWorkshopFlag = false;
    let insideSanayiWorkshopFlag = false;
    let nearSanayiComplexIdVal: string | null = null;
    let nearSanayiZoneVal: 'ekspertiz' | 'boya_modifiye' | 'yikama' | null = null;
    let nearHighwayRestStopStr: string | null = null;
    let nearOuterHubIdVal: OuterHubId | null = null;
    let nearOuterHubNameStr: string | null = null;

    const currentLockedIds = new Set<string>();

    controllerRef.current = {
      teleportToGarage: () => {
        doorAnim.mode = 'idle';
        doorAnim.t = 0;
        playerRig.driverDoorPivot.rotation.y = 0;
        footState.active = false;
        courierRig.group.visible = false;
        carState.x = -RIGHT_LANE_OFFSET;
        carState.z = 38;
        carState.heading = Math.PI;
        carState.speed = 0;
        carState.throttleSmooth = 0;
        carState.brakeSmooth = 0;
        carState.reverseHoldSec = 0;
        carState.steerAngle = 0;
        carState.steeringWheelAngle = 0;
        carState.manualGear = 1;
        carState.povTargetYaw = 0;
        carState.povTargetPitch = 0;
      },
      setFuel: (liters: number) => {
        fuelRef.current = liters;
      },
      triggerInteract: () => {
        const effClock = getEffectiveClockMinutes(
          propsRef.current.gameClockMinutes,
          propsRef.current.settings.timePreset
        );
        if (insideShopInst) {
          if (nearInteriorZoneFlag === 'cashier') {
            propsRef.current.onOpenShopModal(insideShopInst.shop.id, 'cashier');
          } else {
            propsRef.current.onOpenShopModal(insideShopInst.shop.id, 'shelf');
          }
          return;
        }
        if (insideAutoShowroomFlag || nearAutoShowroomFlag) {
          const shSt = getOperatingStatus('showroom', effClock);
          if (!shSt.isOpen) {
            propsRef.current.onNotify('07 Akdeniz Oto Galeri Kapalı', `Mesai saatleri: ${shSt.hoursLabel}`);
            return;
          }
          propsRef.current.onOpenShowroom(nearShowroomVehicleIdVal ?? undefined, nearGalleryIdVal);
          return;
        }
        if (insideSanayiWorkshopFlag || nearSanayiWorkshopFlag) {
          const snSt = getOperatingStatus('sanayi', effClock);
          if (!snSt.isOpen) {
            propsRef.current.onNotify('Akdeniz Sanayi Sitesi Kapalı', `Mesai saatleri: ${snSt.hoursLabel}`);
            return;
          }
          propsRef.current.onOpenSanayi(nearSanayiZoneVal ?? 'ekspertiz', nearSanayiComplexIdVal);
          return;
        }
        if (insideMallInst || nearMallIdStr) {
          const mallSt = getOperatingStatus('mall', effClock);
          const mallIdToOpen = insideMallInst ? insideMallInst.mall.id : nearMallIdStr!;
          const mallTitle = insideMallInst ? insideMallInst.mall.name : (nearMallNameStr ?? 'AVM');
          if (!mallSt.isOpen) {
            propsRef.current.onNotify(`${mallTitle} Gece Kapalı`, `AVM çalışma saatleri: ${mallSt.hoursLabel}`);
            return;
          }
          propsRef.current.onOpenMallModal(mallIdToOpen);
          return;
        }
        if (nearOuterHubIdVal) {
          propsRef.current.onOpenPhase3Modal(nearOuterHubIdVal);
          return;
        }
        if (nearHighwayRestStopStr) {
          propsRef.current.onTakeHighwayRest(nearHighwayRestStopStr);
          return;
        }
        if (insideAptInst) {
          if (nearApartmentZoneFlag === 'bed') {
            if (propsRef.current.rentedApartmentId === insideAptInst.apt.id) {
              propsRef.current.onSleepAtHome();
            } else {
              propsRef.current.onNotify(
                'Kiralık Örnek Daire',
                'Bu dairede uyuyabilmek için 07 Akdeniz Emlak’tan kiralamalısın!'
              );
            }
          } else if (nearApartmentZoneFlag === 'neighbor') {
            propsRef.current.onNotify(
              'Komşun Hasan Amca',
              '"Hoş geldin evlat! Apartmanımız sakin, çocuklar da avluda oynuyor. Kolay gelsin!"'
            );
          } else {
            propsRef.current.onNotify(
              `${insideAptInst.apt.buildingName} · ${insideAptInst.apt.apartmentNo}`,
              propsRef.current.rentedApartmentId === insideAptInst.apt.id
                ? 'Kendi dairen! İçeri yürüyüp yeşil halkanın yanında [E] basıp uyuyabilirsin.'
                : 'Lobiden daireye yürüyüp salonu ve yatak odasını gezebilirsin.'
            );
          }
          return;
        }
        if (nearTargetFlag && carState.targetCooldown <= 0) {
          carState.targetCooldown = 1.1;
          propsRef.current.onReachTarget();
        } else if (nearRealEstateFlag) {
          const emlakStatus = getOperatingStatus('official', effClock);
          if (!emlakStatus.isOpen) {
            propsRef.current.onNotify('07 Akdeniz Emlak Kapalı', `Mesai saatleri: ${emlakStatus.hoursLabel}`);
            return;
          }
          propsRef.current.onOpenRealEstate();
        } else if (nearShopObj) {
          const st = getOperatingStatus(getShopOperatingType(nearShopObj), effClock);
          if (!st.isOpen) {
            propsRef.current.onNotify(
              `${nearShopObj.shortTitle} Gece Kapalı`,
              `Açılış: ${st.hoursLabel} · İhtiyaçlar için 7/24 Tekel Bayilerine uğra!`
            );
            return;
          }
          propsRef.current.onNotify(
            `${nearShopObj.shortTitle} Kapısı Açık`,
            footState.active
              ? 'Doğrudan yürüyerek içeri gir!'
              : 'İçeri yürümek için [F] ile araçtan in ve kapıdan geç.'
          );
        } else if (nearApartmentObj) {
          propsRef.current.onNotify(
            nearApartmentObj.buildingName,
            footState.active
              ? 'Cam lobi kapısından yürüyerek içeri girebilirsin.'
              : 'İçeri yürümek için [F] ile araçtan in.'
          );
        } else if (nearCareerBranchId) {
          const brStatus = getOperatingStatus('official', effClock);
          if (!brStatus.isOpen) {
            propsRef.current.onNotify('Şube Mesai Dışı', `Mesai saatleri: ${brStatus.hoursLabel}`);
            return;
          }
          propsRef.current.onInteractCareerBranch(nearCareerBranchId);
        } else if (nearFuelFlag) {
          propsRef.current.onQuickRefuel();
        }
      },
      toggleOnFoot,
      exitShop,
      exitApartment,
      shiftGear: shiftGearAction,
      toggleHeadlights: toggleHeadlightsAction,
      toggleWipers: toggleWipersAction,
      resetPovLook: resetPovLookAction,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastRouteCalcTime = -99;
    let cachedRoute: Vec2[] = [];
    let lastTargetKey = '';
    let lastTelemetryEmit = 0;
    let prevScreenState: GameScreenState = propsRef.current.screenState;

    if (prevScreenState === 'playing') {
      const fwdX = -Math.sin(carState.heading);
      const fwdZ = -Math.cos(carState.heading);
      camera.position.set(carState.x - fwdX * 10.6, 6.2, carState.z - fwdZ * 10.6);
      camera.lookAt(carState.x + fwdX * 8.5, 1.5, carState.z + fwdZ * 8.5);
    } else {
      camera.position.set(-28, 13.5, 16);
      camera.lookAt(26, 9, 124);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();

    function swapVehicleIfNeeded() {
      const {
        vehicleId: wanted,
        customPaintHex: wantPaint,
        customRimHex: wantRim,
        customTintHex: wantTint,
        customPlateText: wantPlate,
      } = propsRef.current;
      if (
        wanted === currentVehicleId &&
        wantPaint === currentPaintHex &&
        wantRim === currentRimHex &&
        wantTint === currentTintHex &&
        wantPlate === currentPlateText
      ) {
        return;
      }
      scene.remove(playerRig.group);
      playerRig.disposables.forEach((d) => d.dispose());
      currentVehicleId = wanted;
      currentPaintHex = wantPaint;
      currentRimHex = wantRim;
      currentTintHex = wantTint;
      currentPlateText = wantPlate;
      playerRig = buildPlayerVehicle(wanted, wantPaint, wantRim, wantTint, wantPlate);
      rearViewMirrors.attach(playerRig.cockpit.group);
      playerRig.group.position.set(carState.x, 0, carState.z);
      playerRig.group.rotation.y = carState.heading;
      scene.add(playerRig.group);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 4);
        }
      };
      frameId = window.setTimeout(poll, 4);
    }

    function applyDayNightAtmosphere() {
      const { gameClockMinutes: clk, settings: curSettings } = propsRef.current;
      const dn = getDayNightLighting(clk, curSettings.timePreset);
      const raining = isWeatherRaining(clk, curSettings.weatherPreset);

      sceneFog.near = isSoftwareGl ? 130 : 165;
      sceneFog.far = isSoftwareGl ? 360 : 580;

      _skyCol.set(dn.skyHex);
      _fogCol.set(dn.fogHex);
      _sunCol.set(dn.sunHex);
      if (raining) {
        // Moody Mediterranean storm cloud tint during Antalya rain!
        _skyCol.lerp(new THREE.Color('#475569'), 0.58);
        _fogCol.lerp(new THREE.Color('#475569'), 0.52);
      }
      (scene.background as THREE.Color).copy(_skyCol);
      sceneFog.color.copy(_fogCol);

      sun.color.copy(_sunCol);
      sun.intensity = raining ? dn.sunIntensity * 0.62 : dn.sunIntensity;
      const sunAngle = ((dn.hours - 6) / 12) * Math.PI;
      sun.position.set(
        Math.cos(sunAngle) * 120,
        Math.max(28, Math.sin(sunAngle) * 130),
        60
      );

      hemi.intensity = raining ? dn.hemiIntensity * 0.88 : dn.hemiIntensity;
      hemi.color.set('#BCE7FA').lerp(_hemiNightSky, dn.nightFactor);
      hemi.groundColor.set('#9A8366').lerp(_hemiNightGround, dn.nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.08, dn.nightFactor);
      rimLight.intensity = THREE.MathUtils.lerp(0.42, 0.14, dn.nightFactor);
      starMat.opacity = raining ? 0 : Math.max(0, (dn.nightFactor - 0.35) / 0.65) * 0.95;

      // Turn on warm apartment windows & streetlamp pools at dusk/night or heavy rain
      const cityGlow = Math.max(
        raining ? 0.35 : 0,
        Math.max(0, (dn.nightFactor - 0.25) / 0.75)
      );
      for (const fm of world.nightFacadeMats) {
        fm.emissiveIntensity = cityGlow * 1.45;
      }
      world.lampBulbMat.emissiveIntensity = 0.15 + cityGlow * 2.8;
      world.lampPoolMat.opacity = cityGlow * 0.72;

      // Player-controlled Headlights (Auto-enables once if Night starts and player hasn't manually toggled yet)
      if (!carState.headlightsUserTouched && dn.nightFactor > 0.45 && !carState.headlightsOn) {
        carState.headlightsOn = true;
      }
      const lightStrength = carState.headlightsOn ? (0.58 + dn.nightFactor * 0.42) : 0;
      playerRig.headlightBeamMat.opacity = carState.headlightsOn ? (0.42 + dn.nightFactor * 0.52) : 0;
      playerRig.headlightFlareMat.opacity = carState.headlightsOn ? (0.45 + dn.nightFactor * 0.42) : 0;
      for (const hm of playerRig.headlightMats) {
        hm.emissiveIntensity = carState.headlightsOn ? 2.4 + dn.nightFactor * 1.4 : 0.25;
      }
      if (carHeadSpot) {
        const fwdX = -Math.sin(carState.heading);
        const fwdZ = -Math.cos(carState.heading);
        carHeadSpot.intensity = lightStrength * 28;
        carHeadSpot.position.set(
          carState.x + fwdX * 2.1,
          1.25,
          carState.z + fwdZ * 2.1
        );
        carHeadTarget.position.set(
          carState.x + fwdX * 22,
          0.1,
          carState.z + fwdZ * 22
        );
      }

      return { ...dn, raining };
    }

    function resolveCollidersList(
      x: number,
      z: number,
      radius: number,
      bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
      colliderList: BuildingCollider[],
      isVehicle: boolean,
      lockedDoors: Set<string>
    ) {
      let fx = THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX);
      let fz = THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ);
      let collided = false;
      for (const col of colliderList) {
        if (col.vehiclesOnly && !isVehicle) continue;
        if (col.lockedId && !lockedDoors.has(col.lockedId)) continue;
        if (
          fx + radius > col.minX &&
          fx - radius < col.maxX &&
          fz + radius > col.minZ &&
          fz - radius < col.maxZ
        ) {
          const penLeft = Math.abs(fx + radius - col.minX);
          const penRight = Math.abs(col.maxX - (fx - radius));
          const penTop = Math.abs(fz + radius - col.minZ);
          const penBot = Math.abs(col.maxZ - (fz - radius));
          const minPen = Math.min(penLeft, penRight, penTop, penBot);
          if (minPen === penLeft) fx = col.minX - radius;
          else if (minPen === penRight) fx = col.maxX + radius;
          else if (minPen === penTop) fz = col.minZ - radius;
          else fz = col.maxZ + radius;
          collided = true;
        }
      }
      return { x: fx, z: fz, collided };
    }

    function resolveBuildingCollisions(x: number, z: number, radius: number, isVehicle: boolean) {
      // Allow seamless driving & walking along the 3 intercity highway extensions (D400 Kemer, D400 Serik, D650 Burdur)
      let activeBounds: { minX: number; maxX: number; minZ: number; maxZ: number } = CITY_BOUNDS;
      if (x < CITY_BOUNDS.minX && z >= 180 && z <= 260) {
        activeBounds = { minX: -2450, maxX: CITY_BOUNDS.maxX, minZ: 182, maxZ: 258 };
      } else if (x > CITY_BOUNDS.maxX && z >= -150 && z <= -66) {
        activeBounds = { minX: CITY_BOUNDS.minX, maxX: 2450, minZ: -148, maxZ: -68 };
      } else if (z < CITY_BOUNDS.minZ && x >= -45 && x <= 55) {
        activeBounds = { minX: -43, maxX: 53, minZ: -2250, maxZ: CITY_BOUNDS.maxZ };
      }
      return resolveCollidersList(x, z, radius, activeBounds, world.colliders, isVehicle, currentLockedIds);
    }

    function stepSimulation(now: number) {
      if (disposed) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = isSoftwareGl
        ? Math.min(Math.max(rawDt, 0.001), 0.18)
        : Math.min(Math.max(rawDt, 0.001), 0.05);
      const animDt = isSoftwareGl ? Math.min(Math.max(rawDt, 0.001), 0.28) : dt;
      const elapsedSec = now * 0.001;

      swapVehicleIfNeeded();
      const dayNight = applyDayNightAtmosphere();

      const {
        screenState: curScreen,
        tabletOpen: isTablet,
        settingsOpen: isSettings,
        vehicleStats: stats,
        settings: curSettings,
        activeDelivery: delivery,
        cameraMode: camMode,
      } = propsRef.current;

      if (prevScreenState !== curScreen && curScreen === 'playing') {
        keys.clear();
        const fwdX = -Math.sin(carState.heading);
        const fwdZ = -Math.cos(carState.heading);
        camera.position.set(carState.x - fwdX * 11, 6.2, carState.z - fwdZ * 11);
      }
      prevScreenState = curScreen;

      world.routeTexture.offset.y = -(elapsedSec * 1.4) % 1;
      beaconGroup.rotation.y = elapsedSec * 1.6;
      diamondMesh.position.y = 4.4 + Math.sin(elapsedSec * 3.5) * 0.55;

      // Live Traffic Light Signal Cycle (Red / Yellow / Green) for NS & EW intersections
      const signals = getTrafficLightState(elapsedSec);
      const tlm = world.trafficLightMats;
      tlm.nsRed.emissiveIntensity = signals.ns === 'red' ? 2.4 : 0.06;
      tlm.nsYellow.emissiveIntensity = signals.ns === 'yellow' ? 2.4 : 0.06;
      tlm.nsGreen.emissiveIntensity = signals.ns === 'green' ? 2.4 : 0.06;
      tlm.ewRed.emissiveIntensity = signals.ew === 'red' ? 2.4 : 0.06;
      tlm.ewYellow.emissiveIntensity = signals.ew === 'yellow' ? 2.4 : 0.06;
      tlm.ewGreen.emissiveIntensity = signals.ew === 'green' ? 2.4 : 0.06;

      // Animate 3D Rain Streaks around player when raining
      rainPoints.visible = dayNight.raining;
      if (dayNight.raining) {
        const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const anchorX = footState.active ? footState.x : carState.x;
        const anchorZ = footState.active ? footState.z : carState.z;
        rainPoints.position.set(anchorX, 0, anchorZ);
        const fall = 21 * dt;
        for (let i = 0; i < rainCount; i++) {
          let ry = arr[i * 6 + 1] - fall;
          if (ry < 0.8) ry = 20;
          arr[i * 6 + 1] = ry;
          arr[i * 6 + 4] = ry - 0.85;
        }
        posAttr.needsUpdate = true;
      }

      const effectiveClock = getEffectiveClockMinutes(
        propsRef.current.gameClockMinutes,
        curSettings.timePreset
      );
      currentLockedIds.clear();
      const playerWorldX = footState.active ? footState.x : carState.x;
      const playerWorldZ = footState.active ? footState.z : carState.z;

      if (curScreen !== 'paused') {
        const showFleet = propsRef.current.hiredDriversCount > 0;
        for (const ag of trafficAgents) {
          if (ag.isCompanyVan) {
            ag.mesh.visible = showFleet;
            if (!showFleet) continue;
          }

          const axisSignal = ag.axis === 'x' ? signals.ew : signals.ns;
          const intersections = ag.axis === 'x' ? ROAD_X : ROAD_Z;
          let mustStop = false;
          if (axisSignal !== 'green') {
            for (const coord of intersections) {
              const distAhead = (coord - ag.pos) * ag.dir;
              if (distAhead > 10.2 && distAhead < 19.5) {
                mustStop = true;
                break;
              }
            }
          }

          if (!mustStop) {
            const pAxis = ag.axis === 'x' ? carState.x : carState.z;
            const pLat = ag.axis === 'x' ? carState.z : carState.x;
            const distToPlayer = (pAxis - ag.pos) * ag.dir;
            if (Math.abs(pLat - ag.laneCoord) < 3.4 && distToPlayer > 2.5 && distToPlayer < 13.5) {
              mustStop = true;
            }
          }

          ag.previousX = ag.mesh.position.x;
          ag.previousZ = ag.mesh.position.z;
          ag.hornTimer = Math.max(0, ag.hornTimer - dt);
          const targetSpd = mustStop ? 0 : ag.baseSpeed * (ag.hornTimer > 0 ? 0.45 : 1);
          ag.currentSpeed = THREE.MathUtils.damp(ag.currentSpeed, targetSpd, mustStop ? 7.5 : 3.2, dt);
          ag.pos += ag.dir * ag.currentSpeed * dt;
          const wrapLimit = ag.axis === 'x' ? 612 : 562;
          if (ag.pos > wrapLimit) ag.pos = -wrapLimit;
          if (ag.pos < -wrapLimit) ag.pos = wrapLimit;
          if (ag.axis === 'x') ag.mesh.position.set(ag.pos, 0, ag.laneCoord);
          else ag.mesh.position.set(ag.laneCoord, 0, ag.pos);
        }

        // Update Antalya Pedestrians & Realistic Multi-Stage AI Market Shoppers (Zero door ping-pong!)
        for (const ped of pedestrians) {
          if (ped.shopCooldown > 0) ped.shopCooldown -= dt;
          if (ped.fallTimer > 0) {
            ped.fallTimer = Math.max(0, ped.fallTimer - dt);
            const fallAngle = ped.fallTimer > 1 ? -Math.PI / 2 : 0;
            ped.rig.group.rotation.z = THREE.MathUtils.damp(ped.rig.group.rotation.z, fallAngle, 5, dt);
            continue;
          }
          ped.rig.group.rotation.z = THREE.MathUtils.damp(ped.rig.group.rotation.z, 0, 5, dt);
          if (ped.hornTimer > 0 && ped.mode === 'stroll') {
            ped.hornTimer = Math.max(0, ped.hornTimer - dt);
            ped.rig.group.rotation.y = Math.atan2(-(ped.hornX - ped.worldX), -(ped.hornZ - ped.worldZ));
            ped.rig.leftLeg.rotation.x = 0; ped.rig.rightLeg.rotation.x = 0;
            ped.rig.leftArm.rotation.x = 0; ped.rig.rightArm.rotation.x = -0.2;
            continue;
          }

          if (ped.mode === 'stroll') {
            ped.pos += ped.dir * ped.speed * dt;
            if (ped.pos > ped.maxPos) {
              ped.pos = ped.maxPos;
              ped.dir = -1;
            } else if (ped.pos < ped.minPos) {
              ped.pos = ped.minPos;
              ped.dir = 1;
            }
            ped.worldX = ped.axis === 'x' ? ped.pos : ped.fixedCoord;
            ped.worldZ = ped.axis === 'x' ? ped.fixedCoord : ped.pos;
            ped.rig.group.rotation.y =
              ped.axis === 'x'
                ? ped.dir === 1
                  ? -Math.PI / 2
                  : Math.PI / 2
                : ped.dir === 1
                ? Math.PI
                : 0;

            if (ped.targetShopIndex !== null && ped.shopCooldown <= 0) {
              const targetShopInst = world.shopInstances[ped.targetShopIndex];
              if (targetShopInst) {
                const st = getOperatingStatus(
                  getShopOperatingType(targetShopInst.shop),
                  effectiveClock
                );
                const dToDoor = Math.hypot(
                  ped.worldX - targetShopInst.doorPos.x,
                  ped.worldZ - targetShopInst.doorPos.z
                );
                if (st.isOpen && dToDoor < 4.5 && !ped.rig.bagMesh.visible) {
                  ped.mode = 'entering_shop';
                }
              }
            }
          } else if (ped.mode === 'entering_shop' && ped.targetShopIndex !== null) {
            const sh = world.shopInstances[ped.targetShopIndex];
            const tx = sh.shelfWorldPos.x;
            const tz = sh.shelfWorldPos.z;
            const dx = tx - ped.worldX;
            const dz = tz - ped.worldZ;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.65) {
              ped.mode = 'browsing_shop';
              ped.browseTimer = 8.5 + (ped.walkPhase % 4);
            } else {
              const step = ped.speed * dt;
              ped.worldX += (dx / dist) * step;
              ped.worldZ += (dz / dist) * step;
              ped.rig.group.rotation.y = Math.atan2(-dx, -dz);
            }
          } else if (ped.mode === 'browsing_shop') {
            ped.browseTimer -= dt;
            ped.rig.leftLeg.rotation.x = 0;
            ped.rig.rightLeg.rotation.x = 0;
            ped.rig.leftArm.rotation.x = 0;
            ped.rig.rightArm.rotation.x = 0.28 + Math.sin(elapsedSec * 2.2 + ped.walkPhase) * 0.14;
            if (ped.browseTimer <= 0) {
              ped.rig.bagMesh.visible = true;
              ped.mode = 'exiting_shop';
            }
            ped.rig.group.position.set(ped.worldX, 0.24, ped.worldZ);
            continue;
          } else if (ped.mode === 'exiting_shop' && ped.targetShopIndex !== null) {
            const sh = world.shopInstances[ped.targetShopIndex];
            const sidewalkX = ped.axis === 'x' ? sh.doorPos.x : ped.fixedCoord;
            const sidewalkZ = ped.axis === 'x' ? ped.fixedCoord : sh.doorPos.z;
            const dx = sidewalkX - ped.worldX;
            const dz = sidewalkZ - ped.worldZ;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.65) {
              ped.mode = 'stroll';
              ped.pos = ped.axis === 'x' ? sidewalkX : sidewalkZ;
              ped.shopCooldown = 36;
            } else {
              const step = ped.speed * dt;
              ped.worldX += (dx / dist) * step;
              ped.worldZ += (dz / dist) * step;
              ped.rig.group.rotation.y = Math.atan2(-dx, -dz);
            }
          }

          ped.walkPhase += ped.speed * dt * 4.2;
          const sw = Math.sin(ped.walkPhase) * 0.52;
          ped.rig.leftLeg.rotation.x = sw;
          ped.rig.rightLeg.rotation.x = -sw;
          ped.rig.leftArm.rotation.x = -sw * 0.7;
          ped.rig.rightArm.rotation.x = ped.rig.bagMesh.visible ? 0.18 : sw * 0.7;
          ped.rig.group.position.set(ped.worldX, 0.24, ped.worldZ);
        }
      }

      // Live Building Doors, Nighttime Operating Locks, Distance-Culled Interiors & Resident NPCs!
      const cullDistSq = 115 * 115;
      for (const shInst of world.shopInstances) {
        const st = getOperatingStatus(getShopOperatingType(shInst.shop), effectiveClock);
        if (!st.isOpen) currentLockedIds.add(shInst.shop.id);

        const dSq =
          (playerWorldX - shInst.shop.x) * (playerWorldX - shInst.shop.x) +
          (playerWorldZ - shInst.shop.z) * (playerWorldZ - shInst.shop.z);
        shInst.detailGroup.visible = dSq < cullDistSq;

        const targetLight = st.isOpen ? (shInst.shop.category === 'tekel' ? 1.45 : 1.15) : 0.05;
        for (const lm of shInst.interiorLights) lm.emissiveIntensity = targetLight;

        let someoneAtDoor =
          st.isOpen &&
          footState.active &&
          Math.hypot(footState.x - shInst.doorPos.x, footState.z - shInst.doorPos.z) < 3.9;
        if (st.isOpen && !someoneAtDoor) {
          for (const ped of pedestrians) {
            if (
              (ped.mode === 'entering_shop' || ped.mode === 'exiting_shop') &&
              Math.hypot(ped.worldX - shInst.doorPos.x, ped.worldZ - shInst.doorPos.z) < 3.4
            ) {
              someoneAtDoor = true;
              break;
            }
          }
        }
        shInst.openProgress = THREE.MathUtils.damp(
          shInst.openProgress,
          someoneAtDoor ? 1 : 0,
          9.5,
          dt
        );
        shInst.leftDoor.position.x = -0.98 - shInst.openProgress * 1.45;
        shInst.rightDoor.position.x = 0.98 + shInst.openProgress * 1.45;
        if (shInst.detailGroup.visible) {
          shInst.cashierArm.rotation.x = 0.22 + Math.sin(elapsedSec * 2.2) * 0.16;
        }
      }

      // 07 Akdeniz Emlak Hinged Door & Operating Hours
      {
        const emlakSt = getOperatingStatus('official', effectiveClock);
        if (!emlakSt.isOpen) currentLockedIds.add('emlak_07');
        const reInst = world.realEstateInstance;
        const dSq =
          (playerWorldX - REAL_ESTATE_OFFICE.x) ** 2 + (playerWorldZ - REAL_ESTATE_OFFICE.z) ** 2;
        reInst.detailGroup.visible = dSq < cullDistSq;
        for (const lm of reInst.interiorLights) {
          lm.emissiveIntensity = emlakSt.isOpen ? 1.15 : 0.06;
        }
        const nearEmlakDoor =
          emlakSt.isOpen &&
          footState.active &&
          Math.hypot(footState.x - reInst.doorPos.x, footState.z - reInst.doorPos.z) < 3.8;
        reInst.openProgress = THREE.MathUtils.damp(reInst.openProgress, nearEmlakDoor ? 1 : 0, 9, dt);
        reInst.doorPivot.rotation.y = -reInst.openProgress * 1.42;
      }

      // Residential Apartments: Always-open Lobby Doors + Automatic Wooden Flat Door + Neighbor/Child NPCs!
      for (const aptInst of world.apartmentInstances) {
        const dSq = (playerWorldX - aptInst.apt.x) ** 2 + (playerWorldZ - aptInst.apt.z) ** 2;
        aptInst.detailGroup.visible = dSq < cullDistSq;

        const nearLobby =
          footState.active &&
          Math.hypot(footState.x - aptInst.lobbyDoorPos.x, footState.z - aptInst.lobbyDoorPos.z) < 3.9;
        aptInst.lobbyOpenProgress = THREE.MathUtils.damp(
          aptInst.lobbyOpenProgress,
          nearLobby ? 1 : 0,
          9.5,
          dt
        );
        aptInst.lobbyLeftDoor.position.x = -0.92 - aptInst.lobbyOpenProgress * 1.38;
        aptInst.lobbyRightDoor.position.x = 0.92 + aptInst.lobbyOpenProgress * 1.38;

        const nearFlatDoor =
          footState.active &&
          Math.hypot(
            footState.x - aptInst.flatDoorWorldPos.x,
            footState.z - aptInst.flatDoorWorldPos.z
          ) < 3.1;
        aptInst.flatOpenProgress = THREE.MathUtils.damp(
          aptInst.flatOpenProgress,
          nearFlatDoor ? 1 : 0,
          9.5,
          dt
        );
        aptInst.flatDoorPivot.rotation.y = -aptInst.flatOpenProgress * 1.5;

        if (aptInst.detailGroup.visible && curScreen !== 'paused') {
          for (const npc of aptInst.residentNpcs) {
            if (npc.kind === 'neighbor_greet') {
              npc.rig.rightArm.rotation.x = 0.25 + Math.sin(elapsedSec * 2.1) * 0.2;
              continue;
            }
            npc.localX += npc.dir * 1.4 * dt;
            if (npc.localX > npc.maxX) {
              npc.localX = npc.maxX;
              npc.dir = -1;
            } else if (npc.localX < npc.minX) {
              npc.localX = npc.minX;
              npc.dir = 1;
            }
            npc.phase += dt * 5.8;
            const sw = Math.sin(npc.phase) * 0.45;
            npc.rig.leftLeg.rotation.x = sw;
            npc.rig.rightLeg.rotation.x = -sw;
            npc.rig.leftArm.rotation.x = -sw * 0.65;
            npc.rig.rightArm.rotation.x = sw * 0.65;
            npc.rig.group.position.set(
              npc.localX,
              0.2 + Math.abs(Math.sin(npc.phase)) * 0.06,
              npc.localZ
            );
            npc.rig.group.rotation.y = npc.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
          }
        }
      }

      // 3 Major Antalya Shopping Malls (MarkAntalya, 5M Migros, TerraCity)
      for (const mInst of world.mallInstances) {
        const mSt = getOperatingStatus('mall', effectiveClock);
        if (!mSt.isOpen) currentLockedIds.add(mInst.mall.id);
        const dSq = (playerWorldX - mInst.mall.x) ** 2 + (playerWorldZ - mInst.mall.z) ** 2;
        mInst.detailGroup.visible = dSq < 155 * 155;
        for (const lm of mInst.interiorLights) lm.emissiveIntensity = mSt.isOpen ? 1.05 : 0.08;

        const nearMallDoor =
          mSt.isOpen &&
          footState.active &&
          Math.hypot(footState.x - mInst.doorPos.x, footState.z - mInst.doorPos.z) < 5.2;
        mInst.openProgress = THREE.MathUtils.damp(mInst.openProgress, nearMallDoor ? 1 : 0, 9.0, dt);
        mInst.leftDoor.position.x = -1.32 - mInst.openProgress * 2.15;
        mInst.rightDoor.position.x = 1.32 + mInst.openProgress * 2.15;
      }

      // 07 Akdeniz Oto Galeri & Showroom Sliding Doors & Display Lighting
      {
        const shSt = getOperatingStatus('showroom', effectiveClock);
        if (!shSt.isOpen) currentLockedIds.add(AUTO_SHOWROOM.id);
        const galInst = world.autoShowroomInstance;
        const dSq = (playerWorldX - AUTO_SHOWROOM.x) ** 2 + (playerWorldZ - AUTO_SHOWROOM.z) ** 2;
        galInst.detailGroup.visible = dSq < 165 * 165;
        for (const lm of galInst.interiorLights) lm.emissiveIntensity = shSt.isOpen ? 1.35 : 0.15;
        const nearGalDoor =
          shSt.isOpen &&
          footState.active &&
          Math.hypot(footState.x - galInst.doorPos.x, footState.z - galInst.doorPos.z) < 4.5;
        galInst.openProgress = THREE.MathUtils.damp(galInst.openProgress, nearGalDoor ? 1 : 0, 9.5, dt);
        galInst.leftDoor.position.x = -1.05 - galInst.openProgress * 1.65;
        galInst.rightDoor.position.x = 1.05 + galInst.openProgress * 1.65;
      }

      // Akdeniz Sanayi Sitesi · Ekspertiz & Modifiye Roll-Up Steel Shutter Door (opens for BOTH vehicles & on-foot!)
      {
        const snSt = getOperatingStatus('sanayi', effectiveClock);
        if (!snSt.isOpen) currentLockedIds.add(SANAYI_WORKSHOP.id);
        const sanInst = world.sanayiWorkshopInstance;
        const dSq = (playerWorldX - SANAYI_WORKSHOP.x) ** 2 + (playerWorldZ - SANAYI_WORKSHOP.z) ** 2;
        sanInst.detailGroup.visible = dSq < 165 * 165;
        for (const lm of sanInst.interiorLights) lm.emissiveIntensity = snSt.isOpen ? 1.35 : 0.12;
        const nearSanDoor =
          snSt.isOpen &&
          Math.hypot(playerWorldX - sanInst.doorPos.x, playerWorldZ - sanInst.doorPos.z) < 11.5;
        sanInst.openProgress = THREE.MathUtils.damp(sanInst.openProgress, nearSanDoor ? 1 : 0, 8.5, dt);
        sanInst.shutterDoor.position.y = 0.18 + sanInst.openProgress * 3.4;
        sanInst.shutterDoor.scale.y = Math.max(0.16, 1 - sanInst.openProgress * 0.84);
      }

      if (curScreen === 'title') {
        const sway = Math.sin(elapsedSec * 0.26);
        camera.position.set(
          -28 + sway * 14,
          13.5 + Math.cos(elapsedSec * 0.22) * 2.4,
          16 + sway * 9
        );
        camera.lookAt(26, 9, 124);
        soundEngine.stopEngine();
      } else if (curScreen === 'playing') {
        const touch = touchInputsRef.current;
        const canControl =
          !isTablet &&
          !isSettings &&
          !propsRef.current.shopModalOpen &&
          !propsRef.current.realEstateModalOpen &&
          !propsRef.current.showroomModalOpen &&
          !propsRef.current.sanayiModalOpen &&
          !propsRef.current.mallModalOpen &&
          !propsRef.current.phase3ModalOpen;

        const keyFwd = canControl && (keys.has('KeyW') || keys.has('ArrowUp')) ? 1 : 0;
        const keyBack = canControl && (keys.has('KeyS') || keys.has('ArrowDown')) ? 1 : 0;
        const keyLeft = canControl && (keys.has('KeyA') || keys.has('ArrowLeft')) ? 1 : 0;
        const keyRight = canControl && (keys.has('KeyD') || keys.has('ArrowRight')) ? 1 : 0;
        const keyHandbrake = canControl && keys.has('Space');

        if (carState.collisionCooldown > 0) carState.collisionCooldown -= dt;
        if (carState.targetCooldown > 0) carState.targetCooldown -= dt;
        if (carState.edsCooldown > 0) carState.edsCooldown -= dt;

        let activeX = carState.x;
        let activeZ = carState.z;
        let activeHeading = carState.heading;
        let displaySpeedKmh = 0;

        if (doorAnim.mode !== 'idle') {
          // CHOREOGRAPHED DOOR EXIT / ENTER ANIMATION
          soundEngine.stopEngine();
          playerRig.cockpit.group.visible = false;
          playerRig.exteriorCabinGroup.visible = true;
          playerRig.driverDoorPivot.visible = true;
          if (playerRig.riderGroup) {
            playerRig.riderGroup.visible =
              doorAnim.mode === 'exiting' ? doorAnim.t <= 0.15 : doorAnim.t >= 0.82;
          }
          if (camera.near !== 0.5) {
            camera.near = 0.5;
            camera.updateProjectionMatrix();
          }

          doorAnim.t = Math.min(1, doorAnim.t + animDt / doorAnim.duration);
          const u = doorAnim.t;
          // Smooth door swing wide open (0 -> -1.18 rad outward on left) then shut cleanly (cars only)
          const doorOpenCurve = Math.sin(u * Math.PI);
          playerRig.driverDoorPivot.rotation.y = playerRig.isMotorcycle
            ? 0
            : -1.18 * Math.pow(doorOpenCurve, 0.62);

          // Step courier cleanly out from open doorway threshold (crouch-to-stand -> zero roof clipping!)
          const stepT =
            doorAnim.mode === 'exiting'
              ? THREE.MathUtils.smoothstep(u, 0.16, 0.84)
              : THREE.MathUtils.smoothstep(u, 0.08, 0.78);
          courierRig.group.visible =
            doorAnim.mode === 'exiting' ? u > 0.15 : u < 0.82;
          if (playerRig.riderGroup) {
            playerRig.riderGroup.visible = !courierRig.group.visible;
          }
          const cx = THREE.MathUtils.lerp(doorAnim.fromX, doorAnim.toX, stepT);
          const cz = THREE.MathUtils.lerp(doorAnim.fromZ, doorAnim.toZ, stepT);
          const standScale =
            doorAnim.mode === 'exiting'
              ? THREE.MathUtils.lerp(0.76, 1.0, THREE.MathUtils.smoothstep(stepT, 0, 0.65))
              : THREE.MathUtils.lerp(1.0, 0.76, THREE.MathUtils.smoothstep(stepT, 0.35, 1.0));
          courierRig.group.scale.set(1, standScale, 1);
          courierRig.group.position.set(cx, 0, cz);
          courierRig.group.rotation.y =
            doorAnim.mode === 'exiting'
              ? THREE.MathUtils.lerp(carState.heading + Math.PI * 0.45, carState.heading, stepT)
              : THREE.MathUtils.lerp(footState.heading, carState.heading - Math.PI * 0.45, stepT);

          const legSwing = Math.sin(stepT * Math.PI * 3) * 0.55;
          courierRig.leftLeg.rotation.x = legSwing;
          courierRig.rightLeg.rotation.x = -legSwing;
          courierRig.leftArm.rotation.x = -legSwing * 0.7;
          courierRig.rightArm.rotation.x = legSwing * 0.7;

          const fwdX = -Math.sin(carState.heading);
          const fwdZ = -Math.cos(carState.heading);
          const leftX = -Math.cos(carState.heading);
          const leftZ = Math.sin(carState.heading);
          // Scenic exterior side-rear shot clearly framing the open left door & courier stepping out
          _camDesired.set(
            carState.x + leftX * 4.8 - fwdX * 5.2,
            2.65,
            carState.z + leftZ * 4.8 - fwdZ * 5.2
          );
          _camLook.set(cx, 1.15, cz);
          camera.position.lerp(_camDesired, 1 - Math.exp(-8.5 * dt));
          camera.lookAt(_camLook);

          if (doorAnim.t >= 1) {
            playerRig.driverDoorPivot.rotation.y = 0;
            courierRig.group.scale.set(1, 1, 1);
            if (doorAnim.mode === 'exiting') {
              footState.active = true;
              footState.x = doorAnim.toX;
              footState.z = doorAnim.toZ;
              footState.heading = carState.heading;
              courierRig.group.position.set(footState.x, 0, footState.z);
              courierRig.group.rotation.y = footState.heading;
              courierRig.group.visible = true;
              soundEngine.playDoor();
              propsRef.current.onNotify(
                playerRig.isMotorcycle ? 'Motordan İndin' : 'Arabadan İndin',
                'Yürüyerek teslimat yapabilir veya [F] ile araca binebilirsin.'
              );
            } else {
              footState.active = false;
              courierRig.group.visible = false;
              if (!playerRig.isMotorcycle) soundEngine.playDoor();
            }
            doorAnim.mode = 'idle';
          }

          activeX = cx;
          activeZ = cz;
          activeHeading = carState.heading;
          displaySpeedKmh = 0;
        } else if (footState.active) {
          // ON-FOOT COURIER MOVEMENT (with Sprint + 3D Phone-Reading Animation!)
          playerRig.cockpit.group.visible = false;
          playerRig.exteriorCabinGroup.visible = true;
          if (playerRig.riderGroup) playerRig.riderGroup.visible = false;
          playerRig.driverDoorPivot.visible = true;
          playerRig.driverDoorPivot.rotation.y = 0;
          if (camera.near !== 0.5) {
            camera.near = 0.5;
            camera.updateProjectionMatrix();
          }
          soundEngine.stopEngine();
          footState.policeCooldown = Math.max(0, footState.policeCooldown - dt);
          const nearOfficer = POLICE_PATROLS.some(officer => Math.hypot(footState.x - officer.x, footState.z - officer.z) < 4);
          if (canControl && nearOfficer && footState.policeCooldown <= 0) {
            footState.policeWait += dt;
            if (footState.policeWait >= 3) {
              footState.policeWait = 0; footState.policeCooldown = 90;
              window.dispatchEvent(new Event(POLICE_EVENT));
            }
          } else footState.policeWait = 0;
          footState.accidentCooldown = Math.max(0, footState.accidentCooldown - dt);
          footState.fallTimer = Math.max(0, footState.fallTimer - dt);
          if (canControl && footState.accidentCooldown <= 0) {
            for (const ag of trafficAgents) {
              if (!ag.mesh.visible || ag.currentSpeed < 2.3) continue;
              // Ignore wraparound jumps; they are not physical motion across the map.
              if (Math.hypot(ag.mesh.position.x - ag.previousX, ag.mesh.position.z - ag.previousZ) > 10) continue;
              if (sweptDistance({x: ag.previousX, z: ag.previousZ}, {x: ag.mesh.position.x, z: ag.mesh.position.z}, footState) < 1.55) {
                footState.fallTimer = 3;
                footState.accidentCooldown = 6;
                window.dispatchEvent(new CustomEvent(ACCIDENT_EVENT, { detail: { type: 'player', speedKmh: ag.currentSpeed * 3.6 } }));
                soundEngine.playBump();
                break;
              }
            }
          }
          const moveForward = canControl && footState.fallTimer <= 0
            ? THREE.MathUtils.clamp((keyFwd - keyBack) + (touch.throttle - touch.brake) + (touch.moveY ?? 0), -1, 1)
            : 0;
          const turnInput = canControl && footState.fallTimer <= 0
            ? THREE.MathUtils.clamp((keyRight - keyLeft) + touch.steer + (touch.moveX ?? 0), -1, 1)
            : 0;
          const wantSprint =
            canControl &&
            (keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(touch.sprint)) &&
            Math.abs(moveForward) > 0.1;
          footState.isSprinting = wantSprint;

          footState.heading -= turnInput * 2.9 * dt;
          const walkSpeed = wantSprint ? 9.6 : 5.8;
          const fwdX = -Math.sin(footState.heading);
          const fwdZ = -Math.cos(footState.heading);
          const dx = fwdX * moveForward * walkSpeed * dt;
          const dz = fwdZ * moveForward * walkSpeed * dt;

          const colRes = resolveBuildingCollisions(footState.x + dx, footState.z + dz, 0.46, false);
          footState.x = colRes.x;
          footState.z = colRes.z;

          const movedDist = Math.hypot(dx, dz);
          if (movedDist > 0.005) {
            footState.walkPhase += movedDist * (wantSprint ? 4.4 : 3.6);
            footState.stepDistAccum += movedDist;
            if (footState.stepDistAccum > (wantSprint ? 1.55 : 1.85)) {
              footState.stepDistAccum = 0;
              soundEngine.playFootstep();
            }
          } else {
            footState.walkPhase = THREE.MathUtils.damp(footState.walkPhase, 0, 8, dt);
          }

          footState.phoneHoldBlend = THREE.MathUtils.damp(
            footState.phoneHoldBlend,
            isTablet ? 1 : 0,
            10,
            animDt
          );
          const ph = footState.phoneHoldBlend;

          const swingAmp = wantSprint ? 0.88 : 0.62;
          const swing = Math.sin(footState.walkPhase) * swingAmp * Math.min(1, Math.abs(moveForward) + 0.05);
          courierRig.leftLeg.rotation.x = swing;
          courierRig.rightLeg.rotation.x = -swing;

          const carrying = Boolean(delivery && delivery.phase === 'dropoff');
          courierRig.parcelMesh.visible = carrying && ph < 0.4;
          courierRig.phoneMesh.visible = ph > 0.15;

          // Render 3D held market bottle / drink / snack / grocery bag in courier's right hand!
          const curHeld = propsRef.current.heldItem;
          const activePropKey: CourierHeldPropType | null =
            carrying || ph > 0.15 || !curHeld
              ? null
              : curHeld === 'water'
              ? 'water'
              : curHeld === 'ayran' || curHeld === 'cola'
              ? 'drink'
              : curHeld === 'bag'
              ? 'bag'
              : 'snack';
          (Object.keys(courierRig.heldProps) as CourierHeldPropType[]).forEach((k) => {
            courierRig.heldProps[k].visible = k === activePropKey;
          });

          const baseLeftArmX = carrying ? 0.92 : -swing * 0.85;
          const baseRightArmX = carrying
            ? 0.92
            : activePropKey
            ? activePropKey === 'bag'
              ? 0.22 + swing * 0.2
              : 0.54 + swing * 0.24
            : swing * 0.85;
          courierRig.leftArm.rotation.x = THREE.MathUtils.lerp(baseLeftArmX, 0.12, ph);
          courierRig.rightArm.rotation.x = THREE.MathUtils.lerp(baseRightArmX, 1.24, ph);
          courierRig.rightArm.rotation.z = THREE.MathUtils.lerp(0, -0.26, ph);
          courierRig.headGroup.rotation.x = THREE.MathUtils.lerp(0, -0.34, ph);

          const bobY = movedDist > 0.005 ? Math.abs(Math.sin(footState.walkPhase)) * (wantSprint ? 0.08 : 0.04) : 0;
          courierRig.group.position.set(footState.x, bobY, footState.z);
          courierRig.group.rotation.y = footState.heading;
          courierRig.group.rotation.z = THREE.MathUtils.damp(courierRig.group.rotation.z, footState.fallTimer > 0.5 ? -Math.PI / 2 : 0, 6, dt);
          courierRig.group.rotation.x = THREE.MathUtils.damp(
            courierRig.group.rotation.x,
            wantSprint ? -0.1 : 0,
            8,
            dt
          );

          // Third-person courier camera (swings to front-left 3/4 when reading phone, tighter indoors so ceilings never block!)
          if (ph > 0.05) {
            const leftX = -Math.cos(footState.heading);
            const leftZ = Math.sin(footState.heading);
            _camDesired.set(
              THREE.MathUtils.lerp(footState.x - fwdX * 4.4, footState.x + fwdX * 2.1 + leftX * 1.35, ph),
              THREE.MathUtils.lerp(2.75, 1.85, ph),
              THREE.MathUtils.lerp(footState.z - fwdZ * 4.4, footState.z + fwdZ * 2.1 + leftZ * 1.35, ph)
            );
            _camLook.set(
              THREE.MathUtils.lerp(footState.x + fwdX * 4, footState.x - leftX * 0.45, ph),
              1.38,
              THREE.MathUtils.lerp(footState.z + fwdZ * 4, footState.z - leftZ * 0.45, ph)
            );
          } else {
            const isUnderRoof = Boolean(
              insideShopInst ||
                insideAptInst ||
                insideMallInst ||
                insideAutoShowroomFlag ||
                insideSanayiWorkshopFlag
            );
            const distCam = isUnderRoof ? 2.55 : 5.0;
            const heightCam = isUnderRoof ? 2.18 : 3.1;
            _camDesired.set(footState.x - fwdX * distCam, heightCam, footState.z - fwdZ * distCam);
            _camLook.set(footState.x + fwdX * 3.5, 1.32, footState.z + fwdZ * 3.5);
          }
          camera.position.lerp(_camDesired, 1 - Math.exp(-9.5 * dt));
          _vecA.copy(_camLook);
          camera.lookAt(_vecA);

          activeX = footState.x;
          activeZ = footState.z;
          activeHeading = footState.heading;
          displaySpeedKmh = Math.round(Math.abs(moveForward) * walkSpeed * 3.6);
        } else {
          // IMPROVED VEHICLE DRIVING PHYSICS
          playerRig.driverDoorPivot.rotation.y = 0;
          const throttle = canControl ? Math.max(keyFwd, touch.throttle) : 0;
          const brake = canControl ? Math.max(keyBack, touch.brake) : 0;
          const steerRaw = canControl
            ? THREE.MathUtils.clamp((keyRight - keyLeft) + touch.steer, -1, 1)
            : 0;
          const handbrake = canControl && (keyHandbrake || touch.handbrake);

          const hasFuel = fuelRef.current > 0.05;
          const maxSpeedMs = stats.topSpeedKmh / 3.6;

          carState.prevSpeed = carState.speed;

          // Realistic momentum-based acceleration (substepped in 50ms slices so low FPS never slows acceleration!)
          let longState = {
            speed: carState.speed,
            throttleSmooth: carState.throttleSmooth,
            brakeSmooth: carState.brakeSmooth,
            reverseHoldSec: carState.reverseHoldSec,
          };
          let remDt = dt;
          while (remDt > 0.0001) {
            const slice = Math.min(remDt, 0.05);
            longState = stepVehicleLongitudinal(longState, {
              throttle,
              brake,
              handbrake,
              hasFuel,
              maxSpeedMs,
              baseAccelMs2: stats.acceleration,
              dt: slice,
              transmissionMode: curSettings.transmissionMode,
              manualGear: carState.manualGear,
            });
            remDt -= slice;
          }
          carState.speed = longState.speed;
          carState.throttleSmooth = longState.throttleSmooth;
          carState.brakeSmooth = longState.brakeSmooth;
          carState.reverseHoldSec = longState.reverseHoldSec;

          // Track active gear + trigger right-hand shift animation whenever gear changes!
          const nextActiveGear: GearValue =
            curSettings.transmissionMode === 'manual'
              ? carState.manualGear
              : computeAutoGear(carState.speed);
          carState.gearSoundCooldown = Math.max(0, carState.gearSoundCooldown - dt);
          if (nextActiveGear !== carState.prevActiveGear) {
            const previousGear = carState.prevActiveGear;
            carState.prevActiveGear = nextActiveGear;
            carState.gearShiftAnimTimer = 0.52;
            if (curSettings.transmissionMode === 'auto' && carState.gearSoundCooldown <= 0 && previousGear > 0 && nextActiveGear > 0) {
              soundEngine.playGearShift(nextActiveGear > previousGear ? 'up' : 'down');
              carState.gearSoundCooldown = 0.4;
            }
          }
          carState.activeGear = nextActiveGear;
          if (carState.gearShiftAnimTimer > 0) {
            carState.gearShiftAnimTimer = Math.max(0, carState.gearShiftAnimTimer - dt);
          }

          // Progressive speed-sensitive steering
          const targetSteer = computeProgressiveSteer(
            steerRaw,
            carState.speed,
            curSettings.steeringSensitivity
          );
          carState.steerAngle = THREE.MathUtils.damp(carState.steerAngle, targetSteer, 12, dt);
          carState.steeringWheelAngle = THREE.MathUtils.damp(carState.steeringWheelAngle, steeringWheelTarget(steerRaw), 4.5, dt);
          const speedFactor = Math.min(1, Math.abs(carState.speed) / 3.6);
          const driftBonus = handbrake && Math.abs(carState.speed) > 5 ? 1.45 : 1.0;
          const reverseSign = carState.speed >= 0 ? 1 : -1;
          carState.heading +=
            carState.steerAngle * 3.25 * speedFactor * driftBonus * reverseSign * dt;

          const fwdX = -Math.sin(carState.heading);
          const fwdZ = -Math.cos(carState.heading);
          const nextX = carState.x + fwdX * carState.speed * dt;
          const nextZ = carState.z + fwdZ * carState.speed * dt;

          if (hasFuel && (throttle > 0 || Math.abs(carState.speed) > 1.5)) {
            const drain = (0.04 + throttle * 0.07 + Math.abs(carState.speed) * 0.0038) * dt;
            fuelRef.current = Math.max(0, fuelRef.current - drain);
          }

          const colRadius = playerRig.isMotorcycle ? 0.72 : 1.45;
          const colRes = resolveBuildingCollisions(nextX, nextZ, colRadius, true);
          let finalX = colRes.x;
          let finalZ = colRes.z;
          let collided = colRes.collided;

          const hitDist = playerRig.isMotorcycle ? 1.95 : 2.65;
          for (const ag of trafficAgents) {
            if (!ag.mesh.visible) continue;
            const d = Math.hypot(finalX - ag.mesh.position.x, finalZ - ag.mesh.position.z);
            if (d < hitDist) {
              const pushX = (finalX - ag.mesh.position.x) / (d || 1);
              const pushZ = (finalZ - ag.mesh.position.z) / (d || 1);
              finalX += pushX * (hitDist - d);
              finalZ += pushZ * (hitDist - d);
              collided = true;
            }
          }

          // A fast car can cross an NPC between frames, so test its swept path.
          const impactKmh = Math.abs(carState.speed) * 3.6;
          if (impactKmh >= 8) {
            for (const ped of pedestrians) {
              if (ped.fallTimer > 0 || !ped.rig.group.visible) continue;
              if (sweptDistance({x: carState.x, z: carState.z}, {x: finalX, z: finalZ}, {x: ped.worldX, z: ped.worldZ}) < (playerRig.isMotorcycle ? 1.1 : 1.7)) {
                ped.fallTimer = 7;
                ped.mode = 'stroll';
                carState.speed *= 0.45;
                soundEngine.playBump();
                window.dispatchEvent(new CustomEvent(ACCIDENT_EVENT, { detail: { type: 'pedestrian', speedKmh: impactKmh } }));
              }
            }
          }

          // EDS Speed Radar Zone Check!
          if (carState.edsCooldown <= 0) {
            const curKmh = Math.abs(carState.speed) * 3.6;
            for (const eds of EDS_RADAR_ZONES) {
              if (Math.hypot(finalX - eds.x, finalZ - eds.z) < 9.5 && curKmh > eds.limitKmh + 10) {
                carState.edsCooldown = 12;
                soundEngine.playRadarFlash();
                propsRef.current.onEdsFine(150, eds.name);
                break;
              }
            }
          }

          if (collided && Math.abs(carState.speed) > 4.5 && carState.collisionCooldown <= 0) {
            const impactSpeed = Math.abs(carState.speed);
            carState.speed *= -0.26;
            carState.trauma = Math.min(1, carState.trauma + 0.45);
            carState.collisionCooldown = 0.65;
            soundEngine.playBump();
            const wearDmg = Math.max(2, Math.round(impactSpeed * 0.45));
            const wearDirt = Math.max(1, Math.round(impactSpeed * 0.25));
            propsRef.current.onVehicleCollisionWear(wearDmg, wearDirt);
            if (delivery && delivery.phase === 'dropoff') {
              const protection = stats.fragilityProtectPct / 100;
              const dmg = Math.max(3, Math.round(impactSpeed * 0.85 * (1.2 - protection * 0.65)));
              propsRef.current.onCargoDamage(dmg);
            }
          } else if (collided) {
            carState.speed *= 0.55;
          }

          carState.x = finalX;
          carState.z = finalZ;

          // Realistic chassis suspension body roll (motorcycles lean INTO turns!) & accel/brake pitch!
          const accelDelta = (carState.speed - carState.prevSpeed) / Math.max(0.001, dt);
          const targetRoll = playerRig.isMotorcycle
            ? THREE.MathUtils.clamp(
                carState.steerAngle * Math.min(1, Math.abs(carState.speed) / 11) * 0.42,
                -0.34,
                0.34
              )
            : THREE.MathUtils.clamp(
                -carState.steerAngle * Math.min(1, Math.abs(carState.speed) / 14) * 0.14,
                -0.08,
                0.08
              );
          const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0022, -0.045, 0.045);
          carState.bodyRoll = THREE.MathUtils.damp(carState.bodyRoll, targetRoll, 9, dt);
          carState.bodyPitch = THREE.MathUtils.damp(carState.bodyPitch, targetPitch, 10, dt);

          playerRig.group.position.set(carState.x, 0, carState.z);
          playerRig.group.rotation.y = carState.heading;
          playerRig.chassisGroup.rotation.z = carState.bodyRoll;
          playerRig.chassisGroup.rotation.x = carState.bodyPitch;

          carState.wheelSpin += carState.speed * dt * 2.4;
          for (const fw of playerRig.frontWheels) {
            fw.rotation.y = carState.steerAngle * 0.88;
            fw.children[0].rotation.x = -carState.wheelSpin;
          }
          for (const rw of playerRig.rearWheels) {
            rw.children[0].rotation.x = -carState.wheelSpin;
          }
          const brakingNow = brake > 0 || handbrake;
          for (const bl of playerRig.brakeLights) {
            const m = bl.material as THREE.MeshStandardMaterial;
            m.emissiveIntensity = brakingNow ? 2.4 : 0.35 + dayNight.nightFactor * 0.75;
          }
          const tailGlowBase = Math.max(0, (dayNight.nightFactor - 0.25) / 0.75) * 0.42;
          playerRig.taillightPoolMat.opacity = brakingNow
            ? Math.min(0.95, tailGlowBase + 0.45)
            : tailGlowBase;

          const speedKmhAbs = Math.abs(carState.speed) * 3.6;
          const targetRpm = computeVehicleRpm(
            carState.speed,
            carState.activeGear,
            carState.throttleSmooth,
            stats.topSpeedKmh
          );
          doorAnim.rpmSmooth = THREE.MathUtils.damp(doorAnim.rpmSmooth, targetRpm, 9, dt);

          const isDrifting =
            (handbrake && Math.abs(carState.speed) > 5.5) ||
            (Math.abs(steerRaw) > 0.85 && Math.abs(carState.speed) > 15);
          soundEngine.updateEngine(
            carState.speed * 3.6,
            throttle,
            canControl,
            isDrifting,
            doorAnim.rpmSmooth
          );

          // Camera follow with POV 3D Cockpit mode, freelook, 2-bone IK arms, trauma shake & speed FOV kick
          carState.trauma = Math.max(0, carState.trauma - dt * 1.9);
          const shake = carState.trauma * carState.trauma * 0.35;
          const shakeX = Math.sin(now * 0.07) * shake;
          const shakeY = Math.cos(now * 0.09) * shake;

          if (camMode === 'pov') {
            playerRig.cockpit.group.visible = true;
            playerRig.exteriorCabinGroup.visible = false;
            if (playerRig.riderGroup) playerRig.riderGroup.visible = false;
            playerRig.driverDoorPivot.visible = false;

            // Animate 3D Steering Wheel (cars) OR Handlebar Yaw (motorcycles)
            if (playerRig.isMotorcycle) {
              playerRig.cockpit.steeringWheelPivot.rotation.y = THREE.MathUtils.clamp(
                carState.steerAngle * 0.78,
                -0.45,
                0.45
              );
              playerRig.cockpit.steeringWheelPivot.rotation.z = 0;
            } else {
              playerRig.cockpit.steeringWheelPivot.rotation.y = 0;
              playerRig.cockpit.steeringWheelPivot.rotation.z = carState.steeringWheelAngle;
            }

            // Animate 3D Speedometer Needle (0..140 km/h -> +2.18 .. -2.18 rad) & RPM Needle
            const speedRatio = THREE.MathUtils.clamp(speedKmhAbs / 140, 0, 1);
            playerRig.cockpit.speedNeedlePivot.rotation.z = 2.18 - speedRatio * 4.36;
            const rpmRatio = THREE.MathUtils.clamp(doorAnim.rpmSmooth / 7.0, 0, 1);
            playerRig.cockpit.rpmNeedlePivot.rotation.z = 2.18 - rpmRatio * 4.36;

            if (!playerRig.isMotorcycle) {
              // H-Pattern Gear Shifter Pitch & Roll (R, N, 1, 2, 3, 4, 5)
              const g = carState.activeGear;
              const gearPitchTarget =
                g === -1 ? 0.28 : g === 0 ? 0 : g % 2 === 1 ? -0.26 : 0.26;
              const gearRollTarget =
                g === -1 ? -0.24 : g === 1 || g === 2 ? 0.18 : g === 5 ? -0.22 : 0;
              doorAnim.gearPitchSmooth = THREE.MathUtils.damp(doorAnim.gearPitchSmooth, gearPitchTarget, 12, dt);
              doorAnim.gearRollSmooth = THREE.MathUtils.damp(doorAnim.gearRollSmooth, gearRollTarget, 12, dt);
              playerRig.cockpit.gearLeverPivot.rotation.x = doorAnim.gearPitchSmooth;
              playerRig.cockpit.gearLeverPivot.rotation.z = doorAnim.gearRollSmooth;

              // Animate 3D Gas / Brake / Clutch Pedals & Driver's Right Foot
              const clutchPress = carState.gearShiftAnimTimer > 0 ? Math.sin((carState.gearShiftAnimTimer / 0.55) * Math.PI) : 0;
              playerRig.cockpit.gasPedalPivot.rotation.x = 0.28 + carState.throttleSmooth * 0.32;
              playerRig.cockpit.brakePedalPivot.rotation.x = 0.24 + carState.brakeSmooth * 0.34;
              playerRig.cockpit.clutchPedalPivot.rotation.x = 0.22 + clutchPress * 0.36;
              playerRig.cockpit.rightFootPivot.rotation.x =
                -0.32 - carState.throttleSmooth * 0.26 + carState.brakeSmooth * 0.12;
              playerRig.cockpit.rightFootPivot.rotation.y = carState.brakeSmooth > 0.15 ? 0.18 : 0;
            }

            // Gauge Backlight tied to player-controlled Headlights + Nighttime!
            const dashGlow = carState.headlightsOn
              ? 1.25 + dayNight.nightFactor * 0.35
              : 0.22 + dayNight.nightFactor * 0.15;
            playerRig.cockpit.gaugeBacklightMat.emissiveIntensity = dashGlow;
            playerRig.cockpit.screenMat.emissiveIntensity = 0.45 + (carState.headlightsOn ? 0.55 : 0.15);

            // Player-controlled Windshield Wipers (cars only)
            if (!playerRig.isMotorcycle) {
              if (carState.wipersOn) {
                carState.wiperPhase += dt * 4.6;
                const targetWipe = 0.08 + (Math.sin(carState.wiperPhase) * 0.5 + 0.5) * 1.15;
                for (const wp of playerRig.cockpit.wiperPivots) {
                  wp.rotation.z = THREE.MathUtils.damp(wp.rotation.z, targetWipe, 14, dt);
                }
              } else {
                for (const wp of playerRig.cockpit.wiperPivots) {
                  wp.rotation.z = THREE.MathUtils.damp(wp.rotation.z, 0.06, 9, dt);
                }
              }
            }

            // Solve 2-Bone Analytical IK Arms + Rim/Handlebar-Aligned Grip Quaternions!
            carState.phoneHoldBlend = THREE.MathUtils.damp(
              carState.phoneHoldBlend,
              isTablet ? 1 : 0,
              10,
              animDt
            );
            const ph = carState.phoneHoldBlend;

            playerRig.group.updateMatrixWorld(true);
            _cockpitInvMat.copy(playerRig.cockpit.group.matrixWorld).invert();
            playerRig.cockpit.group.getWorldQuaternion(_cockpitInvQ).invert();
            playerRig.cockpit.leftWheelGripMarker.getWorldPosition(_ikLeft).applyMatrix4(_cockpitInvMat);
            playerRig.cockpit.rightWheelGripMarker.getWorldPosition(_ikRightWheel).applyMatrix4(_cockpitInvMat);
            playerRig.cockpit.leftWheelGripMarker.getWorldQuaternion(_ikQuatL).premultiply(_cockpitInvQ);
            playerRig.cockpit.rightWheelGripMarker.getWorldQuaternion(_ikQuatR).premultiply(_cockpitInvQ);
            playerRig.cockpit.gearKnobMarker.getWorldPosition(_ikGear).applyMatrix4(_cockpitInvMat);

            const shiftReach =
              !playerRig.isMotorcycle && carState.gearShiftAnimTimer > 0
                ? Math.sin((1 - carState.gearShiftAnimTimer / 0.55) * Math.PI)
                : 0;

            _ikRightFinal.copy(_ikRightWheel);
            if (shiftReach > 0.005) {
              _ikRightFinal.lerp(_ikGear, shiftReach);
              _ikRightFinal.y += Math.sin(shiftReach * Math.PI) * 0.04;
            }
            if (ph > 0.005) {
              _ikRightFinal.lerp(playerRig.cockpit.phoneHoldLocalPos, ph);
            }
            playerRig.cockpit.phoneMesh.visible = ph > 0.14;

            poseCockpitArm(playerRig.cockpit.leftArm, _ikLeft, 0.12, _ikQuatL);
            const rightRoll = THREE.MathUtils.lerp(-0.12, 1.38, ph);
            const useRightGripQuat = shiftReach <= 0.05 && ph <= 0.05 ? _ikQuatR : undefined;
            poseCockpitArm(playerRig.cockpit.rightArm, _ikRightFinal, rightRoll, useRightGripQuat);

            // Smooth POV Freelook (gentle auto-center only while driving fast & not actively dragging)
            if (!carState.isDraggingLook && Math.abs(carState.speed) > 9.5) {
              carState.povTargetYaw = THREE.MathUtils.damp(carState.povTargetYaw, 0, 0.75, dt);
              carState.povTargetPitch = THREE.MathUtils.damp(carState.povTargetPitch, 0, 0.75, dt);
            }
            carState.povLookYaw = THREE.MathUtils.damp(carState.povLookYaw, carState.povTargetYaw, 16, dt);
            carState.povLookPitch = THREE.MathUtils.damp(carState.povLookPitch, carState.povTargetPitch, 16, dt);

            // Position POV camera inside seated driver's eyes with live Height & Zoom offsets + Freelook!
            const microBob = Math.sin(elapsedSec * 14) * Math.min(0.008, Math.abs(carState.speed) * 0.0004);
            const povH = curSettings.povHeightOffset;
            const povZ = curSettings.povZoomOffset;
            const eyeX = playerRig.cockpit.eyeLocalPos.x;
            const eyeY = playerRig.cockpit.eyeLocalPos.y + 0.02 + povH + microBob;
            const eyeZ = playerRig.cockpit.eyeLocalPos.z + 0.08 - povZ;

            _camDesired.set(eyeX, eyeY, eyeZ);
            playerRig.chassisGroup.localToWorld(_camDesired);
            camera.position.copy(_camDesired);
            camera.position.x += shakeX * 0.25;
            camera.position.y += shakeY * 0.25;

            // Combine natural gaze pitch (-0.145) + freelook yaw/pitch + subtle left-down framing so 3D hand holding phone shines clearly next to the right-docked Phone HUD!
            const totalYaw =
              carState.povLookYaw - carState.steerAngle * 0.15 + ph * 0.22;
            const totalPitch = THREE.MathUtils.clamp(
              -0.145 + carState.povLookPitch - ph * 0.1,
              -0.82,
              0.48
            );
            const cosP = Math.cos(totalPitch);
            _camLook.set(
              eyeX + Math.sin(totalYaw) * cosP * 14,
              eyeY + Math.sin(totalPitch) * 14,
              eyeZ - Math.cos(totalYaw) * cosP * 14
            );
            playerRig.chassisGroup.localToWorld(_camLook);
            camera.lookAt(_camLook);

            if (ph > 0.14) {
              playerRig.cockpit.rightArm.handGroup.updateMatrixWorld(true);
              playerRig.cockpit.phoneMesh.lookAt(camera.position);
            }

            const targetPovFov = 73 + Math.min(7, Math.abs(carState.speed) * 0.22);
            if (camera.near !== 0.05 || Math.abs(camera.fov - targetPovFov) > 0.15) {
              camera.near = 0.05;
              camera.fov = THREE.MathUtils.damp(camera.fov, targetPovFov, 7, dt);
              camera.updateProjectionMatrix();
            }
          } else {
            playerRig.cockpit.group.visible = false;
            playerRig.exteriorCabinGroup.visible = true;
            if (playerRig.riderGroup) playerRig.riderGroup.visible = true;
            playerRig.driverDoorPivot.visible = true;

            const extH = curSettings.chaseHeightOffset;
            const extZoom = curSettings.chaseZoomOffset;

            const camScale = playerRig.isMotorcycle ? 0.72 : 1;
            if (camMode === 'hood') {
              _camDesired.set(
                carState.x + fwdX * (playerRig.isMotorcycle ? 0.35 : 0.6),
                (playerRig.isMotorcycle ? 1.55 : 1.85) + extH * 0.15,
                carState.z + fwdZ * (playerRig.isMotorcycle ? 0.35 : 0.6)
              );
              _camLook.set(carState.x + fwdX * 28, 1.45, carState.z + fwdZ * 28);
            } else if (camMode === 'far') {
              const distFar = Math.max(6.2, (15.5 - extZoom) * camScale);
              const hFar = Math.max(3.2, (9.8 + extH) * (playerRig.isMotorcycle ? 0.78 : 1));
              _camDesired.set(carState.x - fwdX * distFar, hFar, carState.z - fwdZ * distFar);
              _camLook.set(carState.x + fwdX * 10, 1.4, carState.z + fwdZ * 10);
            } else {
              const distChase = Math.max(4.6, (10.6 - extZoom) * camScale);
              const hChase = Math.max(2.4, (6.2 + extH) * (playerRig.isMotorcycle ? 0.72 : 1));
              _camDesired.set(carState.x - fwdX * distChase, hChase, carState.z - fwdZ * distChase);
              _camLook.set(carState.x + fwdX * 8.5, 1.45, carState.z + fwdZ * 8.5);
            }

            camera.position.lerp(_camDesired, 1 - Math.exp(-7.8 * dt));
            camera.position.x += shakeX;
            camera.position.y += shakeY;
            _vecA.copy(_camLook);
            camera.lookAt(_vecA);

            const targetFov = 55 + Math.min(11, Math.abs(carState.speed) * 0.4);
            if (camera.near !== 0.5 || Math.abs(camera.fov - targetFov) > 0.15) {
              camera.near = 0.5;
              camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
              camera.updateProjectionMatrix();
            }
          }

          activeX = carState.x;
          activeZ = carState.z;
          activeHeading = carState.heading;
          displaySpeedKmh = Math.round(speedKmhAbs);
        }

        // Delivery OR Career Branch Waypoint route ribbon & glowing beacon
        let targetPt: Vec2 | null = null;
        let targetKey = '';
        const brWp = propsRef.current.branchWaypoint;
        if (delivery) {
          const stop =
            delivery.phase === 'pickup'
              ? delivery.job.pickup
              : delivery.job.stops[delivery.currentStopIndex];
          if (stop) {
            targetPt = { x: stop.x, z: stop.z };
            targetKey = `${delivery.job.id}_${delivery.phase}_${delivery.currentStopIndex}`;
            beaconGroup.visible = true;
            beaconGroup.position.set(stop.x, 0, stop.z);
            const isPickup = delivery.phase === 'pickup';
            beaconRingMat.color.set(isPickup ? '#F59E0B' : '#10B981');
            beaconBeamMat.color.set(isPickup ? '#FACC15' : '#34D399');
          }
        } else if (brWp) {
          targetPt = brWp;
          targetKey = `branch_${brWp.x}_${brWp.z}`;
          beaconGroup.visible = true;
          beaconGroup.position.set(brWp.x, 0, brWp.z);
          beaconRingMat.color.set('#3B82F6');
          beaconBeamMat.color.set('#60A5FA');
        } else {
          beaconGroup.visible = false;
        }

        // Check live-world seamless interior containment (Shops, Emlak, Apartments, Malls, 07 Oto Galeri & Akdeniz Sanayi)
        insideShopInst = null;
        insideAptInst = null;
        insideMallInst = null;
        nearInteriorZoneFlag = null;
        nearApartmentZoneFlag = null;
        insideAutoShowroomFlag = false;
        nearShowroomVehicleIdVal = null;
        insideSanayiWorkshopFlag = false;
        nearSanayiZoneVal = null;

        {
          const galB = world.autoShowroomInstance.insideBounds;
          if (activeX >= galB.minX && activeX <= galB.maxX && activeZ >= galB.minZ && activeZ <= galB.maxZ) {
            insideAutoShowroomFlag = true;
            let bestDist = 4.2;
            for (const p of world.autoShowroomInstance.displayVehicles) {
              const d = Math.hypot(activeX - p.worldPos.x, activeZ - p.worldPos.z);
              if (d < bestDist) {
                bestDist = d;
                nearShowroomVehicleIdVal = p.vehicleId;
              }
            }
          }
        }

        {
          const sanB = world.sanayiWorkshopInstance.insideBounds;
          const sanInst = world.sanayiWorkshopInstance;
          const dWash = Math.hypot(activeX - sanInst.yikamaWorldPos.x, activeZ - sanInst.yikamaWorldPos.z);
          if (activeX >= sanB.minX && activeX <= sanB.maxX && activeZ >= sanB.minZ && activeZ <= sanB.maxZ) {
            insideSanayiWorkshopFlag = true;
            const dEks = Math.hypot(activeX - sanInst.ekspertizWorldPos.x, activeZ - sanInst.ekspertizWorldPos.z);
            const dBoya = Math.hypot(activeX - sanInst.boyaWorldPos.x, activeZ - sanInst.boyaWorldPos.z);
            nearSanayiZoneVal = dBoya < dEks ? 'boya_modifiye' : 'ekspertiz';
          } else if (dWash < 5.5) {
            nearSanayiZoneVal = 'yikama';
          }
        }

        if (footState.active) {
          for (const mInst of world.mallInstances) {
            const b = mInst.insideBounds;
            if (activeX >= b.minX && activeX <= b.maxX && activeZ >= b.minZ && activeZ <= b.maxZ) {
              insideMallInst = mInst;
              break;
            }
          }
          for (const shInst of world.shopInstances) {
            const b = shInst.insideBounds;
            if (activeX >= b.minX && activeX <= b.maxX && activeZ >= b.minZ && activeZ <= b.maxZ) {
              insideShopInst = shInst;
              const dCashier = Math.hypot(
                activeX - shInst.cashierWorldPos.x,
                activeZ - shInst.cashierWorldPos.z
              );
              const dShelf = Math.hypot(
                activeX - shInst.shelfWorldPos.x,
                activeZ - shInst.shelfWorldPos.z
              );
              nearInteriorZoneFlag = dCashier < 2.6 ? 'cashier' : dShelf < 2.8 ? 'shelf' : null;
              break;
            }
          }
          if (!insideShopInst) {
            for (const aptInst of world.apartmentInstances) {
              const b = aptInst.insideBounds;
              if (activeX >= b.minX && activeX <= b.maxX && activeZ >= b.minZ && activeZ <= b.maxZ) {
                insideAptInst = aptInst;
                const dBed = Math.hypot(
                  activeX - aptInst.bedWorldPos.x,
                  activeZ - aptInst.bedWorldPos.z
                );
                const dNeighbor = Math.hypot(
                  activeX - aptInst.neighborWorldPos.x,
                  activeZ - aptInst.neighborWorldPos.z
                );
                nearApartmentZoneFlag =
                  dBed < 2.6 ? 'bed' : dNeighbor < 2.6 ? 'neighbor' : null;
                break;
              }
            }
          }
        }

        if (targetPt) {
          if (targetKey !== lastTargetKey || elapsedSec - lastRouteCalcTime > 0.45) {
            lastTargetKey = targetKey;
            lastRouteCalcTime = elapsedSec;
            const rawRoute = findRoadPath({ x: activeX, z: activeZ }, targetPt);
            cachedRoute = offsetPathToRightLane(rawRoute, RIGHT_LANE_OFFSET);
            routeMesh.geometry.dispose();
            routeMesh.geometry = buildRouteRibbonGeometry(cachedRoute, 1.85);
            routeMesh.visible = true;
          }
        } else if (routeMesh.visible) {
          cachedRoute = [];
          routeMesh.visible = false;
          lastTargetKey = '';
        }

        const distToTarget = targetPt ? distance2D({ x: activeX, z: activeZ }, targetPt) : 0;
        nearTargetFlag = Boolean(delivery && targetPt && distToTarget < 13.5);
        nearFuelFlag = FUEL_STATIONS.some(
          (fs) => distance2D({ x: activeX, z: activeZ }, fs) < 14.5
        );
        const nearbyBranch =
          CAREER_JOBS.find((cb) => distance2D({ x: activeX, z: activeZ }, cb) < 18) ?? null;
        nearCareerBranchId = nearbyBranch ? nearbyBranch.id : null;

        const nearShopInst =
          world.shopInstances.find(
            (shInst) => distance2D({ x: activeX, z: activeZ }, shInst.doorPos) < 5.5
          ) ?? null;
        nearShopObj = nearShopInst ? nearShopInst.shop : null;

        nearRealEstateFlag =
          distance2D({ x: activeX, z: activeZ }, world.realEstateInstance.doorPos) < 5.5 ||
          distance2D({ x: activeX, z: activeZ }, world.realEstateInstance.brokerWorldPos) < 4.5;

        const nearGalObj =
          ANTALYA_AUTO_GALLERIES.find(
            (gal) => distance2D({ x: activeX, z: activeZ }, { x: gal.x, z: gal.z }) < 20
          ) ?? null;
        nearGalleryIdVal = insideAutoShowroomFlag
          ? AUTO_SHOWROOM.id
          : nearGalObj
          ? nearGalObj.id
          : null;

        nearAutoShowroomFlag =
          insideAutoShowroomFlag ||
          distance2D({ x: activeX, z: activeZ }, world.autoShowroomInstance.doorPos) < 6.5 ||
          distance2D({ x: activeX, z: activeZ }, world.autoShowroomInstance.dealerWorldPos) < 5.5 ||
          Boolean(nearGalObj);

        const nearSanObj =
          ANTALYA_SANAYI_COMPLEXES.find(
            (sc) => distance2D({ x: activeX, z: activeZ }, { x: sc.x, z: sc.z }) < 28
          ) ?? null;
        nearSanayiComplexIdVal = insideSanayiWorkshopFlag
          ? SANAYI_WORKSHOP.id
          : nearSanObj
          ? nearSanObj.id
          : null;

        nearSanayiWorkshopFlag =
          insideSanayiWorkshopFlag ||
          nearSanayiZoneVal === 'yikama' ||
          distance2D({ x: activeX, z: activeZ }, world.sanayiWorkshopInstance.doorPos) < 9.5 ||
          Boolean(nearSanObj);

        const nearRestCorridor =
          HIGHWAY_CORRIDORS.find(
            (hc) => distance2D({ x: activeX, z: activeZ }, hc.restStopPos) < 18
          ) ?? null;
        nearHighwayRestStopStr = nearRestCorridor ? nearRestCorridor.restStopName : null;

        const nearAptInst =
          world.apartmentInstances.find(
            (ap) => distance2D({ x: activeX, z: activeZ }, ap.lobbyDoorPos) < 5.5
          ) ?? null;
        nearApartmentObj = nearAptInst ? nearAptInst.apt : null;

        const nearMallObj =
          ANTALYA_MALLS.find((m) => distance2D({ x: activeX, z: activeZ }, m) < 48) ?? null;
        nearMallIdStr = nearMallObj ? nearMallObj.id : null;
        nearMallNameStr = nearMallObj ? nearMallObj.name : null;

        const activeHighwayCorridor = getHighwayCorridorAt(activeX, activeZ);
        const nearExitObj =
          HIGHWAY_EXITS.find((ex) => distance2D({ x: activeX, z: activeZ }, ex) < 26) ?? null;
        nearHighwayExitStr = activeHighwayCorridor
          ? `${activeHighwayCorridor.routeCode} · ${activeHighwayCorridor.name}`
          : nearExitObj
          ? `${nearExitObj.routeCode} · ${nearExitObj.destinations}`
          : null;

        const nearOuterHubObj =
          OUTER_DISTRICT_HUBS.find(
            (hub) =>
              distance2D({ x: activeX, z: activeZ }, hub) < 28 ||
              distance2D({ x: activeX, z: activeZ }, hub.highwayEntryPos) < 28
          ) ?? null;
        nearOuterHubIdVal = nearOuterHubObj ? nearOuterHubObj.id : null;
        nearOuterHubNameStr = nearOuterHubObj ? nearOuterHubObj.name : null;

        // Closed at night indicator when approaching closed Markets, Malls, Emlak, Showroom, Sanayi or Career Branches
        nearClosedNoticeStr = null;
        if (nearShopObj) {
          const st = getOperatingStatus(getShopOperatingType(nearShopObj), effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `${nearShopObj.shortTitle} kapalı (${st.hoursLabel}) · 7/24 Tekel açık!`;
          }
        } else if (nearAutoShowroomFlag) {
          const st = getOperatingStatus('showroom', effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `07 Akdeniz Oto Galeri kapalı (${st.hoursLabel})`;
          }
        } else if (nearSanayiWorkshopFlag) {
          const st = getOperatingStatus('sanayi', effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `Akdeniz Sanayi Sitesi kapalı (${st.hoursLabel})`;
          }
        } else if (nearRealEstateFlag) {
          const st = getOperatingStatus('official', effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `07 Akdeniz Emlak kapalı (${st.hoursLabel})`;
          }
        } else if (nearbyBranch) {
          const st = getOperatingStatus('official', effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `${nearbyBranch.branchName} kapalı (${st.hoursLabel})`;
          }
        } else if (nearMallObj) {
          const st = getOperatingStatus('mall', effectiveClock);
          if (!st.isOpen) {
            nearClosedNoticeStr = `${nearMallObj.name} kapalı (${st.hoursLabel})`;
          }
        }

        const nearVeh = footState.active
          ? Math.hypot(footState.x - carState.x, footState.z - carState.z) < 6.5
          : true;

        // Auto-pickup / auto-dropoff inside glowing zone (both in car slow or on foot!)
        if (
          nearTargetFlag &&
          (footState.active || Math.abs(carState.speed) < 5.5) &&
          carState.targetCooldown <= 0
        ) {
          carState.targetCooldown = 1.2;
          propsRef.current.onReachTarget();
        }

        if (now - lastTelemetryEmit > 120) {
          lastTelemetryEmit = now;
          const street = insideShopInst
            ? insideShopInst.shop.name
            : insideMallInst
            ? insideMallInst.mall.name
            : insideAutoShowroomFlag
            ? AUTO_SHOWROOM.name
            : insideSanayiWorkshopFlag
            ? SANAYI_WORKSHOP.name
            : insideAptInst
            ? `${insideAptInst.apt.buildingName} · ${insideAptInst.apt.apartmentNo}`
            : activeHighwayCorridor
            ? `${activeHighwayCorridor.routeCode} · ${activeHighwayCorridor.name}`
            : getStreetNameAt(activeX, activeZ);
          const guidance = computeTurnGuidance(
            { x: activeX, z: activeZ },
            activeHeading,
            cachedRoute,
            street
          );
          const speedLimit = activeHighwayCorridor
            ? activeHighwayCorridor.speedLimitKmh
            : street.includes('BULVAR') || street.includes('SAHİL') || street.includes('ÇEVRE')
            ? 70
            : 50;

          propsRef.current.onFuelChange(fuelRef.current);
          propsRef.current.onTelemetry({
            x: activeX,
            z: activeZ,
            heading: activeHeading,
            speedKmh: displaySpeedKmh,
            speedLimitKmh: speedLimit,
            fuelL: fuelRef.current,
            fuelCapacityL: stats.fuelCapacityL,
            district: getDistrictAt(activeX, activeZ),
            districtName: getOuterDistrictAt(activeX, activeZ)?.name,
            currentStreet: street,
            nearFuelStation: nearFuelFlag,
            nearTargetZone: nearTargetFlag,
            nearCareerBranchId,
            nearCareerBranchName: nearbyBranch ? nearbyBranch.branchName : null,
            nearShopId: nearShopObj ? nearShopObj.id : null,
            nearShopName: nearShopObj ? nearShopObj.name : null,
            insideShopId: insideShopInst ? insideShopInst.shop.id : null,
            insideShopName: insideShopInst ? insideShopInst.shop.name : null,
            nearInteriorZone: nearInteriorZoneFlag,
            nearRealEstateOffice: nearRealEstateFlag,
            nearApartmentId: nearApartmentObj ? nearApartmentObj.id : null,
            nearApartmentName: nearApartmentObj
              ? `${nearApartmentObj.buildingName} · ${nearApartmentObj.apartmentNo}`
              : null,
            insideApartmentId: insideAptInst ? insideAptInst.apt.id : null,
            insideApartmentName: insideAptInst
              ? `${insideAptInst.apt.buildingName} · ${insideAptInst.apt.apartmentNo}`
              : null,
            nearApartmentZone: nearApartmentZoneFlag,
            nearClosedNotice: nearClosedNoticeStr,
            nearHighwayExit: nearHighwayExitStr,
            nearMallName: nearMallNameStr,
            insideMallId: insideMallInst ? insideMallInst.mall.id : null,
            insideMallName: insideMallInst ? insideMallInst.mall.name : null,
            nearOuterHubId: nearOuterHubIdVal,
            nearOuterHubName: nearOuterHubNameStr,
            nearAutoShowroom: nearAutoShowroomFlag,
            insideAutoShowroom: insideAutoShowroomFlag,
            nearShowroomVehicleId: nearShowroomVehicleIdVal,
            nearGalleryId: nearGalleryIdVal,
            nearSanayiWorkshop: nearSanayiWorkshopFlag,
            insideSanayiWorkshop: insideSanayiWorkshopFlag,
            nearSanayiComplexId: nearSanayiComplexIdVal,
            nearSanayiZone: nearSanayiZoneVal,
            nearHighwayRestStop: nearHighwayRestStopStr,
            isOnFoot: footState.active,
            nearVehicle: nearVeh,
            carryingPackage: Boolean(delivery && delivery.phase === 'dropoff'),
            isRaining: dayNight.raining,
            trafficSignalNS: signals.ns,
            trafficSignalEW: signals.ew,
            timeOfDayHours: dayNight.hours,
            distanceToTargetM: targetPt ? Math.round(cachedRoute.length > 1 ? remainingRouteDistance({ x: activeX, z: activeZ }, cachedRoute) : distToTarget) : 0,
            gear: carState.activeGear,
            rpm: Number(doorAnim.rpmSmooth.toFixed(2)),
            headlightsOn: carState.headlightsOn,
            wipersOn: carState.wipersOn,
            isSprinting: footState.active && footState.isSprinting,
            guidance,
            routePoints: cachedRoute,
          });
        }
      } else {
        soundEngine.stopEngine();
      }

      if (propsRef.current.screenState === 'playing' && phoneCameraRequest && propsRef.current.tabletOpen) {
        phoneCamera.render(renderer, scene, phoneCameraRequest, playerRig, courierRig, footState.active, now, isSoftwareGl);
      }
      if (propsRef.current.screenState === 'playing' && propsRef.current.cameraMode === 'pov' && !footState.active) {
        rearViewMirrors.update(renderer, scene, playerRig.group, now, isSoftwareGl);
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => stepSimulation(performance.now()));
      } else {
        frameId = requestAnimationFrame(stepSimulation);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(() => stepSimulation(performance.now()));
    } else {
      frameId = requestAnimationFrame(stepSimulation);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      soundEngine.stopEngine();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener(PHONE_CAMERA_EVENT, onPhoneCamera);
      window.removeEventListener(HORN_EVENT, onHorn);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      resizeObs.disconnect();
      world.disposables.forEach((d) => d.dispose());
      playerRig.disposables.forEach((d) => d.dispose());
      courierRig.disposables.forEach((d) => d.dispose());
      starGeo.dispose();
      starMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      envRT?.dispose();
      rearViewMirrors.dispose();
      phoneCamera.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-950 text-slate-200 p-6 text-center">
        <div className="max-w-md space-y-2">
          <h2 className="text-xl font-bold">3D Görüntüleme Başlatılamadı</h2>
          <p className="text-sm text-slate-400">
            Tarayıcınızda WebGL desteği kapalı görünüyor. Donanım hızlandırmayı açıp sayfayı yenileyin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#8ECAE6]"
      aria-label="Antalya 3D Kurye Dünyası"
    />
  );
};
