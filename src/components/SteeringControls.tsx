import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { requestHorn } from '../game/interactions/horn';
import { ControlInputs, ControlScheme } from '../game/types';

interface SteeringControlsProps {
  scheme: ControlScheme;
  isOnFoot: boolean;
  touchInputsRef: React.MutableRefObject<ControlInputs>;
}

export const SteeringControls: React.FC<SteeringControlsProps> = ({
  scheme,
  isOnFoot,
  touchInputsRef,
}) => {
  const [wheelAngle, setWheelAngle] = useState(0); // -1..1
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const wheelBoxRef = useRef<HTMLDivElement | null>(null);
  const joyBoxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const setTouch = (patch: Partial<ControlInputs>) => {
    touchInputsRef.current = { ...touchInputsRef.current, ...patch };
  };

  // 1. Virtual Draggable Steering Wheel
  if (scheme === 'wheel' && !isOnFoot) {
    const updateWheelFromClientX = (clientX: number) => {
      const rect = wheelBoxRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width * 0.5;
      const norm = Math.max(-1, Math.min(1, (clientX - cx) / (rect.width * 0.45)));
      setWheelAngle(norm);
      setTouch({ steer: norm });
    };

    const stopWheel = () => {
      draggingRef.current = false;
      setWheelAngle(0);
      setTouch({ steer: 0 });
    };

    return (
      <div className="flex items-end gap-2 pointer-events-auto">
        <div
          ref={wheelBoxRef}
          role="slider"
          aria-label="Sanal Direksiyon"
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={Math.round(wheelAngle * 100)}
          tabIndex={-1}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            updateWheelFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateWheelFromClientX(e.clientX);
          }}
          onPointerUp={stopWheel}
          onPointerCancel={stopWheel}
          className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#11141B]/90 border border-white/18 shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
        >
          <svg
            viewBox="0 0 120 120"
            className="w-24 h-24 sm:w-28 sm:h-28"
            style={{
              transform: `rotate(${wheelAngle * 450}deg)`,
              transition: draggingRef.current ? 'none' : 'transform 140ms ease-out',
            }}
          >
            {/* Outer leather rim */}
            <circle cx="60" cy="60" r="46" fill="none" stroke="#E2E8F0" strokeWidth="11" />
            <circle cx="60" cy="60" r="46" fill="none" stroke="#1E293B" strokeWidth="7" />
            {/* Yellow top center motorsport stripe */}
            <path d="M54 14 L66 14" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" />
            {/* 3 Spokes */}
            <line x1="18" y1="60" x2="102" y2="60" stroke="#334155" strokeWidth="9" strokeLinecap="round" />
            <line x1="60" y1="60" x2="60" y2="102" stroke="#334155" strokeWidth="9" strokeLinecap="round" />
            {/* Center 07 horn hub */}
            <circle cx="60" cy="60" r="15" fill="#0F172A" stroke="#FACC15" strokeWidth="2.5" />
            <text
              x="60"
              y="64"
              textAnchor="middle"
              fill="#FACC15"
              fontSize="11"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
            >
              07
            </text>
          </svg>
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Korna Çal"
          onClick={(e) => {
            e.currentTarget.blur();
            requestHorn();
          }}
          className="flex w-11 h-11 rounded-full bg-[#11141B]/90 active:bg-amber-500 border border-white/15 items-center justify-center text-xs font-bold text-slate-200 cursor-pointer"
        >
          H
        </button>
      </div>
    );
  }

  // 2. Virtual 360° Analog Joystick
  if (scheme === 'joystick') {
    const updateJoy = (clientX: number, clientY: number) => {
      const rect = joyBoxRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      const nx = dx / maxR;
      const ny = -dy / maxR; // up = +1
      setKnobPos({ x: dx, y: dy });
      if (isOnFoot) {
        setTouch({ steer: nx, moveX: nx, moveY: ny, throttle: 0, brake: 0 });
      } else {
        setTouch({
          steer: nx,
          throttle: ny > 0.15 ? ny : 0,
          brake: ny < -0.15 ? -ny : 0,
        });
      }
    };

    const resetJoy = () => {
      draggingRef.current = false;
      setKnobPos({ x: 0, y: 0 });
      setTouch({ steer: 0, throttle: 0, brake: 0, moveX: 0, moveY: 0 });
    };

    return (
      <div className="flex items-end gap-2 pointer-events-auto">
        <div
          ref={joyBoxRef}
          role="application"
          aria-label="Analog Kontrol Kolu"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            updateJoy(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateJoy(e.clientX, e.clientY);
          }}
          onPointerUp={resetJoy}
          onPointerCancel={resetJoy}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#11141B]/88 border-2 border-white/18 shadow-2xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="w-12 h-12 rounded-full border border-white/10" />
          <div
            className="absolute w-12 h-12 rounded-full bg-[#FACC15] border-2 border-slate-950 shadow-lg"
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
              transition: draggingRef.current ? 'none' : 'transform 120ms ease-out',
            }}
          />
        </div>
        {!isOnFoot && <button type="button" aria-label="Korna Çal" onClick={requestHorn}
          className="w-11 h-11 rounded-full bg-[#11141B]/90 border border-white/15 text-white">H</button>}
      </div>
    );
  }

  // 3. Default Buttons (Left / Right + Horn)
  return (
    <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Sola Dön"
        onPointerDown={() => setTouch({ steer: -1 })}
        onPointerUp={() => setTouch({ steer: 0 })}
        onPointerLeave={() => setTouch({ steer: 0 })}
        onPointerCancel={() => setTouch({ steer: 0 })}
        className="w-14 h-14 sm:w-16 sm:h-14 rounded-2xl bg-[#11141B]/90 active:bg-[#2563EB] border border-white/15 flex items-center justify-center text-white shadow-xl cursor-pointer"
      >
        <ArrowLeft className="w-6 h-6" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Sağa Dön"
        onPointerDown={() => setTouch({ steer: 1 })}
        onPointerUp={() => setTouch({ steer: 0 })}
        onPointerLeave={() => setTouch({ steer: 0 })}
        onPointerCancel={() => setTouch({ steer: 0 })}
        className="w-14 h-14 sm:w-16 sm:h-14 rounded-2xl bg-[#11141B]/90 active:bg-[#2563EB] border border-white/15 flex items-center justify-center text-white shadow-xl cursor-pointer"
      >
        <ArrowRight className="w-6 h-6" />
      </button>

      {!isOnFoot && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Korna Çal"
          onClick={(e) => {
            e.currentTarget.blur();
            requestHorn();
          }}
          className="flex w-11 h-11 rounded-full bg-[#11141B]/90 active:bg-amber-500 border border-white/15 items-center justify-center text-xs font-bold text-slate-200 cursor-pointer"
        >
          H
        </button>
      )}
    </div>
  );
};
