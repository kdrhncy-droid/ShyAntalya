import { SHOP_PRODUCTS, VEHICLE_MAP } from '../antalyaData';
import type { CompanyState, HeldItemId, VehicleId } from '../types';

export type InventoryItemId = HeldItemId | 'phone' | 'weapon' | 'license' | 'parcel' | 'contraband' | 'jobParcel';
export type InventoryContainer = 'backpack' | 'trunk' | 'garage';
export type ItemCounts = Partial<Record<InventoryItemId, number>>;
export interface InventoryState {
  backpack: ItemCounts;
  trunks: Partial<Record<VehicleId, ItemCounts>>;
  garage: ItemCounts;
}
export const ITEM_INFO: Record<InventoryItemId, { name: string; size: number }> = {
  phone: { name: 'Telefon', size: 1 }, water: { name: 'Su', size: 2 },
  ayran: { name: 'Ayran', size: 2 }, cola: { name: 'Kola', size: 2 },
  simit: { name: 'Simit', size: 2 }, tost: { name: 'Tost', size: 2 },
  orange: { name: 'Portakal', size: 3 }, bag: { name: 'Alışveriş poşeti', size: 4 },
  weapon: { name: 'Silah', size: 4 }, license: { name: 'Ruhsat', size: 1 },
  parcel: { name: 'Paket', size: 5 }, contraband: { name: 'Yasaklı madde', size: 3 }, jobParcel: { name: 'Riskli iş paketi', size: 4 },
};
export const BACKPACK_CAPACITY = 20;
export const GARAGE_CAPACITY = 300;
export const createInventory = (): InventoryState => ({ backpack: { phone: 1 }, trunks: {}, garage: {} });

/** Preserve valid saves, rejecting corrupted quantities without duplicating starter items. */
export function normalizeInventory(value: unknown): InventoryState {
  if (!value || typeof value !== 'object') return createInventory();
  const data = value as Partial<InventoryState>;
  const clean = (items: unknown): ItemCounts => {
    const result: ItemCounts = {};
    if (items && typeof items === 'object') for (const id of Object.keys(ITEM_INFO) as InventoryItemId[]) {
      const n = (items as ItemCounts)[id];
      if (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n <= 10000) result[id] = n;
    }
    return result;
  };
  const backpack = clean(data.backpack);
  // The phone is always carried; it is also the UI used to open this inventory.
  backpack.phone = 1;
  const trunks: InventoryState['trunks'] = {};
  for (const id of Object.keys(VEHICLE_MAP) as VehicleId[]) {
    if (data.trunks?.[id]) trunks[id] = clean(data.trunks[id]);
  }
  return { backpack, garage: clean(data.garage), trunks };
}
export function usedCapacity(items: ItemCounts): number {
  return (Object.keys(ITEM_INFO) as InventoryItemId[]).reduce((n, id) => n + (items[id] ?? 0) * ITEM_INFO[id].size, 0);
}
export function trunkCapacity(state: CompanyState, vehicleId: VehicleId): number {
  const vehicle = VEHICLE_MAP[vehicleId];
  const extra = state.upgradesByVehicle[vehicleId]?.cargo ?? 0;
  return Math.max(1, Math.round((vehicle.baseCargoM3 + extra * (vehicle.vehicleKind === 'moto' ? 0.35 : 1.2)) * 10));
}
export function getInventory(state: CompanyState): InventoryState {
  return state.inventory ?? createInventory();
}
export interface InventoryAccess { nearVehicle: boolean; nearGarage: boolean; stopped: boolean }
export function moveInventoryItem(state: CompanyState, from: InventoryContainer, to: InventoryContainer,
  item: InventoryItemId, amount: number, access: InventoryAccess): { ok: boolean; reason?: string; nextState: CompanyState } {
  const fail = (reason: string) => ({ ok: false, reason, nextState: state });
  if (!ITEM_INFO[item] || !Number.isSafeInteger(amount) || amount <= 0 || from === to) return fail('Geçersiz aktarım.');
  if (item === 'phone') return fail('Telefon çantanda kalmalı.');
  if ((from === 'trunk' || to === 'trunk') && (!access.nearVehicle || !access.stopped)) return fail('Durup aracına yaklaşmalısın.');
  if ((from === 'garage' || to === 'garage') && !access.nearGarage) return fail('Garaj deposu için başlangıç garajına yaklaşmalısın.');
  const current = getInventory(state), vehicle = state.activeVehicleId;
  if (!state.ownedVehicles.includes(vehicle)) return fail('Aktif araç garajında bulunamadı.');
  const read = (place: InventoryContainer): ItemCounts => place === 'trunk' ? current.trunks[vehicle] ?? {} : current[place];
  const source = read(from), target = read(to);
  if ((source[item] ?? 0) < amount) return fail('Yeterli eşya yok.');
  const cap = to === 'backpack' ? BACKPACK_CAPACITY : to === 'garage' ? GARAGE_CAPACITY : trunkCapacity(state, vehicle);
  if (usedCapacity(target) + ITEM_INFO[item].size * amount > cap) return fail('Hedef bölmede yeterli yer yok.');
  const next: InventoryState = { backpack: { ...current.backpack }, garage: { ...current.garage }, trunks: { ...current.trunks, [vehicle]: { ...current.trunks[vehicle] } } };
  const mutable = (place: InventoryContainer): ItemCounts => place === 'trunk' ? next.trunks[vehicle]! : next[place];
  mutable(from)[item] = (source[item] ?? 0) - amount;
  if (!mutable(from)[item]) delete mutable(from)[item];
  mutable(to)[item] = (target[item] ?? 0) + amount;
  return { ok: true, nextState: { ...state, inventory: next } };
}
export function buyToBackpack(state: CompanyState, id: HeldItemId): { ok: boolean; reason?: string; nextState: CompanyState } {
  const product = SHOP_PRODUCTS.find((p) => p.id === id);
  if (!product || state.money < product.priceTL) return { ok: false, reason: 'Ürün veya bakiye yetersiz.', nextState: state };
  const current = getInventory(state);
  if (usedCapacity(current.backpack) + ITEM_INFO[id].size > BACKPACK_CAPACITY) return { ok: false, reason: 'Sırt çantası dolu.', nextState: state };
  return { ok: true, nextState: { ...state, money: state.money - product.priceTL, inventory: { ...current, backpack: { ...current.backpack, [id]: (current.backpack[id] ?? 0) + 1 } } } };
}
export function consumeBackpackProduct(state: CompanyState, id: HeldItemId): { ok: boolean; reason?: string; nextState: CompanyState } {
  const product = SHOP_PRODUCTS.find((p) => p.id === id), current = getInventory(state);
  if (!product || !(current.backpack[id] ?? 0)) return { ok: false, reason: 'Çantada ürün bulunamadı.', nextState: state };
  const backpack = { ...current.backpack, [id]: (current.backpack[id] ?? 0) - 1 };
  if (!backpack[id]) delete backpack[id];
  return { ok: true, nextState: { ...state, hunger: Math.min(100, state.hunger + product.hungerGain), thirst: Math.min(100, state.thirst + product.thirstGain), inventory: { ...current, backpack } } };
}
