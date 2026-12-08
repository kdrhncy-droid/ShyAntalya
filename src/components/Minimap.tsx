import { mapProjection, CITY_MAP_BOUNDS, REGIONAL_MAP_BOUNDS, inMapBounds, edgePin } from '../game/map/projection';
import { HOSPITAL } from '../game/buildings/hospital';
import { POLICE_STATION } from '../game/interactions/security';
import { RegionalMap } from './RegionalMap';
import { OUTER_DISTRICTS, type OuterDistrict } from '../game/districts/outerDistrictsData';
import React from 'react';
import { Maximize2, Navigation, X } from 'lucide-react';
import {
  ANTALYA_APARTMENTS,
  ANTALYA_MALLS,
  ANTALYA_SHOPS,
  CAREER_JOBS,
  DISTRICTS,
  EDS_RADAR_ZONES,
  FUEL_STATIONS,
  HIGHWAY_EXITS,
  REAL_ESTATE_OFFICE,
  ROAD_X,
  ROAD_Z,
} from '../game/antalyaData';
import {
  ANTALYA_AUTO_GALLERIES,
  ANTALYA_RESIDENTIAL_SITES,
  ANTALYA_SANAYI_COMPLEXES,
  DOGU_GARAJI_COMPLEX,
} from '../game/buildings/buildingsData';
import {
  ApartmentListing,
  AutoShowroomLocation,
  CareerDefinition,
  MallDefinition,
  OuterDistrictHub,
  PoiLocation,
  SanayiWorkshopLocation,
  ScenicLandmark,
  ShopDefinition,
  Vec2,
} from '../game/types';
import { SCENIC_LANDMARKS } from '../game/phase2Data';
import { OUTER_DISTRICT_HUBS } from '../game/phase3Data';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  heading: number;
  routePoints: Vec2[];
  targetPoint: Vec2 | null;
  distanceLabel?: string;
  fullView: boolean;
  rentedApartmentId?: string | null;
  onToggleFullView: () => void;
  onExpandMap: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  playerX,
  playerZ,
  heading,
  routePoints,
  targetPoint,
  distanceLabel,
  fullView,
  rentedApartmentId = null,
  onToggleFullView,
  onExpandMap,
}) => {
  const regionalView = fullView && (!inMapBounds({ x: playerX, z: playerZ }, CITY_MAP_BOUNDS) || Boolean(targetPoint && !inMapBounds(targetPoint, CITY_MAP_BOUNDS)));
  const projection = mapProjection(regionalView ? REGIONAL_MAP_BOUNDS : CITY_MAP_BOUNDS, 140, 140, 6);
  const mapX = (wx: number) => fullView ? projection.x(wx) : 70 + ((wx - playerX) / 160) * 70;
  const mapZ = (wz: number) => fullView ? projection.z(wz) : 70 + ((wz - playerZ) / 160) * 70;

  const deg = (-heading * 180) / Math.PI;
  const playerSvgX = fullView ? mapX(playerX) : 70;
  const playerSvgZ = fullView ? mapZ(playerZ) : 70;

  const routeStr = routePoints
    .map((pt) => `${mapX(pt.x).toFixed(1)},${mapZ(pt.z).toFixed(1)}`)
    .join(' ');

  const targetPin = targetPoint ? edgePin(mapX(targetPoint.x), mapZ(targetPoint.z), 70, 70, 62) : null;


  return (
    <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          onExpandMap();
        }}
        title="Büyük Antalya Haritasını Aç [M]"
        aria-label="Büyük Antalya Haritasını Aç"
        className="w-full h-full rounded-2xl overflow-hidden border-[2.5px] border-[#181C24] shadow-2xl bg-[#E8E2D5] block cursor-pointer hover:border-[#FACC15] transition-colors"
      >
        <svg viewBox="0 0 140 140" className="w-full h-full" aria-label="Antalya Mini Harita">
          {/* Landmass */}
          <rect x="0" y="0" width="140" height="140" fill="#E6DFD1" />

          {/* Subtle District Color Zones in Full View */}
          {fullView &&
            DISTRICTS.map((dist) => (
              <rect
                key={dist.id}
                x={mapX(dist.bounds.minX)}
                y={mapZ(dist.bounds.minZ)}
                width={Math.max(4, mapX(dist.bounds.maxX) - mapX(dist.bounds.minX))}
                height={Math.max(4, mapZ(dist.bounds.maxZ) - mapZ(dist.bounds.minZ))}
                fill={dist.accentColor}
                fillOpacity={0.14}
              />
            ))}

          {/* Hurma, Konyaaltı & Lara-Kundu Beach + Mediterranean Sea */}
          <rect x="0" y={mapZ(562)} width="140" height="10" fill="#E9D5A1" />
          <rect x="0" y={mapZ(574)} width="140" height="240" fill="#0891B2" />

          {/* Regional highways follow the actual game-world axes. */}
          {[[[-2460,220],[-600,220]],[[600,-110],[2460,-110]],[[0,-2300],[0,-550]]].map((ends,i) => <line key={i} x1={mapX(ends[0][0])} y1={mapZ(ends[0][1])} x2={mapX(ends[1][0])} y2={mapZ(ends[1][1])} stroke="#f8fafc" strokeWidth={regionalView ? 1.6 : 4} />)}
          {regionalView && OUTER_DISTRICTS.map(d => <circle key={d.id} cx={mapX(d.x)} cy={mapZ(d.z)} r="1.5" fill={d.color} />)}

          {/* Entire 11x11 Road Grid */}
          {ROAD_Z.map((rz) => (
            <line
              key={`hz_${rz}`}
              x1={mapX(ROAD_X[0] - 8)}
              y1={mapZ(rz)}
              x2={mapX(ROAD_X[ROAD_X.length - 1] + 8)}
              y2={mapZ(rz)}
              stroke="#FFFFFF"
              strokeWidth={fullView ? '2.1' : '5.2'}
              strokeLinecap="round"
            />
          ))}
          {ROAD_X.map((rx) => (
            <line
              key={`vt_${rx}`}
              x1={mapX(rx)}
              y1={mapZ(ROAD_Z[0] - 8)}
              x2={mapX(rx)}
              y2={mapZ(ROAD_Z[ROAD_Z.length - 1] + 8)}
              stroke="#FFFFFF"
              strokeWidth={fullView ? '2.1' : '5.2'}
              strokeLinecap="round"
            />
          ))}

          {!regionalView && <g>
          {/* 4 Physical Career Branches */}
          {CAREER_JOBS.map((cb) => (
            <rect
              key={cb.id}
              x={mapX(cb.x) - 2.6}
              y={mapZ(cb.z) - 2.6}
              width="5.2"
              height="5.2"
              rx="1.2"
              fill={cb.badgeColor}
              stroke="#0F172A"
              strokeWidth="1"
            />
          ))}

          {/* Off-Road 07 Akaryakıt Fuel Station Markers */}
          {FUEL_STATIONS.map((fs) => (
            <circle
              key={fs.id}
              cx={mapX(fs.x)}
              cy={mapZ(fs.z)}
              r={fullView ? '2.5' : '3.4'}
              fill="#EAB308"
              stroke="#111827"
              strokeWidth="1"
            />
          ))}

          {/* 9 Enterable Branded Antalya Markets & 7/24 Tekel Bayis */}
          {ANTALYA_SHOPS.map((sh) => (
            <rect
              key={sh.id}
              x={mapX(sh.x) - 2.2}
              y={mapZ(sh.z) - 2.2}
              width="4.4"
              height="4.4"
              rx="1"
              fill={sh.category === 'tekel' ? '#9333EA' : '#10B981'}
              stroke={sh.category === 'tekel' ? '#FACC15' : '#0F172A'}
              strokeWidth="0.9"
            />
          ))}

          {/* 3 Major Antalya Malls */}
          {ANTALYA_MALLS.map((mall) => (
            <rect
              key={mall.id}
              x={mapX(mall.x) - 3}
              y={mapZ(mall.z) - 3}
              width="6"
              height="6"
              rx="1.5"
              fill="#F97316"
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          ))}

          {/* 3 Intercity Highway Exits */}
          {HIGHWAY_EXITS.map((ex) => (
            <rect
              key={ex.id}
              x={mapX(ex.x) - 2.8}
              y={mapZ(ex.z) - 2.4}
              width="5.6"
              height="4.8"
              rx="1"
              fill="#15803D"
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
          ))}

          {/* 07 Akdeniz Emlak Office */}
          <rect
            x={mapX(REAL_ESTATE_OFFICE.x) - 2.6}
            y={mapZ(REAL_ESTATE_OFFICE.z) - 2.6}
            width="5.2"
            height="5.2"
            rx="1.2"
            fill="#FACC15"
            stroke="#064E3B"
            strokeWidth="1.1"
          />

          {/* 3 Auto Galleries (Küçük Esnaf / Orta Galeri / VIP Büyük Plaza) */}
          {ANTALYA_AUTO_GALLERIES.map((gal) => (
            <rect
              key={gal.id}
              x={mapX(gal.x) - 2.6}
              y={mapZ(gal.z) - 2.6}
              width="5.2"
              height="5.2"
              rx="1.2"
              fill={gal.tier === 'large_luxury' ? '#0284C7' : gal.tier === 'small_esnaf' ? '#22C55E' : '#38BDF8'}
              stroke="#0F172A"
              strokeWidth="1.05"
            />
          ))}

          {/* 3 Multi-Shop Sanayi Sitesi Complexes */}
          {ANTALYA_SANAYI_COMPLEXES.map((cx) => (
            <rect
              key={cx.id}
              x={mapX(cx.x) - 2.8}
              y={mapZ(cx.z) - 2.8}
              width="5.6"
              height="5.6"
              rx="1.2"
              fill="#FB923C"
              stroke="#0F172A"
              strokeWidth="1.05"
            />
          ))}

          {/* Doğu Garajı Kültür & Ticaret Merkezi */}
          <rect
            x={mapX(DOGU_GARAJI_COMPLEX.x) - 2.5}
            y={mapZ(DOGU_GARAJI_COMPLEX.z) - 2.5}
            width="5"
            height="5"
            rx="1.1"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="0.9"
          />

          {/* 3 Antalya Scenic & Historic Landmarks (Yat Limanı, Varyant, Düden Şelalesi) */}
          {SCENIC_LANDMARKS.map((lm) => (
            <circle
              key={lm.id}
              cx={mapX(lm.x)}
              cy={mapZ(lm.z)}
              r={fullView ? '2.6' : '3.5'}
              fill="#06B6D4"
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          ))}

          {/* Rentable Apartment Buildings */}
          {ANTALYA_APARTMENTS.map((apt) => {
            const isMine = rentedApartmentId === apt.id;
            return (
              <circle
                key={apt.id}
                cx={mapX(apt.x)}
                cy={mapZ(apt.z)}
                r={isMine ? (fullView ? '3.4' : '4.4') : fullView ? '2.2' : '3'}
                fill={isMine ? '#38BDF8' : '#E2E8F0'}
                stroke={isMine ? '#FACC15' : '#0F172A'}
                strokeWidth={isMine ? '1.3' : '0.9'}
              />
            );
          })}

          {[HOSPITAL, POLICE_STATION].map(place => <circle key={place.name} cx={mapX(place.entranceX)} cy={mapZ(place.entranceZ)} r={regionalView ? 1 : 3} fill={place === HOSPITAL ? '#ef4444' : '#1d4ed8'} stroke="white" strokeWidth="1" />)}

          </g>}

          {/* Active navigation route */}
          {routePoints.length >= 2 && (
            <polyline
              points={routeStr}
              fill="none"
              stroke="#2563EB"
              strokeWidth={fullView ? '2.4' : '3.5'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Destination Pin */}
          {targetPin && (
            <g transform={`translate(${targetPin.x}, ${targetPin.z})`}>
              <circle r={fullView ? '4.5' : '6'} fill="#F97316" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle r="1.8" fill="#FFFFFF" />
            </g>
          )}

          {/* Live Player Directional Arrow */}
          <g transform={`translate(${playerSvgX}, ${playerSvgZ}) rotate(${deg})`}>
            <circle r={fullView ? '5.2' : '7'} fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.6" />
            <polygon points="0,-3.8 3,3 0,1.4 -3,3" fill="#FFFFFF" />
          </g>
        </svg>
      </button>

      {/* Top-Left Tiny Tam / Yakın Toggle */}
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onToggleFullView();
        }}
        className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#11141B]/90 border border-white/15 text-[9px] font-extrabold text-white hover:text-[#FACC15] cursor-pointer"
        title="Tüm Harita / Yakın Takip Değiştir"
      >
        {regionalView ? 'BÖLGE' : fullView ? 'TAM' : 'YAKIN'}
      </button>

      {/* Top-Right Expand Icon */}
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          onExpandMap();
        }}
        aria-label="Haritayı Büyüt"
        className="absolute top-1 right-1 w-5 h-5 rounded-md bg-[#11141B]/90 border border-white/15 flex items-center justify-center text-slate-200 hover:text-[#FACC15] cursor-pointer"
      >
        <Maximize2 className="w-2.5 h-2.5" />
      </button>

      {/* Distance / District Readout */}
      {distanceLabel && (
        <div className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#12151C] border border-white/15 text-[10px] font-bold text-amber-300 tabular-nums whitespace-nowrap shadow-md">
          {distanceLabel}
        </div>
      )}
    </div>
  );
};

interface FullAntalyaMapModalProps {
  playerX: number;
  playerZ: number;
  heading: number;
  routePoints: Vec2[];
  targetPoint: Vec2 | null;
  rentedApartmentId?: string | null;
  onSelectBranchWaypoint: (branch: CareerDefinition) => void;
  onSelectShopWaypoint?: (shop: ShopDefinition) => void;
  onSelectFuelWaypoint?: (fuel: PoiLocation) => void;
  onSelectMallWaypoint?: (mall: MallDefinition) => void;
  onSelectRealEstateWaypoint?: () => void;
  onSelectShowroomWaypoint?: (gallery?: AutoShowroomLocation) => void;
  onSelectSanayiWaypoint?: (complex?: SanayiWorkshopLocation) => void;
  onSelectDoguGarajiWaypoint?: () => void;
  onSelectApartmentWaypoint?: (apt: ApartmentListing) => void;
  onSelectLandmarkWaypoint?: (lm: ScenicLandmark) => void;
  onSelectOuterHubWaypoint?: (hub: OuterDistrictHub) => void;
  onSelectOuterDistrict?: (district: OuterDistrict) => void;
  onSelectHospital?: () => void;
  onSelectPoliceStation?: () => void;
  onClose: () => void;
}

export const FullAntalyaMapModal: React.FC<FullAntalyaMapModalProps> = ({
  playerX,
  playerZ,
  heading,
  routePoints,
  targetPoint,
  rentedApartmentId = null,
  onSelectBranchWaypoint,
  onSelectShopWaypoint,
  onSelectFuelWaypoint,
  onSelectMallWaypoint,
  onSelectRealEstateWaypoint,
  onSelectShowroomWaypoint,
  onSelectSanayiWaypoint,
  onSelectDoguGarajiWaypoint,
  onSelectApartmentWaypoint,
  onSelectLandmarkWaypoint,
  onSelectOuterHubWaypoint,
  onSelectOuterDistrict,
  onSelectHospital,
  onSelectPoliceStation,
  onClose,
}) => {
  // Use one scale for both axes. Out-of-city points are clipped, never pinned to a false city location.
  const cityProjection = mapProjection(CITY_MAP_BOUNDS, 720, 520, 20);
  const sx = cityProjection.x, sz = cityProjection.z;
  const deg = (-heading * 180) / Math.PI;

  const routeStr = routePoints
    .map((pt) => `${sx(pt.x).toFixed(1)},${sz(pt.z).toFixed(1)}`)
    .join(' ');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Antalya Tam Şehir Haritası"
    >
      <div className="w-full max-w-4xl rounded-3xl bg-[#12151C] border border-white/12 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">
              Antalya Oyun Haritası
            </h2>
            <p className="text-xs text-slate-400">
              Şematik şehir merkezi · {ANTALYA_MALLS.length} Büyük AVM · {ANTALYA_SHOPS.length} Market &amp; 7/24 Tekel · {ANTALYA_APARTMENTS.length} Apartman · {HIGHWAY_EXITS.length} Çevre Çıkışı
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Haritayı Kapat"
            className="w-9 h-9 rounded-full bg-[#1E232E] hover:bg-[#2A303E] flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto">
          <div className="relative shrink-0 rounded-2xl overflow-hidden border border-white/12 bg-[#E5DEC9]">
            <svg viewBox="0 0 720 520" data-testid="city-map" aria-label="Şehir merkezi haritası" className="w-full h-auto max-h-[60vh] block">
              <rect x="0" y="0" width="720" height="520" fill="#E6DFD1" />

              {/* 5 Antalya Districts */}
              {DISTRICTS.map((dist) => {
                const x1 = sx(dist.bounds.minX);
                const y1 = sz(dist.bounds.minZ);
                const w = sx(dist.bounds.maxX) - x1;
                const h = sz(dist.bounds.maxZ) - y1;
                return (
                  <g key={dist.id}>
                    <rect
                      x={x1}
                      y={y1}
                      width={w}
                      height={h}
                      fill={dist.accentColor}
                      fillOpacity={0.14}
                      stroke={dist.accentColor}
                      strokeOpacity={0.35}
                      strokeWidth="1.5"
                    />
                    <text
                      x={sx(dist.center.x)}
                      y={sz(dist.center.z) - 8}
                      textAnchor="middle"
                      fill="#1E293B"
                      fontSize="14"
                      fontWeight="800"
                      opacity="0.72"
                    >
                      {dist.name.toUpperCase()}
                    </text>
                  </g>
                );
              })}

              {/* Hurma, Konyaaltı & Lara-Kundu Beach + Mediterranean Sea */}
              <rect x="0" y={sz(564)} width="720" height="18" fill="#E9D5A1" />
              <rect x="0" y={sz(582)} width="720" height="160" fill="#0891B2" />
              <text
                x="360"
                y={sz(632)}
                textAnchor="middle"
                fill="#E0F2FE"
                fontSize="14"
                fontWeight="800"
                letterSpacing="4"
              >
                AKDENİZ · HURMA · KONYAALTI & LARA-KUNDU SAHİLİ
              </text>

              {/* 11x11 Road Grid */}
              {ROAD_Z.map((rz) => (
                <line
                  key={`f_hz_${rz}`}
                  x1={sx(ROAD_X[0] - 10)}
                  y1={sz(rz)}
                  x2={sx(ROAD_X[ROAD_X.length - 1] + 10)}
                  y2={sz(rz)}
                  stroke="#FFFFFF"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
              ))}
              {ROAD_X.map((rx) => (
                <line
                  key={`f_vt_${rx}`}
                  x1={sx(rx)}
                  y1={sz(ROAD_Z[0] - 10)}
                  x2={sx(rx)}
                  y2={sz(ROAD_Z[ROAD_Z.length - 1] + 10)}
                  stroke="#FFFFFF"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
              ))}

              {[[[-2460,220],[-600,220]],[[600,-110],[2460,-110]],[[0,-2300],[0,-550]]].map((ends,i) => <line key={i} x1={sx(ends[0][0])} y1={sz(ends[0][1])} x2={sx(ends[1][0])} y2={sz(ends[1][1])} stroke="#f8fafc" strokeWidth="5.2" />)}

              {/* Active Navigation Route */}
              {routePoints.length >= 2 && (
                <polyline
                  points={routeStr}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* EDS Speed Radars */}
              {EDS_RADAR_ZONES.map((eds) => (
                <g key={eds.id} transform={`translate(${sx(eds.x)}, ${sz(eds.z)})`}>
                  <circle r="6" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text y="3" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="800">
                    EDS
                  </text>
                </g>
              ))}

              {/* 07 Akaryakıt Fuel Stations */}
              {FUEL_STATIONS.map((fs) => (
                <g key={fs.id} transform={`translate(${sx(fs.x)}, ${sz(fs.z)})`} role="button" tabIndex={0} aria-label={`${fs.name} rotası`} className="cursor-pointer" onClick={() => onSelectFuelWaypoint?.(fs)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelectFuelWaypoint?.(fs);}}}>
                  <circle r="7.5" fill="#EAB308" stroke="#111827" strokeWidth="2" />
                  <text y="3" textAnchor="middle" fill="#111827" fontSize="8" fontWeight="900">
                    07
                  </text>
                </g>
              ))}

              {/* 4 Physical Career Branches (Clickable to set GPS route!) */}
              {CAREER_JOBS.map((cb) => (
                <g
                  key={cb.id}
                  transform={`translate(${sx(cb.x)}, ${sz(cb.z)})`}
                  className="cursor-pointer"
                  onClick={() => onSelectBranchWaypoint(cb)}
                >
                  <rect
                    x="-11"
                    y="-11"
                    width="22"
                    height="22"
                    rx="6"
                    fill={cb.badgeColor}
                    stroke="#0F172A"
                    strokeWidth="2.2"
                  />
                  <text y="3.5" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="900">
                    {cb.shortCode}
                  </text>
                </g>
              ))}

              {/* 9 Enterable Antalya Shops & 7/24 Tekel Bayis (Clickable to set GPS route!) */}
              {ANTALYA_SHOPS.map((sh) => {
                const isTekel = sh.category === 'tekel';
                return (
                  <g
                    key={sh.id}
                    transform={`translate(${sx(sh.x)}, ${sz(sh.z)})`}
                    className="cursor-pointer"
                    onClick={() => onSelectShopWaypoint?.(sh)}
                  >
                    <rect
                      x="-9"
                      y="-9"
                      width="18"
                      height="18"
                      rx="4"
                      fill={isTekel ? '#7C3AED' : '#10B981'}
                      stroke={isTekel ? '#FACC15' : '#0F172A'}
                      strokeWidth="1.8"
                    />
                    <text
                      y="3"
                      textAnchor="middle"
                      fill={isTekel ? '#FDE047' : '#FFFFFF'}
                      fontSize="7"
                      fontWeight="900"
                    >
                      {isTekel ? '7/24' : sh.shortTitle.slice(0, 3)}
                    </text>
                  </g>
                );
              })}

              {/* 3 Major Antalya Malls (Clickable to set GPS route!) */}
              {ANTALYA_MALLS.map((mall) => (
                <g
                  key={mall.id}
                  transform={`translate(${sx(mall.x)}, ${sz(mall.z)})`}
                  className="cursor-pointer"
                  onClick={() => onSelectMallWaypoint?.(mall)}
                >
                  <rect
                    x="-13"
                    y="-10"
                    width="26"
                    height="20"
                    rx="5"
                    fill="#EA580C"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text y="3" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="900">
                    AVM
                  </text>
                </g>
              ))}

              {/* 3 Intercity Highway Exits (D650 & D400) */}
              {HIGHWAY_EXITS.map((ex) => (
                <g key={ex.id} transform={`translate(${sx(ex.x)}, ${sz(ex.z)})`}>
                  <rect
                    x="-16"
                    y="-8"
                    width="32"
                    height="16"
                    rx="3"
                    fill="#15803D"
                    stroke="#FFFFFF"
                    strokeWidth="1.6"
                  />
                  <text y="3" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="900">
                    {ex.routeCode}
                  </text>
                </g>
              ))}

              {/* 07 Akdeniz Emlak Office (Clickable to set GPS route!) */}
              <g
                transform={`translate(${sx(REAL_ESTATE_OFFICE.x)}, ${sz(REAL_ESTATE_OFFICE.z)})`}
                className="cursor-pointer"
                onClick={() => onSelectRealEstateWaypoint?.()}
              >
                <rect
                  x="-10"
                  y="-10"
                  width="20"
                  height="20"
                  rx="5"
                  fill="#065F46"
                  stroke="#FACC15"
                  strokeWidth="2"
                />
                <text y="3.2" textAnchor="middle" fill="#FACC15" fontSize="7.5" fontWeight="900">
                  EML
                </text>
              </g>

              {/* 8 Walled Residential Sites */}
              {ANTALYA_RESIDENTIAL_SITES.map((site) => (
                <rect
                  key={site.id}
                  x={sx(site.x - site.width / 2)}
                  y={sz(site.z - site.depth / 2)}
                  width={Math.max(8, sx(site.x + site.width / 2) - sx(site.x - site.width / 2))}
                  height={Math.max(8, sz(site.z + site.depth / 2) - sz(site.z - site.depth / 2))}
                  rx="3"
                  fill={site.hasPool ? '#0EA5E9' : '#64748B'}
                  fillOpacity={0.22}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              ))}

              {/* 3 Multi-Tier Auto Galleries (Clickable to set GPS route!) */}
              {ANTALYA_AUTO_GALLERIES.map((gal) => (
                <g
                  key={gal.id}
                  transform={`translate(${sx(gal.x)}, ${sz(gal.z)})`}
                  className="cursor-pointer"
                  onClick={() => onSelectShowroomWaypoint?.(gal)}
                >
                  <rect
                    x="-12"
                    y="-10"
                    width="24"
                    height="20"
                    rx="5"
                    fill={gal.tier === 'large_luxury' ? '#0369A1' : gal.tier === 'small_esnaf' ? '#15803D' : '#0284C7'}
                    stroke="#FACC15"
                    strokeWidth="2"
                  />
                  <text y="3.2" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="900">
                    {gal.tier === 'large_luxury' ? 'VIP' : gal.tier === 'small_esnaf' ? 'ESN' : 'GAL'}
                  </text>
                </g>
              ))}

              {/* 3 Multi-Shop Sanayi Sitesi Complexes (Clickable to set GPS route!) */}
              {ANTALYA_SANAYI_COMPLEXES.map((cx) => (
                <g
                  key={cx.id}
                  transform={`translate(${sx(cx.x)}, ${sz(cx.z)})`}
                  className="cursor-pointer"
                  onClick={() => onSelectSanayiWaypoint?.(cx)}
                >
                  <rect
                    x="-12"
                    y="-10"
                    width="24"
                    height="20"
                    rx="5"
                    fill="#C2410C"
                    stroke="#FACC15"
                    strokeWidth="2"
                  />
                  <text y="3.2" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="900">
                    SAN
                  </text>
                </g>
              ))}

              {/* Doğu Garajı Kültür & Ticaret Merkezi + Nekropol Müzesi */}
              <g
                transform={`translate(${sx(DOGU_GARAJI_COMPLEX.x)}, ${sz(DOGU_GARAJI_COMPLEX.z)})`}
                className="cursor-pointer"
                onClick={() => onSelectDoguGarajiWaypoint?.()}
              >
                <rect
                  x="-13"
                  y="-9"
                  width="26"
                  height="18"
                  rx="4"
                  fill="#B91C1C"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                />
                <text y="3" textAnchor="middle" fill="#FFFFFF" fontSize="6.8" fontWeight="900">
                  DOĞU
                </text>
              </g>

              {/* 3 Antalya Scenic & Historic Landmarks (Yat Limanı, Varyant, Düden Şelalesi) */}
              {SCENIC_LANDMARKS.map((lm) => (
                <g
                  key={lm.id}
                  transform={`translate(${sx(lm.x)}, ${sz(lm.z)})`}
                  className="cursor-pointer"
                  onClick={() => onSelectLandmarkWaypoint?.(lm)}
                >
                  <rect
                    x="-14"
                    y="-9"
                    width="28"
                    height="18"
                    rx="5"
                    fill="#0891B2"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text y="3" textAnchor="middle" fill="#FFFFFF" fontSize="6.8" fontWeight="900">
                    {lm.shortTitle.slice(0, 4).toUpperCase()}
                  </text>
                </g>
              ))}

              {/* 6 Rentable Antalya Apartments (Clickable to set GPS route!) */}
              {ANTALYA_APARTMENTS.map((apt) => {
                const isMine = rentedApartmentId === apt.id;
                return (
                  <g
                    key={apt.id}
                    transform={`translate(${sx(apt.x)}, ${sz(apt.z)})`}
                    className="cursor-pointer"
                    onClick={() => onSelectApartmentWaypoint?.(apt)}
                  >
                    <circle
                      r={isMine ? '10' : '8'}
                      fill={isMine ? '#38BDF8' : '#F8FAFC'}
                      stroke={isMine ? '#FACC15' : '#0F172A'}
                      strokeWidth={isMine ? '2.5' : '1.8'}
                    />
                    <text
                      y="3"
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="7"
                      fontWeight="900"
                    >
                      EV
                    </text>
                  </g>
                );
              })}

              {[{place:HOSPITAL,action:onSelectHospital,label:'Hastane',color:'#dc2626'}, {place:POLICE_STATION,action:onSelectPoliceStation,label:'Karakol',color:'#1d4ed8'}].map(({place,action,label,color}) => <g key={label} role="button" tabIndex={0} aria-label={`${label} rotası`} onClick={action} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action?.();}}} transform={`translate(${sx(place.entranceX)}, ${sz(place.entranceZ)})`} className="cursor-pointer"><circle r="11" fill={color} stroke="white" strokeWidth="2"/><text textAnchor="middle" y="3" fill="white" fontSize="8" fontWeight="bold">{label === 'Hastane' ? '+' : 'P'}</text></g>)}
              {/* Target Pin */}
              {targetPoint && inMapBounds(targetPoint, CITY_MAP_BOUNDS) && (
                <g transform={`translate(${sx(targetPoint.x)}, ${sz(targetPoint.z)})`}>
                  <circle r="10" fill="#F97316" stroke="#FFFFFF" strokeWidth="2.5" />
                  <circle r="3.5" fill="#FFFFFF" />
                </g>
              )}

              {/* Live Player Marker */}
              {inMapBounds({x:playerX,z:playerZ}, CITY_MAP_BOUNDS) && <g transform={`translate(${sx(playerX)}, ${sz(playerZ)}) rotate(${deg})`}>
                <circle r="10" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
                <polygon points="0,-7 5.5,5 0,2.5 -5.5,5" fill="#FFFFFF" />
              </g>}
            </svg>
          </div>

          <RegionalMap player={{ x: playerX, z: playerZ }} target={targetPoint} routePoints={routePoints} onSelect={onSelectOuterDistrict} />

          {/* Interactive Branch GPS Buttons + Legend */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#2563EB] border border-white" />
                Sen
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#EAB308] border border-slate-900" />
                07 Akaryakıt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#EF4444] border border-white" />
                EDS Hız Kamerası
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#FACC15] border border-slate-900" />
                İş Şubeleri (tıkla)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#10B981] border border-slate-900" />
                Market &amp; Manav (tıkla)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#7C3AED] border border-[#FACC15]" />
                7/24 Tekel Bayi (tıkla)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#EA580C] border border-white" />
                Büyük AVM (tıkla)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#15803D] border border-white" />
                D650 / D400 Çıkış
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#065F46] border border-[#FACC15]" />
                07 Emlak &amp; Evler (tıkla)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={onSelectHospital} className="px-2.5 py-1.5 rounded-xl bg-red-900 text-white text-xs">Hastane</button>
              <button type="button" onClick={onSelectPoliceStation} className="px-2.5 py-1.5 rounded-xl bg-blue-900 text-white text-xs">Karakol</button>
              {FUEL_STATIONS.map(fs => <button key={fs.id} type="button" onClick={() => onSelectFuelWaypoint?.(fs)} className="px-2.5 py-1.5 rounded-xl bg-amber-900 text-white text-xs">{fs.name}</button>)}
              {ANTALYA_AUTO_GALLERIES.map((gal) => (
                <button
                  key={gal.id}
                  type="button"
                  onClick={() => onSelectShowroomWaypoint?.(gal)}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-900/80 hover:bg-sky-800 border border-[#FACC15]/50 text-[11px] font-bold text-[#FACC15] flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>{gal.name.split(' · ')[0]}</span>
                </button>
              ))}
              {ANTALYA_SANAYI_COMPLEXES.map((cx) => (
                <button
                  key={cx.id}
                  type="button"
                  onClick={() => onSelectSanayiWaypoint?.(cx)}
                  className="px-2.5 py-1.5 rounded-xl bg-orange-950/80 hover:bg-orange-900 border border-[#FACC15]/50 text-[11px] font-bold text-[#FACC15] flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3 h-3" />
                  <span>{cx.name.split(' · ')[0]}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSelectDoguGarajiWaypoint?.()}
                className="px-2.5 py-1.5 rounded-xl bg-red-950/80 hover:bg-red-900 border border-white/30 text-[11px] font-bold text-red-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3 h-3" />
                <span>Doğu Garajı</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectRealEstateWaypoint?.()}
                className="px-2.5 py-1.5 rounded-xl bg-[#0D4A3A] hover:bg-[#11604B] border border-[#FACC15]/50 text-[11px] font-bold text-[#FACC15] flex items-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3 h-3" />
                <span>07 Emlak</span>
              </button>
              {SCENIC_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => onSelectLandmarkWaypoint?.(lm)}
                  data-testid={`map-landmark-btn-${lm.id}`}
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-400/50 text-[11px] font-bold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3 h-3 text-cyan-300" />
                  <span>{lm.name.split(' · ')[0]}</span>
                </button>
              ))}
              {OUTER_DISTRICT_HUBS.map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => onSelectOuterHubWaypoint?.(hub)}
                  data-testid={`map-outer-hub-btn-${hub.id}`}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-950/85 hover:bg-emerald-900 border border-emerald-400/55 text-[11px] font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3 h-3 text-emerald-300" />
                  <span>{hub.corridorCode}: {hub.shortTitle}</span>
                </button>
              ))}
              {OUTER_DISTRICTS.map((district) => (
                <button key={district.id} type="button" data-testid={`map-district-${district.id}`}
                  onClick={() => onSelectOuterDistrict?.(district)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-950/85 hover:bg-emerald-900 border border-emerald-400/55 text-[11px] font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer">
                  <Navigation className="w-3 h-3" /> {district.name}
                </button>
              ))}
              {CAREER_JOBS.map((cb) => (
                <button
                  key={cb.id}
                  type="button"
                  onClick={() => onSelectBranchWaypoint(cb)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#1C202B] hover:bg-[#2A3142] border border-white/10 text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3 h-3 text-[#FACC15]" />
                  <span>{cb.shortCode}: {cb.branchName.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
