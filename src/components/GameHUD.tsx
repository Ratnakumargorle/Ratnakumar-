import React from 'react';
import {
  Coins,
  Gem,
  Heart,
  Magnet,
  Pause,
  Shield,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { GameToast, HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  soundEnabled: boolean;
  showDesktopHints: boolean;
  toast: GameToast | null;
  onToggleSound: () => void;
  onPause: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const tenths = Math.floor((sec % 1) * 10);
  return `${m}:${String(s).padStart(2, '0')}.${tenths}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  soundEnabled,
  showDesktopHints,
  toast,
  onToggleSound,
  onPause,
}) => {
  return (
    <>
      {/* Top HUD Bar — crisp semi-opaque obsidian surfaces, no backdrop-blur over WebGL */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Health Hearts, Lives, Active Power-Ups */}
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0c1324]/82 px-3 py-2 shadow-lg">
            <div className="flex items-center gap-1" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
              {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-5 w-5 transition-transform duration-150 ${
                    idx < hud.health
                      ? 'fill-rose-500 text-rose-400 scale-100'
                      : 'fill-slate-800 text-slate-600 scale-90'
                  }`}
                />
              ))}
            </div>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-200 whitespace-nowrap">
              <span className="text-slate-400">Lives</span>
              <span className="font-mono-num text-sm font-bold text-amber-300">{hud.lives}</span>
            </div>
          </div>

          {/* Active Power-Up Indicators */}
          {(hud.powerUps.shield || hud.powerUps.speedTimer > 0 || hud.powerUps.magnetTimer > 0) && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/82 px-3 py-1.5 text-xs font-medium text-slate-100">
              {hud.powerUps.shield && (
                <span className="flex items-center gap-1 text-sky-300 whitespace-nowrap">
                  <Shield className="h-3.5 w-3.5" />
                  Shield
                </span>
              )}
              {hud.powerUps.speedTimer > 0 && (
                <span className="flex items-center gap-1 text-amber-300 whitespace-nowrap">
                  <Zap className="h-3.5 w-3.5" />
                  <span className="font-mono-num">{hud.powerUps.speedTimer.toFixed(1)}s</span>
                </span>
              )}
              {hud.powerUps.magnetTimer > 0 && (
                <span className="flex items-center gap-1 text-purple-300 whitespace-nowrap">
                  <Magnet className="h-3.5 w-3.5" />
                  <span className="font-mono-num">{hud.powerUps.magnetTimer.toFixed(1)}s</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Center: Level Title, Relics, Timer & Portal Progress */}
        <div className="hidden flex-col items-center gap-1.5 rounded-xl border border-white/15 bg-[#0c1324]/82 px-4 py-2 shadow-lg md:flex">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="font-display text-sm font-bold text-white whitespace-nowrap">
              {hud.levelId}. {hud.levelName}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="flex items-center gap-1 text-sky-300 whitespace-nowrap">
              <Gem className="h-3.5 w-3.5" />
              <span className="font-mono-num font-bold">{hud.relics}/{hud.totalRelics}</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num font-semibold text-slate-100 whitespace-nowrap">
              {formatTime(hud.elapsedTime)}
            </span>
          </div>
          <div className="h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-amber-400 transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.03, hud.progress)})` }}
            />
          </div>
        </div>

        {/* Right: Score, Coins, Dash Ready, Audio & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0c1324]/82 px-3 py-2 shadow-lg">
            <div className="flex items-center gap-1.5 text-amber-300 whitespace-nowrap">
              <Coins className="h-4 w-4" />
              <span className="font-mono-num text-sm font-bold">{hud.coins}</span>
            </div>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="hidden text-xs text-slate-400 sm:inline">Score</span>
              <span className="font-mono-num text-sm font-bold text-white">{hud.score.toLocaleString()}</span>
              {hud.combo >= 4 && (
                <span className="font-mono-num text-xs font-bold text-amber-400">
                  x{Math.min(4, 1 + Math.floor(hud.combo / 4))}
                </span>
              )}
            </div>
            <span className="hidden h-4 w-px bg-white/15 sm:inline" aria-hidden="true" />
            <div
              className="hidden items-center gap-1 text-xs sm:flex whitespace-nowrap"
              title="Wind Dash status"
            >
              <Wind className={`h-3.5 w-3.5 ${hud.dashCooldown <= 0.01 ? 'text-sky-300' : 'text-slate-500'}`} />
              <span className={hud.dashCooldown <= 0.01 ? 'text-sky-200 font-semibold' : 'text-slate-500'}>
                {hud.dashCooldown <= 0.01 ? 'Ready' : `${Math.round((1 - hud.dashCooldown) * 100)}%`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0c1324]/82 text-slate-200 shadow-lg transition-colors hover:bg-[#17223d] hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0c1324]/82 text-slate-200 shadow-lg transition-colors hover:bg-[#17223d] hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Compact Mobile Level Timer & Relics Strip */}
      <div className="pointer-events-none fixed inset-x-0 top-15 z-10 flex justify-center md:hidden">
        <div className="flex items-center gap-2.5 rounded-lg border border-white/12 bg-[#0c1324]/78 px-3 py-1 text-xs text-slate-200">
          <span className="font-semibold text-white">Lv {hud.levelId}</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="flex items-center gap-1 text-sky-300">
            <Gem className="h-3 w-3" />
            <span className="font-mono-num">{hud.relics}/{hud.totalRelics}</span>
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="font-mono-num">{formatTime(hud.elapsedTime)}</span>
        </div>
      </div>

      {/* Toast Notification (Checkpoints, Relics, Power-ups, Achievements) */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-22 z-30 flex justify-center px-4 md:top-20">
          <div className="rounded-xl border border-amber-400/45 bg-[#0c1324]/92 px-4 py-2.5 text-center shadow-xl">
            <p className="font-display text-sm font-bold text-amber-300">{toast.title}</p>
            {toast.subtitle && <p className="text-xs text-slate-300">{toast.subtitle}</p>}
          </div>
        </div>
      )}

      {/* Subtle Bottom Desktop Controls Helper */}
      {showDesktopHints && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-4 rounded-xl border border-white/12 bg-[#0c1324]/75 px-4 py-2 text-xs text-slate-300 md:flex">
          <span className="whitespace-nowrap">
            <strong className="text-white">WASD / Arrows</strong> Move
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">
            <strong className="text-white">Space</strong> Jump / Double Jump
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">
            <strong className="text-white">Shift</strong> Wind Dash
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">
            <strong className="text-white">Q / E</strong> Camera
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="whitespace-nowrap">
            <strong className="text-white">P</strong> Pause
          </span>
        </div>
      )}
    </>
  );
};
