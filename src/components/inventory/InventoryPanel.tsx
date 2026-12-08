import React from 'react';
import {
  BACKPACK_CAPACITY, GARAGE_CAPACITY, ITEM_INFO, getInventory, trunkCapacity, usedCapacity,
  type InventoryAccess, type InventoryContainer, type InventoryItemId,
} from '../../game/inventory/inventory';
import type { ActiveDelivery, CompanyState, HeldItemId } from '../../game/types';

interface Props {
  company: CompanyState;
  access: InventoryAccess;
  activeDelivery: ActiveDelivery | null;
  onMove: (from: InventoryContainer, to: InventoryContainer, item: InventoryItemId) => void;
  onConsume: (item: HeldItemId) => void;
}
const products = new Set<InventoryItemId>(['water', 'ayran', 'cola', 'simit', 'tost', 'orange', 'bag']);
export const InventoryPanel: React.FC<Props> = ({ company, access, activeDelivery, onMove, onConsume }) => {
  const inventory = getInventory(company);
  const places = [
    { id: 'backpack' as const, name: 'Sırt Çantası', items: inventory.backpack, cap: BACKPACK_CAPACITY, available: true },
    { id: 'trunk' as const, name: 'Aktif Araç Bagajı', items: inventory.trunks[company.activeVehicleId] ?? {}, cap: trunkCapacity(company, company.activeVehicleId), available: access.nearVehicle && access.stopped },
    { id: 'garage' as const, name: 'Garaj Deposu', items: inventory.garage, cap: GARAGE_CAPACITY, available: access.nearGarage },
  ];
  return <div className="space-y-3" data-testid="inventory-panel">
    <p className="text-xs text-slate-300">Marketlerden çantana ürün al, eşyanı durduğunda bagaja veya başlangıç garajında depoya aktar.</p>
    {activeDelivery?.phase === 'dropoff' && <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-100">
      Görev paketi: {activeDelivery.job.description} · {activeDelivery.job.stops.length - activeDelivery.currentStopIndex} durak kaldı. Bu kargo teslimat sistemine bağlıdır.
    </div>}
    {places.map((place) => <section key={place.id} className="rounded-2xl bg-[#171A21] border border-white/10 p-3 space-y-2" data-testid={`inventory-${place.id}`}>
      <div className="flex justify-between gap-2 text-xs font-bold text-white"><span>{place.name}</span><span>{usedCapacity(place.items)} / {place.cap}</span></div>
      {!place.available && <p className="text-[11px] text-amber-300">{place.id === 'garage' ? 'Depo için başlangıç garajına yaklaş.' : 'Dur ve aracına yaklaş.'}</p>}
      {(Object.entries(place.items) as Array<[InventoryItemId, number]>).filter(([, n]) => n > 0).map(([id, count]) => <div key={id} className="rounded-xl bg-slate-800/70 p-2 text-xs">
        <div className="flex justify-between text-slate-100 font-semibold"><span>{ITEM_INFO[id].name}</span><span>×{count}</span></div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {place.id === 'backpack' && products.has(id) && <button type="button" data-testid={`inventory-consume-${id}`} onClick={() => onConsume(id as HeldItemId)} className="rounded-lg bg-emerald-700 px-2 py-1 text-white">Tüket</button>}
          {id !== 'phone' && places.filter((p) => p.id !== place.id).map((target) => <button key={target.id} type="button"
            data-testid={`inventory-move-${place.id}-${target.id}-${id}`} disabled={!place.available || !target.available}
            onClick={() => onMove(place.id, target.id, id)} className="rounded-lg bg-sky-800 px-2 py-1 text-white disabled:opacity-40 disabled:cursor-not-allowed">
            {target.id === 'trunk' ? 'Bagaja' : target.id === 'garage' ? 'Garaja' : 'Çantaya'}
          </button>)}
        </div>
      </div>)}
      {usedCapacity(place.items) === 0 && <p className="text-[11px] text-slate-400">Boş</p>}
    </section>)}
  </div>;
};
