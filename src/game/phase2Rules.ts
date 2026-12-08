import { ANTALYA_MALLS } from './antalyaData';
import {
  COURIER_GEAR_ITEMS,
  HOME_UPGRADE_ITEMS,
  MALL_FOOD_MENU,
  MALL_SHIFT_PAY_TL,
  MALL_SHIFT_XP,
} from './phase2Data';
import {
  CompanyState,
  CourierGearId,
  HomeUpgradeId,
  MallFoodItemId,
} from './types';

export function getCourierGearTipMultiplier(state: CompanyState): number {
  const owned = state.ownedCourierGear ?? [];
  let bonusPct = 0;
  for (const gear of COURIER_GEAR_ITEMS) {
    if (owned.includes(gear.id)) {
      bonusPct += gear.tipBonusPct;
    }
  }
  return 1 + bonusPct / 100;
}

export function getCourierGearFragilityBonus(state: CompanyState): number {
  const owned = state.ownedCourierGear ?? [];
  let bonus = 0;
  for (const gear of COURIER_GEAR_ITEMS) {
    if (owned.includes(gear.id)) {
      bonus += gear.fragilityBonusPct;
    }
  }
  return bonus;
}

export function getHomePassiveMultiplier(state: CompanyState): number {
  const owned = state.ownedHomeUpgrades ?? [];
  return owned.includes('smart_fiber_office') ? 1.25 : 1.0;
}

export function buyMallFoodItem(
  state: CompanyState,
  foodId: MallFoodItemId
): {
  ok: boolean;
  foodName?: string;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const item = MALL_FOOD_MENU.find((f) => f.id === foodId);
  if (!item) {
    return { ok: false, costTL: 0, reason: 'Menü ürünü bulunamadı.', nextState: state };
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
    foodName: item.name,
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

export function buyCourierGear(
  state: CompanyState,
  gearId: CourierGearId
): {
  ok: boolean;
  gearName?: string;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const item = COURIER_GEAR_ITEMS.find((g) => g.id === gearId);
  if (!item) {
    return { ok: false, costTL: 0, reason: 'Ekipman bulunamadı.', nextState: state };
  }
  const owned = state.ownedCourierGear ?? [];
  if (owned.includes(gearId)) {
    return {
      ok: false,
      costTL: 0,
      reason: 'Bu profesyonel ekipmana zaten sahipsin.',
      nextState: state,
    };
  }
  if (state.money < item.priceTL) {
    return {
      ok: false,
      costTL: item.priceTL,
      reason: `Yetersiz bakiye (${item.priceTL.toLocaleString('tr-TR')} ₺ gerekli).`,
      nextState: state,
    };
  }
  const nextXp = state.xp + 30;
  return {
    ok: true,
    gearName: item.name,
    costTL: item.priceTL,
    nextState: {
      ...state,
      money: state.money - item.priceTL,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      ownedCourierGear: [...owned, gearId],
    },
  };
}

export function buyHomeUpgrade(
  state: CompanyState,
  upgradeId: HomeUpgradeId
): {
  ok: boolean;
  upgradeName?: string;
  costTL: number;
  reason?: string;
  nextState: CompanyState;
} {
  const item = HOME_UPGRADE_ITEMS.find((u) => u.id === upgradeId);
  if (!item) {
    return { ok: false, costTL: 0, reason: 'Ev eşyası bulunamadı.', nextState: state };
  }
  const owned = state.ownedHomeUpgrades ?? [];
  if (owned.includes(upgradeId)) {
    return {
      ok: false,
      costTL: 0,
      reason: 'Bu ev dekorasyon paketine zaten sahipsin.',
      nextState: state,
    };
  }
  if (state.money < item.priceTL) {
    return {
      ok: false,
      costTL: item.priceTL,
      reason: `Yetersiz bakiye (${item.priceTL.toLocaleString('tr-TR')} ₺ gerekli).`,
      nextState: state,
    };
  }
  const nextXp = state.xp + 40;
  return {
    ok: true,
    upgradeName: item.name,
    costTL: item.priceTL,
    nextState: {
      ...state,
      money: state.money - item.priceTL,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      ownedHomeUpgrades: [...owned, upgradeId],
    },
  };
}

export function workMallShift(
  state: CompanyState,
  mallId: string
): {
  ok: boolean;
  mallName: string;
  payTL: number;
  xpEarned: number;
  nextState: CompanyState;
} {
  const mall = ANTALYA_MALLS.find((m) => m.id === mallId) ?? ANTALYA_MALLS[0];
  const nextXp = state.xp + MALL_SHIFT_XP;
  return {
    ok: true,
    mallName: mall.name,
    payTL: MALL_SHIFT_PAY_TL,
    xpEarned: MALL_SHIFT_XP,
    nextState: {
      ...state,
      money: state.money + MALL_SHIFT_PAY_TL,
      totalEarnings: state.totalEarnings + MALL_SHIFT_PAY_TL,
      xp: nextXp,
      level: Math.floor(nextXp / 100) + 1,
      shopShiftCount: state.shopShiftCount + 1,
      gameClockMinutes: (state.gameClockMinutes + 90) % 1440,
      hunger: Math.max(15, state.hunger - 12),
      thirst: Math.max(15, state.thirst - 14),
      energy: Math.max(15, state.energy - 15),
    },
  };
}
