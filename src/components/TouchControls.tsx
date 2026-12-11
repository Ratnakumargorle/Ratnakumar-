import React, { useRef, useState } from 'react';
import { ArrowUp, Wind } from 'lucide-react';

interface TouchControlsProps {
  onMove: (x: number, z: number) => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
  onDash: () => void;
  dashCooldown: number; // 0 = ready, 0..1 = recharging
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  onJumpStart,
  onJumpEnd,
  onDash,
  dashCooldown,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [jumpActive, setJumpActive] = useState(false);

  const maxRadius = 46;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy, active: true });

    const normX = Math.abs(dx) < 6 ? 0 : dx / maxRadius;
    const normZ = Math.abs(dy) < 6 ? 0 : dy / maxRadius;
    onMove(normX, normZ);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  const dashReady = dashCooldown <= 0.01;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-6 sm:px-8 sm:pb-8">
      {/* Left Virtual Thumb Joystick */}
      <div
        ref={padRef}
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        role="application"
        aria-label="Movement Joystick"
        className="pointer-events-auto relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-2 border-white/25 bg-[#0c1324]/65 shadow-lg sm:h-36 sm:w-36"
      >
        {/* Subtle crosshairs */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-white/10" />
        <div
          className="pointer-events-none h-14 w-14 rounded-full border-2 border-amber-300/80 bg-amber-400/85 shadow-md transition-transform duration-75"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0) scale(${knob.active ? 1.08 : 1})`,
          }}
        />
      </div>

      {/* Right Action Buttons (Dash + Jump) */}
      <div className="pointer-events-auto flex items-end gap-4">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onDash();
          }}
          aria-label="Dash"
          className={`relative flex h-16 w-16 touch-none flex-col items-center justify-center rounded-full border-2 font-display text-xs font-bold tracking-wide shadow-lg transition-transform active:scale-95 ${
            dashReady
              ? 'border-sky-300/80 bg-sky-500/85 text-white'
              : 'border-white/15 bg-[#0c1324]/75 text-slate-400'
          }`}
        >
          <Wind className="h-5 w-5" />
          <span className="mt-0.5 text-[10px] leading-none">
            {dashReady ? 'Dash' : `${Math.ceil(dashCooldown * 100)}%`}
          </span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setJumpActive(true);
            onJumpStart();
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            setJumpActive(false);
            onJumpEnd();
          }}
          onPointerCancel={() => {
            setJumpActive(false);
            onJumpEnd();
          }}
          aria-label="Jump"
          className={`flex h-20 w-20 touch-none flex-col items-center justify-center rounded-full border-2 border-amber-200/90 bg-amber-500/90 font-display text-xs font-bold text-slate-950 shadow-xl transition-transform ${
            jumpActive ? 'scale-95 bg-amber-400' : 'scale-100'
          }`}
        >
          <ArrowUp className="h-7 w-7 stroke-[2.5]" />
          <span className="text-[11px] leading-none">Jump</span>
        </button>
      </div>
    </div>
  );
};
