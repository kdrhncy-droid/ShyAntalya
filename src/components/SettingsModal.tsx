import React from 'react';
import {
  Camera,
  Clock,
  CloudRain,
  Cog,
  Disc,
  Gamepad2,
  Moon,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ControlScheme,
  GameSettings,
  RadioStation,
  TimeOfDayPreset,
  TransmissionMode,
  WeatherPreset,
} from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const controlOptions: Array<{
    id: ControlScheme;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'buttons',
      title: 'Ok Tuşları',
      desc: 'Klasik sol/sağ yön butonları + GAZ/FREN pedalları',
      icon: <SlidersHorizontal className="w-5 h-5" />,
    },
    {
      id: 'wheel',
      title: 'Sanal Direksiyon',
      desc: 'Parmağınla döndürebileceğin hassas direksiyon simidi',
      icon: <Disc className="w-5 h-5" />,
    },
    {
      id: 'joystick',
      title: 'Analog Joystick',
      desc: 'Tek parmakla 360° direksiyon ve yaya kontrol kolu',
      icon: <Gamepad2 className="w-5 h-5" />,
    },
  ];

  const timeOptions: Array<{
    id: TimeOfDayPreset;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'auto', label: 'Otomatik', icon: <Clock className="w-4 h-4" /> },
    { id: 'day', label: 'Gündüz', icon: <Sun className="w-4 h-4" /> },
    { id: 'sunset', label: 'Gün Batımı', icon: <Sunrise className="w-4 h-4" /> },
    { id: 'night', label: 'Gece', icon: <Moon className="w-4 h-4" /> },
  ];

  const weatherOptions: Array<{
    id: WeatherPreset;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'sunny', label: 'Güneşli', icon: <Sun className="w-4 h-4" /> },
    { id: 'rain', label: 'Antalya Yağmuru', icon: <CloudRain className="w-4 h-4" /> },
    { id: 'auto', label: 'Dinamik', icon: <Clock className="w-4 h-4" /> },
  ];

  const radioOptions: Array<{ id: RadioStation; label: string }> = [
    { id: 'off', label: 'Kapalı' },
    { id: 'akdeniz', label: 'Akdeniz FM' },
    { id: 'nostalji', label: 'Nostalji FM' },
    { id: 'lofi', label: 'Lo-Fi Sürüş' },
  ];

  const resetCameras = () => {
    onChange({
      ...settings,
      povHeightOffset: 0,
      povZoomOffset: 0,
      chaseHeightOffset: 0,
      chaseZoomOffset: 0,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-black/70 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Ayarları"
    >
      <div className="w-full max-w-xl rounded-3xl bg-[#12151C] border border-white/12 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
          <h2 className="text-lg font-extrabold text-white">Ayarlar, Kamera ve Kontroller</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları Kapat"
            className="w-9 h-9 rounded-full bg-[#1E232E] hover:bg-[#2A303E] flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto tablet-scroll">
          {/* POV & Exterior Camera Height / Zoom Sliders */}
          <div className="p-4 rounded-2xl bg-[#171A22] border border-white/8 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                <Camera className="w-4 h-4 text-[#FACC15]" />
                <span>Kamera Yüksekliği ve Yakınlaştırma (POV & Dış Bakış)</span>
              </div>
              <button
                type="button"
                onClick={resetCameras}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#232836] hover:bg-[#2F3649] text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Sıfırla
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="pov-height-slider" className="font-semibold text-slate-200">
                    POV Yükseklik
                  </label>
                  <span className="font-mono-nums font-bold text-[#FACC15]">
                    {settings.povHeightOffset >= 0 ? '+' : ''}
                    {Math.round(settings.povHeightOffset * 100)} cm
                  </span>
                </div>
                <input
                  id="pov-height-slider"
                  type="range"
                  min={-0.14}
                  max={0.18}
                  step={0.02}
                  value={settings.povHeightOffset}
                  onChange={(e) =>
                    onChange({ ...settings, povHeightOffset: Number(e.target.value) })
                  }
                  className="w-full accent-[#FACC15] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="pov-zoom-slider" className="font-semibold text-slate-200">
                    POV Yakınlaştırma
                  </label>
                  <span className="font-mono-nums font-bold text-[#FACC15]">
                    {settings.povZoomOffset >= 0 ? '+' : ''}
                    {Math.round(settings.povZoomOffset * 100)} cm
                  </span>
                </div>
                <input
                  id="pov-zoom-slider"
                  type="range"
                  min={-0.18}
                  max={0.22}
                  step={0.02}
                  value={settings.povZoomOffset}
                  onChange={(e) =>
                    onChange({ ...settings, povZoomOffset: Number(e.target.value) })
                  }
                  className="w-full accent-[#FACC15] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="chase-height-slider" className="font-semibold text-slate-200">
                    Dış Kamera Yüksekliği
                  </label>
                  <span className="font-mono-nums font-bold text-[#FACC15]">
                    {settings.chaseHeightOffset >= 0 ? '+' : ''}
                    {settings.chaseHeightOffset.toFixed(1)} m
                  </span>
                </div>
                <input
                  id="chase-height-slider"
                  type="range"
                  min={-2.5}
                  max={5.5}
                  step={0.5}
                  value={settings.chaseHeightOffset}
                  onChange={(e) =>
                    onChange({ ...settings, chaseHeightOffset: Number(e.target.value) })
                  }
                  className="w-full accent-[#FACC15] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="chase-zoom-slider" className="font-semibold text-slate-200">
                    Dış Kamera Yakınlaştırma
                  </label>
                  <span className="font-mono-nums font-bold text-[#FACC15]">
                    {settings.chaseZoomOffset >= 0 ? '+' : ''}
                    {settings.chaseZoomOffset.toFixed(1)} m
                  </span>
                </div>
                <input
                  id="chase-zoom-slider"
                  type="range"
                  min={-5.5}
                  max={4.5}
                  step={0.5}
                  value={settings.chaseZoomOffset}
                  onChange={(e) =>
                    onChange({ ...settings, chaseZoomOffset: Number(e.target.value) })
                  }
                  className="w-full accent-[#FACC15] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Transmission Mode (Auto vs Manual R, N, 1-5) */}
          <div>
            <div className="text-xs font-bold text-slate-400 mb-2 flex items-center gap-1.5">
              <Cog className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Şanzıman (Vites Seçeneği)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'auto' as TransmissionMode,
                    title: 'Otomatik Vites',
                    desc: 'Gaz ve frenle akıcı otomatik vites geçişleri',
                  },
                  {
                    id: 'manual' as TransmissionMode,
                    title: 'Manuel Vites (R, N, 1–5)',
                    desc: '[Q] / [R] tuşları veya ekrandaki V- / V+ butonlarıyla tam vites kontrolü',
                  },
                ]
              ).map((opt) => {
                const active = settings.transmissionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...settings, transmissionMode: opt.id })}
                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#222735] border-[#FACC15] text-white'
                        : 'bg-[#171A22] border-white/8 text-slate-300 hover:bg-[#1C202B]'
                    }`}
                  >
                    <div className="text-xs font-extrabold flex items-center justify-between">
                      <span>{opt.title}</span>
                      {active && (
                        <span className="text-[10px] font-extrabold text-[#FACC15]">AKTİF</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Control Scheme Selection */}
          <div>
            <div className="text-xs font-bold text-slate-400 mb-2.5">
              Araç Kontrol Seçeneği
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {controlOptions.map((opt) => {
                const active = settings.controlScheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...settings, controlScheme: opt.id })}
                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#222735] border-[#FACC15] text-white'
                        : 'bg-[#171A22] border-white/8 text-slate-300 hover:bg-[#1C202B]'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${
                        active ? 'bg-[#FACC15] text-slate-950' : 'bg-[#232836] text-slate-200'
                      }`}
                    >
                      {opt.icon}
                    </div>
                    <div className="text-xs font-extrabold">{opt.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Steering Sensitivity */}
          <div className="p-3.5 rounded-2xl bg-[#171A22] border border-white/8">
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="steer-sens-slider" className="font-bold text-white">
                Direksiyon Hassasiyeti
              </label>
              <span className="font-mono-nums font-bold text-[#FACC15]">
                {settings.steeringSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="steer-sens-slider"
              type="range"
              min={0.6}
              max={1.5}
              step={0.1}
              value={settings.steeringSensitivity}
              onChange={(e) =>
                onChange({ ...settings, steeringSensitivity: Number(e.target.value) })
              }
              className="w-full accent-[#FACC15] cursor-pointer"
            />
          </div>

          {/* Day / Night & Weather */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold text-slate-400 mb-2">
                Gece / Gündüz Döngüsü
              </div>
              <div className="grid grid-cols-2 gap-2">
                {timeOptions.map((opt) => {
                  const active = settings.timePreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...settings, timePreset: opt.id })}
                      className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#FACC15] border-[#FACC15] text-slate-950'
                          : 'bg-[#171A22] border-white/8 text-slate-300 hover:bg-[#1E222E]'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-400 mb-2">
                Antalya Hava Durumu
              </div>
              <div className="grid grid-cols-1 gap-2">
                {weatherOptions.map((opt) => {
                  const active = settings.weatherPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...settings, weatherPreset: opt.id })}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-sky-400 border-sky-400 text-slate-950'
                          : 'bg-[#171A22] border-white/8 text-slate-300 hover:bg-[#1E222E]'
                      }`}
                    >
                      {opt.icon}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* In-Car FM Radio */}
          <div>
            <div className="text-xs font-bold text-slate-400 mb-2 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Araç İçi FM Radyo</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {radioOptions.map((opt) => {
                const active = settings.radioStation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ ...settings, radioStation: opt.id })}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FACC15] border-[#FACC15] text-slate-950'
                        : 'bg-[#171A22] border-white/8 text-slate-300 hover:bg-[#1E222E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#171A22] border border-white/8">
            <div className="flex items-center gap-2.5">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-slate-400" />
              ) : (
                <Volume2 className="w-5 h-5 text-emerald-400" />
              )}
              <div>
                <div className="text-xs font-bold text-white">Motor, Yağmur ve Radyo Sesleri</div>
                <div className="text-[11px] text-slate-400">
                  Vitesli motor, yağmur, EDS radar, kapı ve adım sesleri
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...settings, muted: !settings.muted })}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                settings.muted
                  ? 'bg-[#252A36] text-slate-300'
                  : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {settings.muted ? 'Kapalı' : 'Açık'}
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-white/8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-sm font-extrabold cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
};
