import { ROAD_X, ROAD_Z, VEHICLE_MAP } from '../antalyaData';
import {
  AutoGalleryTier,
  AutoShowroomLocation,
  CompanyState,
  SanayiShopId,
  Vec2,
  VehicleId,
} from '../types';
import {
  ANTALYA_AUTO_GALLERIES,
  SANAYI_SPECIALIST_SHOPS,
} from './buildingsData';

export function getGalleryById(galleryId?: string | null): AutoShowroomLocation {
  if (!galleryId) return ANTALYA_AUTO_GALLERIES[0];
  return (
    ANTALYA_AUTO_GALLERIES.find((g) => g.id === galleryId) ?? ANTALYA_AUTO_GALLERIES[0]
  );
}

export function getGalleryVehiclePricing(
  state: CompanyState,
  vehicleId: VehicleId,
  galleryId?: string | null
): {
  gallery: AutoShowroomLocation;
  tier: AutoGalleryTier;
  baseListPriceTL: number;
  galleryPriceTL: number;
  discountPct: number;
  finalPriceTL: number;
  includesFreeLevel1Tune: boolean;
} {
  const gallery = getGalleryById(galleryId);
  const tier: AutoGalleryTier = gallery.tier ?? 'mid';
  const mult = gallery.priceMultiplier ?? 1.0;
  const def = VEHICLE_MAP[vehicleId];
  const baseListPriceTL = def ? def.price : 0;
  const galleryPriceTL = Math.round(baseListPriceTL * mult);
  const discountPct = state.negotiatedDiscountsByGallery?.[gallery.id]?.[vehicleId]
    ?? (gallery.id === 'showroom_07' ? state.negotiatedVehicleDiscounts?.[vehicleId] : undefined) ?? 0;
  const finalPriceTL = Math.round(galleryPriceTL * (1 - discountPct / 100));

  return {
    gallery,
    tier,
    baseListPriceTL,
    galleryPriceTL,
    discountPct,
    finalPriceTL,
    includesFreeLevel1Tune: Boolean(gallery.includesFreeLevel1Tune),
  };
}

export function negotiateGalleryVehicle(
  state: CompanyState,
  vehicleId: VehicleId,
  galleryId?: string | null
): {
  ok: boolean;
  discountPct: number;
  finalPriceTL: number;
  dealerReply: string;
  nextState: CompanyState;
} {
  const gallery = getGalleryById(galleryId);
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
      dealerReply: `${gallery.dealerName.split(' · ')[0]}: "${def.name} zaten senin garajında kayıtlı!"`,
      nextState: state,
    };
  }

  const maxDiscount = gallery.maxBargainDiscountPct ?? 15;
  const existing = state.negotiatedDiscountsByGallery?.[gallery.id]?.[vehicleId]
    ?? (gallery.id === 'showroom_07' ? state.negotiatedVehicleDiscounts?.[vehicleId] : undefined) ?? 0;
  if (existing >= maxDiscount) {
    const pricing = getGalleryVehiclePricing(state, vehicleId, gallery.id);
    return {
      ok: false,
      discountPct: existing,
      finalPriceTL: pricing.finalPriceTL,
      dealerReply: `${gallery.dealerName.split(' · ')[0]}: "Daha fazla inemem güzel kardeşim, son esnaf fiyatımız %${existing} indirimle ${pricing.finalPriceTL.toLocaleString('tr-TR')} ₺!"`,
      nextState: state,
    };
  }

  const step = gallery.tier === 'small_esnaf' ? 8 : gallery.tier === 'large_luxury' ? 4 : 5;
  const nextDiscount = Math.min(maxDiscount, existing + step);
  const nextState: CompanyState = {
    ...state,
    negotiatedDiscountsByGallery: {
      ...state.negotiatedDiscountsByGallery,
      [gallery.id]: { ...state.negotiatedDiscountsByGallery?.[gallery.id], [vehicleId]: nextDiscount },
    },
    negotiatedVehicleDiscounts: gallery.id === 'showroom_07'
      ? { ...state.negotiatedVehicleDiscounts, [vehicleId]: nextDiscount }
      : state.negotiatedVehicleDiscounts,
  };
  const pricing = getGalleryVehiclePricing(nextState, vehicleId, gallery.id);

  return {
    ok: true,
    discountPct: nextDiscount,
    finalPriceTL: pricing.finalPriceTL,
    dealerReply: `${gallery.dealerName.split(' · ')[0]}: "Senin hatırına %${nextDiscount} indirim yaptım! ${def.name} anahtar teslim ${pricing.finalPriceTL.toLocaleString('tr-TR')} ₺."`,
    nextState,
  };
}

export function buyOrSelectVehicleAtGallery(
  state: CompanyState,
  vehicleId: VehicleId,
  galleryId?: string | null
): {
  ok: boolean;
  boughtNew: boolean;
  freeTuneApplied: boolean;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const def = VEHICLE_MAP[vehicleId];
  if (!def) {
    return { ok: false, boughtNew: false, freeTuneApplied: false, costTL: 0, reason: 'Araç bulunamadı.', nextState: state };
  }

  if (state.ownedVehicles.includes(vehicleId)) {
    const upg = state.upgradesByVehicle[vehicleId];
    const isMoto = def.vehicleKind === 'moto';
    const cap = def.baseFuelLiters + (upg?.fuelTank ?? 0) * (isMoto ? 4 : 18);
    return {
      ok: true,
      boughtNew: false,
      freeTuneApplied: false,
      costTL: 0,
      nextState: {
        ...state,
        activeVehicleId: vehicleId,
        currentFuelL: cap,
      },
    };
  }

  const pricing = getGalleryVehiclePricing(state, vehicleId, galleryId);
  if (state.money < pricing.finalPriceTL) {
    return {
      ok: false,
      boughtNew: false,
      freeTuneApplied: false,
      costTL: pricing.finalPriceTL,
      reason: `Yetersiz bakiye (${pricing.finalPriceTL.toLocaleString('tr-TR')} ₺ gerekli).`,
      nextState: state,
    };
  }

  const curUpg = state.upgradesByVehicle[vehicleId] ?? {
    engine: 0,
    suspension: 0,
    cargo: 0,
    fuelTank: 0,
  };
  const nextUpg = pricing.includesFreeLevel1Tune
    ? {
        ...curUpg,
        engine: Math.max(1, curUpg.engine),
        suspension: Math.max(1, curUpg.suspension),
      }
    : curUpg;

  const isMoto = def.vehicleKind === 'moto';
  const cap = def.baseFuelLiters + nextUpg.fuelTank * (isMoto ? 4 : 18);

  return {
    ok: true,
    boughtNew: true,
    freeTuneApplied: pricing.includesFreeLevel1Tune,
    costTL: pricing.finalPriceTL,
    nextState: {
      ...state,
      money: state.money - pricing.finalPriceTL,
      ownedVehicles: [...state.ownedVehicles, vehicleId],
      activeVehicleId: vehicleId,
      upgradesByVehicle: {
        ...state.upgradesByVehicle,
        [vehicleId]: nextUpg,
      },
      vehicleHealthByVehicle: {
        ...state.vehicleHealthByVehicle,
        [vehicleId]: galleryId === 'gallery_esnaf_kepez' ? 86 : 100,
      },
      vehicleDirtByVehicle: {
        ...state.vehicleDirtByVehicle,
        [vehicleId]: 0,
      },
      currentFuelL: cap,
    },
  };
}

export function performSanayiShopService(
  state: CompanyState,
  shopId: SanayiShopId
): {
  ok: boolean;
  shopTitle: string;
  costTL: number;
  perkSummary: string;
  reason?: string;
  nextState: CompanyState;
} {
  const shop = SANAYI_SPECIALIST_SHOPS.find((s) => s.id === shopId);
  if (!shop) {
    return {
      ok: false,
      shopTitle: '',
      costTL: 0,
      perkSummary: '',
      reason: 'Sanayi dükkanı bulunamadı.',
      nextState: state,
    };
  }
  if (state.money < shop.priceTL) {
    return {
      ok: false,
      shopTitle: shop.title,
      costTL: shop.priceTL,
      perkSummary: '',
      reason: `Yetersiz bakiye (${shop.priceTL} ₺ gerekli).`,
      nextState: state,
    };
  }

  const activeVeh = state.activeVehicleId;
  const curUpg = state.upgradesByVehicle[activeVeh] ?? {
    engine: 0,
    suspension: 0,
    cargo: 0,
    fuelTank: 0,
  };

  let nextUpg = { ...curUpg };
  let nextHealth = state.vehicleHealthByVehicle[activeVeh] ?? 100;
  let nextDirt = state.vehicleDirtByVehicle[activeVeh] ?? 0;
  let xpGain = 20;

  if (shopId === 'motor_mekanik') {
    nextHealth = 100;
    xpGain = 25;
  } else if (shopId === 'lastik_rot') {
    nextHealth = 100;
    nextUpg = { ...nextUpg, suspension: Math.max(1, nextUpg.suspension) };
    xpGain = 30;
  } else if (shopId === 'oto_elektrik') {
    nextHealth = 100;
    nextUpg = { ...nextUpg, engine: Math.max(1, nextUpg.engine) };
    xpGain = 35;
  } else if (shopId === 'oto_yikama') {
    nextDirt = 0;
    xpGain = 15;
  } else {
    nextHealth = Math.min(100, nextHealth + 25);
    xpGain = 20;
  }

  const nextXp = state.xp + xpGain;
  return {
    ok: true,
    shopTitle: shop.title,
    costTL: shop.priceTL,
    perkSummary: shop.perkLabel,
    nextState: {
      ...state,
      money: state.money - shop.priceTL,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      upgradesByVehicle: {
        ...state.upgradesByVehicle,
        [activeVeh]: nextUpg,
      },
      vehicleHealthByVehicle: {
        ...state.vehicleHealthByVehicle,
        [activeVeh]: nextHealth,
      },
      vehicleDirtByVehicle: {
        ...state.vehicleDirtByVehicle,
        [activeVeh]: nextDirt,
      },
    },
  };
}

/**
 * Computes the exact avenue-connected driveway entry point (`araç giriş yolu`)
 * for any off-road building, sanayi complex, gallery, residential site, or fuel station.
 */
export function getNearestRoadDrivewayPoint(target: Vec2): Vec2 | null {
  // Only apply within the 11x11 city grid
  if (Math.abs(target.x) > 560 || Math.abs(target.z) > 560) return null;

  let bestRx: number = ROAD_X[0];
  let minDx = Infinity;
  for (const rx of ROAD_X) {
    const d = Math.abs(target.x - rx);
    if (d < minDx) {
      minDx = d;
      bestRx = rx;
    }
  }

  let bestRz: number = ROAD_Z[0];
  let minDz = Infinity;
  for (const rz of ROAD_Z) {
    const d = Math.abs(target.z - rz);
    if (d < minDz) {
      minDz = d;
      bestRz = rz;
    }
  }

  // If the target sits off-road (>= 14m from avenue centerline), return the orthogonal driveway entry on the nearest avenue
  if (minDx < 12 && minDz < 12) return null;
  if (minDz <= minDx) {
    return { x: target.x, z: bestRz };
  }
  return { x: bestRx, z: target.z };
}
