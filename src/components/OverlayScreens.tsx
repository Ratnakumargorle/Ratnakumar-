import React from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Compass,
  Home,
  Play,
  RotateCcw,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { LevelResult } from '../game/types';

interface PauseOverlayProps {
  levelId: number;
  levelName: string;
  soundEnabled: boolean;
  onResume: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  levelId,
  levelName,
  soundEnabled,
  onResume,
  onRestart,
  onToggleSound,
  onOpenSettings,
  onMainMenu,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
    <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0e1629] p-6 text-center shadow-2xl">
      <p className="text-xs font-semibold text-amber-300">
        Level {levelId} · {levelName}
      </p>
      <h2 className="mt-1 font-display text-3xl font-extrabold text-white">Game Paused</h2>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 font-display text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
        >
          <Play className="h-4 w-4 fill-slate-950" />
          <span>Resume</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#15203b] text-sm font-semibold text-white transition-colors hover:bg-[#1c2b4f]"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Restart Level</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1c2b4f]"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1c2b4f]"
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onMainMenu}
          className="mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/8 hover:text-white"
        >
          <Home className="h-4 w-4" />
          <span>Main Menu</span>
        </button>
      </div>
    </div>
  </div>
);

interface VictoryOverlayProps {
  result: LevelResult;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export const VictoryOverlay: React.FC<VictoryOverlayProps> = ({
  result,
  onNextLevel,
  onReplay,
  onMainMenu,
}) => {
  const hasNextLevel = result.levelId < LEVELS.length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/74 p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#0e1629] p-6 text-center shadow-2xl">
        <p className="text-xs font-semibold text-amber-300">
          Level {result.levelId} Complete
        </p>
        <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
          {hasNextLevel ? result.levelName : 'Crown of Solara Cleared!'}
        </h2>

        {/* 3-Star Showcase */}
        <div className="mt-4 flex items-center justify-center gap-3" aria-label={`${result.stars} out of 3 stars`}>
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-10 w-10 ${
                s <= result.stars
                  ? 'fill-amber-400 text-amber-300 drop-shadow-md'
                  : 'fill-slate-800 text-slate-600'
              }`}
            />
          ))}
        </div>

        {result.isNewBest && (
          <p className="mt-2 text-xs font-bold text-emerald-400">New Personal Best Score</p>
        )}

        {/* Score Breakdown */}
        <div className="mt-5 space-y-2 rounded-xl border border-white/10 bg-[#141f38] p-4 text-xs">
          <div className="flex justify-between text-slate-300">
            <span>Coins Collected ({result.coins}/{result.totalCoins})</span>
            <span className="font-mono-num font-semibold text-white">{result.baseScore.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Time Bonus ({result.elapsedTime.toFixed(1)}s / Par {result.parTime}s)</span>
            <span className="font-mono-num font-semibold text-sky-300">+{result.timeBonus.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Health &amp; Lives Bonus</span>
            <span className="font-mono-num font-semibold text-emerald-300">+{result.healthBonus.toLocaleString()}</span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
            <span>Total Score</span>
            <span className="font-mono-num text-amber-300">{result.score.toLocaleString()}</span>
          </div>
        </div>

        {/* Relics & Mission Status */}
        <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-300">
          <span>
            Relics: <strong className="font-mono-num text-sky-300">{result.relics}/{result.totalRelics}</strong>
          </span>
          <span className={result.missionCompleted ? 'flex items-center gap-1 font-semibold text-emerald-400' : 'text-slate-400'}>
            {result.missionCompleted && <Check className="h-3.5 w-3.5" />}
            {result.missionCompleted ? 'Level Mission Completed' : 'Mission Incomplete'}
          </span>
        </div>

        {result.unlockedAchievements.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Award className="h-3.5 w-3.5" />
              Unlocked: {result.unlockedAchievements.join(', ')}
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          {hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 font-display text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <span>Next Level</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-white hover:bg-[#1c2b4f]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-slate-200 hover:bg-[#1c2b4f]"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverOverlayProps {
  result: LevelResult;
  onRetry: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  result,
  onRetry,
  onLevelSelect,
  onMainMenu,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
    <div className="w-full max-w-sm rounded-2xl border border-rose-500/35 bg-[#0e1629] p-6 text-center shadow-2xl">
      <p className="text-xs font-semibold text-rose-400">
        Level {result.levelId} · {result.levelName}
      </p>
      <h2 className="mt-1 font-display text-3xl font-extrabold text-white">Game Over</h2>
      <p className="mt-2 text-xs text-slate-300">
        You ran out of lives before reaching the Sun Portal.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#141f38] p-3.5 text-center">
        <div>
          <p className="text-[11px] text-slate-400">Score</p>
          <p className="mt-0.5 font-mono-num text-sm font-bold text-amber-300">
            {result.score.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">Coins</p>
          <p className="mt-0.5 font-mono-num text-sm font-bold text-white">{result.coins}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-400">Enemies</p>
          <p className="mt-0.5 font-mono-num text-sm font-bold text-white">{result.enemiesDefeated}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onRetry}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 font-display text-sm font-extrabold text-slate-950 transition-colors hover:bg-amber-300"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Try Again</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onLevelSelect}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-white hover:bg-[#1c2b4f]"
          >
            <Compass className="h-4 w-4" />
            <span>Levels</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#15203b] text-xs font-semibold text-slate-200 hover:bg-[#1c2b4f]"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  </div>
);
