import React, { useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Compass,
  Fuel,
  MapPin,
  Navigation,
  PackageCheck,
  Route,
  Sparkles,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import {
  HIGHWAY_REST_SPECIALTIES,
  HIGHWAY_TERMINAL_FUEL_PRICE_PER_L,
  INTERCITY_FLEET_ROUTES,
  OUTER_DISTRICT_HUBS,
  REGIONAL_HIGHWAY_CONTRACTS,
} from '../game/phase3Data';
import {
  formatMoneyTL,
  getActiveRegionalContract,
  getCourierGearTipMultiplier,
  getIntercityRoutePassiveBonusTL,
} from '../game/rules';
import {
  CompanyState,
  HighwaySpecialtyId,
  IntercityRouteId,
  OuterDistrictHub,
  OuterHubId,
  RegionalContractId,
} from '../game/types';

export interface Phase3RegionalModalProps {
  open: boolean;
  initialHubId?: OuterHubId | null;
  company: CompanyState;
  onClose: () => void;
  onStartContract: (contractId: RegionalContractId) => void;
  onCompleteContract: () => void;
  onBuySpecialty: (specialtyId: HighwaySpecialtyId) => void;
  onUnlockIntercityRoute: (routeId: IntercityRouteId) => void;
  onRefuelAtTerminal: () => void;
  onRouteToHub: (hub: OuterDistrictHub) => void;
}

type RegionalModalTab = 'contracts' | 'rest_stop' | 'intercity';

export const Phase3RegionalModal: React.FC<Phase3RegionalModalProps> = ({
  open,
  initialHubId,
  company,
  onClose,
  onStartContract,
  onCompleteContract,
  onBuySpecialty,
  onUnlockIntercityRoute,
  onRefuelAtTerminal,
  onRouteToHub,
}) => {
  const [activeTab, setActiveTab] = useState<RegionalModalTab>('contracts');
  const [selectedHubFilter, setSelectedHubFilter] = useState<OuterHubId | 'all'>('all');

  if (!open) return null;

  const currentHub =
    OUTER_DISTRICT_HUBS.find((h) => h.id === initialHubId) ?? OUTER_DISTRICT_HUBS[0];
  const activeContract = getActiveRegionalContract(company);
  const intercityPassiveBonus = getIntercityRoutePassiveBonusTL(company);
  const gearTipMult = getCourierGearTipMultiplier(company);
  const isCommercialVan =
    company.activeVehicleId === 'panelvan' ||
    company.activeVehicleId === 'kamyonet' ||
    company.activeVehicleId === 'doblo';

  const visibleContracts =
    selectedHubFilter === 'all'
      ? REGIONAL_HIGHWAY_CONTRACTS
      : REGIONAL_HIGHWAY_CONTRACTS.filter((c) => c.hubId === selectedHubFilter);

  const visibleSpecialties =
    selectedHubFilter === 'all'
      ? HIGHWAY_REST_SPECIALTIES
      : HIGHWAY_REST_SPECIALTIES.filter((s) => s.hubId === selectedHubFilter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5 pointer-events-auto"
      data-testid="phase3-regional-modal"
    >
      <div className="w-full max-w-5xl rounded-xl border border-slate-700/80 bg-slate-900/95 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3"
          style={{
            background: `linear-gradient(135deg, ${currentHub.accentColor}38 0%, #0f172a 100%)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center border border-white/20 shadow-inner"
              style={{ backgroundColor: `${currentHub.accentColor}24` }}
            >
              <Truck className="w-6 h-6" style={{ color: currentHub.accentColor }} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  Antalya Dış İlçeler &amp; Şehirlerarası Lojistik Ağı
                </h2>
                <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[11px] font-bold text-sky-200 uppercase">
                  D400 &amp; D650 Karayolu Terminalleri
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Kemer · Kumluca · Kaş · Serik · Belek · Manavgat · Alanya · Döşemealtı · Korkuteli &amp; Komşu İller
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 text-right">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Bakiye</div>
              <div className="text-sm font-black text-emerald-400">
                {formatMoneyTL(company.money)}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-testid="close-phase3-modal-btn"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Outer District Terminal Quick Selector + GPS Route Bar */}
        <div className="px-5 py-2.5 bg-slate-950/75 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedHubFilter('all')}
              data-testid="hub-filter-all"
              className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                selectedHubFilter === 'all'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Tüm Dış İlçeler (3 Terminal)
            </button>
            {OUTER_DISTRICT_HUBS.map((hub) => (
              <button
                key={hub.id}
                type="button"
                onClick={() => setSelectedHubFilter(hub.id)}
                data-testid={`hub-filter-${hub.id}`}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                  selectedHubFilter === hub.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {hub.corridorCode} · {hub.shortTitle}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold text-[11px]">
              Şehirlerarası Pasif Gelir: +{formatMoneyTL(intercityPassiveBonus)}/dk
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold text-[11px]">
              Tamamlanan İlçe Seferi: {company.completedRegionalContracts ?? 0}
            </span>
          </div>
        </div>

        {/* Active Regional Highway Contract Banner */}
        {activeContract && (
          <div
            className="mx-5 mt-3.5 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/50 flex flex-wrap items-center justify-between gap-3"
            data-testid="active-regional-contract-banner"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[11px] uppercase">
                  AKTİF DIŞ İLÇE SEFERİ
                </span>
                <span className="text-sm font-black text-white">{activeContract.title}</span>
              </div>
              <p className="text-xs text-amber-200/90 mt-1">
                Varış: <strong>{activeContract.destinationName}</strong> · Yük:{' '}
                {activeContract.cargoDescription}
              </p>
            </div>
            <button
              type="button"
              onClick={onCompleteContract}
              data-testid="complete-regional-contract-btn"
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg cursor-pointer shrink-0"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Teslimatı Tamamla &amp; Ödeme Al</span>
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-slate-900 border-b border-slate-800 flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('contracts')}
            data-testid="phase3-tab-contracts"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'contracts'
                ? 'bg-slate-800/90 text-sky-400 border-sky-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Dış İlçe Lojistik Seferleri (Canlı Otoyol)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rest_stop')}
            data-testid="phase3-tab-rest_stop"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'rest_stop'
                ? 'bg-slate-800/90 text-amber-400 border-amber-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Dinlenme Tesisi Yöresel Lezzetler &amp; İkmal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('intercity')}
            data-testid="phase3-tab-intercity"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'intercity'
                ? 'bg-slate-800/90 text-emerald-400 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Route className="w-4 h-4" />
            <span>Şehirlerarası Filo Hatları (Burdur · Muğla · Konya · Mersin)</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'contracts' && (
            <div className="space-y-4">
              {/* 3 Outer Antalya Terminals Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {OUTER_DISTRICT_HUBS.map((hub) => (
                  <div
                    key={hub.id}
                    className="rounded-xl border border-slate-700/80 bg-slate-800/45 p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-[11px] font-black text-slate-950"
                          style={{ backgroundColor: hub.accentColor }}
                        >
                          {hub.corridorCode}
                        </span>
                        <span className="text-[11px] text-slate-400 font-semibold">
                          3B Terminal Noktası
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-white mt-1.5">{hub.name}</h3>
                      <p className="text-[11px] text-sky-300 font-semibold mt-0.5">
                        {hub.coveredDistricts}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-1">{hub.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRouteToHub(hub)}
                      data-testid={`route-to-outer-hub-${hub.id}`}
                      className="w-full py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-sky-400" />
                      <span>Terminale Otoyol GPS Kur</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* 6 Regional Highway Delivery Contracts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visibleContracts.map((contract) => {
                  const isActive = company.activeRegionalContractId === contract.id;
                  const vanMult = isCommercialVan
                    ? 1 + contract.commercialVanBonusPct / 100
                    : 1.0;
                  const effectivePayout = Math.round(
                    contract.basePayoutTL * vanMult * gearTipMult
                  );
                  return (
                    <div
                      key={contract.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'border-amber-400/70 bg-amber-950/20'
                          : 'border-slate-700/80 bg-slate-800/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                              {contract.distanceKmLabel}
                            </div>
                            <h3 className="text-base font-bold text-white mt-0.5">
                              {contract.title}
                            </h3>
                          </div>
                          <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-emerald-400 font-black text-sm">
                            {formatMoneyTL(effectivePayout)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1.5">
                          {contract.cargoDescription}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300">
                            Varış: {contract.destinationName}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-semibold">
                            +{contract.xpReward} XP
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-semibold">
                            Ticari Araç Bonusu: +%{contract.commercialVanBonusPct}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-700/60 gap-2">
                        {isActive ? (
                          <button
                            type="button"
                            onClick={onCompleteContract}
                            data-testid={`complete-contract-card-${contract.id}`}
                            className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <PackageCheck className="w-4 h-4" />
                            <span>Sefer Aktif · Teslimatı Tamamla</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onStartContract(contract.id)}
                            data-testid={`start-regional-contract-${contract.id}`}
                            className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Compass className="w-4 h-4" />
                            <span>Seferi Başlat &amp; Otoyol GPS Kur</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'rest_stop' && (
            <div className="space-y-4">
              {/* Discounted Highway Logistics Fuel Station Banner */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                    <Fuel className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-white">
                      Otoyol Lojistik Akaryakıt İstasyonu (%25 İndirimli ·{' '}
                      {HIGHWAY_TERMINAL_FUEL_PRICE_PER_L} ₺/L)
                    </div>
                    <div className="text-xs text-slate-300">
                      D400 ve D650 uzun yol kuryelerine özel indirimli tam depo motorin &amp; benzin ikmali.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRefuelAtTerminal}
                  data-testid="highway-terminal-refuel-btn"
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Fuel className="w-4 h-4" />
                  <span>İndirimli Depoyu Doldur</span>
                </button>
              </div>

              {/* 6 Regional Rest Stop Specialties */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visibleSpecialties.map((item) => {
                  const canAfford = company.money >= item.priceTL;
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-700/80 bg-slate-800/60 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                              {item.restStopName}
                            </div>
                            <h3 className="text-base font-bold text-white mt-0.5">{item.name}</h3>
                          </div>
                          <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-amber-300 font-black text-sm">
                            {formatMoneyTL(item.priceTL)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1.5">{item.subtitle}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-700/60">
                        <div className="flex items-center gap-2.5 text-[11px] font-semibold">
                          <span className="text-amber-300">+%{item.hungerGain} Tokluk</span>
                          <span className="text-sky-300">+%{item.thirstGain} Su</span>
                          <span className="text-emerald-300">+%{item.energyGain} Enerji</span>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuySpecialty(item.id)}
                          data-testid={`buy-highway-specialty-${item.id}`}
                          className={`px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                            canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coffee className="w-3.5 h-3.5" />
                          <span>Mola Siparişi Ver</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'intercity' && (
            <div className="space-y-3.5">
              <div className="rounded-lg bg-slate-800/80 border border-slate-700 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Antalya çıkış kapılarından komşu illere düzenli lojistik konvoy hattı açarak şirketinin dakikalık pasif gelirini kalıcı olarak büyüt.
                </span>
                <span className="shrink-0 whitespace-nowrap text-emerald-400 font-bold">
                  Aktif Şehirlerarası Hat: {(company.unlockedIntercityRoutes ?? []).length} /{' '}
                  {INTERCITY_FLEET_ROUTES.length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {INTERCITY_FLEET_ROUTES.map((route) => {
                  const unlocked = (company.unlockedIntercityRoutes ?? []).includes(route.id);
                  const canAfford = company.money >= route.openCostTL;
                  return (
                    <div
                      key={route.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        unlocked
                          ? 'border-emerald-500/60 bg-emerald-950/25'
                          : 'border-slate-700/80 bg-slate-800/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                            {route.highwayCode} · +{formatMoneyTL(route.passiveIncomePerMinTL)}/dk
                          </span>
                          <span className="shrink-0 whitespace-nowrap text-sm font-black text-white">
                            {formatMoneyTL(route.openCostTL)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white mt-2">{route.name}</h3>
                        <div className="text-xs text-sky-300 font-semibold mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{route.citiesLabel}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1.5">{route.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={unlocked || !canAfford}
                        onClick={() => onUnlockIntercityRoute(route.id)}
                        data-testid={`unlock-intercity-route-${route.id}`}
                        className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          unlocked
                            ? 'bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {unlocked ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Şehirlerarası Konvoy Hattı Aktif</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Lojistik Hattını Aç &amp; Konvoy Başlat</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
