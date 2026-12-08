import React from 'react';
import type { UndergroundState } from '../../game/jobs/underground';
import { UNDERGROUND_STOPS, undergroundRank, isNight } from '../../game/jobs/underground';
export type UndergroundAction = 'start' | 'finish' | 'cancel' | 'route';
export function UndergroundPanel({state, clock, onAction}: {state: UndergroundState; clock: number; onAction: (action: UndergroundAction) => void}) {
 const active=state.active, target=UNDERGROUND_STOPS.find(s => s.id===active?.destinationId);
 const time=active ? `${Math.floor(active.remainingSeconds/60)}:${String(active.remainingSeconds%60).padStart(2,'0')}` : '';
 return <div data-testid="underground-panel" className="rounded-xl border border-amber-800 bg-slate-800 p-3 space-y-2 text-xs">
  <strong className="text-sm text-amber-200">Kurgu ağ · {undergroundRank(state.reputation)}</strong>
  <p>İtibar {state.reputation} · Başarılı {state.completed} · Başarısız {state.failed}</p>
  <p className="text-slate-400">{isNight(clock) ? 'Gece işleri %30 daha yüksek ödeme sağlar.' : 'Gece işleri 20:00–05:00 arasında %30 fazla öder.'} Her iş 500 ₺ teminat gerektirir. Arama veya süre aşımında teminat kaybedilir.</p>
  {active ? <><p data-testid="underground-job">Hedef: {target?.name} · Kalan {time} · Ödül {active.reward} ₺</p><button type="button" onClick={()=>onAction('route')} className="w-full rounded-lg bg-blue-800 p-2 font-bold">İş hedefine rota</button><button type="button" onClick={()=>onAction('finish')} className="w-full rounded-lg bg-emerald-800 p-2 font-bold">Paketi teslim et</button><button type="button" onClick={()=>onAction('cancel')} className="w-full rounded-lg bg-rose-900 p-2 font-bold">İşi iptal et · teminat kaybolur</button></> : <button type="button" onClick={()=>onAction('start')} className="w-full rounded-lg bg-amber-700 p-2 font-bold">Riskli iş al · 500 ₺ teminat</button>}
 </div>;
}
