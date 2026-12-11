import { AchievementDef, GameSettings, LeaderboardEntry, LevelResult, SaveData } from './types';

const STORAGE_KEY = 'solara_skyward_relic_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  graphicsQuality: 'high',
  touchControls: 'auto',
  cameraSensitivity: 1.0,
};

const SEEDED_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'rival-1', name: 'Aurelia', score: 9450, levelId: 5, stars: 3, time: 68.4, date: 'Season Best' },
  { id: 'rival-2', name: 'Kaelen', score: 7820, levelId: 4, stars: 3, time: 62.1, date: 'Season Best' },
  { id: 'rival-3', name: 'Sora', score: 6340, levelId: 3, stars: 3, time: 54.8, date: 'Season Best' },
  { id: 'rival-4', name: 'Taro', score: 5120, levelId: 2, stars: 2, time: 49.2, date: 'Season Best' },
  { id: 'rival-5', name: 'Mina', score: 3890, levelId: 1, stars: 3, time: 37.5, date: 'Season Best' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_flight',
    title: 'Skyward Initiate',
    description: 'Complete your first floating island level.',
    rewardScore: 250,
    icon: 'compass',
    target: 1,
    getValue: (s) => s.stats.totalLevelsCleared,
  },
  {
    id: 'coin_collector',
    title: 'Golden Hoarder',
    description: 'Collect 50 gold coins across all runs.',
    rewardScore: 300,
    icon: 'coins',
    target: 50,
    getValue: (s) => s.stats.totalCoins,
  },
  {
    id: 'coin_tycoon',
    title: 'Treasure Sovereign',
    description: 'Collect 150 gold coins across all runs.',
    rewardScore: 600,
    icon: 'coins',
    target: 150,
    getValue: (s) => s.stats.totalCoins,
  },
  {
    id: 'sentinel_slayer',
    title: 'Sentinel Breaker',
    description: 'Stomp and defeat 10 enemies.',
    rewardScore: 400,
    icon: 'flame',
    target: 10,
    getValue: (s) => s.stats.totalEnemiesDefeated,
  },
  {
    id: 'relic_hunter',
    title: 'Relic Seeker',
    description: 'Discover 6 Star Relics hidden across the islands.',
    rewardScore: 500,
    icon: 'star',
    target: 6,
    getValue: (s) => Object.values(s.levels).reduce((acc, l) => acc + l.bestRelics, 0),
  },
  {
    id: 'air_dasher',
    title: 'Wind Sprinter',
    description: 'Perform 25 wind dashes during gameplay.',
    rewardScore: 250,
    icon: 'zap',
    target: 25,
    getValue: (s) => s.stats.totalDashes,
  },
  {
    id: 'three_star_hero',
    title: 'Radiant Perfection',
    description: 'Earn a 3-Star rating on any level.',
    rewardScore: 500,
    icon: 'trophy',
    target: 1,
    getValue: (s) => Object.values(s.levels).filter((l) => l.stars >= 3).length,
  },
  {
    id: 'sky_master',
    title: 'Crown of Solara',
    description: 'Complete all 5 adventure levels.',
    rewardScore: 1200,
    icon: 'crown',
    target: 5,
    getValue: (s) => Object.values(s.levels).filter((l) => l.completed).length,
  },
];

export function createDefaultSaveData(): SaveData {
  return {
    playerName: 'Skyrunner',
    highestUnlockedLevel: 1,
    lastPlayedLevel: 1,
    levels: {},
    stats: {
      totalCoins: 0,
      totalRelics: 0,
      totalEnemiesDefeated: 0,
      totalJumps: 0,
      totalDashes: 0,
      totalLevelsCleared: 0,
      perfectLevels: 0,
      highestScore: 0,
    },
    unlockedAchievements: [],
    leaderboard: [...SEEDED_LEADERBOARD],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSaveData();
    return {
      ...defaults,
      ...parsed,
      stats: { ...defaults.stats, ...(parsed.stats ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      levels: parsed.levels ?? {},
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      leaderboard:
        Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
          ? parsed.leaderboard
          : [...SEEDED_LEADERBOARD],
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSaveData();
  persistSaveData(fresh);
  return fresh;
}

export function hasSavedProgress(data: SaveData): boolean {
  return (
    data.highestUnlockedLevel > 1 ||
    Object.values(data.levels).some((l) => l.completed) ||
    data.stats.totalCoins > 0
  );
}

export function evaluateAchievements(data: SaveData): { updated: SaveData; newlyUnlocked: AchievementDef[] } {
  const newlyUnlocked: AchievementDef[] = [];
  const nextUnlocked = new Set(data.unlockedAchievements);

  for (const ach of ACHIEVEMENTS) {
    if (!nextUnlocked.has(ach.id) && ach.getValue(data) >= ach.target) {
      nextUnlocked.add(ach.id);
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { updated: data, newlyUnlocked: [] };
  }

  const updated: SaveData = {
    ...data,
    unlockedAchievements: Array.from(nextUnlocked),
  };
  return { updated, newlyUnlocked };
}

export function recordLevelOutcome(
  current: SaveData,
  result: LevelResult,
  runStats: { jumps: number; dashes: number }
): { save: SaveData; newlyUnlocked: AchievementDef[] } {
  const prevLevel = current.levels[result.levelId] ?? {
    completed: false,
    bestScore: 0,
    bestTime: null,
    stars: 0,
    bestRelics: 0,
    missionCompleted: false,
  };

  const nextLevels = { ...current.levels };
  if (result.victory) {
    nextLevels[result.levelId] = {
      completed: true,
      bestScore: Math.max(prevLevel.bestScore, result.score),
      bestTime:
        prevLevel.bestTime === null
          ? result.elapsedTime
          : Math.min(prevLevel.bestTime, result.elapsedTime),
      stars: Math.max(prevLevel.stars, result.stars),
      bestRelics: Math.max(prevLevel.bestRelics, result.relics),
      missionCompleted: prevLevel.missionCompleted || result.missionCompleted,
    };
  } else {
    nextLevels[result.levelId] = {
      ...prevLevel,
      bestScore: Math.max(prevLevel.bestScore, result.score),
      bestRelics: Math.max(prevLevel.bestRelics, result.relics),
    };
  }

  const nextHighestUnlocked = result.victory
    ? Math.min(5, Math.max(current.highestUnlockedLevel, result.levelId + 1))
    : current.highestUnlockedLevel;

  const nextStats = {
    totalCoins: current.stats.totalCoins + result.coins,
    totalRelics: current.stats.totalRelics + result.relics,
    totalEnemiesDefeated: current.stats.totalEnemiesDefeated + result.enemiesDefeated,
    totalJumps: current.stats.totalJumps + runStats.jumps,
    totalDashes: current.stats.totalDashes + runStats.dashes,
    totalLevelsCleared: current.stats.totalLevelsCleared + (result.victory ? 1 : 0),
    perfectLevels: Object.values(nextLevels).filter((l) => l.stars >= 3).length,
    highestScore: Math.max(current.stats.highestScore, result.score),
  };

  const today = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  let nextLeaderboard = [...current.leaderboard];
  if (result.score > 0) {
    nextLeaderboard.push({
      id: `run-${Date.now()}`,
      name: current.playerName || 'Skyrunner',
      score: result.score,
      levelId: result.levelId,
      stars: result.stars,
      time: Number(result.elapsedTime.toFixed(1)),
      date: today,
      isPlayer: true,
    });
    nextLeaderboard.sort((a, b) => b.score - a.score);
    nextLeaderboard = nextLeaderboard.slice(0, 15);
  }

  const interim: SaveData = {
    ...current,
    highestUnlockedLevel: nextHighestUnlocked,
    lastPlayedLevel: result.victory ? Math.min(5, result.levelId + 1) : result.levelId,
    levels: nextLevels,
    stats: nextStats,
    leaderboard: nextLeaderboard,
  };

  const { updated, newlyUnlocked } = evaluateAchievements(interim);
  persistSaveData(updated);
  return { save: updated, newlyUnlocked };
}
