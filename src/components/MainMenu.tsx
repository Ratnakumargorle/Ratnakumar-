import React from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLevelById } from '../game/levels';
import { ACHIEVEMENTS, hasSavedProgress } from '../game/storage';
import { ModalType, SaveData } from '../game/types';

interface MainMenuProps {
  save: SaveData;
  onPlay: () => void;
  onContinue: () => void;
  onOpenModal: (modal: ModalType) => void;
  onToggleSound: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onPlay,
  onContinue,
  onOpenModal,
  onToggleSound,
}) => {
  const canContinue = hasSavedProgress(save);
  const continueLevel = getLevelById(save.lastPlayedLevel);
  const totalStars = Object.values(save.levels).reduce((acc, l) => acc + l.stars, 0);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-[#070c18]/78 via-[#070c18]/38 to-[#070c18]/86 p-4 sm:p-8">
      {/* Top Bar — Clean 3-zone structure */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          {/* Custom SVG Sun-Relic Emblem */}
          <svg
            width="36"
            height="36"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="20" cy="20" r="18" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
            <polygon points="20,6 26,20 20,34 14,20" fill="#fbbf24" />
            <polygon points="6,20 20,14 34,20 20,26" fill="#38bdf8" fillOpacity="0.88" />
            <circle cx="20" cy="20" r="4" fill="#ffffff" />
          </svg>
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            Solara
          </span>
        </div>

        <div className="hidden items-center gap-4 text-xs font-medium text-slate-200 sm:flex">
          <span className="whitespace-nowrap">
            Stars <strong className="font-mono-num text-amber-300">{totalStars}/15</strong>
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="whitespace-nowrap">
            Achievements{' '}
            <strong className="font-mono-num text-sky-300">
              {save.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="whitespace-nowrap">
            Best <strong className="font-mono-num text-white">{save.stats.highestScore.toLocaleString()}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={save.settings.soundEnabled ? 'Turn sound off' : 'Turn sound on'}
          className="flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-[#0c1324]/85 px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#17223d] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {save.settings.soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-amber-300" />
              <span>Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-rose-400" />
              <span>Sound Off</span>
            </>
          )}
        </button>
      </header>

      {/* Center Hero Title & Primary Actions */}
      <main className="mx-auto my-auto flex w-full max-w-xl flex-col items-center text-center">
        <p className="mb-2 text-sm font-semibold tracking-wide text-amber-300">
          3D Sky-Island Adventure
        </p>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl [text-wrap:balance]">
          Solara: Skyward Relic
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
          Leap across five sunlit floating sanctuaries, outmaneuver ancient sentinels, and reclaim the hidden Star Relics.
        </p>

        {/* Primary Play & Continue Buttons */}
        <div className="mt-7 flex w-full max-w-sm flex-col gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-amber-400 px-6 font-display text-base font-extrabold text-slate-950 shadow-xl transition-transform duration-150 hover:bg-amber-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
          >
            <Play className="h-5 w-5 fill-slate-950" />
            <span>Play Adventure</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border px-5 font-display text-sm font-bold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
              canContinue
                ? 'border-sky-400/50 bg-[#0c1324]/88 text-white hover:bg-[#172544]'
                : 'cursor-not-allowed border-white/10 bg-[#0c1324]/55 text-slate-500'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>
              {canContinue ? `Continue — Level ${continueLevel.id}: ${continueLevel.name}` : 'Continue (Start a run first)'}
            </span>
          </button>
        </div>

        {/* Secondary Navigation Grid (All Functional) */}
        <div className="mt-4 grid w-full max-w-md grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onOpenModal('levels')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/84 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300/50 hover:bg-[#16203a] whitespace-nowrap"
          >
            <Compass className="h-4 w-4 text-amber-300" />
            <span>Levels</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('missions')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/84 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300/50 hover:bg-[#16203a] whitespace-nowrap"
          >
            <Award className="h-4 w-4 text-sky-300" />
            <span>Missions</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('leaderboard')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/84 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300/50 hover:bg-[#16203a] whitespace-nowrap"
          >
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('instructions')}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/84 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300/50 hover:bg-[#16203a] whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-emerald-300" />
            <span>Instructions</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            className="col-span-2 flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0c1324]/84 px-3 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-300/50 hover:bg-[#16203a] sm:col-span-2 whitespace-nowrap"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            <span>Settings</span>
          </button>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between text-xs text-slate-400">
        <span>Explorer: {save.playerName}</span>
        <span>Desktop Keyboard &amp; Mobile Touch Ready</span>
      </footer>
    </div>
  );
};
