import {
  APARTMENT_MAP,
  CAREER_JOBS,
  createEmptyUpgrades,
  DELIVERY_POIS,
  DISTRICTS,
  getDistrictAt,
  HIGHWAY_CORRIDORS,
  HORIZONTAL_STREETS,
  INITIAL_DRIVERS,
  INITIAL_MESSAGES,
  INITIAL_MISSIONS,
  RIGHT_LANE_OFFSET,
  ROAD_EDGES,
  ROAD_NODE_MAP,
  ROAD_NODES,
  ROAD_X,
  ROAD_Z,
  SHOP_MAP,
  SHOP_PRODUCTS,
  VEHICLE_MAP,
  VERTICAL_STREETS,
  WINDOW_TINT_PALETTE,
} from './antalyaData';
import {
  ActiveDelivery,
  CareerId,
  CompanyState,
  DeliveryJob,
  DistrictId,
  EffectiveVehicleStats,
  GameSettings,
  GearValue,
  HeldItemId,
  HighwayCorridor,
  JobSortMode,
  OperatingPlaceType,
  ShopId,
  SignalColor,
  TimeOfDayPreset,
  TransmissionMode,
  TurnGuidance,
  UpgradeKey,
  Vec2,
  VehicleId,
  WeatherPreset,
  WindowTintId,
} from './types';
import {
  buyCourierGear,
  buyHomeUpgrade,
  buyMallFoodItem,
  getCourierGearFragilityBonus,
  getCourierGearTipMultiplier,
  getHomePassiveMultiplier,
  workMallShift,
} from './phase2Rules';
import {
  buyHighwayRestSpecialty,
  completeRegionalHighwayContract,
  getActiveRegionalContract,
  getIntercityRoutePassiveBonusTL,
  refuelAtHighwayTerminal,
  startRegionalHighwayContract,
  unlockIntercityFleetRoute,
} from './phase3Rules';
import {
  buyOrSelectVehicleAtGallery,
  getGalleryById,
  getGalleryVehiclePricing,
  getNearestRoadDrivewayPoint,
  negotiateGalleryVehicle,
  performSanayiShopService,
} from './buildings/buildingsRules';

export {
  buyCourierGear,
  buyHighwayRestSpecialty,
  buyHomeUpgrade,
  buyMallFoodItem,
  buyOrSelectVehicleAtGallery,
  completeRegionalHighwayContract,
  getActiveRegionalContract,
  getCourierGearFragilityBonus,
  getCourierGearTipMultiplier,
  getGalleryById,
  getGalleryVehiclePricing,
  getHomePassiveMultiplier,
  getIntercityRoutePassiveBonusTL,
  getNearestRoadDrivewayPoint,
  negotiateGalleryVehicle,
  performSanayiShopService,
  refuelAtHighwayTerminal,
  startRegionalHighwayContract,
  unlockIntercityFleetRoute,
  workMallShift,
};

export const STORAGE_KEY = 'antalya_kurye_07_save_v1';
export const SETTINGS_STORAGE_KEY = 'antalya_kurye_07_settings_v1';

export const UPGRADE_CONFIG: Record<
  UpgradeKey,
  {
    label: string;
    benefitText: string;
    baseCost: number;
    stepCost: number;
    maxLevel: number;
  }
> = {
  engine: {
    label: 'Motor',
    benefitText: '+%12 çekiş gücü',
    baseCost: 1200,
    stepCost: 900,
    maxLevel: 4,
  },
  suspension: {
    label: 'Süspansiyon ve lastik',
    benefitText: '-%15 yük hasarı',
    baseCost: 950,
    stepCost: 750,
    maxLevel: 4,
  },
  cargo: {
    label: 'Kasa',
    benefitText: '+1,2 m³ kasa',
    baseCost: 1100,
    stepCost: 850,
    maxLevel: 4,
  },
  fuelTank: {
    label: 'Yakıt deposu',
    benefitText: '+18 l depo, ~160 km daha',
    baseCost: 700,
    stepCost: 550,
    maxLevel: 4,
  },
};

export function createInitialCompanyState(): CompanyState {
  return {
    name: '07 Akdeniz Ekspres',
    activeCareer: 'unemployed',
    appliedCareers: [],
    money: 50000,
    xp: 0,
    level: 1,
    totalDeliveries: 0,
    totalEarnings: 0,
    totalUpgrades: 0,
    totalFinesPaid: 0,
    unlockedDistricts: ['muratpasa', 'kaleici', 'konyaalti', 'lara', 'kepez'],
    ownedVehicles: ['sahin'],
    activeVehicleId: 'sahin',
    upgradesByVehicle: {
      sahin: createEmptyUpgrades(),
      moto_scooter: createEmptyUpgrades(),
      doblo: createEmptyUpgrades(),
      moto_maxi: createEmptyUpgrades(),
      panelvan: createEmptyUpgrades(),
      kamyonet: createEmptyUpgrades(),
    },
    customPaintByVehicle: {},
    customRimByVehicle: {},
    customTintByVehicle: {},
    customPlateByVehicle: {},
    vehicleHealthByVehicle: {
      sahin: 100,
      moto_scooter: 100,
      doblo: 100,
      moto_maxi: 100,
      panelvan: 100,
      kamyonet: 100,
    },
    vehicleDirtByVehicle: {
      sahin: 0,
      moto_scooter: 0,
      doblo: 0,
      moto_maxi: 0,
      panelvan: 0,
      kamyonet: 0,
    },
    negotiatedVehicleDiscounts: {},
    currentFuelL: VEHICLE_MAP.sahin.baseFuelLiters,
    drivers: INITIAL_DRIVERS.map((d) => ({ ...d })),
    messages: INITIAL_MESSAGES.map((m) => ({ ...m })),
    missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
    gameClockMinutes: 13 * 60 + 5, // 13:05
    hunger: 100,
    thirst: 100,
    energy: 100,
    heldItem: null,
    heldItemUses: 0,
    shopShiftCount: 0,
    rentedApartmentId: null,
    negotiatedDiscountsByApt: {},
    totalRentPaid: 0,
    sleepCount: 0,
    ownedCourierGear: [],
    ownedHomeUpgrades: [],
    activeRegionalContractId: null,
    completedRegionalContracts: 0,
    unlockedIntercityRoutes: [],
  };
}

export function formatMoneyTL(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('tr-TR')} ₺`;
}

export function formatClock(totalMinutes: number): string {
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mm = Math.floor(clamped / 60);
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
  }
  return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
}

export function getUpgradeCost(key: UpgradeKey, currentLevel: number): number {
  const cfg = UPGRADE_CONFIG[key];
  return cfg.baseCost + currentLevel * cfg.stepCost;
}

export function isMotorcycle(vehicleId: VehicleId): boolean {
  return VEHICLE_MAP[vehicleId]?.vehicleKind === 'moto';
}

export function getVehicleStats(
  state: CompanyState,
  vehicleId: VehicleId = state.activeVehicleId
): EffectiveVehicleStats {
  const def = VEHICLE_MAP[vehicleId];
  const upg = state.upgradesByVehicle[vehicleId] ?? createEmptyUpgrades();
  const isMoto = def.vehicleKind === 'moto';
  return {
    topSpeedKmh: Math.round(def.baseTopSpeedKmh * (1 + upg.engine * 0.12)),
    acceleration: def.baseAcceleration * (1 + upg.engine * 0.12),
    cargoM3: Number((def.baseCargoM3 + upg.cargo * (isMoto ? 0.35 : 1.2)).toFixed(1)),
    fuelCapacityL: def.baseFuelLiters + upg.fuelTank * (isMoto ? 4 : 18),
    fragilityProtectPct: Math.min(
      100,
      def.baseFragilityProtect + upg.suspension * 8 + getCourierGearFragilityBonus(state)
    ),
    tractionPct: Math.min(100, (isMoto ? 76 : 68) + upg.engine * 8),
  };
}

export function distance2D(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function findNearestRoadNode(pos: Vec2): string {
  let bestId = ROAD_NODES[0].id;
  let bestDist = Infinity;
  for (const node of ROAD_NODES) {
    const d = (node.x - pos.x) ** 2 + (node.z - pos.z) ** 2;
    if (d < bestDist) {
      bestDist = d;
      bestId = node.id;
    }
  }
  return bestId;
}

/**
 * Deterministic shortest path along Antalya street intersections (Dijkstra / A*)
 */
export function findRoadPath(from: Vec2, to: Vec2): Vec2[] {
  const startId = findNearestRoadNode(from);
  const goalId = findNearestRoadNode(to);

  if (startId === goalId) {
    const node = ROAD_NODE_MAP[startId];
    return [
      { x: from.x, z: from.z },
      { x: node.x, z: node.z },
      { x: to.x, z: to.z },
    ];
  }

  const dist: Record<string, number> = { [startId]: 0 };
  const prev: Record<string, string | null> = { [startId]: null };
  const unvisited = new Set<string>(ROAD_NODES.map((n) => n.id));

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist[id] ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }
    if (!current || best === Infinity) break;
    if (current === goalId) break;
    unvisited.delete(current);

    const curNode = ROAD_NODE_MAP[current];
    for (const neighborId of ROAD_EDGES[current] ?? []) {
      if (!unvisited.has(neighborId)) continue;
      const nb = ROAD_NODE_MAP[neighborId];
      const alt = best + Math.hypot(nb.x - curNode.x, nb.z - curNode.z);
      if (alt < (dist[neighborId] ?? Infinity)) {
        dist[neighborId] = alt;
        prev[neighborId] = current;
      }
    }
  }

  const nodePath: Vec2[] = [];
  let cursor: string | null = goalId;
  while (cursor) {
    const n = ROAD_NODE_MAP[cursor];
    nodePath.push({ x: n.x, z: n.z });
    cursor = prev[cursor] ?? null;
  }
  nodePath.reverse();

  // Drop first intersection node if player is already between nodePath[0] and nodePath[1] (prevents double-back ribbon)
  let startIdx = 0;
  if (nodePath.length >= 2) {
    const direct = distance2D(from, nodePath[1]);
    const viaFirst = distance2D(from, nodePath[0]) + distance2D(nodePath[0], nodePath[1]);
    if (direct < viaFirst - 2) {
      startIdx = 1;
    }
  }

  // Stitch player start and exact target cleanly without backtracking
  const points: Vec2[] = [{ x: from.x, z: from.z }];
  for (let i = startIdx; i < nodePath.length; i++) {
    const pt = nodePath[i];
    if (distance2D(points[points.length - 1], pt) > 3) {
      points.push(pt);
    }
  }
  if (distance2D(points[points.length - 1], to) > 2) {
    // When routing out onto the 3 intercity highway corridors, keep the route ribbon centered on the highway roadbed
    if (to.x < -560) {
      points.push({ x: to.x, z: 220 });
    } else if (to.x > 560) {
      points.push({ x: to.x, z: -110 });
    } else if (to.z < -560) {
      points.push({ x: 0, z: to.z });
    } else {
      // If destination is an off-road building/sanayi/gallery/site, route along the avenue to its driveway entrance first!
      const drivewayPt = getNearestRoadDrivewayPoint(to);
      if (
        distance2D(drivewayPt, to) > 4 &&
        distance2D(points[points.length - 1], drivewayPt) > 4
      ) {
        points.push(drivewayPt);
      }
    }
    if (distance2D(points[points.length - 1], to) > 2) {
      points.push({ x: to.x, z: to.z });
    }
  }
  return points;
}

export function getStreetNameAt(x: number, z: number): string {
  let bestDistH = Infinity;
  let bestH = 'ATATÜRK CADDESİ';
  for (const rz of ROAD_Z) {
    const d = Math.abs(z - rz);
    if (d < bestDistH) {
      bestDistH = d;
      bestH = HORIZONTAL_STREETS[rz];
    }
  }
  let bestDistV = Infinity;
  let bestV = 'CUMHURİYET CD.';
  for (const rx of ROAD_X) {
    const d = Math.abs(x - rx);
    if (d < bestDistV) {
      bestDistV = d;
      bestV = VERTICAL_STREETS[rx];
    }
  }
  return bestDistH <= bestDistV ? bestH : bestV;
}

export function computeTurnGuidance(
  playerPos: Vec2,
  heading: number,
  route: Vec2[],
  fallbackStreet: string
): TurnGuidance {
  if (route.length < 2) {
    return {
      streetName: fallbackStreet,
      distanceM: 0,
      direction: 'straight',
      label: 'Serbest sürüş',
    };
  }

  const finalPt = route[route.length - 1];
  const distToGoal = distance2D(playerPos, finalPt);
  if (distToGoal < 24) {
    return {
      streetName: fallbackStreet,
      distanceM: Math.round(distToGoal),
      direction: 'arrive',
      label: `${Math.max(5, Math.round(distToGoal))} m · teslim noktası`,
    };
  }

  // Find next waypoint at least 14m ahead
  let nextIdx = 1;
  while (nextIdx < route.length - 1 && distance2D(playerPos, route[nextIdx]) < 14) {
    nextIdx++;
  }

  const nextPt = route[nextIdx];
  const distNext = distance2D(playerPos, nextPt);
  const segStreet = getStreetNameAt(nextPt.x, nextPt.z);

  // Check if player heading is pointing opposite to the logical route direction (needs U-turn!)
  const fwdX = -Math.sin(heading);
  const fwdZ = -Math.cos(heading);
  const dx = nextPt.x - playerPos.x;
  const dz = nextPt.z - playerPos.z;
  const len = Math.hypot(dx, dz) || 1;
  const headingDot = (fwdX * dx + fwdZ * dz) / len;
  const cross = (fwdX * dz - fwdZ * dx) / len;

  if (headingDot < -0.45) {
    return {
      streetName: segStreet,
      distanceM: Math.round(distNext),
      direction: 'uturn',
      label: `İleriden U dönüşü yap · Ters yöndesin (${formatDistance(distNext)})`,
    };
  }

  if (nextIdx < route.length - 1) {
    const afterPt = route[nextIdx + 1];
    const v1x = nextPt.x - playerPos.x;
    const v1z = nextPt.z - playerPos.z;
    const v2x = afterPt.x - nextPt.x;
    const v2z = afterPt.z - nextPt.z;
    const len1 = Math.hypot(v1x, v1z) || 1;
    const len2 = Math.hypot(v2x, v2z) || 1;
    const turnCross = (v1x * v2z - v1z * v2x) / (len1 * len2);
    const dot = (v1x * v2x + v1z * v2z) / (len1 * len2);

    if (dot < 0.72) {
      const dir: 'left' | 'right' = turnCross < 0 ? 'left' : 'right';
      return {
        streetName: getStreetNameAt((nextPt.x + afterPt.x) * 0.5, (nextPt.z + afterPt.z) * 0.5),
        distanceM: Math.round(distNext),
        direction: dir,
        label: `${formatDistance(distNext)} · ${dir === 'left' ? 'sola dön' : 'sağa dön'}`,
      };
    }
  }

  if (cross < -0.55) {
    return {
      streetName: segStreet,
      distanceM: Math.round(distNext),
      direction: 'left',
      label: `${formatDistance(distNext)} · sola dön`,
    };
  }
  if (cross > 0.55) {
    return {
      streetName: segStreet,
      distanceM: Math.round(distNext),
      direction: 'right',
      label: `${formatDistance(distNext)} · sağa dön`,
    };
  }

  return {
    streetName: segStreet,
    distanceM: Math.round(distNext),
    direction: 'straight',
    label: `${formatDistance(distNext)} · düz devam et`,
  };
}

export function generateJobOffers(
  state: CompanyState,
  playerPos: Vec2,
  seed: number = 1
): DeliveryJob[] {
  const stats = getVehicleStats(state);
  const unlockedSet = new Set<DistrictId>(state.unlockedDistricts);
  const eligiblePois = DELIVERY_POIS.filter((p) => unlockedSet.has(p.district));
  const pool = eligiblePois.length >= 3 ? eligiblePois : DELIVERY_POIS.slice(0, 6);

  // Deterministic PRNG (Mulberry32) so tests & refreshes are clean
  let s = (seed + state.totalDeliveries * 97 + 1337) >>> 0;
  const rand = () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const careerMode: Exclude<CareerId, 'unemployed'> =
    state.activeCareer === 'unemployed' ? 'kurye' : state.activeCareer;

  const descriptionsByCareer: Record<Exclude<CareerId, 'unemployed'>, string[]> = {
    kurye: [
      'Turist Ekspres otel paketi',
      'Acil e-ticaret teslimatı',
      'Dükkan tedarik kolisi',
      'Butik mağaza ekspresi',
      'Antalya sahil kargosu',
      'VIP kurye zarfı',
    ],
    taksi: [
      'Turist otel transferi (07 Taksi)',
      'Kaleiçi – Sahil yolcu seferi',
      'AVM çıkış yolcusu',
      'Otogar ekspres yolcu',
      'Falez manzaralı şehir turu',
      'Acil havalimanı bağlantısı',
    ],
    yemek: [
      'Sıcak Antalya Piyazı & Köfte',
      'Acılı Tantuni & Ayran menü',
      'Odun ateşinde pide siparişi',
      'Yanık dondurma & tatlı',
      'Sahil kafe kahve & kruvasan',
      'Gece döner ekspres paketi',
    ],
    lojistik: [
      'Toptancı Hali sebze-meyve paleti',
      'AVM mağaza toplu sevkiyatı',
      'Otel zinciri gıda tedariki',
      'Sanayi yedek parça yükü',
      'Soğuk zincir market dağıtımı',
      'Liman antrepo büyük kargo',
    ],
  };

  const descriptions = descriptionsByCareer[careerMode];

  const offers: DeliveryJob[] = [];
  for (let i = 0; i < 6; i++) {
    const pickupIdx = Math.floor(rand() * pool.length);
    const pickupPoi = pool[pickupIdx];

    const stopCount =
      careerMode === 'taksi'
        ? 1
        : careerMode === 'lojistik'
        ? 2
        : stats.cargoM3 >= 3.0 && rand() > 0.45
        ? 2
        : 1;
    const stops: DeliveryJob['stops'] = [];
    const usedIds = new Set<string>([pickupPoi.id]);

    for (let k = 0; k < stopCount; k++) {
      let chosen = pool[Math.floor(rand() * pool.length)];
      let tries = 0;
      while (usedIds.has(chosen.id) && tries < 12) {
        chosen = pool[Math.floor(rand() * pool.length)];
        tries++;
      }
      usedIds.add(chosen.id);
      stops.push({
        poiId: chosen.id,
        name: chosen.name,
        address: chosen.address,
        street: chosen.street,
        district: chosen.district,
        x: chosen.x,
        z: chosen.z,
        completed: false,
      });
    }

    const distPickup = Math.round(distance2D(playerPos, pickupPoi) * 1.45);
    let routeDist = 0;
    let prevPos: Vec2 = pickupPoi;
    for (const st of stops) {
      routeDist += distance2D(prevPos, st) * 1.45;
      prevPos = st;
    }
    routeDist = Math.max(240, Math.round(routeDist));

    const maxVol = Math.max(0.4, stats.cargoM3 * 0.88);
    const volumeM3 =
      careerMode === 'taksi'
        ? 0.2
        : Number((0.4 + rand() * Math.max(0.4, maxVol - 0.4)).toFixed(1));
    const isTouristExpress =
      (careerMode === 'kurye' || careerMode === 'taksi') &&
      (stops[0].district === 'konyaalti' || stops[0].district === 'lara' || stops[0].district === 'kaleici') &&
      i % 2 === 0;
    const isExpress = isTouristExpress || i % 2 === 0;
    const isFragile = careerMode === 'taksi' ? false : i % 3 !== 1;

    const careerMult =
      careerMode === 'lojistik'
        ? 1.42
        : careerMode === 'taksi'
        ? 1.08
        : careerMode === 'yemek'
        ? 0.96
        : 1.0;

    const districtMeta =
      DISTRICTS.find((d) => d.id === stops[0].district) ?? DISTRICTS[0];
    const baseReward = Math.round(
      (210 + routeDist * 0.42 + stops.length * 95 + volumeM3 * 55) *
        districtMeta.bonusMultiplier *
        careerMult *
        (isTouristExpress ? 1.18 : 1.0)
    );
    const roundedReward = Math.round(baseReward / 5) * 5;
    const timeLimitSec = Math.max(
      115,
      Math.round((distPickup + routeDist) * (careerMode === 'yemek' ? 0.19 : 0.22) + 95)
    );

    const stopWord =
      careerMode === 'taksi'
        ? 'yolcu transferi'
        : careerMode === 'yemek'
        ? 'sıcak sipariş'
        : `${stops.length} teslimat`;

    offers.push({
      id: `job_${careerMode}_${seed}_${i}_${pickupPoi.id}`,
      careerType: careerMode,
      isTouristExpress,
      companyName:
        careerMode === 'taksi'
          ? `07 Taksi · ${pickupPoi.name}`
          : pickupPoi.name,
      shortCode: careerMode === 'taksi' ? 'TX' : pickupPoi.shortCode,
      iconColor:
        careerMode === 'taksi'
          ? '#EAB308'
          : careerMode === 'yemek'
          ? '#EF4444'
          : pickupPoi.iconColor,
      description: `${descriptions[i % descriptions.length]} · ${stopWord}`,
      pickup: {
        poiId: pickupPoi.id,
        name: pickupPoi.name,
        address: pickupPoi.address,
        street: pickupPoi.street,
        district: pickupPoi.district,
        x: pickupPoi.x,
        z: pickupPoi.z,
        completed: false,
      },
      stops,
      baseReward: roundedReward,
      expressBonusPct: isTouristExpress ? 30 : isExpress ? 25 : 0,
      isExpress,
      isFragile,
      volumeM3,
      timeLimitSec,
      distanceToPickupM: Math.max(80, distPickup),
      routeDistanceM: routeDist,
    });
  }

  return offers;
}

export function getJobRewardPerMin(job: DeliveryJob): number {
  const estMinutes = Math.max(1.5, (job.distanceToPickupM + job.routeDistanceM) / 360);
  const totalReward = job.baseReward * (1 + job.expressBonusPct / 100);
  return Math.round(totalReward / estMinutes);
}

export function sortJobOffers(jobs: DeliveryJob[], mode: JobSortMode): DeliveryJob[] {
  const copy = [...jobs];
  if (mode === 'nearest') {
    copy.sort((a, b) => a.distanceToPickupM - b.distanceToPickupM);
  } else if (mode === 'reward') {
    copy.sort((a, b) => b.baseReward - a.baseReward);
  } else {
    copy.sort((a, b) => getJobRewardPerMin(b) - getJobRewardPerMin(a));
  }
  return copy;
}

export function calculateDeliveryPayout(active: ActiveDelivery): {
  base: number;
  expressBonus: number;
  integrityPenalty: number;
  total: number;
  xpEarned: number;
} {
  const base = active.job.baseReward;
  const onTime = active.remainingSec > 0;
  const expressBonus =
    active.job.isExpress && onTime
      ? Math.round((base * active.job.expressBonusPct) / 100)
      : 0;
  const integrityRatio = Math.max(0.4, active.cargoIntegrity / 100);
  const integrityPenalty = active.job.isFragile
    ? Math.round(base * (1 - integrityRatio) * 0.5)
    : 0;
  const total = Math.max(80, base + expressBonus - integrityPenalty);
  const xpEarned = Math.round(35 + active.job.stops.length * 20 + (onTime ? 15 : 0));
  return { base, expressBonus, integrityPenalty, total, xpEarned };
}

export function applyMissionsProgress(state: CompanyState): CompanyState {
  const hiredDriversCount = state.drivers.filter((d) => d.hired).length;
  return {
    ...state,
    missions: state.missions.map((m) => {
      let progress = m.progress;
      if (m.metric === 'deliveries') progress = state.totalDeliveries;
      if (m.metric === 'earnings') progress = state.totalEarnings;
      if (m.metric === 'upgrades') progress = state.totalUpgrades;
      if (m.metric === 'districts') progress = state.unlockedDistricts.length;
      if (m.metric === 'drivers') progress = hiredDriversCount;
      return { ...m, progress: Math.min(m.target, progress) };
    }),
  };
}

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 120) + 1);
}

export function completeDeliveryInState(
  state: CompanyState,
  active: ActiveDelivery
): { nextState: CompanyState; payout: ReturnType<typeof calculateDeliveryPayout> } {
  const rawPayout = calculateDeliveryPayout(active);
  // Motorlu kurye sıcak teslimat bonusu (+%15!)
  const motoHotBonus =
    isMotorcycle(state.activeVehicleId) &&
    (active.job.careerType === 'yemek' || active.job.careerType === 'kurye') &&
    active.remainingSec > 0
      ? Math.round(rawPayout.base * 0.15)
      : 0;
  const gearTipMult = getCourierGearTipMultiplier(state);
  const gearTipBonus = gearTipMult > 1 ? Math.round(rawPayout.base * (gearTipMult - 1)) : 0;
  const payout = {
    ...rawPayout,
    expressBonus: rawPayout.expressBonus + motoHotBonus + gearTipBonus,
    total: rawPayout.total + motoHotBonus + gearTipBonus,
  };
  const nextXp = state.xp + payout.xpEarned;
  const nextLevel = computeLevelFromXp(nextXp);
  const clockLabel = formatClock(state.gameClockMinutes);

  const newMsg = {
    id: `msg_del_${Date.now()}_${state.totalDeliveries + 1}`,
    sender: active.job.companyName,
    title: `Teslimat Tamamlandı (+${formatMoneyTL(payout.total)})`,
    body: `${active.job.stops[active.job.stops.length - 1].name} adresine teslimat ulaştı.${motoHotBonus > 0 ? ` Motorlu kurye sıcak bahşişi +${formatMoneyTL(motoHotBonus)}!` : ''}`,
    timeLabel: clockLabel,
    read: false,
    rewardTag: `+${formatMoneyTL(payout.total)}`,
  };

  const updated: CompanyState = {
    ...state,
    money: state.money + payout.total,
    xp: nextXp,
    level: nextLevel,
    totalDeliveries: state.totalDeliveries + 1,
    totalEarnings: state.totalEarnings + payout.total,
    messages: [newMsg, ...state.messages].slice(0, 14),
  };

  return { nextState: applyMissionsProgress(updated), payout };
}

export function purchaseUpgrade(
  state: CompanyState,
  key: UpgradeKey
): { ok: boolean; nextState: CompanyState; reason?: string } {
  const vId = state.activeVehicleId;
  const current = state.upgradesByVehicle[vId] ?? createEmptyUpgrades();
  const lvl = current[key];
  const cfg = UPGRADE_CONFIG[key];
  if (lvl >= cfg.maxLevel) {
    return { ok: false, nextState: state, reason: 'Maksimum seviye' };
  }
  const cost = getUpgradeCost(key, lvl);
  if (state.money < cost) {
    return { ok: false, nextState: state, reason: 'Yetersiz bakiye' };
  }

  const nextUpgrades = {
    ...state.upgradesByVehicle,
    [vId]: { ...current, [key]: lvl + 1 },
  };
  const nextFuel =
    key === 'fuelTank' ? state.currentFuelL + 18 : state.currentFuelL;

  const nextState = applyMissionsProgress({
    ...state,
    money: state.money - cost,
    totalUpgrades: state.totalUpgrades + 1,
    upgradesByVehicle: nextUpgrades,
    currentFuelL: nextFuel,
  });

  return { ok: true, nextState };
}

export function getEffectiveVehiclePrice(
  state: CompanyState,
  vehicleId: VehicleId
): { listPriceTL: number; finalPriceTL: number; discountPct: number } {
  const def = VEHICLE_MAP[vehicleId];
  if (!def) return { listPriceTL: 0, finalPriceTL: 0, discountPct: 0 };
  const discountPct = state.negotiatedVehicleDiscounts?.[vehicleId] ?? 0;
  const finalPriceTL = Math.round(def.price * (1 - discountPct / 100));
  return {
    listPriceTL: def.price,
    finalPriceTL,
    discountPct,
  };
}

export function negotiateShowroomVehicle(
  state: CompanyState,
  vehicleId: VehicleId
): {
  ok: boolean;
  discountPct: number;
  finalPriceTL: number;
  dealerReply: string;
  nextState: CompanyState;
} {
  const def = VEHICLE_MAP[vehicleId];
  if (!def) {
    return {
      ok: false,
      discountPct: 0,
      finalPriceTL: 0,
      dealerReply: 'Araç bulunamadı.',
      nextState: state,
    };
  }
  if (state.ownedVehicles.includes(vehicleId)) {
    return {
      ok: false,
      discountPct: 0,
      finalPriceTL: 0,
      dealerReply: `Murat Bey: "${def.name} zaten senin garajında kayıtlı kardeşim!"`,
      nextState: state,
    };
  }
  const existing = state.negotiatedVehicleDiscounts?.[vehicleId] ?? 0;
  if (existing >= 15) {
    const eff = getEffectiveVehiclePrice(state, vehicleId);
    return {
      ok: false,
      discountPct: existing,
      finalPriceTL: eff.finalPriceTL,
      dealerReply: `Murat Bey: "${def.name} için son esnaf indirimimi (%${existing}) zaten yaptım, anahtar teslim ${formatMoneyTL(eff.finalPriceTL)}."`,
      nextState: state,
    };
  }
  const nextDiscount = existing === 0 ? 10 : 15;
  const nextState: CompanyState = {
    ...state,
    negotiatedVehicleDiscounts: {
      ...(state.negotiatedVehicleDiscounts ?? {}),
      [vehicleId]: nextDiscount,
    },
  };
  const eff = getEffectiveVehiclePrice(nextState, vehicleId);
  return {
    ok: true,
    discountPct: nextDiscount,
    finalPriceTL: eff.finalPriceTL,
    dealerReply:
      nextDiscount >= 15
        ? `Murat Bey: "Hayırlı olsun! Peşin alıma %15 galeri indirimi + noter masrafı bizden: ${formatMoneyTL(eff.finalPriceTL)}!"`
        : `Murat Bey: "Antalya esnafına özel %10 indirim yaptım, fiyat ${formatMoneyTL(eff.finalPriceTL)} oldu."`,
    nextState,
  };
}

export function buyOrSelectVehicle(
  state: CompanyState,
  vehicleId: VehicleId
): { ok: boolean; nextState: CompanyState; reason?: string; paidTL?: number } {
  const def = VEHICLE_MAP[vehicleId];
  const owned = state.ownedVehicles.includes(vehicleId);
  if (owned) {
    const temp: CompanyState = { ...state, activeVehicleId: vehicleId };
    const stats = getVehicleStats(temp, vehicleId);
    return {
      ok: true,
      paidTL: 0,
      nextState: {
        ...temp,
        currentFuelL: Math.min(stats.fuelCapacityL, Math.max(state.currentFuelL, stats.fuelCapacityL * 0.7)),
      },
    };
  }

  const { finalPriceTL } = getEffectiveVehiclePrice(state, vehicleId);
  if (state.money < finalPriceTL) {
    return { ok: false, nextState: state, reason: 'Yetersiz bakiye' };
  }

  const nextState: CompanyState = {
    ...state,
    money: state.money - finalPriceTL,
    ownedVehicles: [...state.ownedVehicles, vehicleId],
    activeVehicleId: vehicleId,
    currentFuelL: def.baseFuelLiters,
    vehicleHealthByVehicle: {
      ...(state.vehicleHealthByVehicle ?? {}),
      [vehicleId]: 100,
    },
    vehicleDirtByVehicle: {
      ...(state.vehicleDirtByVehicle ?? {}),
      [vehicleId]: 0,
    },
  };
  return { ok: true, paidTL: finalPriceTL, nextState };
}

export function unlockDistrict(
  state: CompanyState,
  districtId: DistrictId
): { ok: boolean; nextState: CompanyState; reason?: string } {
  if (state.unlockedDistricts.includes(districtId)) {
    return { ok: false, nextState: state, reason: 'Zaten açık' };
  }
  const dist = DISTRICTS.find((d) => d.id === districtId);
  if (!dist) return { ok: false, nextState: state, reason: 'Bölge bulunamadı' };
  if (state.money < dist.unlockCost) {
    return { ok: false, nextState: state, reason: 'Yetersiz bakiye' };
  }
  const nextState = applyMissionsProgress({
    ...state,
    money: state.money - dist.unlockCost,
    unlockedDistricts: [...state.unlockedDistricts, districtId],
    messages: [
      {
        id: `msg_dist_${districtId}_${Date.now()}`,
        sender: 'Antalya Lojistik Odası',
        title: `${dist.name} Bölgesi Açıldı!`,
        body: `${dist.landmark} ve çevresindeki yüksek kazançlı teslimatlar artık İşler listesinde aktif.`,
        timeLabel: formatClock(state.gameClockMinutes),
        read: false,
        rewardTag: `x${dist.bonusMultiplier.toFixed(2)} Kazanç`,
      },
      ...state.messages,
    ].slice(0, 14),
  });
  return { ok: true, nextState };
}

export function hireDriver(
  state: CompanyState,
  driverId: string
): { ok: boolean; nextState: CompanyState; reason?: string } {
  const drv = state.drivers.find((d) => d.id === driverId);
  if (!drv || drv.hired) {
    return { ok: false, nextState: state, reason: 'Zaten ekipte' };
  }
  if (!state.unlockedDistricts.includes(drv.district)) {
    return { ok: false, nextState: state, reason: 'Önce bölge lisansını aç' };
  }
  if (state.money < drv.hireCost) {
    return { ok: false, nextState: state, reason: 'Yetersiz bakiye' };
  }

  const nextState = applyMissionsProgress({
    ...state,
    money: state.money - drv.hireCost,
    drivers: state.drivers.map((d) =>
      d.id === driverId ? { ...d, hired: true } : d
    ),
  });
  return { ok: true, nextState };
}

export function claimMissionReward(
  state: CompanyState,
  missionId: string
): { ok: boolean; nextState: CompanyState } {
  const mission = state.missions.find((m) => m.id === missionId);
  if (!mission || mission.claimed || mission.progress < mission.target) {
    return { ok: false, nextState: state };
  }
  return {
    ok: true,
    nextState: {
      ...state,
      money: state.money + mission.rewardMoney,
      totalEarnings: state.totalEarnings + mission.rewardMoney,
      missions: state.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m
      ),
    },
  };
}

export function refuelVehicle(
  state: CompanyState,
  litersToAdd?: number,
  pricePerLiter: number = 14
): { ok: boolean; nextState: CompanyState; cost: number; added: number } {
  const stats = getVehicleStats(state);
  const needed = Math.max(0, stats.fuelCapacityL - state.currentFuelL);
  if (needed < 0.5) {
    return { ok: false, nextState: state, cost: 0, added: 0 };
  }
  const desired = litersToAdd !== undefined ? Math.min(needed, litersToAdd) : needed;
  const maxAffordable = Math.floor(state.money / pricePerLiter);
  const actualLiters = Math.min(desired, maxAffordable);
  if (actualLiters < 0.5) {
    return { ok: false, nextState: state, cost: 0, added: 0 };
  }
  const cost = Math.round(actualLiters * pricePerLiter);
  return {
    ok: true,
    cost,
    added: actualLiters,
    nextState: {
      ...state,
      money: Math.max(0, state.money - cost),
      currentFuelL: Math.min(stats.fuelCapacityL, state.currentFuelL + actualLiters),
    },
  };
}

export function getPassiveIncomePerMinute(state: CompanyState): number {
  const basePassive = state.drivers
    .filter((d) => d.hired)
    .reduce((sum, d) => sum + d.incomePerMinute, 0);
  return Math.round(
    (basePassive + getIntercityRoutePassiveBonusTL(state)) * getHomePassiveMultiplier(state)
  );
}

export function applyForCareer(
  state: CompanyState,
  careerId: Exclude<CareerId, 'unemployed'>,
  viaBranch: boolean = false
): { ok: boolean; nextState: CompanyState; careerTitle: string } {
  const career = CAREER_JOBS.find((c) => c.id === careerId) ?? CAREER_JOBS[0];
  // Prevent duplicate applications to the exact career the player is already actively working in!
  if (state.activeCareer === careerId) {
    return {
      ok: false,
      nextState: state,
      careerTitle: career.title,
    };
  }
  const alreadyApplied = state.appliedCareers.includes(careerId);
  const nextApplied = alreadyApplied
    ? state.appliedCareers
    : [...state.appliedCareers, careerId];

  const welcomeMsg = {
    id: `msg_career_${careerId}_${Date.now()}`,
    sender: career.companyTitle,
    title: viaBranch
      ? `${career.branchName} Başvurun Onaylandı!`
      : `${career.title} Başvurun Kabul Edildi!`,
    body: `${career.companyTitle} ailesine hoş geldin! Artık "İşler" uygulamasından görev alıp Antalya genelinde kazanabilirsin.`,
    timeLabel: formatClock(state.gameClockMinutes),
    read: false,
    rewardTag: viaBranch && !alreadyApplied ? 'Şube Bonusu +150 ₺' : 'İşe Alındın',
  };

  const branchBonus = viaBranch && !alreadyApplied ? 150 : 0;
  return {
    ok: true,
    careerTitle: career.title,
    nextState: {
      ...state,
      activeCareer: careerId,
      appliedCareers: nextApplied,
      money: state.money + branchBonus,
      totalEarnings: state.totalEarnings + branchBonus,
      messages: [welcomeMsg, ...state.messages].slice(0, 14),
    },
  };
}

export function setVehicleCustomPaint(
  state: CompanyState,
  vehicleId: VehicleId,
  paintHex: string
): CompanyState {
  return {
    ...state,
    customPaintByVehicle: {
      ...state.customPaintByVehicle,
      [vehicleId]: paintHex,
    },
  };
}

export function setVehicleCustomRim(
  state: CompanyState,
  vehicleId: VehicleId,
  rimHex: string
): CompanyState {
  return {
    ...state,
    customRimByVehicle: {
      ...state.customRimByVehicle,
      [vehicleId]: rimHex,
    },
  };
}

export function setVehicleCustomTint(
  state: CompanyState,
  vehicleId: VehicleId,
  tintId: WindowTintId
): { ok: boolean; costTL: number; reason?: string; nextState: CompanyState } {
  const currentTint = state.customTintByVehicle?.[vehicleId] ?? 'clear';
  if (currentTint === tintId) {
    return { ok: true, costTL: 0, nextState: state };
  }
  const opt = WINDOW_TINT_PALETTE.find((t) => t.id === tintId);
  const costTL = opt?.priceTL ?? 0;
  if (state.money < costTL) {
    return { ok: false, costTL, reason: 'Yetersiz bakiye', nextState: state };
  }
  return {
    ok: true,
    costTL,
    nextState: {
      ...state,
      money: state.money - costTL,
      customTintByVehicle: {
        ...(state.customTintByVehicle ?? {}),
        [vehicleId]: tintId,
      },
    },
  };
}

export function setVehicleCustomPlate(
  state: CompanyState,
  vehicleId: VehicleId,
  plateText: string
): { ok: boolean; costTL: number; normalizedPlate: string; reason?: string; nextState: CompanyState } {
  const cleaned = plateText
    .toUpperCase()
    .replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
  if (cleaned.length < 4) {
    return {
      ok: false,
      costTL: 0,
      normalizedPlate: cleaned,
      reason: 'Plaka en az 4 karakter olmalı (Örn: 07 ANT 007).',
      nextState: state,
    };
  }
  const current = state.customPlateByVehicle?.[vehicleId] ?? VEHICLE_MAP[vehicleId].plate;
  if (current === cleaned) {
    return { ok: true, costTL: 0, normalizedPlate: cleaned, nextState: state };
  }
  const costTL = 350;
  if (state.money < costTL) {
    return { ok: false, costTL, normalizedPlate: cleaned, reason: 'Yetersiz bakiye (350 ₺)', nextState: state };
  }
  return {
    ok: true,
    costTL,
    normalizedPlate: cleaned,
    nextState: {
      ...state,
      money: state.money - costTL,
      customPlateByVehicle: {
        ...(state.customPlateByVehicle ?? {}),
        [vehicleId]: cleaned,
      },
    },
  };
}

export function getVehicleRepairCost(state: CompanyState, vehicleId: VehicleId = state.activeVehicleId): number {
  const health = state.vehicleHealthByVehicle?.[vehicleId] ?? 100;
  const damagePct = Math.max(0, 100 - health);
  if (damagePct < 1) return 0;
  return Math.max(80, Math.round(damagePct * 16));
}

export function applyVehicleWear(
  state: CompanyState,
  damageDeltaPct: number,
  dirtDeltaPct: number,
  vehicleId: VehicleId = state.activeVehicleId
): CompanyState {
  const curHealth = state.vehicleHealthByVehicle?.[vehicleId] ?? 100;
  const curDirt = state.vehicleDirtByVehicle?.[vehicleId] ?? 0;
  const nextHealth = Math.max(15, Math.min(100, curHealth - Math.max(0, damageDeltaPct)));
  const nextDirt = Math.max(0, Math.min(100, curDirt + Math.max(0, dirtDeltaPct)));
  return {
    ...state,
    vehicleHealthByVehicle: {
      ...(state.vehicleHealthByVehicle ?? {}),
      [vehicleId]: Number(nextHealth.toFixed(1)),
    },
    vehicleDirtByVehicle: {
      ...(state.vehicleDirtByVehicle ?? {}),
      [vehicleId]: Number(nextDirt.toFixed(1)),
    },
  };
}

export function repairVehicleAtSanayi(
  state: CompanyState,
  vehicleId: VehicleId = state.activeVehicleId
): { ok: boolean; costTL: number; reason?: string; nextState: CompanyState } {
  const costTL = getVehicleRepairCost(state, vehicleId);
  if (costTL <= 0) {
    return {
      ok: false,
      costTL: 0,
      reason: 'Aracın mekanik ve kaporta kondisyonu zaten %100 kusursuz!',
      nextState: state,
    };
  }
  if (state.money < costTL) {
    return {
      ok: false,
      costTL,
      reason: `Tamir için ${formatMoneyTL(costTL)} gerekli.`,
      nextState: state,
    };
  }
  return {
    ok: true,
    costTL,
    nextState: {
      ...state,
      money: state.money - costTL,
      vehicleHealthByVehicle: {
        ...(state.vehicleHealthByVehicle ?? {}),
        [vehicleId]: 100,
      },
    },
  };
}

export function washVehicleAtSanayi(
  state: CompanyState,
  vehicleId: VehicleId = state.activeVehicleId
): { ok: boolean; costTL: number; reason?: string; nextState: CompanyState } {
  const dirt = state.vehicleDirtByVehicle?.[vehicleId] ?? 0;
  if (dirt < 2) {
    return {
      ok: false,
      costTL: 0,
      reason: 'Aracın zaten pırıl pırıl!',
      nextState: state,
    };
  }
  const costTL = 90;
  if (state.money < costTL) {
    return {
      ok: false,
      costTL,
      reason: 'Köpüklü oto yıkama için 90 ₺ gerekli.',
      nextState: state,
    };
  }
  return {
    ok: true,
    costTL,
    nextState: {
      ...state,
      money: state.money - costTL,
      vehicleDirtByVehicle: {
        ...(state.vehicleDirtByVehicle ?? {}),
        [vehicleId]: 0,
      },
    },
  };
}

export function takeHighwayRestBreak(
  state: CompanyState
): { ok: boolean; costTL: number; reason?: string; nextState: CompanyState } {
  const costTL = 65;
  if (state.money < costTL) {
    return {
      ok: false,
      costTL,
      reason: 'Dinlenme tesisi çay-tost molası için 65 ₺ gerekli.',
      nextState: state,
    };
  }
  return {
    ok: true,
    costTL,
    nextState: {
      ...state,
      money: state.money - costTL,
      hunger: Math.min(100, (state.hunger ?? 100) + 52),
      thirst: Math.min(100, (state.thirst ?? 100) + 56),
      energy: Math.min(100, (state.energy ?? 100) + 38),
      vehicleDirtByVehicle: {
        ...(state.vehicleDirtByVehicle ?? {}),
        [state.activeVehicleId]: 0,
      },
    },
  };
}

export function getHighwayCorridorAt(x: number, z: number): HighwayCorridor | null {
  for (const cor of HIGHWAY_CORRIDORS) {
    if (
      x >= cor.bounds.minX &&
      x <= cor.bounds.maxX &&
      z >= cor.bounds.minZ &&
      z <= cor.bounds.maxZ
    ) {
      return cor;
    }
  }
  return null;
}

export function applyTrafficFine(
  state: CompanyState,
  fineAmount: number
): CompanyState {
  const deducted = Math.min(state.money, Math.max(0, Math.round(fineAmount)));
  return {
    ...state,
    money: Math.max(0, state.money - deducted),
    totalFinesPaid: (state.totalFinesPaid ?? 0) + deducted,
  };
}

export function getTrafficLightState(elapsedSec: number): {
  ns: SignalColor;
  ew: SignalColor;
  phaseRemainingSec: number;
} {
  const cycle = 26;
  const t = ((elapsedSec % cycle) + cycle) % cycle;
  if (t < 11) {
    return { ns: 'green', ew: 'red', phaseRemainingSec: Math.ceil(11 - t) };
  }
  if (t < 13) {
    return { ns: 'yellow', ew: 'red', phaseRemainingSec: Math.ceil(13 - t) };
  }
  if (t < 24) {
    return { ns: 'red', ew: 'green', phaseRemainingSec: Math.ceil(24 - t) };
  }
  return { ns: 'red', ew: 'yellow', phaseRemainingSec: Math.ceil(26 - t) };
}

export function isWeatherRaining(
  clockMinutes: number,
  preset: WeatherPreset = 'auto'
): boolean {
  if (preset === 'rain') return true;
  if (preset === 'sunny') return false;
  // Auto Mediterranean weather: sunny most of the day, brief coastal showers around 16:00-17:30 & 03:00-04:30
  const h = ((clockMinutes / 60) % 24 + 24) % 24;
  return (h >= 16.0 && h < 17.4) || (h >= 3.0 && h < 4.4);
}

export function loadSavedCompanyState(): CompanyState {
  if (typeof window === 'undefined') return createInitialCompanyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialCompanyState();
    const parsed = JSON.parse(raw) as Partial<CompanyState>;
    const base = createInitialCompanyState();
    return applyMissionsProgress({
      ...base,
      ...parsed,
      activeCareer: parsed.activeCareer ?? 'unemployed',
      appliedCareers: Array.isArray(parsed.appliedCareers) ? parsed.appliedCareers : [],
      customPaintByVehicle: parsed.customPaintByVehicle ?? {},
      customRimByVehicle: parsed.customRimByVehicle ?? {},
      customTintByVehicle: parsed.customTintByVehicle ?? {},
      customPlateByVehicle: parsed.customPlateByVehicle ?? {},
      vehicleHealthByVehicle: {
        ...base.vehicleHealthByVehicle,
        ...(parsed.vehicleHealthByVehicle ?? {}),
      },
      vehicleDirtByVehicle: {
        ...base.vehicleDirtByVehicle,
        ...(parsed.vehicleDirtByVehicle ?? {}),
      },
      negotiatedVehicleDiscounts: parsed.negotiatedVehicleDiscounts ?? {},
      totalFinesPaid: parsed.totalFinesPaid ?? 0,
      hunger: typeof parsed.hunger === 'number' ? Math.max(0, Math.min(100, parsed.hunger)) : 100,
      thirst: typeof parsed.thirst === 'number' ? Math.max(0, Math.min(100, parsed.thirst)) : 100,
      energy: typeof parsed.energy === 'number' ? Math.max(0, Math.min(100, parsed.energy)) : 100,
      heldItem: parsed.heldItem ?? null,
      heldItemUses: typeof parsed.heldItemUses === 'number' ? parsed.heldItemUses : 0,
      shopShiftCount: typeof parsed.shopShiftCount === 'number' ? parsed.shopShiftCount : 0,
      rentedApartmentId: typeof parsed.rentedApartmentId === 'string' ? parsed.rentedApartmentId : null,
      negotiatedDiscountsByApt:
        parsed.negotiatedDiscountsByApt && typeof parsed.negotiatedDiscountsByApt === 'object'
          ? parsed.negotiatedDiscountsByApt
          : {},
      totalRentPaid: typeof parsed.totalRentPaid === 'number' ? parsed.totalRentPaid : 0,
      sleepCount: typeof parsed.sleepCount === 'number' ? parsed.sleepCount : 0,
      ownedCourierGear: Array.isArray(parsed.ownedCourierGear) ? parsed.ownedCourierGear : [],
      ownedHomeUpgrades: Array.isArray(parsed.ownedHomeUpgrades) ? parsed.ownedHomeUpgrades : [],
      activeRegionalContractId: parsed.activeRegionalContractId ?? null,
      completedRegionalContracts:
        typeof parsed.completedRegionalContracts === 'number'
          ? parsed.completedRegionalContracts
          : 0,
      unlockedIntercityRoutes: Array.isArray(parsed.unlockedIntercityRoutes)
        ? parsed.unlockedIntercityRoutes
        : [],
      unlockedDistricts: ['muratpasa', 'kaleici', 'konyaalti', 'lara', 'kepez'],
      upgradesByVehicle: {
        ...base.upgradesByVehicle,
        ...(parsed.upgradesByVehicle ?? {}),
      },
      drivers: parsed.drivers?.length ? parsed.drivers : base.drivers,
      missions: parsed.missions?.length ? parsed.missions : base.missions,
      messages: parsed.messages?.length ? parsed.messages : base.messages,
    });
  } catch {
    return createInitialCompanyState();
  }
}

export function saveCompanyState(state: CompanyState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function createDefaultSettings(): GameSettings {
  return {
    controlScheme: 'buttons',
    transmissionMode: 'auto',
    steeringSensitivity: 1.0,
    timePreset: 'auto',
    weatherPreset: 'sunny',
    radioStation: 'off',
    povHeightOffset: 0,
    povZoomOffset: 0,
    chaseHeightOffset: 0,
    chaseZoomOffset: 0,
    minimapFullView: true,
    muted: false,
  };
}

export function loadSavedSettings(): GameSettings {
  if (typeof window === 'undefined') return createDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...createDefaultSettings(), ...parsed };
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export interface DayNightLightingState {
  hours: number;
  phaseLabel: 'Sabah' | 'Öğle' | 'Gün Batımı' | 'Gece';
  nightFactor: number; // 0 (full day) .. 1 (deep night)
  sunsetFactor: number; // 0 .. 1 golden hour peak
  sunIntensity: number;
  hemiIntensity: number;
  sunElevationRad: number;
  skyHex: string;
  fogHex: string;
  sunHex: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
  const bl = Math.round(lerp(a & 255, b & 255, c));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

/**
 * Pure Mediterranean Antalya day-night lighting calculation (0..24h).
 */
export function getDayNightLighting(
  clockMinutes: number,
  preset: TimeOfDayPreset = 'auto'
): DayNightLightingState {
  let hours = ((clockMinutes / 60) % 24 + 24) % 24;
  if (preset === 'day') hours = 13.0;
  else if (preset === 'sunset') hours = 19.1;
  else if (preset === 'night') hours = 22.5;

  // Smooth sun altitude curve peaking at 13:00
  const sunAngle = ((hours - 7) / 12) * Math.PI;
  const sunSin = Math.sin(sunAngle);

  // Night factor: 0 during day (9..17), transitions around dawn (6..8.5) & dusk (18..20.5), 1 at night
  let nightFactor = 0;
  if (hours < 5.5 || hours >= 20.5) {
    nightFactor = 1;
  } else if (hours < 8.5) {
    nightFactor = 1 - (hours - 5.5) / 3.0;
  } else if (hours > 17.5) {
    nightFactor = (hours - 17.5) / 3.0;
  }

  // Golden hour sunset/dawn warmth peak
  const duskDist = Math.abs(hours - 18.9);
  const dawnDist = Math.abs(hours - 6.8);
  const sunsetFactor = Math.max(
    0,
    Math.max(1 - duskDist / 1.8, (1 - dawnDist / 1.6) * 0.75)
  );

  const daySky = '#8ECAE6';
  const sunsetSky = '#F59E6C';
  const nightSky = '#0B132B';

  const dayFog = '#A8D8EE';
  const sunsetFog = '#E8A582';
  const nightFog = '#0F1A36';

  const daySun = '#FFEED0';
  const sunsetSun = '#FF9F43';
  const nightMoon = '#93C5FD';

  let skyHex = lerpHex(daySky, nightSky, nightFactor);
  let fogHex = lerpHex(dayFog, nightFog, nightFactor);
  let sunHex = lerpHex(daySun, nightMoon, nightFactor);

  if (sunsetFactor > 0.01) {
    skyHex = lerpHex(skyHex, sunsetSky, sunsetFactor * 0.85);
    fogHex = lerpHex(fogHex, sunsetFog, sunsetFactor * 0.82);
    sunHex = lerpHex(sunHex, sunsetSun, sunsetFactor * 0.9);
  }

  let phaseLabel: DayNightLightingState['phaseLabel'] = 'Öğle';
  if (nightFactor > 0.72) phaseLabel = 'Gece';
  else if (sunsetFactor > 0.35) phaseLabel = hours < 12 ? 'Sabah' : 'Gün Batımı';
  else if (hours < 11) phaseLabel = 'Sabah';

  return {
    hours,
    phaseLabel,
    nightFactor,
    sunsetFactor,
    sunIntensity: lerp(1.32, 0.32, nightFactor),
    hemiIntensity: lerp(0.56, 0.24, nightFactor),
    sunElevationRad: Math.max(0.18, sunSin * 1.15),
    skyHex,
    fogHex,
    sunHex,
  };
}

/**
 * Progressive speed-sensitive steering angle for crisp, controlled Turkish city driving.
 */
export function computeProgressiveSteer(
  rawInput: number,
  speedMs: number,
  sensitivity: number = 1.0
): number {
  const clamped = Math.max(-1, Math.min(1, rawInput));
  // Gentle non-linear curve for fine lane corrections + high-speed stability damping
  const curved = Math.sign(clamped) * Math.pow(Math.abs(clamped), 1.25);
  const speedStability = 1 / (1 + Math.abs(speedMs) * 0.036);
  return -curved * 0.56 * sensitivity * speedStability;
}

/**
 * Offsets a centerline road route onto the Turkish RIGHT-HAND driving lane (+laneOffset)
 * with clean mitered intersection corners so the guide ribbon never tells the driver to straddle the center divider.
 */
export function offsetPathToRightLane(
  points: Vec2[],
  laneOffset: number = RIGHT_LANE_OFFSET
): Vec2[] {
  if (points.length < 2) return points;

  // Compute segment unit directions & right-hand normals in Three.js XZ:
  // Moving +Z (south) -> right is -X; moving -Z (north) -> right is +X;
  // Moving +X (east) -> right is +Z; moving -X (west) -> right is -Z.
  // Formula: right = (-dz / len, dx / len)
  const segCount = points.length - 1;
  const normals: Vec2[] = [];
  for (let i = 0; i < segCount; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dz = points[i + 1].z - points[i].z;
    const len = Math.hypot(dx, dz) || 1;
    normals.push({ x: -dz / len, z: dx / len });
  }

  const out: Vec2[] = [];
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    if (i === 0) {
      const n = normals[0];
      const onCenterline =
        (Math.abs(n.x) > 0.7 && ROAD_X.some((rx) => Math.abs(pt.x - rx) < 1.3)) ||
        (Math.abs(n.z) > 0.7 && ROAD_Z.some((rz) => Math.abs(pt.z - rz) < 1.3));
      out.push(
        onCenterline
          ? { x: pt.x + n.x * laneOffset, z: pt.z + n.z * laneOffset }
          : { x: pt.x, z: pt.z }
      );
    } else if (i === points.length - 1) {
      // Keep final arrival point centered on the exact target pickup/dropoff beacon
      out.push({ x: pt.x, z: pt.z });
    } else {
      const n1 = normals[i - 1];
      const n2 = normals[i];
      const sumX = n1.x + n2.x;
      const sumZ = n1.z + n2.z;
      const sumLen = Math.hypot(sumX, sumZ);
      if (sumLen < 0.15) {
        out.push({ x: pt.x + n2.x * laneOffset, z: pt.z + n2.z * laneOffset });
      } else {
        const bx = sumX / sumLen;
        const bz = sumZ / sumLen;
        const cosHalf = Math.max(0.55, bx * n1.x + bz * n1.z);
        const miter = Math.min(laneOffset * 1.45, laneOffset / cosHalf);
        out.push({ x: pt.x + bx * miter, z: pt.z + bz * miter });
      }
    }
  }
  return out;
}

export interface VehicleLongitudinalState {
  speed: number;
  throttleSmooth: number;
  brakeSmooth: number;
  reverseHoldSec: number;
}

export interface VehicleLongitudinalInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  handbrake: boolean;
  hasFuel: boolean;
  maxSpeedMs: number;
  baseAccelMs2: number;
  transmissionMode?: TransmissionMode;
  manualGear?: GearValue;
  dt: number;
}

export function getGearLabel(gear: GearValue): string {
  if (gear === -1) return 'R';
  if (gear === 0) return 'N';
  return String(gear);
}

export function shiftManualGear(current: GearValue, delta: -1 | 1): GearValue {
  const next = Math.max(-1, Math.min(5, current + delta));
  return next as GearValue;
}

/**
 * Returns [minSpeedRatio, maxSpeedRatio, torqueMultiplier] for forward gears 1..5.
 */
export function getGearBand(gear: GearValue): { minRatio: number; maxRatio: number; torqueMult: number } {
  switch (gear) {
    case 1:
      return { minRatio: 0.0, maxRatio: 0.27, torqueMult: 1.32 };
    case 2:
      return { minRatio: 0.14, maxRatio: 0.48, torqueMult: 1.12 };
    case 3:
      return { minRatio: 0.30, maxRatio: 0.70, torqueMult: 0.94 };
    case 4:
      return { minRatio: 0.48, maxRatio: 0.88, torqueMult: 0.78 };
    case 5:
      return { minRatio: 0.65, maxRatio: 1.02, torqueMult: 0.64 };
    default:
      return { minRatio: 0, maxRatio: 0, torqueMult: 0 };
  }
}

export function computeAutoGear(speedMs: number): GearValue {
  const kmh = speedMs * 3.6;
  if (speedMs < -0.35) return -1;
  if (Math.abs(speedMs) < 0.25) return 0;
  if (kmh < 24) return 1;
  if (kmh < 46) return 2;
  if (kmh < 70) return 3;
  if (kmh < 94) return 4;
  return 5;
}

export function computeVehicleRpm(
  speedMs: number,
  gear: GearValue,
  maxSpeedMs: number,
  throttle: number
): number {
  const absV = Math.abs(speedMs);
  if (gear === 0) {
    return 0.85 + Math.max(0, Math.min(1, throttle)) * 3.4;
  }
  if (gear === -1) {
    return Math.min(6.4, 1.0 + (absV / 7.5) * 4.2 + throttle * 0.5);
  }
  const band = getGearBand(gear);
  const gearMaxMs = Math.max(4, maxSpeedMs * band.maxRatio);
  const gearMinMs = maxSpeedMs * band.minRatio * 0.55;
  const frac = Math.max(0, Math.min(1.12, (absV - gearMinMs) / Math.max(3, gearMaxMs - gearMinMs)));
  return Math.max(0.9, Math.min(6.9, 1.05 + frac * 5.2 + throttle * 0.35));
}

/**
 * Realistic momentum-based vehicle acceleration, coasting drag, progressive braking,
 * automatic reverse engage, and full 5-speed + R + N manual transmission support!
 */
export function stepVehicleLongitudinal(
  prev: VehicleLongitudinalState,
  input: VehicleLongitudinalInput
): VehicleLongitudinalState {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.05);
  const { maxSpeedMs, baseAccelMs2, hasFuel, handbrake } = input;
  const isManual = input.transmissionMode === 'manual';
  const manualGear: GearValue = input.manualGear ?? 1;

  // Smooth pedal spool-up / release for mechanical weight & inertia
  const tRate = input.throttle > prev.throttleSmooth ? 3.2 : 6.0;
  const throttleSmooth =
    prev.throttleSmooth + (input.throttle - prev.throttleSmooth) * Math.min(1, tRate * dt);

  const bRate = input.brake > prev.brakeSmooth ? 5.5 : 8.0;
  const brakeSmooth =
    prev.brakeSmooth + (input.brake - prev.brakeSmooth) * Math.min(1, bRate * dt);

  let speed = prev.speed;
  let reverseHoldSec = prev.reverseHoldSec;

  const absV = Math.abs(speed);
  const rollingResist = 0.58;
  const aeroDrag = 0.0024 * absV * absV;

  if (handbrake) {
    reverseHoldSec = 0;
    const decel = (15.5 + aeroDrag) * dt;
    if (absV <= decel) speed = 0;
    else speed -= Math.sign(speed) * decel;
  } else if (isManual) {
    // MANUAL TRANSMISSION: Throttle drives in selected gear (R = backward, N = rev free, 1..5 = forward gear band)
    // Brake pedal is pure service brake (does NOT auto-reverse!)
    reverseHoldSec = 0;
    if (brakeSmooth > 0.02) {
      const decel = (13.4 * brakeSmooth + rollingResist + aeroDrag) * dt;
      if (absV <= decel) speed = 0;
      else speed -= Math.sign(speed) * decel;
    } else if (throttleSmooth > 0.02 && hasFuel) {
      if (manualGear === 0) {
        // Neutral: engine revs freely, car coasts naturally
        const coastDecel = (rollingResist + aeroDrag) * dt;
        if (absV <= coastDecel) speed = 0;
        else speed -= Math.sign(speed) * coastDecel;
      } else if (manualGear === -1) {
        if (speed > 0.25) {
          speed = Math.max(0, speed - 12.0 * throttleSmooth * dt);
        } else {
          const revRatio = Math.min(1, Math.abs(speed) / 8.0);
          const revAccel = 5.2 * (1 - revRatio * 0.72) * throttleSmooth;
          speed -= revAccel * dt;
        }
      } else {
        // Forward gear 1..5
        if (speed < -0.25) {
          speed = Math.min(0, speed + 13.0 * throttleSmooth * dt);
        } else {
          const band = getGearBand(manualGear);
          const gearTopMs = maxSpeedMs * band.maxRatio;
          if (speed < gearTopMs) {
            // Slight lugging if starting in a very high gear (3rd-5th) from low speed
            const lugFactor =
              manualGear >= 3 && speed < maxSpeedMs * band.minRatio * 0.65 ? 0.52 : 1.0;
            const localRatio = Math.min(1, Math.max(0, speed / Math.max(1, gearTopMs)));
            const curve = Math.max(0.14, 1.05 * (1 - Math.pow(localRatio, 1.75) * 0.85));
            const driveAccel = baseAccelMs2 * band.torqueMult * lugFactor * curve * throttleSmooth;
            const netAccel = driveAccel - rollingResist * 0.35 - aeroDrag;
            speed = Math.min(gearTopMs, speed + netAccel * dt);
          } else {
            // Engine braking / rev limiter holds gear top speed
            speed = Math.max(gearTopMs, speed - (3.2 + aeroDrag) * dt);
          }
        }
      }
    } else {
      const coastDecel = (rollingResist + 0.42 + absV * 0.03 + aeroDrag) * dt;
      if (absV <= coastDecel) speed = 0;
      else speed -= Math.sign(speed) * coastDecel;
    }
  } else if (throttleSmooth > 0.02 && hasFuel && input.brake < 0.1) {
    reverseHoldSec = 0;
    if (speed < -0.25) {
      speed = Math.min(0, speed + 13.0 * throttleSmooth * dt);
    } else {
      const speedRatio = Math.min(1, Math.max(0, speed / Math.max(1, maxSpeedMs)));
      const torqueCurve = Math.max(0.16, 1.12 * (1 - Math.pow(speedRatio, 1.55) * 0.84));
      const driveAccel = baseAccelMs2 * torqueCurve * throttleSmooth;
      const netAccel = driveAccel - rollingResist * 0.35 - aeroDrag;
      speed += netAccel * dt;
    }
  } else if (brakeSmooth > 0.02) {
    if (speed > 0.35) {
      reverseHoldSec = 0;
      const brakeDecel = (12.8 * brakeSmooth + rollingResist + aeroDrag) * dt;
      speed = Math.max(0, speed - brakeDecel);
    } else if (speed > -0.05 && reverseHoldSec < 0.22) {
      speed = 0;
      reverseHoldSec += dt;
    } else if (hasFuel) {
      const revRatio = Math.min(1, Math.abs(speed) / 7.5);
      const revAccel = 4.6 * (1 - revRatio * 0.72) * brakeSmooth;
      speed -= revAccel * dt;
    }
  } else {
    reverseHoldSec = 0;
    const coastDecel = (rollingResist + 0.38 + absV * 0.028 + aeroDrag) * dt;
    if (absV <= coastDecel) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * coastDecel;
    }
  }

  const capFwd = hasFuel ? maxSpeedMs : 3.0;
  speed = Math.max(-8.0, Math.min(capFwd, speed));

  return {
    speed,
    throttleSmooth,
    brakeSmooth,
    reverseHoldSec,
  };
}

export function stepSurvivalNeeds(
  hunger: number,
  thirst: number,
  dtSec: number,
  isSprinting: boolean,
  energy: number = 100
): { hunger: number; thirst: number; energy: number } {
  const mult = isSprinting ? 1.45 : 1.0;
  const nextHunger = Math.max(0, hunger - 0.08 * mult * dtSec);
  const nextThirst = Math.max(0, thirst - 0.115 * mult * dtSec);
  const nextEnergy = Math.max(0, energy - 0.065 * (isSprinting ? 1.65 : 1.0) * dtSec);
  return { hunger: nextHunger, thirst: nextThirst, energy: nextEnergy };
}

export function buyShopProduct(
  state: CompanyState,
  productId: HeldItemId
): { ok: boolean; reason?: string; nextState: CompanyState } {
  const product = SHOP_PRODUCTS.find((p) => p.id === productId);
  if (!product) {
    return { ok: false, reason: 'Ürün bulunamadı.', nextState: state };
  }
  if (state.money < product.priceTL) {
    return { ok: false, reason: 'Yeterli TL bakiyen yok.', nextState: state };
  }
  // Apply initial refreshment immediately, while keeping 1 visual use in the player's hand!
  const firstHunger = Math.round(product.hungerGain * 0.55);
  const firstThirst = Math.round(product.thirstGain * 0.55);
  return {
    ok: true,
    nextState: {
      ...state,
      money: state.money - product.priceTL,
      hunger: Math.min(100, (state.hunger ?? 100) + firstHunger),
      thirst: Math.min(100, (state.thirst ?? 100) + firstThirst),
      heldItem: product.id,
      heldItemUses: Math.max(1, product.uses - 1),
    },
  };
}

export function consumeHeldItem(state: CompanyState): {
  consumed: boolean;
  finished: boolean;
  productName?: string;
  nextState: CompanyState;
} {
  if (!state.heldItem || state.heldItemUses <= 0) {
    return {
      consumed: false,
      finished: true,
      nextState: { ...state, heldItem: null, heldItemUses: 0 },
    };
  }
  const product = SHOP_PRODUCTS.find((p) => p.id === state.heldItem);
  if (!product) {
    return {
      consumed: false,
      finished: true,
      nextState: { ...state, heldItem: null, heldItemUses: 0 },
    };
  }
  const remUses = Math.max(0, state.heldItemUses - 1);
  const hungerGain = Math.round(product.hungerGain * 0.5);
  const thirstGain = Math.round(product.thirstGain * 0.5);
  return {
    consumed: true,
    finished: remUses === 0,
    productName: product.name,
    nextState: {
      ...state,
      hunger: Math.min(100, (state.hunger ?? 100) + hungerGain),
      thirst: Math.min(100, (state.thirst ?? 100) + thirstGain),
      heldItem: remUses > 0 ? state.heldItem : null,
      heldItemUses: remUses,
    },
  };
}

export function workShopShift(
  state: CompanyState,
  shopId: ShopId
): { pay: number; shopName: string; nextState: CompanyState } {
  const shop = SHOP_MAP[shopId];
  const pay = shop.shiftPayTL;
  const nextXp = state.xp + 25;
  const nextLevel = Math.max(state.level, 1 + Math.floor(nextXp / 220));
  return {
    pay,
    shopName: shop.name,
    nextState: {
      ...state,
      money: state.money + pay,
      totalEarnings: state.totalEarnings + pay,
      xp: nextXp,
      level: nextLevel,
      hunger: Math.max(5, (state.hunger ?? 100) - 6),
      thirst: Math.max(5, (state.thirst ?? 100) - 8),
      energy: Math.max(5, (state.energy ?? 100) - 10),
      shopShiftCount: (state.shopShiftCount ?? 0) + 1,
    },
  };
}

export function getEffectiveApartmentPrice(
  state: CompanyState,
  apartmentId: string
): { rentTL: number; depositTL: number; totalDueTL: number; discountPct: number } {
  const apt = APARTMENT_MAP[apartmentId];
  if (!apt) return { rentTL: 0, depositTL: 0, totalDueTL: 0, discountPct: 0 };
  const discountPct = state.negotiatedDiscountsByApt?.[apartmentId] ?? 0;
  const rentTL = Math.round(apt.monthlyRentTL * (1 - discountPct / 100));
  const depositTL = discountPct >= 15 ? 0 : Math.round(apt.depositTL * (1 - discountPct / 100));
  return {
    rentTL,
    depositTL,
    totalDueTL: rentTL + depositTL,
    discountPct,
  };
}

export function negotiateApartmentRent(
  state: CompanyState,
  apartmentId: string
): {
  ok: boolean;
  discountPct: number;
  newRentTL: number;
  brokerReply: string;
  nextState: CompanyState;
} {
  const apt = APARTMENT_MAP[apartmentId];
  if (!apt) {
    return {
      ok: false,
      discountPct: 0,
      newRentTL: 0,
      brokerReply: 'Seçili ilan bulunamadı.',
      nextState: state,
    };
  }
  const existing = state.negotiatedDiscountsByApt?.[apartmentId] ?? 0;
  if (existing >= 15) {
    const eff = getEffectiveApartmentPrice(state, apartmentId);
    return {
      ok: false,
      discountPct: existing,
      newRentTL: eff.rentTL,
      brokerReply: `Fikret Bey: "${apt.buildingName} için son indirimimi (%${existing}) zaten yaptım, depozitoyu da sıfırladım."`,
      nextState: state,
    };
  }
  const nextDiscount = existing === 0 ? 10 : 15;
  const nextMap = {
    ...(state.negotiatedDiscountsByApt ?? {}),
    [apartmentId]: nextDiscount,
  };
  const nextState: CompanyState = {
    ...state,
    negotiatedDiscountsByApt: nextMap,
  };
  const eff = getEffectiveApartmentPrice(nextState, apartmentId);
  return {
    ok: true,
    discountPct: nextDiscount,
    newRentTL: eff.rentTL,
    brokerReply:
      nextDiscount >= 15
        ? `Fikret Bey: "Anlaştık! Kurye kardeşimize %15 indirim + depozitosuz kontrat: ${formatMoneyTL(eff.rentTL)}."`
        : `Fikret Bey: "Peşin ödeme ve esnaf hatırına %10 indirim yaptım, kira ${formatMoneyTL(eff.rentTL)} oldu."`,
    nextState,
  };
}

export function rentApartment(
  state: CompanyState,
  apartmentId: string
): { ok: boolean; paidTL: number; buildingName: string; reason?: string; nextState: CompanyState } {
  const apt = APARTMENT_MAP[apartmentId];
  if (!apt) {
    return { ok: false, paidTL: 0, buildingName: '', reason: 'Daire bulunamadı.', nextState: state };
  }
  if (state.rentedApartmentId === apartmentId) {
    return {
      ok: false,
      paidTL: 0,
      buildingName: apt.buildingName,
      reason: 'Zaten bu dairede ikamet ediyorsun.',
      nextState: state,
    };
  }
  const { totalDueTL } = getEffectiveApartmentPrice(state, apartmentId);
  if (state.money < totalDueTL) {
    return {
      ok: false,
      paidTL: 0,
      buildingName: apt.buildingName,
      reason: `Yetersiz bakiye (${formatMoneyTL(totalDueTL)} gerekli).`,
      nextState: state,
    };
  }

  const leaseMsg = {
    id: `msg_rent_${apartmentId}_${Date.now()}`,
    sender: '07 Akdeniz Emlak · Fikret Karahan',
    title: `${apt.buildingName} Kira Sözleşmesi Onaylandı`,
    body: `${apt.address} adresindeki ${apt.rooms} (${apt.apartmentNo}) dairen teslim edildi! Apartmana girip dairende uyuyarak enerjini %100 yenileyebilirsin.`,
    timeLabel: formatClock(state.gameClockMinutes),
    read: false,
    rewardTag: 'Ev Kiralandı',
  };

  return {
    ok: true,
    paidTL: totalDueTL,
    buildingName: `${apt.buildingName} · ${apt.apartmentNo}`,
    nextState: {
      ...state,
      money: state.money - totalDueTL,
      totalRentPaid: (state.totalRentPaid ?? 0) + totalDueTL,
      rentedApartmentId: apartmentId,
      messages: [leaseMsg, ...state.messages].slice(0, 14),
    },
  };
}

export function sleepInApartment(state: CompanyState): {
  ok: boolean;
  reason?: string;
  nextClockLabel: string;
  fleetBonusTL: number;
  nextState: CompanyState;
} {
  if (!state.rentedApartmentId || !APARTMENT_MAP[state.rentedApartmentId]) {
    return {
      ok: false,
      reason: 'Önce 07 Akdeniz Emlak’tan bir daire kiralamalısın.',
      nextClockLabel: formatClock(state.gameClockMinutes),
      fleetBonusTL: 0,
      nextState: state,
    };
  }
  const nextMinutes = (state.gameClockMinutes + 420) % 1440;
  const passivePerMin = getPassiveIncomePerMinute(state);
  const hasOrthoBed = (state.ownedHomeUpgrades ?? []).includes('ortho_bed_ac');
  const hasEspressoMinibar = (state.ownedHomeUpgrades ?? []).includes('espresso_minibar');
  const fleetBonusTL = Math.round(passivePerMin * 3.5) + (hasOrthoBed ? 350 : 0);
  return {
    ok: true,
    nextClockLabel: formatClock(nextMinutes),
    fleetBonusTL,
    nextState: {
      ...state,
      money: state.money + fleetBonusTL,
      totalEarnings: state.totalEarnings + fleetBonusTL,
      energy: 100,
      hunger: hasEspressoMinibar ? 100 : Math.max(state.hunger ?? 100, 42),
      thirst: hasEspressoMinibar ? 100 : Math.max(state.thirst ?? 100, 42),
      gameClockMinutes: nextMinutes,
      sleepCount: (state.sleepCount ?? 0) + 1,
    },
  };
}

export function getEffectiveClockMinutes(
  clockMinutes: number,
  preset: TimeOfDayPreset = 'auto'
): number {
  if (preset === 'day') return 13 * 60;
  if (preset === 'sunset') return 19 * 60 + 6;
  if (preset === 'night') return 22 * 60 + 30;
  return ((Math.floor(clockMinutes) % 1440) + 1440) % 1440;
}

export function getShopOperatingType(shop: { category: string }): OperatingPlaceType {
  return shop.category === 'tekel' ? 'tekel' : 'market';
}

export function getOperatingStatus(
  placeType: OperatingPlaceType,
  clockMinutes: number,
  preset: TimeOfDayPreset = 'auto'
): { isOpen: boolean; hoursLabel: string; statusText: string } {
  if (placeType === 'tekel') {
    return {
      isOpen: true,
      hoursLabel: '7/24 Açık',
      statusText: '7/24 Gece-Gündüz Açık',
    };
  }
  const mins = getEffectiveClockMinutes(clockMinutes, preset);
  if (placeType === 'official' || placeType === 'showroom') {
    const isOpen = mins >= 8 * 60 + 30 && mins < 19 * 60 + 30;
    return {
      isOpen,
      hoursLabel: '08:30 – 19:30',
      statusText: isOpen
        ? 'Açık (08:30 – 19:30)'
        : 'Resmi Mesai Dışı (08:30’da açılır)',
    };
  }
  if (placeType === 'sanayi') {
    const isOpen = mins >= 8 * 60 && mins < 21 * 60 + 30;
    return {
      isOpen,
      hoursLabel: '08:00 – 21:30',
      statusText: isOpen
        ? 'Açık (08:00 – 21:30)'
        : 'Sanayi Mesai Dışı (08:00’de açılır)',
    };
  }
  const isOpen = mins >= 8 * 60 && mins < 22 * 60 + 30;
  return {
    isOpen,
    hoursLabel: '08:00 – 22:30',
    statusText: isOpen
      ? 'Açık (08:00 – 22:30)'
      : 'Gece Kapalı (08:00’de açılır) · Tekel Bayiler 7/24 Açık',
  };
}

export { getDistrictAt };
