import React, { useEffect, useState } from 'react';
import {
  Building2,
  Car,
  CheckCircle2,
  Droplets,
  Gauge,
  Handshake,
  Palette,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import {
  AUTO_SHOWROOM,
  PAINT_PALETTE,
  RIM_PALETTE,
  SANAYI_WORKSHOP,
  VEHICLE_MAP,
  VEHICLES,
  WINDOW_TINT_PALETTE,
} from '../game/antalyaData';
import {
  ANTALYA_AUTO_GALLERIES,
  ANTALYA_SANAYI_COMPLEXES,
  SANAYI_SPECIALIST_SHOPS,
} from '../game/buildings/buildingsData';
import {
  getGalleryById,
  getGalleryVehiclePricing,
  getVehicleRepairCost,
} from '../game/rules';
import { CompanyState, SanayiShopId, VehicleId, WindowTintId } from '../game/types';

interface AutoShowroomModalProps {
  open: boolean;
  initialVehicleId?: VehicleId;
  initialGalleryId?: string | null;
  company: CompanyState;
  onClose: () => void;
  onNegotiate: (vehicleId: VehicleId, galleryId?: string | null) => void;
  onBuyOrSelect: (vehicleId: VehicleId, galleryId?: string | null) => void;
}

export const AutoShowroomModal: React.FC<AutoShowroomModalProps> = ({
  open,
  initialVehicleId,
  initialGalleryId,
  company,
  onClose,
  onNegotiate,
  onBuyOrSelect,
}) => {
  const [selectedId, setSelectedId] = useState<VehicleId>(
    initialVehicleId || company.activeVehicleId
  );
  const [activeGalleryId, setActiveGalleryId] = useState<string>(
    initialGalleryId || AUTO_SHOWROOM.id
  );

  useEffect(() => {
    if (open && initialVehicleId) {
      setSelectedId(initialVehicleId);
    }
  }, [open, initialVehicleId]);

  useEffect(() => {
    if (open) {
      setActiveGalleryId(initialGalleryId || AUTO_SHOWROOM.id);
    }
  }, [open, initialGalleryId]);

  if (!open) return null;

  const activeGallery = getGalleryById(activeGalleryId);
  const maxBargainPct = activeGallery.maxBargainDiscountPct ?? 15;
  const visibleVehicles = activeGallery.availableVehicles?.length
    ? VEHICLES.filter((v) => activeGallery.availableVehicles?.includes(v.id))
    : VEHICLES;

  const tierBadge =
    activeGallery.tier === 'small_esnaf'
      ? 'Küçük Esnaf · %18 Ucuz 2. El'
      : activeGallery.tier === 'large_luxury'
      ? 'Büyük VIP Plaza · Ücretsiz Sv.1 Modifiye'
      : 'Orta Esnaf · Podyum Showroom';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5"
      data-testid="auto-showroom-modal"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900/95 border border-slate-700/80 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/90 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                  {activeGallery.name}
                </h2>
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {activeGallery.district} · {tierBadge}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Galeri Yetkilisi: <span className="text-slate-200 font-semibold">{activeGallery.dealerName}</span> · {activeGallery.address}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-right">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
                Bakiye
              </div>
              <div className="text-sm font-extrabold font-mono text-emerald-300">
                {company.money.toLocaleString('tr-TR')} ₺
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              data-testid="close-showroom-modal"
              className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              aria-label="Galeriyi Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3-Tier Gallery Switcher */}
        <div className="px-5 py-2.5 bg-slate-950/70 border-b border-slate-800/90 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {ANTALYA_AUTO_GALLERIES.map((gal) => {
            const selected = gal.id === activeGallery.id;
            const shortLabel =
              gal.tier === 'small_esnaf'
                ? 'Küçük Esnaf (%18 Ucuz · %22 Pazarlık)'
                : gal.tier === 'large_luxury'
                ? 'VIP Büyük Plaza (+Sv.1 Motor/Süspansiyon)'
                : 'Orta Galeri (Standart Podyum · %15 Pazarlık)';
            return (
              <button
                key={gal.id}
                type="button"
                onClick={() => setActiveGalleryId(gal.id)}
                data-testid={`showroom-gallery-${gal.id}`}
                className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-amber-500/15 border-amber-400/70 text-white'
                    : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-extrabold truncate">{gal.name.split(' · ')[0]}</div>
                <div className="text-[10.5px] text-amber-300/90 font-semibold truncate">{shortLabel}</div>
              </button>
            );
          })}
        </div>

        {/* Dealer Welcome Banner */}
        <div className="px-5 py-3 bg-gradient-to-r from-amber-500/10 via-slate-900 to-blue-500/10 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <Handshake className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-amber-300">{activeGallery.dealerName.split(' · ')[0]}:</strong>{' '}
              {activeGallery.tier === 'small_esnaf'
                ? `"Esnaf işi uygun fiyat bizde! Piyasanın %18 altında fiyat ve %${maxBargainPct}'ye varan pazarlık payımız var."`
                : activeGallery.tier === 'large_luxury'
                ? `"VIP Plazamızdan alınan her araç Sv.1 Motor + Süspansiyon paketiyle ve %${maxBargainPct} filo indirimiyle teslim edilir!"`
                : `"Hoş geldin! Tüm araçlarımız ekspertiz garantilidir. Nakit alımda %${maxBargainPct} sıkı pazarlık indirimimiz mevcut!"`}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            Sahip Olunan Araç: {company.ownedVehicles.length} / {VEHICLES.length}
          </span>
        </div>

        {/* Showroom Podium Vehicle Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleVehicles.map((veh) => {
            const isOwned = company.ownedVehicles.includes(veh.id);
            const isCurrent = company.activeVehicleId === veh.id;
            const isSelected = selectedId === veh.id;
            const pricing = getGalleryVehiclePricing(company, veh.id, activeGallery.id);
            const discountPct = pricing.discountPct;
            const effectivePrice = pricing.finalPriceTL;
            const customPlate = company.customPlateByVehicle[veh.id] || veh.plate;

            return (
              <div
                key={veh.id}
                onClick={() => setSelectedId(veh.id)}
                data-testid={`showroom-card-${veh.id}`}
                className={`rounded-xl p-4 border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-950/35 border-emerald-500/60 shadow-lg shadow-emerald-950/30'
                    : isSelected
                    ? 'bg-slate-800/90 border-amber-400/70 shadow-lg'
                    : 'bg-slate-900/85 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        veh.vehicleKind === 'moto'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                      }`}
                    >
                      {veh.vehicleKind === 'moto' ? 'Kurye Motosikleti' : 'Otomobil & Ticari'}
                    </span>

                    {isCurrent ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[10px] font-extrabold">
                        AKTİF SÜRÜŞTE
                      </span>
                    ) : isOwned ? (
                      <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-300 text-[10px] font-bold">
                        GARAJDA MEVCUT
                      </span>
                    ) : discountPct > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 text-rose-200 text-[10px] font-extrabold">
                        -%{discountPct} PAZARLIKLI
                      </span>
                    ) : pricing.includesFreeLevel1Tune ? (
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px] font-bold">
                        VIP +SV.1 MODİFİYE
                      </span>
                    ) : activeGallery.tier === 'small_esnaf' ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold">
                        ESNAF FIRSAT 2. EL
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 text-[10px] font-mono">
                        SIFIR KM PODYUM
                      </span>
                    )}
                  </div>

                  {/* Vehicle Name & TR Plate */}
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-base font-extrabold text-white">{veh.name}</h3>
                    <span className="px-2 py-0.5 rounded bg-white text-slate-950 font-mono font-extrabold text-[11px] border-l-4 border-blue-600 shadow-xs">
                      {customPlate}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mb-3">{veh.subtitle}</p>

                  {/* Stats */}
                  <div className="space-y-1.5 text-[11px] bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5 text-sky-400" /> Maks. Hız
                      </span>
                      <span className="font-mono font-bold text-slate-200">{veh.baseTopSpeedKmh} km/s</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Kargo Hacmi</span>
                      <span className="font-mono font-bold text-slate-200">{veh.baseCargoM3} m³</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Kırılgan Kargo Koruma</span>
                      <span className="font-mono font-bold text-emerald-300">%{veh.baseFragilityProtect}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Depo Kapasitesi</span>
                      <span className="font-mono font-bold text-slate-200">{veh.baseFuelLiters} L</span>
                    </div>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  {!isOwned ? (
                    <>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5 text-amber-400" /> Galeri Fiyatı:
                        </span>
                        <div className="text-right">
                          {(discountPct > 0 || pricing.galleryPriceTL !== veh.price) && (
                            <span className="text-xs text-slate-500 line-through font-mono mr-2">
                              {veh.price.toLocaleString('tr-TR')} ₺
                            </span>
                          )}
                          <span className="text-base font-extrabold font-mono text-amber-300">
                            {effectivePrice.toLocaleString('tr-TR')} ₺
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNegotiate(veh.id, activeGallery.id);
                          }}
                          disabled={discountPct >= maxBargainPct}
                          data-testid={`showroom-negotiate-${veh.id}`}
                          className={`px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                            discountPct >= maxBargainPct
                              ? 'bg-slate-800/50 border-slate-700/50 text-slate-500 cursor-not-allowed'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
                          }`}
                        >
                          <Handshake className="w-3.5 h-3.5" />
                          {discountPct >= maxBargainPct
                            ? 'Maks. İndirim'
                            : discountPct === 0
                            ? `Pazarlık (Maks %${maxBargainPct})`
                            : `Sıkı Pazarlık (%${discountPct})`}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onBuyOrSelect(veh.id, activeGallery.id);
                          }}
                          data-testid={`showroom-buy-${veh.id}`}
                          className="px-2.5 py-2 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors cursor-pointer"
                        >
                          Satın Al & Bin
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBuyOrSelect(veh.id, activeGallery.id);
                      }}
                      disabled={isCurrent}
                      data-testid={`showroom-select-${veh.id}`}
                      className={`w-full py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isCurrent ? 'Şu An Kullandığın Araç' : 'Kokpite Geç & Bu Aracı Kullan'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SanayiWorkshopModalProps {
  open: boolean;
  initialZone?: 'ekspertiz' | 'boya_modifiye' | 'yikama' | 'dukkanlar';
  initialComplexId?: string | null;
  company: CompanyState;
  onClose: () => void;
  onRepairVehicle: () => void;
  onWashVehicle: () => void;
  onPerformShopService: (shopId: SanayiShopId) => void;
  onSelectPaint: (hex: string) => void;
  onSelectRim: (hex: string) => void;
  onSelectTint: (tintId: WindowTintId) => void;
  onApplyCustomPlate: (plateText: string) => void;
}

export const SanayiWorkshopModal: React.FC<SanayiWorkshopModalProps> = ({
  open,
  initialZone = 'ekspertiz',
  initialComplexId,
  company,
  onClose,
  onRepairVehicle,
  onWashVehicle,
  onPerformShopService,
  onSelectPaint,
  onSelectRim,
  onSelectTint,
  onApplyCustomPlate,
}) => {
  const [activeTab, setActiveTab] = useState<'ekspertiz' | 'boya_modifiye' | 'yikama' | 'dukkanlar'>(initialZone);
  const [activeComplexId, setActiveComplexId] = useState<string>(
    initialComplexId || SANAYI_WORKSHOP.id
  );
  const currentVeh = VEHICLE_MAP[company.activeVehicleId];
  const currentPlate =
    company.customPlateByVehicle[company.activeVehicleId] || currentVeh.plate;
  const [plateInput, setPlateInput] = useState(currentPlate);

  useEffect(() => {
    if (open && initialZone) {
      setActiveTab(initialZone);
    }
  }, [open, initialZone]);

  useEffect(() => {
    if (open) {
      setActiveComplexId(initialComplexId || SANAYI_WORKSHOP.id);
    }
  }, [open, initialComplexId]);

  useEffect(() => {
    setPlateInput(
      company.customPlateByVehicle[company.activeVehicleId] ||
        VEHICLE_MAP[company.activeVehicleId].plate
    );
  }, [company.activeVehicleId, company.customPlateByVehicle]);

  if (!open) return null;

  const activeComplex =
    ANTALYA_SANAYI_COMPLEXES.find((c) => c.id === activeComplexId) ?? SANAYI_WORKSHOP;
  const healthPct = company.vehicleHealthByVehicle[company.activeVehicleId] ?? 100;
  const dirtPct = company.vehicleDirtByVehicle[company.activeVehicleId] ?? 0;
  const cleanPct = Math.max(0, 100 - dirtPct);
  const repairCost = getVehicleRepairCost(company);
  const activePaintHex =
    company.customPaintByVehicle[company.activeVehicleId] || currentVeh.bodyColor;
  const activeRimHex = company.customRimByVehicle[company.activeVehicleId] || '#CBD5E1';
  const activeTintId = company.customTintByVehicle[company.activeVehicleId] || 'clear';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5"
      data-testid="sanayi-workshop-modal"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900/95 border border-slate-700/80 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/90 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-orange-300 shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                  {activeComplex.name}
                </h2>
                <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {activeComplex.district} · {activeComplex.shopCount ?? 6} Uzman Dükkan
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Başusta: <span className="text-slate-200 font-semibold">{activeComplex.masterName}</span> · Aktif Araç:{' '}
                <strong className="text-white">{currentVeh.name}</strong> ({currentPlate}) · Kondisyon:{' '}
                <strong className="text-emerald-300">%{healthPct}</strong> · Temizlik:{' '}
                <strong className="text-sky-300">%{cleanPct}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-right">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold">
                Bakiye
              </div>
              <div className="text-sm font-extrabold font-mono text-emerald-300">
                {company.money.toLocaleString('tr-TR')} ₺
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              data-testid="close-sanayi-modal"
              className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              aria-label="Sanayiyi Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Antalya Sanayi Complex Selector */}
        <div className="px-5 py-2.5 bg-slate-950/75 border-b border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {ANTALYA_SANAYI_COMPLEXES.map((cx) => {
            const active = cx.id === activeComplex.id;
            return (
              <button
                key={cx.id}
                type="button"
                onClick={() => setActiveComplexId(cx.id)}
                data-testid={`sanayi-complex-${cx.id}`}
                className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-500/15 border-orange-400/70 text-white'
                    : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold truncate">
                  <Building2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span className="truncate">{cx.name.split(' · ')[0]}</span>
                </div>
                <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                  {cx.district.toUpperCase()} · {cx.shopCount ?? 6} Dükkanlı Sanayi Sitesi
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 Station Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={() => setActiveTab('ekspertiz')}
            data-testid="sanayi-tab-ekspertiz"
            className={`py-3 px-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'ekspertiz'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            1. Ekspertiz & Tamir
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('boya_modifiye')}
            data-testid="sanayi-tab-boya"
            className={`py-3 px-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'boya_modifiye'
                ? 'border-blue-400 text-blue-300 bg-blue-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0" />
            2. Boya · Cam · Plaka
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('yikama')}
            data-testid="sanayi-tab-yikama"
            className={`py-3 px-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'yikama'
                ? 'border-sky-400 text-sky-300 bg-sky-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Droplets className="w-4 h-4 shrink-0" />
            3. Köpüklü Yıkama
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dukkanlar')}
            data-testid="sanayi-tab-dukkanlar"
            className={`py-3 px-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'dukkanlar'
                ? 'border-orange-400 text-orange-300 bg-orange-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Store className="w-4 h-4 shrink-0" />
            4. 6 Uzman Dükkan
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {activeTab === 'ekspertiz' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
                    Hidrolik Lift · TSE Garantili Ekspertiz Raporu
                  </div>
                  <h3 className="text-lg font-extrabold text-white">
                    {currentVeh.name} ({currentPlate}) Mekanik Kondisyon: %{healthPct}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    <strong>{activeComplex.masterName}:</strong>{' '}
                    {healthPct >= 98
                      ? '"Maşallah aracın motoru saat gibi çalışıyor, şasi ve süspansiyon hatasız!"'
                      : '"Trafikte ufak sürtmeler ve mekanik yorulma olmuş, hemen liftte toplayalım."'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onRepairVehicle}
                  disabled={healthPct >= 100}
                  data-testid="sanayi-repair-btn"
                  className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 shrink-0 transition-colors cursor-pointer ${
                    healthPct >= 100
                      ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  {healthPct >= 100
                    ? '%100 Kusursuz Kondisyonda'
                    : `Ekspertiz & Tam Bakım Yap (${repairCost} ₺)`}
                </button>
              </div>

              {/* 3 Subsystem Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { title: 'Motor & Şanzıman Verimi', val: healthPct },
                  { title: 'Fren & Süspansiyon Dengesi', val: Math.min(100, healthPct + 2) },
                  { title: 'Kaporta & Şasi Ekspertizi', val: healthPct },
                ].map((sub) => (
                  <div
                    key={sub.title}
                    className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-semibold">{sub.title}</span>
                      <span className="font-mono font-bold text-emerald-300">%{sub.val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sub.val > 75
                            ? 'bg-emerald-500'
                            : sub.val > 45
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${sub.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'boya_modifiye' && (
            <div className="space-y-5">
              {/* Paint Palette */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                    Fırınlı Kaporta Boyası (Ücretsiz Seçim)
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Aktif Renk: {activePaintHex}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PAINT_PALETTE.map((p) => {
                    const active = activePaintHex.toLowerCase() === p.hex.toLowerCase();
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectPaint(p.hex)}
                        data-testid={`sanayi-paint-${p.id}`}
                        className={`p-2 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span className="text-xs font-semibold truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rim Palette & Window Tint */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200 block">
                    Çelik Jant Kaplaması
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {RIM_PALETTE.map((r) => {
                      const active = activeRimHex.toLowerCase() === r.hex.toLowerCase();
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onSelectRim(r.hex)}
                          data-testid={`sanayi-rim-${r.id}`}
                          className={`p-2 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                            active
                              ? 'bg-slate-800 border-amber-400 text-white'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: r.hex }}
                          />
                          <span className="text-xs font-semibold truncate">{r.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200 block">
                    UV Korumalı Cam Filmi
                  </span>
                  <div className="grid grid-cols-1 gap-2">
                    {WINDOW_TINT_PALETTE.map((t) => {
                      const active = activeTintId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectTint(t.id)}
                          data-testid={`sanayi-tint-${t.id}`}
                          className={`p-2 rounded-lg border flex items-center justify-between transition-all cursor-pointer ${
                            active
                              ? 'bg-blue-950/50 border-blue-400 text-white'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-4 h-4 rounded border border-white/30 shrink-0"
                              style={{ backgroundColor: t.hex }}
                            />
                            <span className="text-xs font-semibold">{t.name}</span>
                          </div>
                          <span className="text-xs font-mono font-bold text-amber-300">
                            {active ? 'TAKILI' : t.priceTL === 0 ? 'Ücretsiz' : `${t.priceTL} ₺`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Custom TR 07 License Plate Press */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200 block">
                    Özel TR 07 Plaka Baskı Atölyesi (500 ₺)
                  </span>
                  <p className="text-xs text-slate-400">
                    Aracının ön ve arka 3D plakasına özel Antalya plakası (Örn: 07 AKD 007) bastır.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={12}
                    value={plateInput}
                    onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                    data-testid="sanayi-plate-input"
                    className="w-36 px-3 py-2 rounded-lg bg-white text-slate-950 font-mono font-extrabold text-sm border-l-8 border-blue-600 focus:outline-none"
                    placeholder="07 ANT 007"
                  />
                  <button
                    type="button"
                    onClick={() => onApplyCustomPlate(plateInput)}
                    data-testid="sanayi-plate-btn"
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
                  >
                    Plaka Bas (500 ₺)
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'yikama' && (
            <div className="p-5 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Basınçlı Köpüklü Yıkama & Seramik Cila Ünitesi
                </div>
                <h3 className="text-lg font-extrabold text-white">
                  {currentVeh.name} Dış Temizlik & Parlaklık: %{cleanPct}
                </h3>
                <p className="text-xs text-slate-400">
                  Antalya asfalt tozu ve yağmur lekelerini temizleyip aracını podyum parlaklığına kavuşturur.
                </p>
              </div>

              <button
                type="button"
                onClick={onWashVehicle}
                data-testid="sanayi-wash-btn"
                className="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg transition-colors cursor-pointer shrink-0"
              >
                <Droplets className="w-4 h-4" />
                Köpüklü Yıkama & Cila Yap (90 ₺)
              </button>
            </div>
          )}

          {activeTab === 'dukkanlar' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-orange-500/10 border border-orange-400/35 text-xs text-slate-200 flex items-center justify-between gap-2">
                <span>
                  <strong className="text-orange-300">{activeComplex.name}</strong> bünyesinde{' '}
                  <strong>6 farklı uzman sanayi dükkanı</strong> aktif hizmet veriyor. Her dükkan mekanik, lastik, ECU veya temizlik katkısı sağlar.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {SANAYI_SPECIALIST_SHOPS.map((shop) => (
                  <div
                    key={shop.id}
                    data-testid={`sanayi-shop-card-${shop.id}`}
                    className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider text-slate-950"
                          style={{ backgroundColor: shop.accentColor }}
                        >
                          {shop.masterName}
                        </span>
                        <span className="text-xs font-mono font-extrabold text-amber-300">
                          {shop.priceTL} ₺
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-white">{shop.title}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">{shop.specialty}</p>
                      <div className="text-[11px] font-bold text-emerald-300 pt-1">
                        {shop.perkLabel}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => onPerformShopService(shop.id)}
                        data-testid={`sanayi-shop-btn-${shop.id}`}
                        className="flex-1 py-2 px-3 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                      >
                        Ustaya Yaptır ({shop.priceTL} ₺)
                      </button>
                      {(shop.id === 'kaporta_boya' || shop.id === 'egzoz_plaka') && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('boya_modifiye')}
                          className="py-2 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Kabin
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

