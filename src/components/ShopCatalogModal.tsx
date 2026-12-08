import React, { useState } from 'react';
import {
  Briefcase,
  Coffee,
  Droplets,
  ShoppingBag,
  Utensils,
  X,
} from 'lucide-react';
import { SHOP_MAP, SHOP_PRODUCTS } from '../game/antalyaData';
import { formatMoneyTL } from '../game/rules';
import { HeldItemId, ShopId } from '../game/types';

interface ShopCatalogModalProps {
  shopId: ShopId;
  initialFocus?: 'shelf' | 'cashier';
  money: number;
  hunger: number;
  thirst: number;
  heldItem: HeldItemId | null;
  heldItemUses: number;
  onBuyProduct: (productId: HeldItemId) => void;
  onBuyToBackpack: (productId: HeldItemId) => void;
  onWorkShift: (shopId: ShopId) => void;
  onClose: () => void;
}

export const ShopCatalogModal: React.FC<ShopCatalogModalProps> = ({
  shopId,
  initialFocus = 'shelf',
  money,
  hunger,
  thirst,
  heldItem,
  heldItemUses,
  onBuyProduct,
  onBuyToBackpack,
  onWorkShift,
  onClose,
}) => {
  const shop = SHOP_MAP[shopId];
  const [tab, setTab] = useState<'buy' | 'shift'>(
    initialFocus === 'cashier' ? 'shift' : 'buy'
  );

  const activeHeld = SHOP_PRODUCTS.find((p) => p.id === heldItem) ?? null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/70 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={shop.name}
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#12151D] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div
          className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3"
          style={{
            background: `linear-gradient(135deg, ${shop.brandColor}33 0%, #12151D 80%)`,
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide uppercase"
                style={{
                  backgroundColor: shop.brandColor,
                  color: shop.accentColor === '#1E3A8A' || shop.accentColor === '#1E293B' ? '#FFFFFF' : '#0F172A',
                }}
              >
                {shop.shortTitle}
              </span>
              <span className="text-xs font-extrabold text-emerald-400 font-mono-nums">
                {formatMoneyTL(money)}
              </span>
            </div>
            <h2 className="mt-1 text-base sm:text-lg font-extrabold text-white truncate">
              {shop.name}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">{shop.address}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar: Hunger, Thirst & Held Item */}
        <div className="px-5 py-2.5 bg-[#181C27] border-b border-white/10 grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-bold mb-1">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Utensils className="w-3 h-3" /> Açlık
              </span>
              <span className="font-mono-nums">%{Math.round(hunger)}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, hunger))}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-bold mb-1">
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Droplets className="w-3 h-3" /> Susuzluk
              </span>
              <span className="font-mono-nums">%{Math.round(thirst)}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-400 transition-all"
                style={{ width: `${Math.max(0, Math.min(100, thirst))}%` }}
              />
            </div>
          </div>

          {activeHeld && heldItemUses > 0 && (
            <div className="col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px]">
              <span className="text-emerald-300 font-bold">
                Elinde: {activeHeld.name}
              </span>
              <span className="text-slate-300 font-mono-nums">
                {heldItemUses} kullanım kaldı
              </span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('buy')}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'buy'
                ? 'bg-[#FACC15] text-slate-950'
                : 'bg-[#1D2230] text-slate-300 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Alışveriş Reyonu
          </button>
          <button
            type="button"
            onClick={() => setTab('shift')}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'shift'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-[#1D2230] text-slate-300 hover:text-white'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Kasa / Reyon Vardiyası
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-2.5">
          {tab === 'buy' ? (
            SHOP_PRODUCTS.map((item) => {
              const canAfford = money >= item.priceTL;
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-[#1A1F2B] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-950 font-extrabold shrink-0"
                      style={{ backgroundColor: item.color }}
                    >
                      <Coffee className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold">
                        {item.hungerGain > 0 && (
                          <span className="text-amber-300">+{item.hungerGain} Açlık</span>
                        )}
                        {item.thirstGain > 0 && (
                          <span className="text-sky-300">+{item.thirstGain} Susuzluk</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                  <button type="button" disabled={!canAfford} data-testid={`buy-to-backpack-${item.id}`}
                    onClick={() => onBuyToBackpack(item.id)}
                    className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-700 text-white disabled:opacity-40">Çantaya · {formatMoneyTL(item.priceTL)}</button>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyProduct(item.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      canAfford
                        ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Hemen · {formatMoneyTL(item.priceTL)}
                  </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-4 rounded-2xl bg-[#1A1F2B] border border-sky-400/25 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold text-white">
                    Part-Time Kasa & Reyon Vardiyası
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {shop.name} şubesinde raf dizimi ve kasa desteği sağlayarak hemen ekstra nakit ve deneyim kazan.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-extrabold font-mono-nums whitespace-nowrap">
                  +{formatMoneyTL(shop.shiftPayTL)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-white/10 pt-2.5">
                <span>Ödül: +{formatMoneyTL(shop.shiftPayTL)} · +25 XP</span>
                <span>Efor: -6 Açlık · -8 Susuzluk</span>
              </div>

              <button
                type="button"
                onClick={() => onWorkShift(shopId)}
                className="w-full py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors"
              >
                Vardiyayı Tamamla (+{formatMoneyTL(shop.shiftPayTL)})
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#151923] flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            Çıkmak için cam kapıdan dışarı yürüyebilirsin.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#252B3B] hover:bg-[#31384B] text-white text-xs font-bold cursor-pointer shrink-0"
          >
            Kapat &amp; Mağazada Gez
          </button>
        </div>
      </div>
    </div>
  );
};
