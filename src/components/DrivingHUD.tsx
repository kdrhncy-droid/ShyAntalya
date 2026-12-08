import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Battery,
  BedDouble,
  Briefcase,
  Building2,
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coffee,
  CornerUpLeft,
  CornerUpRight,
  Droplets,
  Flag,
  Footprints,
  Fuel,
  Handshake,
  Home,
  Lightbulb,
  Lock,
  LogIn,
  LogOut,
  Map as MapIcon,
  Moon,
  PackageCheck,
  Pause,
  RotateCcw,
  Settings,
  ShoppingBag,
  Signpost,
  Smartphone,
  Store,
  Sun,
  Sunrise,
  Utensils,
  Volume2,
  VolumeX,
  Wind,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react';
import { CAREER_JOBS, DISTRICTS, SHOP_PRODUCTS, VEHICLE_MAP } from '../game/antalyaData';
import {
  formatClock,
  formatDistance,
  formatMoneyTL,
  formatTimer,
  getDayNightLighting,
  getGearLabel,
} from '../game/rules';
import {
  ActiveDelivery,
  CameraMode,
  CareerId,
  ControlInputs,
  ControlScheme,
  HeldItemId,
  LiveTelemetry,
  TimeOfDayPreset,
  TransmissionMode,
} from '../game/types';
import { Minimap } from './Minimap';
import { SteeringControls } from './SteeringControls';

interface DrivingHUDProps {
  money: number;
  level: number;
  hunger: number;
  thirst: number;
  energy: number;
  heldItem: HeldItemId | null;
  heldItemUses: number;
  rentedApartmentId?: string | null;
  activeCareer: CareerId;
  branchWaypoint: { name: string; x: number; z: number } | null;
  gameClockMinutes: number;
  timePreset: TimeOfDayPreset;
  controlScheme: ControlScheme;
  transmissionMode: TransmissionMode;
  minimapFullView: boolean;
  unreadMessages: number;
  isMotorcycle: boolean;
  activeDelivery: ActiveDelivery | null;
  telemetry: LiveTelemetry;
  cameraMode: CameraMode;
  muted: boolean;
  touchInputsRef: React.MutableRefObject<ControlInputs>;
  onOpenTablet: () => void;
  onOpenCareerTab: () => void;
  onOpenSettings: () => void;
  onOpenFullMap: () => void;
  onOpenPhase3Modal: () => void;
  onToggleMinimapView: () => void;
  onToggleOnFoot: () => void;
  onCycleCamera: () => void;
  onToggleHeadlights: () => void;
  onToggleWipers: () => void;
  onShiftGear: (delta: -1 | 1) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onActionInteract: () => void;
  onConsumeHeldItem: () => void;
  onExitShop: () => void;
  onExitApartment: () => void;
}

export const DrivingHUD: React.FC<DrivingHUDProps> = ({
  money,
  level,
  hunger,
  thirst,
  energy,
  heldItem,
  heldItemUses,
  rentedApartmentId = null,
  activeCareer,
  branchWaypoint,
  gameClockMinutes,
  timePreset,
  controlScheme,
  transmissionMode,
  minimapFullView,
  unreadMessages,
  isMotorcycle,
  activeDelivery,
  telemetry,
  cameraMode,
  muted,
  touchInputsRef,
  onOpenTablet,
  onOpenCareerTab,
  onOpenSettings,
  onOpenFullMap,
  onOpenPhase3Modal,
  onToggleMinimapView,
  onToggleOnFoot,
  onCycleCamera,
  onToggleHeadlights,
  onToggleWipers,
  onShiftGear,
  onTogglePause,
  onToggleMute,
  onActionInteract,
  onConsumeHeldItem,
  onExitShop: _onExitShop,
  onExitApartment: _onExitApartment,
}) => {
  const heldProduct = heldItem ? SHOP_PRODUCTS.find((p) => p.id === heldItem) ?? null : null;
  const fuelPct = Math.max(
    0,
    Math.min(100, (telemetry.fuelL / Math.max(1, telemetry.fuelCapacityL)) * 100)
  );
  const lowFuel = fuelPct < 20;

  const districtInfo =
    DISTRICTS.find((d) => d.id === telemetry.district) ?? DISTRICTS[0];

  const dayNight = getDayNightLighting(gameClockMinutes, timePreset);
  const displayClock = formatClock(dayNight.hours * 60);

  const activeTarget = activeDelivery
    ? activeDelivery.phase === 'pickup'
      ? activeDelivery.job.pickup
      : activeDelivery.job.stops[activeDelivery.currentStopIndex]
    : null;

  const totalSteps = activeDelivery ? activeDelivery.job.stops.length + 1 : 0;
  const completedSteps = activeDelivery
    ? activeDelivery.phase === 'pickup'
      ? 0
      : activeDelivery.currentStopIndex + 1
    : 0;

  const setTouch = (patch: Partial<ControlInputs>) => {
    touchInputsRef.current = { ...touchInputsRef.current, ...patch };
  };

  const renderTurnIcon = () => {
    if (telemetry.guidance.direction === 'uturn') {
      return <RotateCcw className="w-5 h-5 text-amber-300 shrink-0" />;
    }
    if (telemetry.guidance.direction === 'left') {
      return <CornerUpLeft className="w-5 h-5 text-white shrink-0" />;
    }
    if (telemetry.guidance.direction === 'right') {
      return <CornerUpRight className="w-5 h-5 text-white shrink-0" />;
    }
    if (telemetry.guidance.direction === 'arrive') {
      return <Flag className="w-5 h-5 text-amber-300 shrink-0" />;
    }
    return <ArrowUp className="w-5 h-5 text-white shrink-0" />;
  };

  const renderTimeIcon = () => {
    if (dayNight.phaseLabel === 'Gece') return <Moon className="w-3.5 h-3.5 text-sky-300" />;
    if (dayNight.phaseLabel === 'Gün Batımı')
      return <Sunrise className="w-3.5 h-3.5 text-amber-400" />;
    return <Sun className="w-3.5 h-3.5 text-amber-300" />;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 w-full">
        {/* Top-Left: Active Delivery Card & Tablet Launcher */}
        <div className="flex items-start gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <div className="w-[144px] sm:w-[270px] rounded-2xl bg-[#11141B]/92 border border-white/12 p-2 sm:p-3 shadow-xl min-w-0">
            {activeDelivery && activeTarget ? (
              <>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-extrabold text-white shrink-0"
                      style={{ backgroundColor: activeDelivery.job.iconColor }}
                    >
                      {activeDelivery.job.shortCode}
                    </div>
                    {activeDelivery.job.isExpress && (
                      <span className="flex items-center gap-0.5 text-xs font-bold text-amber-400 font-mono-nums">
                        <Zap className="w-3.5 h-3.5" />
                        {formatTimer(activeDelivery.remainingSec)}
                      </span>
                    )}
                    {activeDelivery.job.isFragile && (
                      <span
                        className="flex items-center gap-0.5 text-[11px] font-semibold text-sky-300 tabular-nums"
                        title="Kırılacak kargo sağlığı"
                      >
                        <Wine className="w-3.5 h-3.5" />
                        %{Math.round(activeDelivery.cargoIntegrity)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-extrabold text-emerald-400 font-mono-nums whitespace-nowrap">
                    {formatMoneyTL(activeDelivery.job.baseReward)}
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div className="text-sm font-bold text-white truncate">
                    {activeDelivery.job.companyName}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 font-mono-nums shrink-0">
                    {completedSteps + 1}/{totalSteps}
                  </span>
                </div>

                <div className="text-xs text-slate-300 truncate">
                  {activeDelivery.phase === 'pickup' ? 'Alım: ' : 'Teslim: '}
                  {activeTarget.name}
                </div>

                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span className="truncate">{activeTarget.address}</span>
                  <span className="text-amber-300 font-semibold shrink-0 ml-1">
                    {formatDistance(telemetry.distanceToTargetM)}
                  </span>
                </div>
              </>
            ) : branchWaypoint ? (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#FACC15] truncate">
                    Şubeye Gidiliyor
                  </div>
                  <div className="text-xs text-white font-semibold truncate">
                    {branchWaypoint.name}
                  </div>
                  <div className="text-[11px] text-amber-300 font-mono-nums">
                    {formatDistance(telemetry.distanceToTargetM)}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenCareerTab();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#232836] hover:bg-[#31384B] text-white text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Kariyer
                </button>
              </div>
            ) : activeCareer === 'unemployed' ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs font-extrabold text-[#FACC15] truncate">
                    İşsiz · Serbest Sürüş
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 truncate">
                    {telemetry.districtName ?? districtInfo.name} · {telemetry.currentStreet}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenCareerTab();
                  }}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  İş Ara
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] sm:text-xs font-bold text-amber-400 truncate">
                    {CAREER_JOBS.find((c) => c.id === activeCareer)?.companyTitle ?? 'Aktif sipariş yok'}
                  </div>
                  <div className="text-[11px] sm:text-xs text-slate-300 truncate">
                    {telemetry.districtName ?? districtInfo.name} · {telemetry.currentStreet}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenTablet();
                  }}
                  className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  İş Al
                </button>
              </div>
            )}
          </div>

          {/* Tablet / Phone Button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTablet();
            }}
            aria-label="Kurye Tableti Aç"
            className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#11141B]/92 hover:bg-[#1B202B] border border-white/15 flex items-center justify-center text-white shadow-lg cursor-pointer shrink-0"
          >
            <Smartphone className="w-5 h-5 text-[#FACC15]" />
            {unreadMessages > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                {unreadMessages}
              </span>
            )}
          </button>
        </div>

        {/* Top-Center: Turkish Blue Street Navigation Sign (Amber on U-Turn) */}
        <div
          className={`hidden md:flex items-center gap-2.5 px-3.5 py-2 rounded-xl border-2 shadow-xl max-w-[300px] ${
            telemetry.guidance.direction === 'uturn'
              ? 'bg-[#B45309] border-amber-300'
              : 'bg-[#1D4ED8] border-white/85'
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            {renderTurnIcon()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white tracking-wide truncate">
              {telemetry.guidance.streetName}
            </div>
            <div
              className={`text-[11px] font-semibold tabular-nums truncate ${
                telemetry.guidance.direction === 'uturn' ? 'text-amber-100' : 'text-blue-100'
              }`}
            >
              {telemetry.guidance.label}
            </div>
          </div>
        </div>

        {/* Top-Right: Money/Level + Time/Utilities + Circular Minimap + Pinned Speed & Fuel Dock */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0 w-[156px] sm:w-auto overflow-visible">
          <div className="flex flex-col sm:flex-row items-end sm:items-start gap-1.5 sm:gap-2.5 pointer-events-auto">
            <div className="flex flex-col items-end gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#11141B]/92 border border-white/12 shadow-lg">
                <span
                  className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#1E2430] border border-white/20 text-[11px] sm:text-xs font-extrabold text-white flex items-center justify-center tabular-nums"
                  title="Kurye Seviyesi"
                >
                  {level}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-emerald-400 font-mono-nums whitespace-nowrap">
                  {formatMoneyTL(money)}
                </span>
                <span
                  data-testid="game-clock"
                  className="inline-flex items-center gap-1 pl-1.5 sm:pl-2 border-l border-white/12 text-[10.5px] sm:text-[11px] font-semibold text-slate-200 font-mono-nums whitespace-nowrap"
                >
                  {telemetry.isRaining ? (
                    <CloudRain className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-400" />
                  ) : (
                    renderTimeIcon()
                  )}
                  {displayClock}
                </span>
              </div>

              <div className="flex items-center flex-wrap justify-end max-w-[144px] sm:max-w-none gap-1 sm:gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="open-full-map-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenFullMap();
                  }}
                  aria-label="Antalya Haritasını Aç"
                  title="Tam Şehir Haritası [M]"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11141B]/90 hover:bg-[#1E2430] border border-white/12 flex items-center justify-center text-sky-300 cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-open-phase3-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenPhase3Modal();
                  }}
                  aria-label="Dış İlçeler ve Şehirlerarası Lojistik Terminali"
                  title="Antalya Dış İlçeler & Şehirlerarası Lojistik Ağı (D400 / D650)"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11141B]/90 hover:bg-[#1E2430] border border-sky-400/35 flex items-center justify-center text-emerald-400 cursor-pointer"
                >
                  <Signpost className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenSettings();
                  }}
                  aria-label="Ayarları Aç"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11141B]/90 hover:bg-[#1E2430] border border-white/12 flex items-center justify-center text-[#FACC15] cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                {!telemetry.isOnFoot && (
                  <>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onToggleHeadlights();
                      }}
                      aria-label="Farları Aç/Kapat"
                      title="Farlar [L]"
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                        telemetry.headlightsOn
                          ? 'bg-[#FACC15] border-[#FACC15] text-slate-950 shadow-lg'
                          : 'bg-[#11141B]/90 hover:bg-[#1E2430] border-white/12 text-slate-300'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    {!isMotorcycle && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onToggleWipers();
                        }}
                        aria-label="Silecekleri Aç/Kapat"
                        title="Silecekler [K]"
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                          telemetry.wipersOn
                            ? 'bg-sky-400 border-sky-400 text-slate-950 shadow-lg'
                            : 'bg-[#11141B]/90 hover:bg-[#1E2430] border-white/12 text-slate-300'
                        }`}
                      >
                        <Wind className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCycleCamera();
                  }}
                  aria-label={`Kamera Açısı (${
                    cameraMode === 'pov'
                      ? 'POV'
                      : cameraMode === 'hood'
                      ? 'Kaput'
                      : cameraMode === 'far'
                      ? 'Uzak'
                      : 'Takip'
                  })`}
                  title="Kamera Açısı Değiştir [C]"
                  className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    cameraMode === 'pov'
                      ? 'bg-[#FACC15] border-[#FACC15] text-slate-950 shadow-lg'
                      : 'bg-[#11141B]/90 hover:bg-[#1E2430] border-white/12 text-slate-200'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline text-[10px] font-extrabold uppercase tracking-wide">
                    {cameraMode === 'pov'
                      ? 'POV'
                      : cameraMode === 'hood'
                      ? 'KAPUT'
                      : cameraMode === 'far'
                      ? 'UZAK'
                      : 'TAKİP'}
                  </span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11141B]/90 hover:bg-[#1E2430] border border-white/12 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTogglePause();
                  }}
                  aria-label="Oyunu Duraklat"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11141B]/90 hover:bg-[#1E2430] border border-white/12 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>

            <div className="hidden sm:block">
              <Minimap
                playerX={telemetry.x}
                playerZ={telemetry.z}
                heading={telemetry.heading}
                routePoints={telemetry.routePoints}
                targetPoint={
                  activeTarget
                    ? { x: activeTarget.x, z: activeTarget.z }
                    : branchWaypoint
                    ? { x: branchWaypoint.x, z: branchWaypoint.z }
                    : null
                }
                distanceLabel={
                  activeTarget || branchWaypoint
                    ? formatDistance(telemetry.distanceToTargetM)
                    : (telemetry.districtName ?? districtInfo.name)
                }
                fullView={minimapFullView}
                rentedApartmentId={rentedApartmentId}
                onToggleFullView={onToggleMinimapView}
                onExpandMap={onOpenFullMap}
              />
            </div>
          </div>

          {/* Pinned Speedometer & Fuel Instrument Dock (Unobstructed Top-Right Slot) */}
          <div
            data-testid="speed-fuel-dock"
            className="pointer-events-none w-max flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-2xl bg-[#11141B]/90 border border-white/12 shadow-xl"
          >
            {telemetry.isOnFoot ? (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#FACC15]">
                <Footprints className="w-4 h-4 shrink-0" />
                <span data-testid="onfoot-badge" className="whitespace-nowrap">
                  {telemetry.isSprinting ? 'Koşuyor' : 'Yaya Modu'}
                  {telemetry.carryingPackage ? ' · Paket' : ''}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white border-[2.5px] border-red-600 flex items-center justify-center text-[10px] sm:text-[11px] font-extrabold text-slate-950 font-mono-nums shrink-0"
                    title="Hız Limiti"
                  >
                    {telemetry.speedLimitKmh}
                  </div>
                  <div className="flex items-baseline gap-1 min-w-[52px] sm:min-w-[62px]">
                    <span
                      data-testid="speed-value"
                      className={`text-lg sm:text-xl font-extrabold font-mono-nums leading-none ${
                        telemetry.speedKmh > telemetry.speedLimitKmh + 10
                          ? 'text-amber-400'
                          : 'text-white'
                      }`}
                    >
                      {telemetry.speedKmh}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">km/sa</span>
                  </div>
                  <div
                    data-testid="gear-badge"
                    title={transmissionMode === 'manual' ? 'Manuel Vites [Q/R]' : 'Otomatik Vites'}
                    className={`px-2 py-0.5 rounded-lg border text-xs font-extrabold font-mono-nums leading-tight ${
                      telemetry.gear === -1
                        ? 'bg-red-500/20 border-red-400/50 text-red-300'
                        : telemetry.gear === 0
                        ? 'bg-slate-700/60 border-white/15 text-slate-200'
                        : 'bg-[#FACC15]/15 border-[#FACC15]/50 text-[#FACC15]'
                    }`}
                  >
                    {getGearLabel(telemetry.gear)}
                  </div>
                </div>

                <div className="w-px h-5 bg-white/15 shrink-0" />

                <div data-testid="fuel-gauge" className="flex items-center gap-1.5 sm:gap-2">
                  <Fuel
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                      lowFuel ? 'text-red-400' : fuelPct < 35 ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  />
                  <div className="w-12 sm:w-16 h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        lowFuel ? 'bg-red-500' : fuelPct < 35 ? 'bg-amber-400' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${fuelPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-slate-200 font-mono-nums whitespace-nowrap">
                    {Math.round(telemetry.fuelL)} l
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Compact Survival Needs (Açlık, Susuzluk, Enerji) + Held Consumable Quick-Use */}
          <div
            data-testid="survival-dock"
            className="pointer-events-auto w-max max-w-[calc(100vw-20px)] flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1.5 rounded-2xl bg-[#11141B]/90 border border-white/12 shadow-lg"
          >
            <div className="flex items-center gap-1" title={`Açlık: %${Math.round(hunger)}`}>
              <Utensils
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${hunger < 25 ? 'text-red-400' : 'text-amber-400'}`}
              />
              <div className="w-7 sm:w-10 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    hunger < 25 ? 'bg-red-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, hunger))}%` }}
                />
              </div>
              <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-300 font-mono-nums">
                %{Math.round(hunger)}
              </span>
            </div>

            <div className="w-px h-3.5 bg-white/12 shrink-0" />

            <div className="flex items-center gap-1" title={`Susuzluk: %${Math.round(thirst)}`}>
              <Droplets
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${thirst < 25 ? 'text-red-400' : 'text-sky-400'}`}
              />
              <div className="w-7 sm:w-10 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    thirst < 25 ? 'bg-red-500' : 'bg-sky-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, thirst))}%` }}
                />
              </div>
              <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-300 font-mono-nums">
                %{Math.round(thirst)}
              </span>
            </div>

            <div className="w-px h-3.5 bg-white/12 shrink-0" />

            <div className="flex items-center gap-1" title={`Enerji: %${Math.round(energy)}`}>
              <Battery
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${energy < 25 ? 'text-red-400' : 'text-emerald-400'}`}
              />
              <div className="w-7 sm:w-10 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    energy < 25 ? 'bg-red-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, energy))}%` }}
                />
              </div>
              <span className="text-[9.5px] sm:text-[10px] font-bold text-slate-300 font-mono-nums">
                %{Math.round(energy)}
              </span>
            </div>

            {heldProduct && heldItemUses > 0 && (
              <>
                <div className="w-px h-3.5 bg-white/12 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="consume-held-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onConsumeHeldItem();
                  }}
                  title="Elindeki ürünü kullan [G]"
                  className="px-2 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Coffee className="w-3 h-3" />
                  <span>{heldProduct.name.split(' ')[0]} İç/Ye [G]</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* CONTEXT PROMPT BANNER */}
      <div className="flex flex-col items-center gap-2 pointer-events-none">
        {telemetry.nearHighwayExit && (
          <div
            data-testid="highway-exit-banner"
            className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-emerald-800/95 border-2 border-white/85 text-white text-xs font-extrabold shadow-xl"
          >
            <Signpost className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span>Şehirler Arası Çıkış · {telemetry.nearHighwayExit}</span>
          </div>
        )}

        {telemetry.nearMallName && !telemetry.nearClosedNotice && !telemetry.insideShopId && !telemetry.insideApartmentId && (
          <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#11141B]/90 border border-amber-400/45 text-[11px] font-extrabold text-amber-300 shadow-lg">
            <Store className="w-3.5 h-3.5" />
            <span>{telemetry.nearMallName}</span>
          </div>
        )}

        {telemetry.nearClosedNotice ? (
          <div
            data-testid="closed-notice-banner"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#181216]/95 border border-red-400/55 text-red-200 font-extrabold text-xs sm:text-sm shadow-2xl"
          >
            <Lock className="w-4 h-4 text-red-400 shrink-0" />
            <span>{telemetry.nearClosedNotice}</span>
          </div>
        ) : telemetry.insideShopId ? (
          telemetry.nearInteriorZone === 'shelf' ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onActionInteract();
              }}
              className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Reyon &amp; Soğuk Dolap · Alışveriş Yap [E]
            </button>
          ) : telemetry.nearInteriorZone === 'cashier' ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onActionInteract();
              }}
              className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
            >
              <Briefcase className="w-4 h-4" />
              Kasa · Vardiya Çalış [E]
            </button>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#11141B]/92 border border-white/15 text-xs text-white font-bold shadow-xl">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{telemetry.insideShopName} · Reyona veya kasaya yürü</span>
            </div>
          )
        ) : telemetry.insideApartmentId ? (
          telemetry.nearApartmentZone === 'bed' ? (
            <button
              type="button"
              tabIndex={-1}
              data-testid="sleep-bed-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onActionInteract();
              }}
              className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
            >
              <BedDouble className="w-4 h-4" />
              Yatağa Yat &amp; Uyu (%100 Enerji) [E]
            </button>
          ) : telemetry.nearApartmentZone === 'neighbor' ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onActionInteract();
              }}
              className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
            >
              <Handshake className="w-4 h-4" />
              Komşu ile Selamlaş [E]
            </button>
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#11141B]/92 border border-white/15 text-xs text-white font-bold shadow-xl">
              <Building2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{telemetry.insideApartmentName} · İçeride Geziniyorsun</span>
            </div>
          )
        ) : telemetry.nearTargetZone && activeDelivery ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <PackageCheck className="w-4 h-4" />
            {activeDelivery.phase === 'pickup'
              ? 'Paketi Teslim Al [E]'
              : 'Siparişi Teslim Et [E]'}
          </button>
        ) : telemetry.insideAutoShowroom || telemetry.nearAutoShowroom ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-showroom-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Car className="w-4 h-4" />
            {telemetry.nearShowroomVehicleId
              ? `07 Oto Galeri · ${VEHICLE_MAP[telemetry.nearShowroomVehicleId].name} İncele & Pazarlık [E]`
              : '07 Akdeniz Oto Galeri · Podyum Araçları & Pazarlık [E]'}
          </button>
        ) : telemetry.insideSanayiWorkshop || telemetry.nearSanayiWorkshop ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-sanayi-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-400 hover:bg-orange-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            {telemetry.nearSanayiZone === 'boya_modifiye'
              ? 'Akdeniz Sanayi · Boya, Cam Filmi & Özel Plaka [E]'
              : telemetry.nearSanayiZone === 'yikama'
              ? 'Akdeniz Sanayi · Köpüklü Oto Yıkama (90 ₺) [E]'
              : 'Akdeniz Sanayi · Oto Ekspertiz & Tamir Lifti [E]'}
          </button>
        ) : telemetry.insideMallId || (telemetry.nearMallName && !telemetry.nearClosedNotice) ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-mall-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>
              {telemetry.insideMallName || telemetry.nearMallName} · Yemek Katı, TeknoAkdeniz &amp; Dekorasyon [E]
            </span>
          </button>
        ) : telemetry.nearOuterHubId ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-outer-hub-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Signpost className="w-4 h-4" />
            <span>
              {telemetry.nearOuterHubName} · Dış İlçe Seferleri, Yöresel Mola &amp; Şehirlerarası Konvoy [E]
            </span>
          </button>
        ) : telemetry.nearHighwayRestStop ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="highway-rest-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Coffee className="w-4 h-4" />
            {telemetry.nearHighwayRestStop} · Çay-Tost Molası &amp; Yıkama (65 ₺) [E]
          </button>
        ) : telemetry.nearRealEstateOffice ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            07 Akdeniz Emlak · Görüş &amp; Pazarlık Yap [E]
          </button>
        ) : telemetry.nearApartmentId ? (
          telemetry.isOnFoot ? (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#11141B]/92 border border-sky-400/50 text-sky-200 font-extrabold text-xs shadow-xl">
              <Home className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{telemetry.nearApartmentName} · Cam Lobi Kapısı Açık, İçeri Yürü</span>
            </div>
          ) : (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOnFoot();
              }}
              className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs shadow-2xl cursor-pointer"
            >
              <Home className="w-4 h-4" />
              {telemetry.nearApartmentName} · İn &amp; İçeri Yürü [F]
            </button>
          )
        ) : telemetry.nearShopId ? (
          telemetry.isOnFoot ? (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#11141B]/92 border border-emerald-400/50 text-emerald-200 font-extrabold text-xs shadow-xl">
              <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{telemetry.nearShopName} · Kapı Açık, İçeri Yürü</span>
            </div>
          ) : (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOnFoot();
              }}
              className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs shadow-2xl cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {telemetry.nearShopName} · İn &amp; İçeri Yürü [F]
            </button>
          )
        ) : telemetry.nearCareerBranchId && telemetry.nearCareerBranchId !== activeCareer ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Briefcase className="w-4 h-4" />
            {telemetry.nearCareerBranchName} · İşe Başvur (+150 ₺) [E]
          </button>
        ) : telemetry.nearFuelStation ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onActionInteract();
            }}
            className="pointer-events-auto flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-2xl cursor-pointer"
          >
            <Fuel className="w-4 h-4" />
            07 Akaryakıt · Depoyu Doldur [E]
          </button>
        ) : telemetry.isOnFoot && telemetry.nearVehicle ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleOnFoot();
            }}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[#11141B]/95 border border-[#FACC15]/70 text-[#FACC15] font-extrabold text-xs shadow-2xl cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Araca Bin [F]
          </button>
        ) : lowFuel && !telemetry.isOnFoot ? (
          <div className="px-4 py-1.5 rounded-lg bg-red-600/95 text-white text-xs font-bold shadow-lg">
            Yakıt azaldı! 07 Akaryakıt istasyonuna uğra veya Tabletten Yol Yardımı çağır.
          </div>
        ) : null}
      </div>

      {/* BOTTOM AREA (Completely open center for road, car & POV steering wheel) */}
      <div className="flex items-end justify-between gap-2 w-full">
        {/* Bottom-Left: Active Control Scheme (Buttons / Wheel / Joystick) */}
        <SteeringControls
          scheme={controlScheme}
          isOnFoot={telemetry.isOnFoot}
          touchInputsRef={touchInputsRef}
        />

        {/* Bottom-Right: İn/Bin Button + Pedals (or Walk Forward/Back when on foot) */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto">
            {!telemetry.insideShopId && !telemetry.insideApartmentId && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleOnFoot();
                }}
                aria-label={telemetry.isOnFoot ? 'Araca Bin' : 'Arabadan İn'}
                className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 shadow-xl cursor-pointer transition-colors ${
                  telemetry.isOnFoot
                    ? 'bg-[#FACC15] border-[#FACC15] text-slate-950'
                    : 'bg-[#11141B]/92 hover:bg-[#1D222E] border-white/20 text-white'
                }`}
              >
                {telemetry.isOnFoot ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Bin</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-4 h-4" />
                    <span>İn</span>
                  </>
                )}
              </button>
            )}

            {telemetry.isOnFoot ? (
              <div className="flex items-end gap-1.5 sm:gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Hızlı Koş"
                  onPointerDown={() => setTouch({ sprint: true })}
                  onPointerUp={() => setTouch({ sprint: false })}
                  onPointerLeave={() => setTouch({ sprint: false })}
                  onPointerCancel={() => setTouch({ sprint: false })}
                  className="px-3 h-12 rounded-2xl bg-[#11141B]/92 active:bg-[#FACC15] active:text-slate-950 border border-white/18 text-[11px] font-extrabold text-[#FACC15] shadow-xl cursor-pointer"
                >
                  KOŞ
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Geri Yürü"
                  onPointerDown={() => setTouch({ brake: 1 })}
                  onPointerUp={() => setTouch({ brake: 0 })}
                  onPointerLeave={() => setTouch({ brake: 0 })}
                  onPointerCancel={() => setTouch({ brake: 0 })}
                  className="w-14 h-14 rounded-2xl bg-[#11141B]/92 active:bg-slate-700 border border-white/18 flex items-center justify-center text-white shadow-xl cursor-pointer"
                >
                  <ArrowDown className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="İleri Yürü"
                  onPointerDown={() => setTouch({ throttle: 1 })}
                  onPointerUp={() => setTouch({ throttle: 0 })}
                  onPointerLeave={() => setTouch({ throttle: 0 })}
                  onPointerCancel={() => setTouch({ throttle: 0 })}
                  className="w-14 h-18 rounded-2xl bg-[#11141B]/92 active:bg-emerald-600 border border-white/18 flex flex-col items-center justify-center gap-0.5 text-white shadow-xl cursor-pointer"
                >
                  <ArrowUp className="w-6 h-6" />
                  <span className="text-[10px] font-extrabold">YÜRÜ</span>
                </button>
              </div>
            ) : (
              <div className="flex items-end gap-1.5 sm:gap-2">
                {transmissionMode === 'manual' && (
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Vites Yükselt"
                      title="Vites Yükselt [R]"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onShiftGear(1);
                      }}
                      className="w-11 h-10 rounded-xl bg-[#11141B]/92 hover:bg-[#1E2430] active:bg-[#FACC15] active:text-slate-950 border border-[#FACC15]/55 flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-[#FACC15] shadow-xl cursor-pointer"
                    >
                      <span>V+</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Vites Düşür"
                      title="Vites Düşür [Q]"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onShiftGear(-1);
                      }}
                      className="w-11 h-10 rounded-xl bg-[#11141B]/92 hover:bg-[#1E2430] active:bg-[#FACC15] active:text-slate-950 border border-white/25 flex items-center justify-center gap-0.5 text-[11px] font-extrabold text-white shadow-xl cursor-pointer"
                    >
                      <span>V-</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="El Freni"
                  onPointerDown={() => setTouch({ handbrake: true })}
                  onPointerUp={() => setTouch({ handbrake: false })}
                  onPointerLeave={() => setTouch({ handbrake: false })}
                  onPointerCancel={() => setTouch({ handbrake: false })}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#11141B]/92 active:bg-red-600 border border-white/20 flex items-center justify-center text-sm font-extrabold text-white shadow-xl cursor-pointer"
                >
                  P
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Fren ve Geri Vites"
                  onPointerDown={() => setTouch({ brake: 1 })}
                  onPointerUp={() => setTouch({ brake: 0 })}
                  onPointerLeave={() => setTouch({ brake: 0 })}
                  onPointerCancel={() => setTouch({ brake: 0 })}
                  className="w-13 h-15 sm:w-16 sm:h-18 rounded-2xl bg-[#11141B]/92 active:bg-red-600 border border-white/18 flex flex-col items-center justify-center gap-1 text-white shadow-xl cursor-pointer"
                >
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider">
                    FREN
                  </span>
                  <div className="flex gap-1 opacity-45">
                    <span className="w-0.5 h-3 bg-white rounded-full" />
                    <span className="w-0.5 h-3 bg-white rounded-full" />
                    <span className="w-0.5 h-3 bg-white rounded-full" />
                  </div>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Gaz Pedalı"
                  onPointerDown={() => setTouch({ throttle: 1 })}
                  onPointerUp={() => setTouch({ throttle: 0 })}
                  onPointerLeave={() => setTouch({ throttle: 0 })}
                  onPointerCancel={() => setTouch({ throttle: 0 })}
                  className="w-13 h-20 sm:w-16 sm:h-24 rounded-2xl bg-[#11141B]/92 active:bg-emerald-600 border border-white/18 flex flex-col items-center justify-center gap-1.5 text-white shadow-xl cursor-pointer"
                >
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider">
                    GAZ
                  </span>
                  <div className="flex gap-1 opacity-50">
                    <span className="w-0.5 h-5 bg-white rounded-full" />
                    <span className="w-0.5 h-5 bg-white rounded-full" />
                    <span className="w-0.5 h-5 bg-white rounded-full" />
                    <span className="w-0.5 h-5 bg-white rounded-full" />
                  </div>
                </button>
              </div>
            )}
          </div>
      </div>
    </div>
  );
};
