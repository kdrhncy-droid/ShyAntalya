import React from 'react';
import { OUTER_DISTRICTS, type OuterDistrict } from '../game/districts/outerDistrictsData';
import { mapProjection, REGIONAL_MAP_BOUNDS } from '../game/map/projection';
import type { Vec2 } from '../game/types';

interface RegionalMapProps {
  player: Vec2;
  target: Vec2 | null;
  routePoints: Vec2[];
  onSelect?: (district: OuterDistrict) => void;
}

/** Physical positions in the current game world, not a geographic map of the province. */
export const RegionalMap: React.FC<RegionalMapProps> = ({ player, target, routePoints, onSelect }) => {
  const projection = mapProjection(REGIONAL_MAP_BOUNDS, 720, 390, 16);
  const x = projection.x, z = projection.z;
  const route = routePoints.map(p => `${x(p.x).toFixed(1)},${z(p.z).toFixed(1)}`).join(' ');
  const highways = [
    [{x:-2460,z:220},{x:-600,z:220}],
    [{x:600,z:-110},{x:2460,z:-110}],
    [{x:0,z:-2300},{x:0,z:-550}],
  ];
  return <section className="shrink-0 rounded-2xl border border-white/10 bg-slate-900 p-3" aria-label="Antalya ilçe yolları">
    <div className="text-xs font-bold text-slate-100">Oyun dünyası · Bölgesel yollar</div>
    <svg viewBox="0 0 720 390" className="w-full h-auto" role="img" aria-label="Bölgesel oyun haritası" data-testid="regional-map">
      <rect width="720" height="390" rx="10" fill="#111e2e" />
      <rect x={x(-600)} y={z(-550)} width={1200*projection.scale} height={1100*projection.scale} fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      {highways.map((points,i) => <line key={i} x1={x(points[0].x)} y1={z(points[0].z)} x2={x(points[1].x)} y2={z(points[1].z)} stroke="#94a3b8" strokeWidth="4" />)}
      <text x={x(0)} y={z(400)} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="bold">ANTALYA MERKEZ</text>
      {routePoints.length > 1 && <polyline data-testid="regional-route" points={route} fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinejoin="round" />}
      {OUTER_DISTRICTS.map((d, index) => <g key={d.id} role="button" tabIndex={0} aria-label={`${d.name} rotası`} onClick={() => onSelect?.(d)} onKeyDown={e => { if(e.key === 'Enter' || e.key === ' ') {e.preventDefault();onSelect?.(d);} }} className="cursor-pointer">
        <rect x={x(d.x) - 11} y={z(d.z) - 20} width="22" height="40" fill="transparent" />
        <circle cx={x(d.x)} cy={z(d.z)} r="5.5" fill={d.color} stroke="#fff" strokeWidth="1.2" />
        <text x={x(d.x) + (d.corridor === 'north' ? 10 : 0)} y={z(d.z) + (d.corridor === 'north' ? 3 : index % 2 ? 17 : -11)} textAnchor={d.corridor === 'north' ? 'start' : 'middle'} fontSize="9" fill="#f8fafc">{d.name}</text>
      </g>)}
      {target && <circle data-testid="regional-target" cx={x(target.x)} cy={z(target.z)} r="8" fill="none" stroke="#fb923c" strokeWidth="3" />}
      <circle data-testid="regional-player" cx={x(player.x)} cy={z(player.z)} r="5.5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
    </svg>
    <p className="text-[10px] text-slate-400">Konumlar mevcut oyun dünyasına göre çizilir; coğrafi Antalya ölçeği değildir. Mavi: oyuncu/rota · turuncu: hedef.</p>
  </section>;
};
