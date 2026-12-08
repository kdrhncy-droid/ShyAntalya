import React, { useState } from 'react';
import {
  BadgePercent,
  Building2,
  CheckCircle2,
  Eye,
  Handshake,
  Home,
  MapPin,
  Navigation,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ANTALYA_APARTMENTS,
  DISTRICTS,
  REAL_ESTATE_OFFICE,
} from '../game/antalyaData';
import { formatMoneyTL, getEffectiveApartmentPrice } from '../game/rules';
import { ApartmentListing, CompanyState } from '../game/types';

interface RealEstateModalProps {
  company: CompanyState;
  onNegotiate: (apartmentId: string) => { ok: boolean; brokerReply: string };
  onRent: (apartmentId: string) => void;
  onNavigateToApartment: (apt: ApartmentListing) => void;
  onClose: () => void;
}

export const RealEstateModal: React.FC<RealEstateModalProps> = ({
  company,
  onNegotiate,
  onRent,
  onNavigateToApartment,
  onClose,
}) => {
  const [brokerReply, setBrokerReply] = useState<string>(
    `Fikret Bey: "Hoş geldin kurye kardeşim! Antalya'nın her mahallesinde kira konumuna göre dairemiz var. Bütçene uyanı seç, istersen pazarlık yapalım."`
  );

  const sortedApartments = [...ANTALYA_APARTMENTS].sort(
    (a, b) => a.monthlyRentTL - b.monthlyRentTL
  );

  return (
    <div
      data-testid="real-estate-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/75 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="07 Akdeniz Emlak Görüşmesi"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-[#12151D] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0D4A3A] border-b border-white/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#FACC15] text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {REAL_ESTATE_OFFICE.name}
              </h2>
              <p className="text-xs text-emerald-100/90 truncate">
                {REAL_ESTATE_OFFICE.brokerName} · {REAL_ESTATE_OFFICE.address}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1 rounded-full bg-black/35 border border-white/15 text-xs font-extrabold text-emerald-300 font-mono-nums">
              {formatMoneyTL(company.money)}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Emlak Görüşmesini Kapat"
              className="w-9 h-9 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Broker Speech Bubble */}
        <div className="px-5 py-3 bg-[#172128] border-b border-white/10 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
            <Handshake className="w-4 h-4" />
          </div>
          <p className="text-xs sm:text-[13px] text-slate-100 leading-relaxed font-medium">
            {brokerReply}
          </p>
        </div>

        {/* Scrollable Apartment Listings */}
        <div className="p-4 sm:p-5 overflow-y-auto tablet-scroll space-y-3">
          {sortedApartments.map((apt) => {
            const distInfo = DISTRICTS.find((d) => d.id === apt.district);
            const price = getEffectiveApartmentPrice(company, apt.id);
            const isRented = company.rentedApartmentId === apt.id;
            const canAfford = company.money >= price.totalDueTL;
            const maxDiscount = price.discountPct >= 15;

            return (
              <div
                key={apt.id}
                data-testid={`apt-card-${apt.id}`}
                className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                  isRented
                    ? 'bg-[#172329] border-emerald-400/70'
                    : 'bg-[#171B24] border-white/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-extrabold text-slate-950"
                        style={{ backgroundColor: distInfo?.accentColor ?? '#FACC15' }}
                      >
                        {distInfo?.name ?? apt.district}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-slate-200">
                        {apt.rooms} · {apt.areaM2} m²
                      </span>
                      {apt.hasSeaView && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-[10px] font-bold text-sky-300">
                          <Eye className="w-3 h-3" /> Deniz Manzaralı
                        </span>
                      )}
                      {apt.hasBalcony && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-[10px] font-bold text-amber-300">
                          <Sparkles className="w-3 h-3" /> Balkonlu
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
                      <Home className="w-4 h-4 text-[#FACC15] shrink-0" />
                      <span className="truncate">
                        {apt.buildingName} · {apt.apartmentNo}
                      </span>
                    </h3>

                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                      <span className="truncate">{apt.address}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed pt-0.5">
                      {apt.description}
                    </p>
                  </div>

                  {/* Price Block */}
                  <div className="sm:text-right shrink-0 bg-[#11141B] sm:bg-transparent p-2.5 sm:p-0 rounded-xl border border-white/6 sm:border-0">
                    <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1">
                      {price.discountPct > 0 && (
                        <span className="text-[11px] text-slate-500 line-through font-mono-nums">
                          {formatMoneyTL(apt.monthlyRentTL)}
                        </span>
                      )}
                      <div className="text-base font-extrabold text-emerald-400 font-mono-nums">
                        {formatMoneyTL(price.rentTL)}
                        <span className="text-[11px] font-semibold text-slate-400"> /ay</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono-nums mt-0.5">
                      {price.depositTL === 0
                        ? 'Depozitosuz Kontrat'
                        : `Depozito: ${formatMoneyTL(price.depositTL)}`}
                    </div>
                    {price.discountPct > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-[10px] font-extrabold text-emerald-300">
                        <BadgePercent className="w-3 h-3" />%{price.discountPct} Pazarlık İndirimi
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={maxDiscount || isRented}
                    data-testid={`negotiate-${apt.id}`}
                    onClick={() => {
                      const res = onNegotiate(apt.id);
                      setBrokerReply(res.brokerReply);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                      maxDiscount || isRented
                        ? 'bg-[#202531] text-slate-500 cursor-not-allowed'
                        : 'bg-[#252D3D] hover:bg-[#313B50] text-[#FACC15] cursor-pointer'
                    }`}
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    {maxDiscount ? 'Son Fiyat (%15)' : 'Pazarlık Yap'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateToApartment(apt)}
                    className="px-3.5 py-2 rounded-xl bg-[#202634] hover:bg-[#2C3447] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-sky-400" />
                    GPS
                  </button>

                  <button
                    type="button"
                    disabled={isRented || !canAfford}
                    data-testid={`rent-${apt.id}`}
                    onClick={() => onRent(apt.id)}
                    className={`flex-1 min-w-[140px] py-2 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      isRented
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : canAfford
                        ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 cursor-pointer'
                        : 'bg-[#1D212B] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isRented ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Kiralanan Evim
                      </>
                    ) : (
                      `Kirala · ${formatMoneyTL(price.totalDueTL)}`
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
