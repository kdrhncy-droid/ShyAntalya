import { failUndergroundJob } from '../jobs/underground';
import { BACKPACK_CAPACITY, ITEM_INFO, getInventory, usedCapacity, type ItemCounts } from '../inventory/inventory';
import type { CompanyState, Vec2 } from '../types';

export interface SecurityState { permit: boolean; weaponRegistered: boolean; checks: number; searches: number; offenses: number; unpaidFines: number; lastResult: string; }
export const POLICE_STATION = { name: 'Konyaaltı Polis Karakolu (kurgu)', x: -420, z: -55, entranceX: -420, entranceZ: -37 } as const;
export const UNDERGROUND_DEALER = { name: 'Arka Sokak Satıcısı (kurgu)', x: -420, z: -165, entranceX: -420, entranceZ: -147 } as const;
export const POLICE_PATROLS: readonly Vec2[] = [{ x: POLICE_STATION.entranceX + 6, z: POLICE_STATION.entranceZ }, { x: -11.2, z: 55 }];
export const POLICE_EVENT = 'antalya:police-check';
export function initialSecurity(): SecurityState { return { permit: false, weaponRegistered: false, checks: 0, searches: 0, offenses: 0, unpaidFines: 0, lastResult: 'Henüz sorgulama yapılmadı.' }; }
export function normalizeSecurity(value: unknown): SecurityState {
  const v = value && typeof value === 'object' ? value as Partial<SecurityState> : {};
  const count = (x: unknown) => typeof x === 'number' && Number.isSafeInteger(x) ? Math.max(0, Math.min(1_000_000, x)) : 0;
  return { permit: v.permit === true, weaponRegistered: v.weaponRegistered === true, checks: count(v.checks), searches: count(v.searches), offenses: count(v.offenses), unpaidFines: count(v.unpaidFines), lastResult: typeof v.lastResult === 'string' ? v.lastResult.slice(0, 200) : 'Henüz sorgulama yapılmadı.' };
}
type Result = { ok: boolean; reason: string; state: CompanyState };
const fail = (state: CompanyState, reason: string): Result => ({ ok: false, reason, state });
const success = (state: CompanyState, reason: string): Result => ({ ok: true, reason, state });
function hasWeapon(state: CompanyState) {
  const inventory = getInventory(state);
  return Boolean(inventory.backpack.weapon || inventory.garage.weapon || Object.values(inventory.trunks).some(t => t?.weapon));
}
function addToBackpack(state: CompanyState, id: 'weapon' | 'license' | 'contraband', cost: number): Result {
  const inventory = getInventory(state);
  if (state.money < cost) return fail(state, 'Yetersiz bakiye.');
  if (usedCapacity(inventory.backpack) + ITEM_INFO[id].size > BACKPACK_CAPACITY) return fail(state, 'Çantada yeterli yer yok.');
  return success({ ...state, money: state.money - cost, inventory: { ...inventory, backpack: { ...inventory.backpack, [id]: (inventory.backpack[id] ?? 0) + 1 } } }, 'İşlem tamamlandı.');
}
export function issuePermit(state: CompanyState, nearStation: boolean): Result {
  if (!nearStation) return fail(state, 'Ruhsat için karakola yaklaşmalısın.');
  if (state.security.permit) return fail(state, 'Zaten ruhsatın var.');
  if (state.security.offenses > 0 || (hasWeapon(state) && !state.security.weaponRegistered)) return fail(state, 'Kayıt nedeniyle ruhsat başvurusu reddedildi.');
  const res = addToBackpack(state, 'license', 2500);
  return res.ok ? success({ ...res.state, security: { ...res.state.security, permit: true } }, 'Ruhsat düzenlendi ve çantana eklendi.') : res;
}
export function acquireWeapon(state: CompanyState, location: 'station' | 'dealer', nearby: boolean): Result {
  if (!nearby) return fail(state, 'İşlem için ilgili noktaya yaklaşmalısın.');
  if (hasWeapon(state)) return fail(state, 'Zaten bir silahın var.');
  if (location === 'station' && !state.security.permit) return fail(state, 'Yasal silah için önce ruhsat almalısın.');
  const res = addToBackpack(state, 'weapon', location === 'station' ? 6500 : 4500);
  return res.ok ? success({ ...res.state, security: { ...res.state.security, weaponRegistered: location === 'station' } }, location === 'station' ? 'Ruhsatlı silah çantana eklendi.' : 'Kayıtsız silah çantana eklendi; aramada el konulur.') : res;
}
export function buyContraband(state: CompanyState, nearby: boolean): Result {
  if (!nearby) return fail(state, 'Satıcıya yaklaşmalısın.');
  const res = addToBackpack(state, 'contraband', 900);
  return res.ok ? success(res.state, 'Yasaklı madde çantana eklendi. Polis araması risklidir.') : res;
}
export function sellContraband(state: CompanyState, nearby: boolean): Result {
  if (!nearby) return fail(state, 'Satıcıya yaklaşmalısın.');
  const inv = getInventory(state); if (!inv.backpack.contraband) return fail(state, 'Çantanda satılacak madde yok.');
  const backpack: ItemCounts = { ...inv.backpack, contraband: inv.backpack.contraband - 1 };
  if (!backpack.contraband) delete backpack.contraband;
  return success({ ...state, money: state.money + 1200, totalEarnings: state.totalEarnings + 1200, inventory: { ...inv, backpack } }, 'Satış tamamlandı.');
}
export function consumeContraband(state: CompanyState): Result {
  const inv = getInventory(state); if (!inv.backpack.contraband) return fail(state, 'Çantanda madde yok.');
  const backpack: ItemCounts = { ...inv.backpack, contraband: inv.backpack.contraband - 1 }; if (!backpack.contraband) delete backpack.contraband;
  return success({ ...state, injury: { ...state.injury, health: Math.max(0, state.injury.health - 30) }, inventory: { ...inv, backpack } }, 'Sağlığın ciddi biçimde azaldı.');
}
/** GBT always checks; searches are triggered by observed risk or prior incident record. */
export function performPoliceCheck(state: CompanyState): Result {
  const inv = getInventory(state), bag = inv.backpack;
  const search = Boolean(bag.contraband || bag.jobParcel || bag.weapon || state.injury.pedestrianIncidents || state.security.offenses);
  const illegalWeapon = Boolean(bag.weapon && (!state.security.permit || !state.security.weaponRegistered));
  const illegalGoods = (bag.contraband ?? 0) + (bag.jobParcel ?? 0);
  const violated = illegalWeapon || illegalGoods > 0;
  const assessed = violated ? (illegalWeapon ? 5000 : 0) + illegalGoods * 2000 : 0;
  const fine = Math.min(Math.max(0, state.money), assessed);
  const unpaid = assessed - fine;
  const backpack = { ...bag }; if (illegalWeapon) delete backpack.weapon; if (illegalGoods) { delete backpack.contraband; delete backpack.jobParcel; }
  const reason = violated ? `Yasaklı eşya bulundu, el konuldu; ${assessed} ₺ ceza${unpaid ? ` (${unpaid} ₺ borç)` : ''}.` : search ? 'Arama tamamlandı; suç unsuru bulunmadı.' : 'GBT tamamlandı; arama gerekmedi.';
  let next: CompanyState = { ...state, money: state.money - fine, totalFinesPaid: state.totalFinesPaid + fine,
    inventory: { ...inv, backpack }, security: { ...state.security, checks: state.security.checks + 1, searches: state.security.searches + Number(search), offenses: state.security.offenses + Number(violated), unpaidFines: state.security.unpaidFines + unpaid, weaponRegistered: illegalWeapon ? false : state.security.weaponRegistered, lastResult: reason } };
  if (bag.jobParcel && next.underground.active) next = failUndergroundJob(next);
  return success(next, reason);
}

export function payOutstandingFines(state: CompanyState, nearStation: boolean): Result {
  if (!nearStation) return fail(state, 'Ödeme için karakola yaklaşmalısın.');
  if (!state.security.unpaidFines) return fail(state, 'Ödenecek ceza borcu yok.');
  const amount = Math.min(Math.max(0, state.money), state.security.unpaidFines);
  if (amount <= 0) return fail(state, 'Ödeme için bakiye gerekli.');
  return success({ ...state, money: state.money - amount, totalFinesPaid: state.totalFinesPaid + amount,
    security: { ...state.security, unpaidFines: state.security.unpaidFines - amount } }, `${amount} ₺ ceza borcu ödendi.`);
}
