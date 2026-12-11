import React, { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Compass,
  Crown,
  Flame,
  Gamepad2,
  Gem,
  Heart,
  Lock,
  Magnet,
  Play,
  Shield,
  Star,
  Trash2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { ACHIEVEMENTS } from '../game/storage';
import {
  GameSettings,
  GraphicsQuality,
  ModalType,
  SaveData,
  TouchControlsMode,
} from '../game/types';

interface ModalsProps {
  activeModal: ModalType;
  save: SaveData;
  onClose: () => void;
  onSelectLevel: (levelId: number) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onUpdatePlayerName: (name: string) => void;
  onResetProgress: () => void;
}

function formatBestTime(t: number | null): string {
  if (t === null) return '--';
  const m = Math.floor(t / 60);
  const s = (t % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

export const Modals: React.FC<ModalsProps> = ({
  activeModal,
  save,
  onClose,
  onSelectLevel,
  onUpdateSettings,
  onUpdatePlayerName,
  onResetProgress,
}) => {
  const [leaderboardFilter, setLeaderboardFilter] = useState<'all' | number>('all');
  const [missionsTab, setMissionsTab] = useState<'achievements' | 'missions'>('achievements');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!activeModal) return null;

  const titleMap: Record<Exclude<ModalType, null>, string> = {
    levels: 'Level Selection',
    settings: 'Game Settings',
    instructions: 'How to Play',
    leaderboard: 'Leaderboard',
    missions: 'Missions & Achievements',
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titleMap[activeModal]}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e1629] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <h2 className="font-display text-xl font-bold text-white">{titleMap[activeModal]}</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/12 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="game-scroll flex-1 overflow-y-auto p-5 sm:p-6">
          {/* ===================== LEVEL SELECT ===================== */}
          {activeModal === 'levels' && (
            <div className="flex flex-col gap-3">
              {LEVELS.map((lvl) => {
                const unlocked = lvl.id <= save.highestUnlockedLevel;
                const prog = save.levels[lvl.id];
                const stars = prog?.stars ?? 0;

                return (
                  <div
                    key={lvl.id}
                    className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      unlocked
                        ? 'border-white/14 bg-[#141f38]'
                        : 'border-white/8 bg-[#0b1120] opacity-70'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: lvl.theme.accentHex }}
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-base font-bold text-white truncate">
                          {lvl.id}. {lvl.name}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{lvl.subtitle}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{lvl.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>Par {lvl.parTime}s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">
                          Best: {prog ? prog.bestScore.toLocaleString() : '--'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">Time: {formatBestTime(prog?.bestTime ?? null)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center gap-1" aria-label={`${stars} of 3 stars`}>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-4 w-4 ${
                              s <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectLevel(lvl.id)}
                          className="flex h-10 items-center gap-1.5 rounded-lg bg-amber-400 px-4 font-display text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5 fill-slate-950" />
                          <span>Play</span>
                        </button>
                      ) : (
                        <span className="flex h-10 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-500 whitespace-nowrap">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ===================== SETTINGS ===================== */}
          {activeModal === 'settings' && (
            <div className="flex flex-col gap-6">
              {/* Player Name */}
              <div className="flex flex-col gap-2">
                <label htmlFor="player-name-input" className="text-sm font-semibold text-white">
                  Explorer Name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={save.playerName}
                  onChange={(e) => onUpdatePlayerName(e.target.value)}
                  className="h-11 rounded-xl border border-white/15 bg-[#141f38] px-3.5 text-sm text-white outline-none focus:border-amber-400"
                  placeholder="Skyrunner"
                />
              </div>

              {/* Audio Controls */}
              <div className="flex flex-col gap-4 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">Master Audio</p>
                    <p className="text-xs text-slate-400">Enable or mute all music and sound effects</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ soundEnabled: !save.settings.soundEnabled })}
                    className={`h-10 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
                      save.settings.soundEnabled
                        ? 'bg-amber-400 text-slate-950'
                        : 'border border-white/15 bg-[#141f38] text-slate-300'
                    }`}
                  >
                    {save.settings.soundEnabled ? 'Sound On' : 'Muted'}
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-200">Music Volume</span>
                    <span className="font-mono-num text-amber-300">
                      {Math.round(save.settings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                    className="h-2 w-full accent-amber-400"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-200">Sound Effects Volume</span>
                    <span className="font-mono-num text-amber-300">
                      {Math.round(save.settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={save.settings.sfxVolume}
                    onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                    className="h-2 w-full accent-amber-400"
                  />
                </div>
              </div>

              {/* Graphics & Controls */}
              <div className="flex flex-col gap-4 border-t border-white/10 pt-5">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-white">Graphics Quality</p>
                    <p className="text-xs text-slate-400">Lower resolution &amp; shadows for older mobile devices</p>
                  </div>
                  <div className="flex gap-1 rounded-lg bg-[#090f1d] p-1">
                    {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onUpdateSettings({ graphicsQuality: q })}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          save.settings.graphicsQuality === q
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-white">On-Screen Touch Controls</p>
                    <p className="text-xs text-slate-400">Virtual joystick &amp; Jump/Dash buttons</p>
                  </div>
                  <div className="flex gap-1 rounded-lg bg-[#090f1d] p-1">
                    {(['auto', 'always', 'hidden'] as TouchControlsMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdateSettings({ touchControls: m })}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          save.settings.touchControls === m
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-200">Camera Sensitivity</span>
                    <span className="font-mono-num text-amber-300">
                      {save.settings.cameraSensitivity.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.1}
                    value={save.settings.cameraSensitivity}
                    onChange={(e) => onUpdateSettings({ cameraSensitivity: Number(e.target.value) })}
                    className="h-2 w-full accent-amber-400"
                  />
                </div>
              </div>

              {/* Reset Save Data */}
              <div className="flex flex-col justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-white">Reset Saved Progress</p>
                  <p className="text-xs text-slate-400">Clear unlocked levels, stars, achievements, and scores</p>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/25 whitespace-nowrap"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Reset Data</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                      }}
                      className="h-10 rounded-lg bg-rose-500 px-3.5 text-xs font-bold text-white hover:bg-rose-400 whitespace-nowrap"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-10 rounded-lg border border-white/15 px-3 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== INSTRUCTIONS ===================== */}
          {activeModal === 'instructions' && (
            <div className="flex flex-col gap-6 text-sm text-slate-200">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#141f38] p-4">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                    <Gamepad2 className="h-4 w-4 text-amber-300" />
                    Desktop Controls
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-300">
                    <li className="flex justify-between">
                      <span className="font-semibold text-white">WASD / Arrow Keys</span>
                      <span>Move &amp; Steer</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-semibold text-white">Spacebar</span>
                      <span>Jump &amp; Double Jump</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-semibold text-white">Shift / J</span>
                      <span>Wind Dash Burst</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-semibold text-white">Q / E or Drag</span>
                      <span>Rotate Camera</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-semibold text-white">P / Esc</span>
                      <span>Pause Game</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#141f38] p-4">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
                    <Compass className="h-4 w-4 text-sky-300" />
                    Mobile Touch Controls
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-slate-300">
                    <li>Use the left thumb joystick to run smoothly in any direction.</li>
                    <li>Tap <strong>Jump</strong> once to leap, and tap again mid-air for a jetpack Double Jump.</li>
                    <li>Tap <strong>Dash</strong> to cross wide chasms or dodge sweepers.</li>
                    <li>Enable touch controls anytime in Settings to test on desktop.</li>
                  </ul>
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <h3 className="font-display text-base font-bold text-white">Enemies, Hazards &amp; Power-Ups</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#141f38] p-3">
                    <Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">Stomp Enemies:</strong> Jump on top of Stone Sentinels, Ember Beetles, or Sky Drones to defeat them for +250 score and a bounce!
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#141f38] p-3">
                    <Gem className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">Star Relics:</strong> Find 3 hidden sky crystals per level to earn 3-Star mastery and complete bonus missions.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#141f38] p-3">
                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">Aegis Shield &amp; Heart:</strong> Shield blocks 1 hazard hit; Hearts restore health or award bonus points.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#141f38] p-3">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <p className="text-xs text-slate-300">
                      <strong className="text-white">Speed &amp; Magnet:</strong> Wind Surge boosts running speed while Relic Magnet pulls nearby gold coins straight to you.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== LEADERBOARD ===================== */}
          {activeModal === 'leaderboard' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLeaderboardFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    leaderboardFilter === 'all'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#141f38] text-slate-300 hover:text-white'
                  }`}
                >
                  All Levels
                </button>
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLeaderboardFilter(l.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      leaderboardFilter === l.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#141f38] text-slate-300 hover:text-white'
                    }`}
                  >
                    Lv {l.id}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#141f38]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Explorer</th>
                      <th className="px-4 py-3 font-semibold">Level</th>
                      <th className="px-4 py-3 font-semibold">Time</th>
                      <th className="px-4 py-3 text-right font-semibold">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {save.leaderboard
                      .filter((entry) => leaderboardFilter === 'all' || entry.levelId === leaderboardFilter)
                      .slice(0, 10)
                      .map((entry, idx) => (
                        <tr
                          key={entry.id}
                          className={entry.isPlayer ? 'bg-amber-400/12 text-white' : 'text-slate-200'}
                        >
                          <td className="px-4 py-3 font-mono-num font-bold text-amber-300">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {entry.name}
                            {entry.isPlayer && (
                              <span className="ml-2 text-[11px] font-medium text-amber-300">(You)</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-300">Lv {entry.levelId}</td>
                          <td className="px-4 py-3 font-mono-num text-slate-300">{entry.time.toFixed(1)}s</td>
                          <td className="px-4 py-3 text-right font-mono-num font-bold text-white">
                            {entry.score.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {save.leaderboard.filter(
                  (entry) => leaderboardFilter === 'all' || entry.levelId === leaderboardFilter
                ).length === 0 && (
                  <p className="p-6 text-center text-xs text-slate-400">
                    No runs recorded for this level yet. Complete it to claim the top spot.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ===================== MISSIONS & ACHIEVEMENTS ===================== */}
          {activeModal === 'missions' && (
            <div className="flex flex-col gap-4">
              <div className="flex gap-1 rounded-xl bg-[#090f1d] p-1">
                <button
                  type="button"
                  onClick={() => setMissionsTab('achievements')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    missionsTab === 'achievements'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Achievements ({save.unlockedAchievements.length}/{ACHIEVEMENTS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMissionsTab('missions')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    missionsTab === 'missions'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Level Missions ({Object.values(save.levels).filter((l) => l.missionCompleted).length}/{LEVELS.length})
                </button>
              </div>

              {missionsTab === 'achievements' ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = save.unlockedAchievements.includes(ach.id);
                    const currentVal = Math.min(ach.target, ach.getValue(save));
                    const pct = Math.min(100, Math.round((currentVal / ach.target) * 100));

                    const IconComp =
                      ach.icon === 'coins'
                        ? Coins
                        : ach.icon === 'star'
                          ? Star
                          : ach.icon === 'zap'
                            ? Zap
                            : ach.icon === 'shield'
                              ? Shield
                              : ach.icon === 'flame'
                                ? Flame
                                : ach.icon === 'crown'
                                  ? Crown
                                  : ach.icon === 'compass'
                                    ? Compass
                                    : Trophy;

                    return (
                      <div
                        key={ach.id}
                        className={`rounded-xl border p-4 ${
                          unlocked
                            ? 'border-amber-400/45 bg-[#16223d]'
                            : 'border-white/10 bg-[#141f38]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                unlocked ? 'bg-amber-400 text-slate-950' : 'bg-white/8 text-slate-400'
                              }`}
                            >
                              <IconComp className="h-4 w-4" />
                            </div>
                            <div>
                              <h3 className="font-display text-sm font-bold text-white">{ach.title}</h3>
                              <p className="text-xs text-slate-400">{ach.description}</p>
                            </div>
                          </div>
                          {unlocked && <Check className="h-4 w-4 shrink-0 text-emerald-400" />}
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-mono-num">
                            {currentVal}/{ach.target}
                          </span>
                          <span className={unlocked ? 'font-semibold text-amber-300' : ''}>
                            {unlocked ? 'Unlocked' : `+${ach.rewardScore} pts`}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${unlocked ? 'bg-amber-400' : 'bg-sky-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {LEVELS.map((lvl) => {
                    const done = Boolean(save.levels[lvl.id]?.missionCompleted);
                    return (
                      <div
                        key={lvl.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#141f38] p-4"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/8 text-slate-400'
                            }`}
                          >
                            {done ? <Check className="h-4 w-4" /> : <Award className="h-4 w-4" />}
                          </div>
                          <div>
                            <h3 className="font-display text-sm font-bold text-white">
                              Level {lvl.id}: {lvl.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-300">{lvl.missionText}</p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            done ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {done ? 'Completed' : 'In Progress'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Career Stats Footer */}
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 text-amber-300" />
                  Total Coins: <strong className="font-mono-num text-white">{save.stats.totalCoins}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-rose-400" />
                  Enemies Stomped:{' '}
                  <strong className="font-mono-num text-white">{save.stats.totalEnemiesDefeated}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <Magnet className="h-3.5 w-3.5 text-purple-300" />
                  Dashes: <strong className="font-mono-num text-white">{save.stats.totalDashes}</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
