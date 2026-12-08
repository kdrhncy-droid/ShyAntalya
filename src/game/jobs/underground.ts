import { BACKPACK_CAPACITY, ITEM_INFO, getInventory, usedCapacity } from '../inventory/inventory';
import type { CompanyState, Vec2 } from '../types';

/** Fictional delivery contracts; locations are game coordinates, not real-world places. */
export const UNDERGROUND_STOPS = [
  { id: 'north', name: 'Kuzey ara sokak', x: -251.2, z: -165 },
  { id: 'west', name: 'Batı bulvarı', x: -371.2, z: -275 },
  { id: 'south', name: 'Güney yan yol', x: -131.2, z: 55 },
] as const;
export interface UndergroundJob { destinationId: string; remainingSeconds: number; reward: number; deposit: number; }
export interface UndergroundState { reputation: number; completed: number; failed: number; active: UndergroundJob | null; }
export const initialUnderground = (): UndergroundState => ({ reputation: 0, completed: 0, failed: 0, active: null });
export const undergroundRank = (rep: number) => rep >= 200 ? 'Baron' : rep >= 120 ? 'Bölge Sorumlusu' : rep >= 60 ? 'Güvenilir Kurye' : rep >= 20 ? 'Gözcü' : 'Yeni Gelen';
export const isNight = (minutes: number) => { const h = ((minutes % 1440) + 1440) % 1440; return h >= 20 * 60 || h < 5 * 60; };
export function normalizeUnderground(value: unknown): UndergroundState {
  if (!value || typeof value !== 'object') return initialUnderground();
  const v = value as Partial<UndergroundState>;
  const integer = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) ? Math.max(0, Math.min(100000, n)) : 0;
  const a = v.active;
  const active = a && UNDERGROUND_STOPS.some(s => s.id === a.destinationId) && Number.isFinite(a.remainingSeconds) && a.remainingSeconds > 0 && a.remainingSeconds <= 1200 && Number.isSafeInteger(a.reward) && a.reward >= 0 && a.reward <= 10000 && Number.isSafeInteger(a.deposit) && a.deposit >= 0 && a.deposit <= 5000 ? { ...a } : null;
  return { reputation: integer(v.reputation), completed: integer(v.completed), failed: integer(v.failed), active };
}
type Result = { ok: boolean; message: string; state: CompanyState };
const fail = (state: CompanyState, message: string): Result => ({ ok:false, message, state });
const ok = (state: CompanyState, message: string): Result => ({ ok:true, message, state });
export function acceptUndergroundJob(state: CompanyState, nearDealer: boolean): Result {
  if (!nearDealer) return fail(state,'İş almak için satıcıya yürümelisin.');
  if (state.underground.active) return fail(state,'Zaten aktif bir yeraltı işin var.');
  if (state.injury.health < 25) return fail(state,'Sağlığın bu iş için yetersiz.');
  const inventory = getInventory(state);
  if (inventory.backpack.jobParcel || inventory.garage.jobParcel || Object.values(inventory.trunks).some(t => t?.jobParcel)) return fail(state,'Önce eski iş paketini teslim et veya kaldır.');
  if (usedCapacity(inventory.backpack) + ITEM_INFO.jobParcel.size > BACKPACK_CAPACITY) return fail(state,'Çantanda iş paketi için yer yok.');
  const deposit = 500;
  if (state.money < deposit) return fail(state,'500 ₺ teminat gerekli.');
  const destination = UNDERGROUND_STOPS[(state.underground.completed + state.underground.failed) % UNDERGROUND_STOPS.length];
  const reward = Math.round((1400 + Math.min(4, Math.floor(state.underground.reputation / 40)) * 200) * (isNight(state.gameClockMinutes) ? 1.3 : 1));
  return ok({ ...state, money: state.money-deposit,
    inventory: { ...inventory, backpack: { ...inventory.backpack, jobParcel: 1 } },
    underground: { ...state.underground, active: { destinationId: destination.id, remainingSeconds: 420, reward, deposit } } }, `Paket alındı. ${destination.name} için 7 dakika.`);
}
export function finishUndergroundJob(state: CompanyState, player: Vec2, onFoot: boolean): Result {
  const active = state.underground.active; if (!active) return fail(state,'Aktif işin yok.');
  const stop = UNDERGROUND_STOPS.find(s => s.id === active.destinationId);
  if (!stop || !onFoot || Math.hypot(player.x-stop.x,player.z-stop.z) > 10) return fail(state,'Teslim için hedef noktaya yürümelisin.');
  const inv=getInventory(state); if (!inv.backpack.jobParcel) return fail(state,'İş paketi teslim için çantanda olmalı.');
  const backpack={...inv.backpack}; delete backpack.jobParcel;
  const payment=active.reward+active.deposit;
  return ok({ ...state, money:state.money+payment, totalEarnings:state.totalEarnings+active.reward,
    inventory:{...inv,backpack}, underground:{...state.underground,active:null,completed:state.underground.completed+1,reputation:Math.min(100000,state.underground.reputation+20)} }, `Teslimat tamamlandı: ${active.reward} ₺ ve teminat iade edildi.`);
}
/** Removes the special package everywhere on failure, so it cannot be duplicated or orphaned. */
export function failUndergroundJob(state: CompanyState): CompanyState {
  if (!state.underground.active) return state;
  const inv=getInventory(state), backpack={...inv.backpack}, garage={...inv.garage}, trunks={...inv.trunks};
  delete backpack.jobParcel; delete garage.jobParcel;
  for (const key of Object.keys(trunks) as Array<keyof typeof trunks>) { const t={...trunks[key]}; delete t.jobParcel; trunks[key]=t; }
  return { ...state, inventory:{...inv,backpack,garage,trunks}, underground:{...state.underground,active:null,failed:state.underground.failed+1,reputation:Math.max(0,state.underground.reputation-15)} };
}
export function tickUnderground(state: CompanyState): CompanyState {
  const active=state.underground.active; if (!active) return state;
  if (active.remainingSeconds <= 1) return failUndergroundJob(state);
  return { ...state, underground:{...state.underground,active:{...active,remainingSeconds:active.remainingSeconds-1}} };
}
