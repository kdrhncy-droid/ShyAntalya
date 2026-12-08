import React, { useEffect } from 'react';
import { formatMoneyTL } from '../game/rules';

interface TitleScreenProps {
  companyName: string;
  money: number;
  deliveries: number;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  companyName,
  money,
  deliveries,
  onStart,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Subtle left readability gradient over the sunlit 3D Antalya flyover */}
      <div
        className="fixed inset-y-0 left-0 w-full sm:w-[520px] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,15,22,0.88) 0%, rgba(11,15,22,0.62) 62%, rgba(11,15,22,0) 100%)',
        }}
      />

      {/* Top-Left Brand Lockup */}
      <div className="relative z-10 max-w-md pt-4 sm:pt-10 pointer-events-auto">
        {/* Custom Inline SVG Emblem: Antalya Sun, Palm, Mediterranean Wave & 07 Plate */}
        <div className="mb-5">
          <svg
            viewBox="0 0 335 66"
            className="w-72 sm:w-80 h-auto"
            aria-label="Antalya Kurye 07 Amblemi"
          >
            {/* Turkish 07 Plate Badge */}
            <rect x="2" y="8" width="66" height="48" rx="10" fill="#141820" stroke="#FACC15" strokeWidth="2.5" />
            <rect x="4" y="10" width="16" height="44" rx="8" fill="#1D4ED8" />
            <text x="12" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
              TR
            </text>
            <text
              x="44"
              y="40"
              textAnchor="middle"
              fill="#FACC15"
              fontSize="24"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              07
            </text>
            {/* Sun & Mediterranean Wave graphic */}
            <circle cx="96" cy="24" r="10" fill="#F59E0B" />
            <path
              d="M80 44 Q92 36 104 44 T128 44"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M84 52 Q96 45 108 52 T132 52"
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <text
              x="140"
              y="31"
              fill="#F8FAFC"
              fontSize="13"
              fontWeight="700"
              letterSpacing="1.6"
            >
              AKDENİZ LOJİSTİK
            </text>
            <text x="140" y="48" fill="#94A3B8" fontSize="11" fontWeight="600">
              Muratpaşa · Kaleiçi · Lara
            </text>
          </svg>
        </div>

        <h1
          className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.06]"
          style={{ textShadow: '0 4px 20px rgba(0,0,0,0.5)' }}
        >
          ANTALYA KURYE 07
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-sm leading-relaxed">
          Yivli Minare&apos;den Konyaaltı sahiline kadar gerçek Antalya semtlerinde teslimat yap, aracını geliştir ve kendi kurye şirketini kur.
        </p>

        {/* Returning player summary (clean unboxed metadata) */}
        {deliveries > 0 && (
          <div className="mt-4 flex items-center gap-2.5 text-xs font-medium text-amber-300 tabular-nums">
            <span>{companyName}</span>
            <span aria-hidden="true">·</span>
            <span>{deliveries} teslimat</span>
            <span aria-hidden="true">·</span>
            <span>{formatMoneyTL(money)}</span>
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-7 flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-8 py-4 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] active:scale-[0.98] text-slate-950 font-extrabold text-base tracking-tight shadow-xl transition-transform cursor-pointer whitespace-nowrap"
          >
            {deliveries > 0 ? 'Sürüşe Devam Et' : 'Sürüşe Başla'}
          </button>
        </div>
      </div>

      {/* Bottom flat borderless control hint */}
      <div className="relative z-10 text-xs text-slate-200/90 font-medium tracking-wide">
        WASD / Yön Tuşları Sürüş · Boşluk El Freni · Tab Tablet · E Teslim/Yakıt · H Korna · Esc Duraklat
      </div>
    </div>
  );
};
