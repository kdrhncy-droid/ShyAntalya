import { VEHICLE_MAP } from './antalyaData';
import { getCourierGearTipMultiplier } from './phase2Rules';
import {
  HIGHWAY_REST_SPECIALTIES,
  HIGHWAY_TERMINAL_FUEL_PRICE_PER_L,
  INTERCITY_FLEET_ROUTES,
  OUTER_DISTRICT_HUBS,
  REGIONAL_HIGHWAY_CONTRACTS,
} from './phase3Data';
import {
  CompanyState,
  HighwaySpecialtyId,
  IntercityRouteId,
  OuterHubId,
  RegionalContractId,
  RegionalHighwayContract,
} from './types';

export function getActiveRegionalContract(state: CompanyState): RegionalHighwayContract | null {
  if (!state.activeRegionalContractId) return null;
  return (
    REGIONAL_HIGHWAY_CONTRACTS.find((c) => c.id === state.activeRegionalContractId) ?? null
  );
}

export function getIntercityRoutePassiveBonusTL(state: CompanyState): number {
  const unlocked = state.unlockedIntercityRoutes ?? [];
  let bonus = 0;
  for (const route of INTERCITY_FLEET_ROUTES) {
    if (unlocked.includes(route.id)) {
      bonus += route.passiveIncomePerMinTL;
    }
  }
  return bonus;
}

export function startRegionalHighwayContract(
  state: CompanyState,
  contractId: RegionalContractId
): {
  ok: boolean;
  contract?: RegionalHighwayContract;
  reason?: string;
  nextState: CompanyState;
} {
  const contract = REGIONAL_HIGHWAY_CONTRACTS.find((c) => c.id === contractId);
  if (!contract) {
    return { ok: false, reason: 'Dış ilçe lojistik seferi bulunamadı.', nextState: state };
  }
  return {
    ok: true,
    contract,
    nextState: {
      ...state,
      activeRegionalContractId: contract.id,
    },
  };
}

export function completeRegionalHighwayContract(
  state: CompanyState,
  hubIdOverride?: OuterHubId
): {
  ok: boolean;
  contractTitle?: string;
  hubName?: string;
  payoutTL: number;
  xpEarned: number;
  commercialVanBonusTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const contract = getActiveRegionalContract(state);
  if (!contract) {
    return {
      ok: false,
      payoutTL: 0,
      xpEarned: 0,
      commercialVanBonusTL: 0,
      reason: 'Aktif bir dış ilçe lojistik seferin bulunmuyor.',
      nextState: state,
    };
  }
  if (hubIdOverride && contract.hubId !== hubIdOverride) {
    const targetHub = OUTER_DISTRICT_HUBS.find((h) => h.id === contract.hubId);
    return {
      ok: false,
      payoutTL: 0,
      xpEarned: 0,
      commercialVanBonusTL: 0,
      reason: `Bu seferin varış noktası: ${targetHub?.name ?? contract.destinationName}.`,
      nextState: state,
    };
  }

  const isCommercialVan =
    state.activeVehicleId === 'panelvan' ||
    state.activeVehicleId === 'kamyonet' ||
    state.activeVehicleId === 'doblo';
  const vanBonusMultiplier = isCommercialVan ? 1 + contract.commercialVanBonusPct / 100 : 1.0;
  const gearTipMultiplier = getCourierGearTipMultiplier(state);

  const rawWithVan = Math.round(contract.basePayoutTL * vanBonusMultiplier);
  const commercialVanBonusTL = rawWithVan - contract.basePayoutTL;
  const payoutTL = Math.round(rawWithVan * gearTipMultiplier);
  const nextXp = state.xp + contract.xpReward;
  const hub = OUTER_DISTRICT_HUBS.find((h) => h.id === contract.hubId);

  return {
    ok: true,
    contractTitle: contract.title,
    hubName: hub?.name ?? contract.destinationName,
    payoutTL,
    xpEarned: contract.xpReward,
    commercialVanBonusTL,
    nextState: {
      ...state,
      money: state.money + payoutTL,
      totalEarnings: state.totalEarnings + payoutTL,
      totalDeliveries: state.totalDeliveries + 1,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      activeRegionalContractId: null,
      completedRegionalContracts: (state.completedRegionalContracts ?? 0) + 1,
    },
  };
}

export function buyHighwayRestSpecialty(
  state: CompanyState,
  specialtyId: HighwaySpecialtyId
): {
  ok: boolean;
  specialtyName?: string;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const item = HIGHWAY_REST_SPECIALTIES.find((s) => s.id === specialtyId);
  if (!item) {
    return { ok: false, costTL: 0, reason: 'Dinlenme tesisi menüsü bulunamadı.', nextState: state };
  }
  if (state.money < item.priceTL) {
    return {
      ok: false,
      costTL: item.priceTL,
      reason: `Yetersiz bakiye (${item.priceTL} ₺ gerekli).`,
      nextState: state,
    };
  }
  return {
    ok: true,
    specialtyName: item.name,
    costTL: item.priceTL,
    nextState: {
      ...state,
      money: state.money - item.priceTL,
      hunger: Math.min(100, state.hunger + item.hungerGain),
      thirst: Math.min(100, state.thirst + item.thirstGain),
      energy: Math.min(100, state.energy + item.energyGain),
    },
  };
}

export function unlockIntercityFleetRoute(
  state: CompanyState,
  routeId: IntercityRouteId
): {
  ok: boolean;
  routeName?: string;
  costTL: number;
  passiveGainTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const route = INTERCITY_FLEET_ROUTES.find((r) => r.id === routeId);
  if (!route) {
    return {
      ok: false,
      costTL: 0,
      passiveGainTL: 0,
      reason: 'Şehirlerarası lojistik hattı bulunamadı.',
      nextState: state,
    };
  }
  const unlocked = state.unlockedIntercityRoutes ?? [];
  if (unlocked.includes(routeId)) {
    return {
      ok: false,
      costTL: 0,
      passiveGainTL: 0,
      reason: 'Bu şehirlerarası konvoy hattı zaten aktif.',
      nextState: state,
    };
  }
  if (state.money < route.openCostTL) {
    return {
      ok: false,
      costTL: route.openCostTL,
      passiveGainTL: 0,
      reason: `Yetersiz bakiye (${route.openCostTL.toLocaleString('tr-TR')} ₺ gerekli).`,
      nextState: state,
    };
  }
  const nextXp = state.xp + 60;
  return {
    ok: true,
    routeName: route.name,
    costTL: route.openCostTL,
    passiveGainTL: route.passiveIncomePerMinTL,
    nextState: {
      ...state,
      money: state.money - route.openCostTL,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      unlockedIntercityRoutes: [...unlocked, routeId],
    },
  };
}

export function refuelAtHighwayTerminal(
  state: CompanyState
): {
  ok: boolean;
  addedLiters: number;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const def = VEHICLE_MAP[state.activeVehicleId] ?? VEHICLE_MAP.sahin;
  const upg = state.upgradesByVehicle[state.activeVehicleId] ?? {
    engine: 0,
    suspension: 0,
    cargo: 0,
    fuelTank: 0,
  };
  const isMoto = def.vehicleKind === 'moto';
  const capacityL = def.baseFuelLiters + upg.fuelTank * (isMoto ? 4 : 18);
  const missingL = Math.max(0, capacityL - state.currentFuelL);

  if (missingL < 0.5) {
    return {
      ok: false,
      addedLiters: 0,
      costTL: 0,
      reason: 'Aracının yakıt deposu zaten tam dolu.',
      nextState: state,
    };
  }

  const costTL = Math.max(10, Math.round(missingL * HIGHWAY_TERMINAL_FUEL_PRICE_PER_L));
  if (state.money < costTL) {
    return {
      ok: false,
      addedLiters: 0,
      costTL,
      reason: `İndirimli otoyol yakıtı için ${costTL} ₺ gerekli.`,
      nextState: state,
    };
  }

  return {
    ok: true,
    addedLiters: Number(missingL.toFixed(1)),
    costTL,
    nextState: {
      ...state,
      money: state.money - costTL,
      currentFuelL: capacityL,
    },
  };
}
