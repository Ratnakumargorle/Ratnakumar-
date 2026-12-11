export type ScreenMode =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'gameover';

export type ModalType =
  | null
  | 'levels'
  | 'settings'
  | 'instructions'
  | 'leaderboard'
  | 'missions';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type TouchControlsMode = 'auto' | 'always' | 'hidden';
export type PowerUpType = 'shield' | 'speed' | 'magnet' | 'heart';
export type EnemyType = 'sentinel' | 'beetle' | 'drone';
export type BiomeType = 'meadows' | 'windmills' | 'canyon' | 'citadel' | 'summit';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  style?: 'grass' | 'stone' | 'sand' | 'marble' | 'obsidian' | 'bridge';
  moveAxis?: 'x' | 'y' | 'z';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface EnemyDef {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  z: number;
  patrolAxis: 'x' | 'z';
  patrolRange: number;
  speed: number;
}

export interface CoinDef {
  x: number;
  y: number;
  z: number;
}

export interface RelicDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface PowerUpDef {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  z: number;
}

export interface BouncePadDef {
  x: number;
  y: number;
  z: number;
  power: number;
}

export interface SpikeTrapDef {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  cyclePeriod?: number; // seconds, 0 = always up
  phase?: number;
}

export interface SweeperDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  speed: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface BiomeTheme {
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  accentHex: string;
  accentNum: number;
  cloudColor: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  biome: BiomeType;
  difficulty: 'Beginner' | 'Moderate' | 'Challenging' | 'Hard' | 'Master';
  parTime: number;
  missionText: string;
  theme: BiomeTheme;
  spawn: Vec3;
  goal: Vec3;
  fallLimitY: number;
  platforms: PlatformDef[];
  enemies: EnemyDef[];
  coins: CoinDef[];
  relics: RelicDef[];
  powerUps: PowerUpDef[];
  bouncePads: BouncePadDef[];
  spikes: SpikeTrapDef[];
  sweepers: SweeperDef[];
  checkpoints: CheckpointDef[];
}

export interface ActivePowerUps {
  shield: boolean;
  speedTimer: number;
  magnetTimer: number;
}

export interface HudSnapshot {
  levelId: number;
  levelName: string;
  health: number;
  maxHealth: number;
  lives: number;
  score: number;
  coins: number;
  totalCoins: number;
  relics: number;
  totalRelics: number;
  enemiesDefeated: number;
  elapsedTime: number;
  combo: number;
  dashCooldown: number; // 0 = ready, 0..1 = recharging
  progress: number; // 0..1 toward portal
  powerUps: ActivePowerUps;
}

export interface LevelResult {
  levelId: number;
  levelName: string;
  victory: boolean;
  score: number;
  baseScore: number;
  timeBonus: number;
  healthBonus: number;
  coins: number;
  totalCoins: number;
  relics: number;
  totalRelics: number;
  enemiesDefeated: number;
  elapsedTime: number;
  parTime: number;
  stars: number; // 0..3
  isNewBest: boolean;
  missionCompleted: boolean;
  unlockedAchievements: string[];
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestTime: number | null;
  stars: number;
  bestRelics: number;
  missionCompleted: boolean;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  graphicsQuality: GraphicsQuality;
  touchControls: TouchControlsMode;
  cameraSensitivity: number; // 0.5..1.5
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  levelId: number;
  stars: number;
  time: number;
  date: string;
  isPlayer?: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardScore: number;
  icon: 'trophy' | 'coins' | 'star' | 'zap' | 'shield' | 'flame' | 'crown' | 'compass';
  target: number;
  getValue: (save: SaveData) => number;
}

export interface CareerStats {
  totalCoins: number;
  totalRelics: number;
  totalEnemiesDefeated: number;
  totalJumps: number;
  totalDashes: number;
  totalLevelsCleared: number;
  perfectLevels: number;
  highestScore: number;
}

export interface SaveData {
  playerName: string;
  highestUnlockedLevel: number;
  lastPlayedLevel: number;
  levels: Record<number, LevelProgress>;
  stats: CareerStats;
  unlockedAchievements: string[];
  leaderboard: LeaderboardEntry[];
  settings: GameSettings;
}

export interface InputState {
  moveX: number; // -1..1
  moveZ: number; // -1..1 (forward is -1 or +1 normalized cleanly in engine)
  jumpPressed: boolean;
  jumpHeld: boolean;
  dashPressed: boolean;
  cameraYawDelta: number;
}

export interface GameToast {
  id: number;
  title: string;
  subtitle?: string;
  kind: 'checkpoint' | 'achievement' | 'powerup' | 'relic';
}
