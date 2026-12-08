import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Coffee,
  Home,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { ANTALYA_MALLS } from '../game/antalyaData';
import {
  COURIER_GEAR_ITEMS,
  HOME_UPGRADE_ITEMS,
  MALL_FOOD_MENU,
  MALL_SHIFT_PAY_TL,
} from '../game/phase2Data';
import {
  formatMoneyTL,
  getCourierGearFragilityBonus,
  getCourierGearTipMultiplier,
  getHomePassiveMultiplier,
} from '../game/rules';
import {
  CompanyState,
  CourierGearId,
  HomeUpgradeId,
  MallFoodItemId,
} from '../game/types';

interface MallInteriorModalProps {
  mallId: string;
  company: CompanyState;
  initialTab?: 'food' | 'gear' | 'home';
  onBuyFood: (foodId: MallFoodItemId) => void;
  onBuyGear: (gearId: CourierGearId) => void;
  onBuyHomeUpgrade: (upgradeId: HomeUpgradeId) => void;
  onWorkMallShift: (mallName: string) => void;
  onClose: () => void;
}

export const MallInteriorModal: React.FC<MallInteriorModalProps> = ({
  mallId,
  company,
  initialTab = 'food',
  onBuyFood,
  onBuyGear,
  onBuyHomeUpgrade,
  onWorkMallShift,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'food' | 'gear' | 'home'>(initialTab);
  const mall = ANTALYA_MALLS.find((m) => m.id === mallId) ?? ANTALYA_MALLS[0];

  const tipBonusPct = Math.round((getCourierGearTipMultiplier(company) - 1) * 100);
  const fragilityBonusPct = getCourierGearFragilityBonus(company);
  const homePassiveBonusPct = Math.round((getHomePassiveMultiplier(company) - 1) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5 pointer-events-auto"
      data-testid="mall-interior-modal"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-700/80 bg-slate-900/95 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-3"
          style={{
            background: `linear-gradient(135deg, ${mall.accentColor}44 0%, #0f172a 100%)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center border border-white/20 shadow-inner"
              style={{ backgroundColor: `${mall.accentColor}22` }}
            >
              <ShoppingBag className="w-6 h-6" style={{ color: mall.accentColor }} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {mall.name}
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded bg-white/15 text-amber-200 border border-white/20">
                  İç Atrium & Mağazalar
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {mall.address} · Yemek Katı, TeknoAkdeniz Kurye Ekipmanları ve Akdeniz Ev Dekorasyon
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onWorkMallShift(mall.id)}
              data-testid="work-mall-shift-btn"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition-colors cursor-pointer"
            >
              <Briefcase className="w-4 h-4" />
              <span>AVM Barista Vardiyası (+{formatMoneyTL(MALL_SHIFT_PAY_TL)})</span>
            </button>

            <div className="px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Bakiye</div>
              <div className="text-sm font-black text-emerald-400">
                {formatMoneyTL(company.money)}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-testid="close-mall-modal-btn"
              className="p-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Vital Bars & Active Gear Summary */}
        <div className="px-5 py-2.5 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className="text-slate-300 font-semibold">
              Tokluk: <strong className="text-amber-400">%{Math.round(company.hunger)}</strong>
            </span>
            <span className="text-slate-300 font-semibold">
              Susuzluk: <strong className="text-sky-400">%{Math.round(company.thirst)}</strong>
            </span>
            <span className="text-slate-300 font-semibold">
              Enerji: <strong className="text-emerald-400">%{Math.round(company.energy)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold">
              Kurye Bahşiş Bonusu: +%{tipBonusPct}
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-semibold">
              Kırılgan Yük Koruması: +%{fragilityBonusPct}
            </span>
            {homePassiveBonusPct > 0 && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                Filo Pasif Gelir: +%{homePassiveBonusPct}
              </span>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('food')}
            data-testid="mall-tab-food"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'food'
                ? 'bg-slate-800/90 text-amber-400 border-amber-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>AVM Yemek Katı (Food Court)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gear')}
            data-testid="mall-tab-gear"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'gear'
                ? 'bg-slate-800/90 text-sky-400 border-sky-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>TeknoAkdeniz Kurye Ekipmanları</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('home')}
            data-testid="mall-tab-home"
            className={`px-4 py-2.5 rounded-t-lg font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'home'
                ? 'bg-slate-800/90 text-emerald-400 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Akdeniz Ev & Dekorasyon</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'food' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MALL_FOOD_MENU.map((item) => {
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
                            {item.restaurant}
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
                        {item.hungerGain > 0 && (
                          <span className="text-amber-300">+%{item.hungerGain} Tokluk</span>
                        )}
                        {item.thirstGain > 0 && (
                          <span className="text-sky-300">+%{item.thirstGain} Su</span>
                        )}
                        {item.energyGain > 0 && (
                          <span className="text-emerald-300">+%{item.energyGain} Enerji</span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyFood(item.id)}
                        data-testid={`buy-mall-food-${item.id}`}
                        className={`px-3.5 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Coffee className="w-3.5 h-3.5" />
                        <span>Sipariş Ver</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'gear' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {COURIER_GEAR_ITEMS.map((gear) => {
                const owned = (company.ownedCourierGear ?? []).includes(gear.id);
                const canAfford = company.money >= gear.priceTL;
                return (
                  <div
                    key={gear.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      owned
                        ? 'border-sky-500/60 bg-sky-950/25'
                        : 'border-slate-700/80 bg-slate-800/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[11px] font-bold">
                          +{gear.tipBonusPct}% Bahşiş
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-sm font-black text-white">
                          {formatMoneyTL(gear.priceTL)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white mt-2">{gear.name}</h3>
                      <p className="text-xs text-slate-300 mt-1">{gear.subtitle}</p>
                      <div className="mt-2.5 text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" />
                        <span>+{gear.fragilityBonusPct}% Kırılgan Kargo Koruması</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={owned || !canAfford}
                      onClick={() => onBuyGear(gear.id)}
                      data-testid={`buy-courier-gear-${gear.id}`}
                      className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        owned
                          ? 'bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 cursor-default'
                          : canAfford
                          ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Çantanda Aktif</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Ekipmanı Satın Al</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'home' && (
            <div className="space-y-3.5">
              <div className="rounded-lg bg-slate-800/80 border border-slate-700 px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between">
                <span>
                  Buradan aldığın mobilya ve akıllı ev paketleri kiralık dairende uyuduğunda sabah bonusları ve filo pasif gelir artışı sağlar.
                </span>
                <span className="shrink-0 whitespace-nowrap text-emerald-400 font-bold">
                  {company.rentedApartmentId ? 'Kiralık Dairen Aktif' : 'Henüz Daire Kiralanmadı'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {HOME_UPGRADE_ITEMS.map((upg) => {
                  const owned = (company.ownedHomeUpgrades ?? []).includes(upg.id);
                  const canAfford = company.money >= upg.priceTL;
                  return (
                    <div
                      key={upg.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        owned
                          ? 'border-emerald-500/60 bg-emerald-950/25'
                          : 'border-slate-700/80 bg-slate-800/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                            {upg.perkDescription}
                          </span>
                          <span className="shrink-0 whitespace-nowrap text-sm font-black text-white">
                            {formatMoneyTL(upg.priceTL)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white mt-2">{upg.name}</h3>
                        <p className="text-xs text-slate-300 mt-1">{upg.subtitle}</p>
                      </div>

                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        onClick={() => onBuyHomeUpgrade(upg.id)}
                        data-testid={`buy-home-upgrade-${upg.id}`}
                        className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          owned
                            ? 'bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {owned ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Dairene Kuruldu</span>
                          </>
                        ) : (
                          <>
                            <Home className="w-4 h-4" />
                            <span>Satın Al & Eve Kur</span>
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
