import type { UndergroundAction } from './phone/UndergroundPanel';
import { SecurityPanel, type SecurityAction } from './phone/SecurityPanel';
import { HealthPanel } from './phone/HealthPanel';
import { SocialPanel } from './phone/SocialPanel';
import { CameraPanel } from './phone/CameraPanel';
import { ContactsPanel } from './phone/ContactsPanel';
import { InventoryPanel } from './inventory/InventoryPanel';
import type { InventoryAccess, InventoryContainer, InventoryItemId } from '../game/inventory/inventory';
import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Backpack,
  Battery,
  BatteryCharging,
  Bike,
  Box,
  Briefcase,
  Building2,
  Car,
  Camera,
  Images,
  HeartPulse,
  Check,
  Flag,
  Fuel,
  Gauge,
  Handshake,
  Home,
  Map as MapIcon,
  MessageSquare,
  Navigation,
  Palette,
  RefreshCw,
  Shield,
  Signal,
  Sparkles,
  TrendingUp,
  Users,
  Wifi,
  Wine,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  ANTALYA_APARTMENTS,
  APARTMENT_MAP,
  CAREER_JOBS,
  DISTRICTS,
  PAINT_PALETTE,
  REAL_ESTATE_OFFICE,
  RIM_PALETTE,
  VEHICLE_MAP,
  VEHICLES,
} from '../game/antalyaData';
import {
  formatClock,
  formatDistance,
  formatMoneyTL,
  getEffectiveApartmentPrice,
  getJobRewardPerMin,
  getPassiveIncomePerMinute,
  getUpgradeCost,
  getVehicleStats,
  sortJobOffers,
  UPGRADE_CONFIG,
} from '../game/rules';
import {
  ActiveDelivery,
  ApartmentListing,
  CareerDefinition,
  CareerId,
  CompanyState,
  DeliveryJob,
  DistrictId,
  JobSortMode,
  TabletTab,
  UpgradeKey,
  Vec2,
  VehicleId,
  VehicleSubTab,
  HeldItemId,
} from '../game/types';

interface CourierTabletProps {
  company: CompanyState;
  playerPos: Vec2;
  activeTab: TabletTab;
  jobOffers: DeliveryJob[];
  activeDelivery: ActiveDelivery | null;
  onTabChange: (tab: TabletTab) => void;
  onOpenFullMap: () => void;
  onClose: () => void;
  onApplyCareer: (careerId: Exclude<CareerId, 'unemployed'>) => void;
  onNavigateToBranch: (branch: CareerDefinition) => void;
  onAcceptJob: (job: DeliveryJob) => void;
  onCancelJob: () => void;
  onRefreshJobs: () => void;
  onUpgrade: (key: UpgradeKey) => void;
  onSetPaint: (hex: string) => void;
  onSetRim: (hex: string) => void;
  onSelectOrBuyVehicle: (vehicleId: VehicleId) => void;
  onRefuelFull: () => void;
  onEmergencyFuel: () => void;
  onTowToGarage: () => void;
  onUnlockDistrict: (id: DistrictId) => void;
  onHireDriver: (driverId: string) => void;
  onRenameCompany: (name: string) => void;
  onClaimMission: (missionId: string) => void;
  onMarkMessagesRead: () => void;
  onOpenRealEstate: () => void;
  onNavigateToRealEstate: () => void;
  onNavigateToApartment: (apt: ApartmentListing) => void;
  onRentApartment: (aptId: string) => void;
  nearPoliceStation: boolean;
  nearDealer: boolean;
  onSecurityAction: (action: SecurityAction) => void;
  onUndergroundAction: (action: UndergroundAction) => void;
  onNavigateSecurity: (destination: 'station' | 'dealer') => void;
  onEmergencyCare: () => void;
  onNavigateHospital: () => void;
  onPublishPhoto: (image: string, caption: string) => string | undefined;
  onLikePhoto: (id: string) => void;
  onCommentPhoto: (id: string, text: string) => void;
  onToggleLive: () => void;
  onDeletePhoto: (id: string) => void;
  onAddContact: (name: string, number: string) => string | undefined;
  onRemoveContact: (id: string) => void;
  inventoryAccess: InventoryAccess;
  onMoveInventory: (from: InventoryContainer, to: InventoryContainer, item: InventoryItemId) => void;
  onConsumeInventory: (item: HeldItemId) => void;
}

const UPGRADE_ORDER: UpgradeKey[] = ['engine', 'suspension', 'cargo', 'fuelTank'];

const TAB_TITLES: Record<TabletTab, string> = {
  home: 'Antalya OS',
  career: 'Kariyer',
  jobs: 'İşler',
  messages: 'Mesajlar',
  vehicle: 'Garajım',
  company: 'Şirket',
  housing: 'Emlak / Evim',
  missions: 'Görevler',
  bank: 'Banka',
  inventory: 'Envanter',
  contacts: 'Rehber',
  camera: 'Kamera',
  social: 'Antalya Akış',
  health: 'Sağlık',
  security: 'Asayiş',
};

export const CourierTablet: React.FC<CourierTabletProps> = ({
  company,
  playerPos,
  activeTab,
  jobOffers,
  activeDelivery,
  onTabChange,
  onOpenFullMap,
  onClose,
  onApplyCareer,
  onNavigateToBranch,
  onAcceptJob,
  onCancelJob,
  onRefreshJobs,
  onUpgrade,
  onSetPaint,
  onSetRim,
  onSelectOrBuyVehicle,
  onRefuelFull,
  onEmergencyFuel,
  onTowToGarage,
  onUnlockDistrict: _onUnlockDistrict,
  onHireDriver,
  onRenameCompany,
  onClaimMission,
  onMarkMessagesRead,
  onOpenRealEstate,
  onNavigateToRealEstate,
  onNavigateToApartment,
  onRentApartment,
  nearPoliceStation, nearDealer, onSecurityAction, onNavigateSecurity, onUndergroundAction,
  onEmergencyCare, onNavigateHospital,
  onPublishPhoto, onLikePhoto, onCommentPhoto, onDeletePhoto, onToggleLive,
  onAddContact,
  onRemoveContact,
  inventoryAccess,
  onMoveInventory,
  onConsumeInventory,
}) => {
  const [photoDraft, setPhotoDraft] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<JobSortMode>('best');
  const [selectedJobId, setSelectedJobId] = useState<string>(jobOffers[0]?.id ?? '');
  const [vehicleSubTab, setVehicleSubTab] = useState<VehicleSubTab>('upgrade');
  const [companyNameInput, setCompanyNameInput] = useState<string>(company.name);

  const sortedJobs = useMemo(
    () => sortJobOffers(jobOffers, sortMode),
    [jobOffers, sortMode]
  );
  const selectedJob =
    sortedJobs.find((j) => j.id === selectedJobId) ?? sortedJobs[0] ?? null;

  const activeVehicle = VEHICLE_MAP[company.activeVehicleId];
  const isMoto = activeVehicle.vehicleKind === 'moto';
  const stats = getVehicleStats(company);
  const vehicleUpgrades = company.upgradesByVehicle[company.activeVehicleId];
  const unreadCount = company.messages.filter((m) => !m.read).length;
  const claimableMissions = company.missions.filter(
    (m) => !m.claimed && m.progress >= m.target
  ).length;
  const passiveIncome = getPassiveIncomePerMinute(company);
  const activeCareerDef = CAREER_JOBS.find((c) => c.id === company.activeCareer) ?? null;

  const handleOpenApp = (tab: TabletTab) => {
    onTabChange(tab);
    if (tab === 'messages' && unreadCount > 0) {
      onMarkMessagesRead();
    }
  };

  const renderJobRoutePreview = (job: DeliveryJob) => {
    const pts: Vec2[] = [playerPos, job.pickup, ...job.stops];
    const xs = pts.map((p) => p.x);
    const zs = pts.map((p) => p.z);
    const minX = Math.min(...xs) - 24;
    const maxX = Math.max(...xs) + 24;
    const minZ = Math.min(...zs) - 24;
    const maxZ = Math.max(...zs) + 24;
    const spanX = Math.max(60, maxX - minX);
    const spanZ = Math.max(60, maxZ - minZ);

    const sx = (x: number) => 22 + ((x - minX) / spanX) * 256;
    const sz = (z: number) => 18 + ((z - minZ) / spanZ) * 94;
    const poly = pts.map((p) => `${sx(p.x).toFixed(1)},${sz(p.z).toFixed(1)}`).join(' ');

    return (
      <div className="relative h-28 rounded-2xl bg-[#161C27] border border-white/10 overflow-hidden">
        <svg viewBox="0 0 300 130" className="w-full h-full" aria-label="Rota Önizlemesi">
          {[40, 80, 120, 160, 200, 240].map((gx) => (
            <line
              key={`gx_${gx}`}
              x1={gx}
              y1="0"
              x2={gx}
              y2="130"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          ))}
          {[32, 65, 98].map((gy) => (
            <line
              key={`gy_${gy}`}
              x1="0"
              y1={gy}
              x2="300"
              y2={gy}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          ))}
          <polyline
            points={poly}
            fill="none"
            stroke="#3B82F6"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={sx(playerPos.x)}
            cy={sz(playerPos.z)}
            r="6.5"
            fill="#2563EB"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <rect
            x={sx(job.pickup.x) - 5.5}
            y={sz(job.pickup.z) - 5.5}
            width="11"
            height="11"
            rx="3"
            fill="#FACC15"
            stroke="#111827"
            strokeWidth="2"
          />
          {job.stops.map((st, idx) => (
            <g key={st.poiId} transform={`translate(${sx(st.x)}, ${sz(st.z)})`}>
              <circle r="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
              <text
                y="3.5"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="9.5"
                fontWeight="800"
              >
                {idx + 1}
              </text>
            </g>
          ))}
        </svg>
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D4ED8] border border-white/70 text-[10px] font-extrabold text-white shadow">
          → {job.pickup.street} {job.stops.length > 1 ? `+${job.stops.length - 1}` : ''}
        </div>
      </div>
    );
  };

  const homeApps: Array<{
    id: string;
    label: string;
    bg: string;
    icon: React.ReactNode;
    badge?: number;
    onClick: () => void;
  }> = [
    {
      id: 'career',
      label: 'Kariyer',
      bg: 'from-amber-400 to-orange-500 text-slate-950',
      icon: <Briefcase className="w-6 h-6" />,
      badge: company.activeCareer === 'unemployed' ? 1 : 0,
      onClick: () => handleOpenApp('career'),
    },
    {
      id: 'jobs',
      label: 'İşler',
      bg: 'from-sky-400 to-blue-600 text-white',
      icon: <Box className="w-6 h-6" />,
      badge: activeDelivery ? 1 : 0,
      onClick: () => handleOpenApp('jobs'),
    },
    {
      id: 'messages',
      label: 'Mesajlar',
      bg: 'from-emerald-400 to-green-600 text-white',
      icon: <MessageSquare className="w-6 h-6" />,
      badge: unreadCount,
      onClick: () => handleOpenApp('messages'),
    },
    {
      id: 'vehicle',
      label: 'Garajım',
      bg: 'from-slate-600 to-slate-800 text-white',
      icon: isMoto ? <Bike className="w-6 h-6 text-[#FACC15]" /> : <Car className="w-6 h-6 text-[#FACC15]" />,
      onClick: () => handleOpenApp('vehicle'),
    },
    { id: 'security', label: 'Asayiş', bg: 'from-sky-700 to-blue-900 text-white', icon: <Shield className="w-6 h-6" />, onClick: () => handleOpenApp('security') },
    { id: 'health', label: 'Sağlık', bg: 'from-rose-500 to-red-700 text-white', icon: <HeartPulse className="w-6 h-6" />, onClick: () => handleOpenApp('health') },
    { id: 'social', label: 'Akış', bg: 'from-fuchsia-500 to-pink-700 text-white', icon: <Images className="w-6 h-6" />, onClick: () => handleOpenApp('social') },
    { id: 'camera', label: 'Kamera', bg: 'from-violet-500 to-slate-800 text-white', icon: <Camera className="w-6 h-6" />, onClick: () => handleOpenApp('camera') },
    { id: 'contacts', label: 'Rehber', bg: 'from-blue-500 to-indigo-700 text-white', icon: <Users className="w-6 h-6" />, onClick: () => handleOpenApp('contacts') },
    {
      id: 'inventory', label: 'Çanta', bg: 'from-emerald-600 to-teal-800 text-white',
      icon: <Backpack className="w-6 h-6" />, onClick: () => handleOpenApp('inventory'),
    },
    {
      id: 'company',
      label: 'Şirket',
      bg: 'from-indigo-500 to-violet-600 text-white',
      icon: <Building2 className="w-6 h-6" />,
      onClick: () => handleOpenApp('company'),
    },
    {
      id: 'missions',
      label: 'Görevler',
      bg: 'from-rose-500 to-pink-600 text-white',
      icon: <Flag className="w-6 h-6" />,
      badge: claimableMissions,
      onClick: () => handleOpenApp('missions'),
    },
    {
      id: 'map',
      label: 'Harita',
      bg: 'from-cyan-400 to-teal-600 text-slate-950',
      icon: <MapIcon className="w-6 h-6" />,
      onClick: onOpenFullMap,
    },
    {
      id: 'housing',
      label: 'Emlak / Ev',
      bg: 'from-emerald-500 to-teal-700 text-white',
      icon: <Home className="w-6 h-6" />,
      onClick: () => handleOpenApp('housing'),
    },
    {
      id: 'bank',
      label: 'Banka',
      bg: 'from-yellow-400 to-amber-600 text-slate-950',
      icon: <Banknote className="w-6 h-6" />,
      onClick: () => handleOpenApp('bank'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-end p-2.5 sm:p-5 bg-transparent pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label="Antalya Akıllı Telefon"
    >
      {/* Realistic Smartphone Outer Bezel */}
      <div className="pointer-events-auto relative w-[min(365px,calc(100vw-20px))] h-[min(640px,86vh)] rounded-[42px] bg-[#0B0D13] p-2.5 border-[3px] border-slate-700/85 shadow-[0_24px_70px_rgba(0,0,0,0.75)] flex flex-col">
        {/* Side hardware button hints */}
        <span className="hidden sm:block absolute -right-[5px] top-28 w-[3px] h-14 rounded-r bg-slate-600" />
        <span className="hidden sm:block absolute -left-[5px] top-24 w-[3px] h-9 rounded-l bg-slate-600" />
        <span className="hidden sm:block absolute -left-[5px] top-36 w-[3px] h-9 rounded-l bg-slate-600" />

        {/* Smartphone Glass Screen */}
        <div className="flex-1 min-h-0 rounded-[33px] bg-gradient-to-b from-[#131926] via-[#0F131C] to-[#0B0E15] border border-white/10 flex flex-col overflow-hidden">
          {/* Realistic Top Status Bar & Dynamic Island */}
          <div className="flex items-center justify-between px-5 pt-2.5 pb-1.5 shrink-0 select-none">
            <span className="text-[11px] font-extrabold text-white font-mono-nums tracking-tight w-12">
              {formatClock(company.gameClockMinutes)}
            </span>

            {/* Dynamic Island */}
            <div className="w-24 h-5 rounded-full bg-black border border-white/10 flex items-center justify-end px-2 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-[#1E3A5F] border border-white/15" />
            </div>

            <div className="flex items-center justify-end gap-1.5 text-white w-14">
              <Signal className="w-3 h-3 text-slate-200" />
              <span className="text-[9px] font-extrabold text-slate-300">5G</span>
              <Wifi className="w-3 h-3 text-slate-200" />
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
            </div>
          </div>

          {/* App Header Bar */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/8 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              {activeTab !== 'home' ? (
                <button
                  type="button"
                  onClick={() => onTabChange('home')}
                  aria-label="Ana Ekrana Dön"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/8 hover:bg-white/15 text-[11px] font-bold text-[#FACC15] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ana Ekran
                </button>
              ) : (
                <span className="text-xs font-extrabold text-slate-300 tracking-wide">
                  Antalya 07
                </span>
              )}
              {activeTab !== 'home' && (
                <h2 className="text-sm font-extrabold text-white truncate">
                  {TAB_TITLES[activeTab]}
                </h2>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="px-2.5 py-0.5 rounded-full bg-[#1A202C] border border-white/10">
                <span className="text-[11px] font-extrabold text-emerald-400 font-mono-nums whitespace-nowrap">
                  {formatMoneyTL(company.money)}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Telefonu Kapat"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Garajım Sub-navigation pill bar */}
          {activeTab === 'vehicle' && (
            <div className="px-3.5 pt-2 shrink-0">
              <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#181C26] border border-white/8">
                {(
                  [
                    ['upgrade', 'Geliştir'],
                    ['customize', 'Boya'],
                    ['roadside', 'Yardım'],
                    ['garage', 'Garaj'],
                  ] as Array<[VehicleSubTab, string]>
                ).map(([sub, label]) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setVehicleSubTab(sub)}
                    className={`py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                      vehicleSubTab === sub
                        ? 'bg-[#FACC15] text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Scrollable Smartphone Screen Content */}
          <div className="flex-1 min-h-0 overflow-y-auto tablet-scroll p-3.5">
            {/* HOME SCREEN (3-Column App Icon Grid) */}
            {activeTab === 'home' && (
              <div className="flex flex-col justify-between h-full gap-4">
                <div className="space-y-4">
                  {/* Minimal Antalya Status Widget */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#1B2B48] via-[#172136] to-[#121824] border border-white/12 shadow-lg">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-sky-300 truncate">
                        {company.name}
                      </span>
                      <span className="text-[11px] font-extrabold text-emerald-400 font-mono-nums">
                        {formatMoneyTL(company.money)}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-extrabold text-white truncate">
                      {activeCareerDef ? activeCareerDef.title : 'Serbest Sürücü'}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        {isMoto ? (
                          <Bike className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                        ) : (
                          <Car className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                        )}
                        <span className="truncate">{activeVehicle.name}</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-slate-200 shrink-0">
                        Sv. {company.level}
                      </span>
                    </div>
                  </div>

                  {/* 3-Column App Launcher Grid */}
                  <div className="grid grid-cols-3 gap-x-3 gap-y-4 pt-1">
                    {homeApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={app.onClick}
                        className="group relative flex flex-col items-center gap-1.5 cursor-pointer"
                      >
                        <div
                          className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${app.bg} shadow-lg flex items-center justify-center transition-transform group-hover:scale-105 group-active:scale-95`}
                        >
                          {app.icon}
                          {app.badge !== undefined && app.badge > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-red-500 border-2 border-[#0F131C] text-white text-[10px] font-extrabold flex items-center justify-center">
                              {app.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-200 tracking-tight">
                          {app.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Clean Quick Dock Status Strip */}
                <div className="p-2.5 rounded-2xl bg-[#151923] border border-white/8 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    {activeDelivery
                      ? `Aktif: ${activeDelivery.job.companyName}`
                      : passiveIncome > 0
                      ? 'Filo Geliri'
                      : 'Teslimatlar'}
                  </span>
                  <span className="font-extrabold text-[#FACC15] font-mono-nums">
                    {activeDelivery
                      ? formatMoneyTL(activeDelivery.job.baseReward)
                      : passiveIncome > 0
                      ? `+${formatMoneyTL(passiveIncome)}/dk`
                      : `${company.totalDeliveries} iş`}
                  </span>
                </div>
              </div>
            )}

            {/* BANKA APP */}
            {activeTab === 'bank' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-900/50 via-[#152024] to-[#11151D] border border-emerald-400/25">
                  <div className="text-[11px] font-bold text-emerald-300">07 Bank · Hesap Bakiyesi</div>
                  <div className="mt-1 text-2xl font-extrabold text-white font-mono-nums">
                    {formatMoneyTL(company.money)}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-300">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Filo geliri: +{formatMoneyTL(passiveIncome)} / dk</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-[#171A23] border border-white/8">
                    <div className="text-[11px] text-slate-400">Toplam Kazanç</div>
                    <div className="mt-1 text-sm font-extrabold text-emerald-400 font-mono-nums">
                      {formatMoneyTL(company.totalEarnings)}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#171A23] border border-white/8">
                    <div className="text-[11px] text-slate-400">EDS Cezaları</div>
                    <div className="mt-1 text-sm font-extrabold text-red-400 font-mono-nums">
                      {formatMoneyTL(company.totalFinesPaid)}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#171A23] border border-white/8">
                    <div className="text-[11px] text-slate-400">Teslimat Sayısı</div>
                    <div className="mt-1 text-sm font-extrabold text-white font-mono-nums">
                      {company.totalDeliveries}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#171A23] border border-white/8">
                    <div className="text-[11px] text-slate-400">Seviye & XP</div>
                    <div className="mt-1 text-sm font-extrabold text-[#FACC15] font-mono-nums">
                      Sv.{company.level} · {company.xp} XP
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* KARİYER APP */}
            {activeTab === 'career' && (
              <div className="space-y-2.5">
                <div className="p-3 rounded-2xl bg-[#171A22] border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#FACC15] truncate">
                      {activeCareerDef ? `Aktif: ${activeCareerDef.title}` : 'Serbest Sürücü'}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Şube kapısı başvurusu +150 ₺
                    </div>
                  </div>
                  {activeCareerDef && (
                    <button
                      type="button"
                      onClick={() => onTabChange('jobs')}
                      className="px-3 py-1.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                    >
                      İşler
                    </button>
                  )}
                </div>

                {CAREER_JOBS.map((career) => {
                  const isActive = company.activeCareer === career.id;
                  const alreadyApplied = company.appliedCareers.includes(career.id);
                  return (
                    <div
                      key={career.id}
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        isActive
                          ? 'bg-[#1D222E] border-[#FACC15]/70'
                          : 'bg-[#171A22] border-white/8'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold text-slate-950 shrink-0"
                            style={{ backgroundColor: career.badgeColor }}
                          >
                            {career.shortCode}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-white truncate">
                              {career.title}
                            </h3>
                            <div className="text-[11px] text-slate-400 truncate">
                              {career.branchName}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-emerald-400 font-mono-nums shrink-0">
                          {career.payRangeLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-300">
                        {career.perks.slice(0, 2).map((perk) => (
                          <span
                            key={perk}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/6"
                          >
                            <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                            {perk}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isActive}
                          onClick={() => onApplyCareer(career.id)}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-extrabold transition-colors ${
                            isActive
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                          }`}
                        >
                          {isActive
                            ? 'Aktif Mesleğin'
                            : alreadyApplied
                            ? 'Bu İşe Geç'
                            : 'Online Başvur'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateToBranch(career)}
                          className="py-2 px-3 rounded-xl bg-[#242937] hover:bg-[#2F3649] text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          title="GPS rotasını bu şubeye kur"
                        >
                          <Navigation className="w-3.5 h-3.5 text-[#FACC15]" />
                          Şube
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* İŞLER APP */}
            {activeTab === 'jobs' && company.activeCareer === 'unemployed' && (
              <div className="rounded-2xl bg-[#171A22] border border-white/10 p-5 text-center space-y-3 mt-4">
                <div className="w-11 h-11 mx-auto rounded-2xl bg-[#FACC15]/15 text-[#FACC15] flex items-center justify-center">
                  <Briefcase className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-white">Henüz Bir İşin Yok</h3>
                <p className="text-xs text-slate-400">
                  Kariyer uygulamasından bir Antalya işine başvur.
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange('career')}
                  className="w-full py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  Kariyer Aç
                </button>
              </div>
            )}

            {activeTab === 'jobs' && company.activeCareer !== 'unemployed' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 rounded-full bg-[#1B1E26]">
                    {(
                      [
                        ['best', 'En iyi'],
                        ['nearest', 'Yakın'],
                        ['reward', 'Ücret'],
                      ] as Array<[JobSortMode, string]>
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setSortMode(mode)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                          sortMode === mode
                            ? 'bg-[#2D3240] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshJobs}
                    aria-label="Siparişleri Yenile"
                    className="p-1.5 rounded-full bg-[#1B1E26] hover:bg-[#2A2F3D] text-slate-300 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5 overflow-y-auto tablet-scroll max-h-[148px]">
                  {sortedJobs.map((job) => {
                    const isSelected = selectedJob?.id === job.id;
                    return (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => setSelectedJobId(job.id)}
                        className={`w-full text-left p-2.5 rounded-2xl border transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#20242E] border-white/25'
                            : 'bg-[#171A21] border-white/6 hover:bg-[#1C2029]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-[11px] font-extrabold text-white shrink-0"
                            style={{ backgroundColor: job.iconColor }}
                          >
                            {job.shortCode}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {job.companyName}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400 truncate">
                              {job.isExpress && <Zap className="w-3 h-3 text-amber-400 shrink-0" />}
                              {job.isFragile && <Wine className="w-3 h-3 text-sky-400 shrink-0" />}
                              <span className="truncate">
                                {job.pickup.street} · {job.stops.length} durak
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-extrabold text-emerald-400 font-mono-nums">
                            {formatMoneyTL(job.baseReward)}
                          </div>
                          <div className="text-[10px] text-emerald-300/80 font-mono-nums">
                            {getJobRewardPerMin(job)} ₺/dk
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedJob && (
                  <div className="space-y-2.5 rounded-2xl bg-[#161920] border border-white/8 p-3">
                    {renderJobRoutePreview(selectedJob)}

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white truncate">
                          {selectedJob.companyName}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {selectedJob.stops.map((s) => s.name).join(' → ')}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold text-emerald-400 font-mono-nums">
                          {formatMoneyTL(selectedJob.baseReward)}
                        </div>
                        {selectedJob.isExpress && (
                          <div className="text-[10px] font-semibold text-amber-400">
                            +%{selectedJob.expressBonusPct}{isMoto ? ' (+%15 motor)' : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-300 pt-1 border-t border-white/8 font-mono-nums">
                      <span>{selectedJob.volumeM3.toString().replace('.', ',')} m³</span>
                      <span>·</span>
                      <span>{formatDistance(selectedJob.distanceToPickupM + selectedJob.routeDistanceM)}</span>
                      {selectedJob.isTouristExpress && (
                        <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
                          <Sparkles className="w-3 h-3" /> Turist
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {activeDelivery && (
                        <button
                          type="button"
                          onClick={onCancelJob}
                          className="px-3 py-2.5 rounded-xl bg-[#242834] hover:bg-red-900/50 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          İptal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAcceptJob(selectedJob)}
                        className="flex-1 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm cursor-pointer"
                      >
                        İşi Al
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* GARAJIM APP */}
            {activeTab === 'vehicle' && (
              <>
                {vehicleSubTab === 'upgrade' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="rounded-2xl bg-[#171A21] border border-white/8 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-md overflow-hidden border border-slate-700 bg-white">
                          <span className="px-1.5 py-0.5 bg-[#1D4ED8] text-[9px] font-extrabold text-white">
                            TR
                          </span>
                          <span className="px-2 py-0.5 text-[11px] font-extrabold text-slate-950 font-mono-nums">
                            {activeVehicle.plate}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-[#FACC15]">
                          {isMoto ? 'Motosiklet' : 'Araç'}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-extrabold text-white">{activeVehicle.name}</h3>
                        <p className="text-[11px] text-slate-400">{activeVehicle.subtitle}</p>
                      </div>

                      <div className="space-y-2.5">
                        {[
                          { label: 'Çekiş gücü', valueText: `%${stats.tractionPct}`, pct: stats.tractionPct },
                          {
                            label: isMoto ? 'Kargo Çantası' : 'Kasa',
                            valueText: `${stats.cargoM3.toString().replace('.', ',')} m³`,
                            pct: Math.min(100, (stats.cargoM3 / (isMoto ? 3 : 18)) * 100),
                          },
                          {
                            label: 'Yakıt deposu',
                            valueText: `${stats.fuelCapacityL} l`,
                            pct: Math.min(100, (stats.fuelCapacityL / 180) * 100),
                          },
                        ].map((row) => (
                          <div key={row.label} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-400">{row.label}</span>
                              <span className="text-white font-bold font-mono-nums">{row.valueText}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full rounded-full bg-white" style={{ width: `${row.pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      {UPGRADE_ORDER.map((key) => {
                        const cfg = UPGRADE_CONFIG[key];
                        const lvl = vehicleUpgrades[key];
                        const isMax = lvl >= cfg.maxLevel;
                        const cost = getUpgradeCost(key, lvl);
                        const canAfford = company.money >= cost;
                        const icon =
                          key === 'engine' ? (
                            <Gauge className="w-4 h-4" />
                          ) : key === 'suspension' ? (
                            <Shield className="w-4 h-4" />
                          ) : key === 'cargo' ? (
                            <Box className="w-4 h-4" />
                          ) : (
                            <Fuel className="w-4 h-4" />
                          );

                        return (
                          <div
                            key={key}
                            className="p-3 rounded-2xl bg-[#171A21] border border-white/8 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-[#222631] flex items-center justify-center text-slate-200 shrink-0">
                                {icon}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-bold text-white truncate">
                                    {key === 'cargo' && isMoto ? 'Kurye Çantası' : cfg.label}
                                  </span>
                                  <div className="flex items-center gap-0.5">
                                    {[0, 1, 2, 3].map((pip) => (
                                      <span
                                        key={pip}
                                        className={`w-2.5 h-1 rounded-full ${
                                          pip < lvl ? 'bg-[#FACC15]' : 'bg-white/15'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">{cfg.benefitText}</div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isMax || !canAfford}
                              onClick={() => onUpgrade(key)}
                              className={`px-3 py-2 rounded-xl text-[11px] font-extrabold font-mono-nums whitespace-nowrap shrink-0 ${
                                isMax
                                  ? 'bg-[#1F242F] text-emerald-400 cursor-default'
                                  : canAfford
                                  ? 'bg-[#262B38] hover:bg-[#FACC15] hover:text-slate-950 text-white cursor-pointer'
                                  : 'bg-[#1A1D24] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isMax ? 'Tam' : formatMoneyTL(cost)}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {vehicleSubTab === 'customize' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Palette className="w-4 h-4 text-[#FACC15]" />
                        <h3 className="text-xs font-extrabold text-white">Kaporta Rengi</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {PAINT_PALETTE.map((swatch) => {
                          const currentHex =
                            company.customPaintByVehicle[company.activeVehicleId] ??
                            activeVehicle.bodyColor;
                          const selected =
                            currentHex.toLowerCase() === swatch.hex.toLowerCase();
                          return (
                            <button
                              key={swatch.id}
                              type="button"
                              onClick={() => onSetPaint(swatch.hex)}
                              className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                                selected
                                  ? 'bg-[#232836] border-[#FACC15] text-white'
                                  : 'bg-[#12151C] border-white/8 text-slate-300'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-md border border-white/25 shrink-0"
                                style={{ backgroundColor: swatch.hex }}
                              />
                              <span className="text-[11px] font-bold truncate">{swatch.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-sky-400" />
                        <h3 className="text-xs font-extrabold text-white">Jant Kaplaması</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {RIM_PALETTE.map((rim) => {
                          const currentRim =
                            company.customRimByVehicle[company.activeVehicleId] ?? '#CBD5E1';
                          const selected =
                            currentRim.toLowerCase() === rim.hex.toLowerCase();
                          return (
                            <button
                              key={rim.id}
                              type="button"
                              onClick={() => onSetRim(rim.hex)}
                              className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
                                selected
                                  ? 'bg-[#232836] border-[#FACC15] text-white'
                                  : 'bg-[#12151C] border-white/8 text-slate-300'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-full border-2 border-white/30 shrink-0"
                                style={{ backgroundColor: rim.hex }}
                              />
                              <span className="text-[11px] font-bold truncate">{rim.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {vehicleSubTab === 'roadside' && (
                  <div className="space-y-2.5">
                    <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Fuel className="w-5 h-5 text-[#FACC15]" />
                          <span className="text-xs font-bold text-white">Depoyu Doldur</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono-nums">
                          {Math.round(company.currentFuelL)} / {stats.fuelCapacityL} l
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onRefuelFull}
                        className="w-full py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Tam Doldur (14 ₺/l)
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Zap className="w-5 h-5 text-amber-400" />
                        <span className="text-xs font-bold text-white">Acil Mobil Bidon</span>
                      </div>
                      <button
                        type="button"
                        onClick={onEmergencyFuel}
                        className="w-full py-2.5 rounded-xl bg-[#252A36] hover:bg-[#32394A] text-white text-xs font-extrabold cursor-pointer"
                      >
                        Ücretsiz +15 l Yakıt
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Wrench className="w-5 h-5 text-sky-400" />
                        <span className="text-xs font-bold text-white">Muratpaşa Garaja Çek</span>
                      </div>
                      <button
                        type="button"
                        onClick={onTowToGarage}
                        className="w-full py-2.5 rounded-xl bg-[#252A36] hover:bg-[#32394A] text-white text-xs font-extrabold cursor-pointer"
                      >
                        Garaja Dön
                      </button>
                    </div>
                  </div>
                )}

                {vehicleSubTab === 'garage' && (
                  <div className="space-y-2.5">
                    {VEHICLES.map((v) => {
                      const owned = company.ownedVehicles.includes(v.id);
                      const isActive = company.activeVehicleId === v.id;
                      const canAfford = company.money >= v.price;
                      const motoItem = v.vehicleKind === 'moto';
                      return (
                        <div
                          key={v.id}
                          className={`p-3.5 rounded-2xl border space-y-2.5 ${
                            isActive
                              ? 'bg-[#1D222D] border-[#FACC15]/60'
                              : 'bg-[#171A21] border-white/8'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-sm border border-white/25 shrink-0"
                                  style={{ backgroundColor: v.bodyColor }}
                                />
                                <h3 className="text-xs font-extrabold text-white truncate">{v.name}</h3>
                                <span className="px-1.5 py-0.5 rounded bg-white/8 text-[9px] font-bold text-slate-300">
                                  {motoItem ? 'Motor' : 'Araç'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{v.subtitle}</p>
                            </div>
                            <span className="text-[10px] font-mono-nums font-bold text-slate-300 shrink-0">
                              {v.plate}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-[11px] text-slate-300 font-mono-nums">
                            <span>{v.baseTopSpeedKmh} km/sa</span>
                            <span>·</span>
                            <span>{v.baseCargoM3.toString().replace('.', ',')} m³</span>
                            <span>·</span>
                            <span>{v.baseFuelLiters} l</span>
                          </div>

                          <button
                            type="button"
                            disabled={!owned && !canAfford}
                            onClick={() => onSelectOrBuyVehicle(v.id)}
                            className={`w-full py-2 rounded-xl text-xs font-extrabold transition-colors ${
                              isActive
                                ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                : owned
                                ? 'bg-[#282E3D] hover:bg-[#FACC15] hover:text-slate-950 text-white cursor-pointer'
                                : canAfford
                                ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                                : 'bg-[#1C2029] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {isActive
                              ? 'Aktif'
                              : owned
                              ? 'Seç ve Sür'
                              : `Satın Al · ${formatMoneyTL(v.price)}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'security' && <SecurityPanel company={company} nearStation={nearPoliceStation} nearDealer={nearDealer} onAction={onSecurityAction} onNavigate={onNavigateSecurity} onUnderground={onUndergroundAction} />}
            {activeTab === 'health' && <HealthPanel injury={company.injury} onCare={onEmergencyCare} onNavigate={onNavigateHospital} />}
            {activeTab === 'camera' && <CameraPanel onShare={image => { setPhotoDraft(image); onTabChange('social'); }} />}
            {activeTab === 'social' && <SocialPanel social={company.social} draft={photoDraft} onPublish={caption => { if (!photoDraft) return 'Fotoğraf seç.'; const error = onPublishPhoto(photoDraft, caption); if (!error) setPhotoDraft(null); return error; }} onLike={onLikePhoto} onComment={onCommentPhoto} onDelete={onDeletePhoto} onCamera={() => onTabChange('camera')} onToggleLive={onToggleLive} />}
            {activeTab === 'contacts' && <ContactsPanel phone={company.phone} onAdd={onAddContact} onRemove={onRemoveContact} />}
            {activeTab === 'inventory' && <InventoryPanel company={company} access={inventoryAccess} activeDelivery={activeDelivery} onMove={onMoveInventory} onConsume={onConsumeInventory} />}

            {/* ŞİRKET APP */}
            {activeTab === 'company' && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-3">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="company-name-input" className="sr-only">
                      Şirket Adı
                    </label>
                    <input
                      id="company-name-input"
                      type="text"
                      value={companyNameInput}
                      onChange={(e) => setCompanyNameInput(e.target.value)}
                      maxLength={28}
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#0E1117] border border-white/12 text-xs font-bold text-white focus:outline-none focus:border-[#FACC15]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (companyNameInput.trim()) {
                          onRenameCompany(companyNameInput.trim());
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#252A37] hover:bg-[#FACC15] hover:text-slate-950 text-xs font-bold text-white cursor-pointer shrink-0"
                    >
                      Kaydet
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
                    <div className="p-2 rounded-xl bg-[#11141B]">
                      <div className="text-slate-400">Seviye</div>
                      <div className="font-extrabold text-white">Sv.{company.level}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#11141B]">
                      <div className="text-slate-400">Teslimat</div>
                      <div className="font-extrabold text-white">{company.totalDeliveries}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[#11141B]">
                      <div className="text-slate-400">Filo</div>
                      <div className="font-extrabold text-emerald-400">+{formatMoneyTL(passiveIncome)}</div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-white mb-2 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#FACC15]" />
                    Kurye Ekibi (Otomatik Gelir)
                  </h3>
                  <div className="space-y-2">
                    {company.drivers.map((drv) => {
                      const distName =
                        DISTRICTS.find((d) => d.id === drv.district)?.name ?? drv.district;
                      const canHire = !drv.hired && company.money >= drv.hireCost;
                      return (
                        <div
                          key={drv.id}
                          className="p-3 rounded-2xl bg-[#171A21] border border-white/8 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{drv.name}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {distName} · {drv.vehicleName}
                            </div>
                            <div className="text-[11px] font-bold text-emerald-400 font-mono-nums">
                              +{formatMoneyTL(drv.incomePerMinute)} / dk
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={drv.hired || !canHire}
                            onClick={() => onHireDriver(drv.id)}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                              drv.hired
                                ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                : canHire
                                ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                                : 'bg-[#1E222B] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {drv.hired ? 'Ekipte' : formatMoneyTL(drv.hireCost)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold text-white mb-2">
                    Antalya İlçeleri (Tümü Açık)
                  </h3>
                  <div className="space-y-1.5">
                    {DISTRICTS.map((dist) => (
                      <div
                        key={dist.id}
                        className="px-3 py-2 rounded-xl bg-[#171A21] border border-white/8 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-white">{dist.name}</span>
                        <span className="text-[11px] font-bold text-emerald-400 font-mono-nums">
                          x{dist.bonusMultiplier.toFixed(2)} Açık
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* EMLAK / EVİM APP */}
            {activeTab === 'housing' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#0F3D33] via-[#122628] to-[#11151D] border border-emerald-400/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-emerald-300">
                        {company.rentedApartmentId ? 'Kiralanan Evin' : 'Konaklama Durumu'}
                      </div>
                      <div className="text-sm font-extrabold text-white truncate">
                        {company.rentedApartmentId && APARTMENT_MAP[company.rentedApartmentId]
                          ? `${APARTMENT_MAP[company.rentedApartmentId].buildingName} · ${
                              APARTMENT_MAP[company.rentedApartmentId].apartmentNo
                            }`
                          : 'Henüz Ev Kiralamadın'}
                      </div>
                    </div>
                    <div className="px-2.5 py-1 rounded-full bg-black/35 border border-white/10 inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 shrink-0">
                      <Battery className="w-3.5 h-3.5" />
                      %{Math.round(company.energy)}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-200/85 leading-relaxed">
                    {company.rentedApartmentId
                      ? 'Apartman kapısından [E] ile içeri girip kendi dairende uyuyarak enerjini %100 doldurabilirsin.'
                      : 'Konumuna göre kiralık daireler arasından seçim yap. Emlakçıda pazarlıkla %15 indirim ve depozitosuz kontrat alabilirsin.'}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenRealEstate}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      Emlakçı Görüşmesi
                    </button>
                    <button
                      type="button"
                      title={REAL_ESTATE_OFFICE.name}
                      onClick={onNavigateToRealEstate}
                      className="py-2 px-3 rounded-xl bg-[#1F2937] hover:bg-[#2C3749] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#FACC15]" />
                      Ofise Git
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {[...ANTALYA_APARTMENTS]
                    .sort((a, b) => a.monthlyRentTL - b.monthlyRentTL)
                    .map((apt) => {
                      const dist = DISTRICTS.find((d) => d.id === apt.district);
                      const eff = getEffectiveApartmentPrice(company, apt.id);
                      const isRented = company.rentedApartmentId === apt.id;
                      const canAfford = company.money >= eff.totalDueTL;
                      return (
                        <div
                          key={apt.id}
                          className={`p-3 rounded-2xl border space-y-2 ${
                            isRented
                              ? 'bg-[#172328] border-emerald-400/60'
                              : 'bg-[#171A22] border-white/8'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-slate-950"
                                  style={{ backgroundColor: dist?.accentColor ?? '#FACC15' }}
                                >
                                  {dist?.name ?? apt.district}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                  {apt.rooms} · {apt.areaM2} m²
                                </span>
                              </div>
                              <h3 className="text-xs font-extrabold text-white truncate mt-1">
                                {apt.buildingName}
                              </h3>
                              <div className="text-[10px] text-slate-400 truncate">
                                {apt.address}
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs font-extrabold text-emerald-400 font-mono-nums">
                                {formatMoneyTL(eff.rentTL)}/ay
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono-nums">
                                {eff.depositTL === 0 ? 'Depozitosuz' : `+${formatMoneyTL(eff.depositTL)} dep.`}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onNavigateToApartment(apt)}
                              className="py-1.5 px-2.5 rounded-xl bg-[#242937] hover:bg-[#31384B] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Navigation className="w-3 h-3 text-sky-400" />
                              GPS
                            </button>
                            <button
                              type="button"
                              disabled={isRented || !canAfford}
                              onClick={() => onRentApartment(apt.id)}
                              className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-extrabold ${
                                isRented
                                  ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                  : canAfford
                                  ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                                  : 'bg-[#1D212B] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isRented
                                ? 'Kiralanan Evim'
                                : `Kirala · ${formatMoneyTL(eff.totalDueTL)}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* MESAJLAR APP */}
            {activeTab === 'messages' && (
              <div className="space-y-2">
                {company.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#FACC15] truncate">
                        {msg.sender}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-nums shrink-0">
                        {msg.timeLabel}
                      </span>
                    </div>
                    <h3 className="text-xs font-extrabold text-white">{msg.title}</h3>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{msg.body}</p>
                  </div>
                ))}
              </div>
            )}

            {/* GÖREVLER APP */}
            {activeTab === 'missions' && (
              <div className="space-y-2.5">
                {company.missions.map((m) => {
                  const pct = Math.min(100, (m.progress / Math.max(1, m.target)) * 100);
                  const ready = !m.claimed && m.progress >= m.target;
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-2xl bg-[#171A21] border border-white/8 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-white truncate">{m.title}</h3>
                        <span className="text-[11px] font-mono-nums text-slate-300 shrink-0">
                          {m.progress}/{m.target}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{m.description}</p>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full bg-[#FACC15]" style={{ width: `${pct}%` }} />
                      </div>
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimMission(m.id)}
                        className={`w-full py-2 rounded-xl text-xs font-extrabold ${
                          m.claimed
                            ? 'bg-emerald-500/15 text-emerald-400 cursor-default'
                            : ready
                            ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                            : 'bg-[#1D212B] text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {m.claimed
                          ? 'Alındı'
                          : ready
                          ? `Ödülü Al · ${formatMoneyTL(m.rewardMoney)}`
                          : formatMoneyTL(m.rewardMoney)}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom iPhone/Android Gesture Home Bar */}
          <div className="py-2 flex justify-center shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('home')}
              aria-label="Ana Ekran Çubuğu"
              className="w-28 h-1 rounded-full bg-white/30 hover:bg-white/60 transition-colors cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
