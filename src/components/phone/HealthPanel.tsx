import React from 'react';
import type { InjuryState } from '../../game/interactions/accidents';
export function HealthPanel({ injury, onCare, onNavigate }: { injury: InjuryState; onCare: () => void; onNavigate: () => void }) {
 return <section data-testid="health-panel" className="space-y-3 text-slate-100">
  <div className="rounded-xl bg-slate-800 p-4"><div className="text-xs text-slate-400">Sağlık</div><strong data-testid="player-health" className="text-2xl">%{Math.round(injury.health)}</strong><div className="mt-2 h-2 rounded-full bg-slate-700"><div className="h-full rounded-full bg-rose-500" style={{width: `${injury.health}%`}} /></div></div>
  <div className="rounded-xl bg-slate-800 p-4 text-xs space-y-2"><p>Yaya kazası: {injury.pedestrianIncidents}</p><p>Oyuncunun yaralandığı kaza: {injury.trafficInjuries}</p><p>Tedavi sayısı: {injury.medicalVisits}</p></div>
  <button onClick={onCare} type="button" className="w-full rounded-xl bg-rose-600 p-3 text-sm font-bold">Acil sağlık desteği · 400 ₺</button>
  <button onClick={onNavigate} type="button" className="w-full rounded-xl bg-blue-700 p-3 text-sm font-bold">Hastaneye Yol Tarifi</button>
  <p className="text-xs text-slate-400">Tedavi hastane girişinde uygulanır. Ambulansla taşıma henüz yoktur.</p>
 </section>;
}
