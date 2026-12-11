import { CoinDef, LevelDef } from './types';

function coinLine(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  count: number,
  arcHeight = 0
): CoinDef[] {
  const out: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * arcHeight;
    out.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t + arc,
      z: z1 + (z2 - z1) * t,
    });
  }
  return out;
}

function coinRing(cx: number, y: number, cz: number, radius: number, count: number): CoinDef[] {
  const out: CoinDef[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.cos(a) * radius, y, z: cz + Math.sin(a) * radius });
  }
  return out;
}

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // LEVEL 1: SUNSPIRE MEADOWS (Bright sunlit emerald islands, gentle intro)
  // =========================================================================
  {
    id: 1,
    name: 'Sunspire Meadows',
    subtitle: 'Floating emerald terraces above the morning clouds',
    biome: 'meadows',
    difficulty: 'Beginner',
    parTime: 45,
    missionText: 'Collect at least 2 Star Relics and reach the Sun Portal',
    theme: {
      skyTop: 0x2563eb,
      skyBottom: 0xbae6fd,
      fogColor: 0xaad8f5,
      fogDensity: 0.0068,
      sunColor: 0xfff4d6,
      sunIntensity: 2.2,
      hemiSky: 0x93c5fd,
      hemiGround: 0x4d7c4f,
      hemiIntensity: 1.05,
      rimColor: 0xfde68a,
      accentHex: '#38bdf8',
      accentNum: 0x38bdf8,
      cloudColor: 0xf8fafc,
    },
    spawn: { x: 0, y: 1.2, z: 0 },
    goal: { x: 0, y: 5.5, z: -102 },
    fallLimitY: -12,
    platforms: [
      { id: 'l1-start', x: 0, y: 0, z: 0, w: 12, h: 2.2, d: 12, style: 'grass' },
      { id: 'l1-bridge1', x: 0, y: 0.4, z: -13, w: 6, h: 1.4, d: 9, style: 'bridge' },
      { id: 'l1-isle2', x: 0, y: 1.2, z: -26, w: 11, h: 2.2, d: 11, style: 'grass' },
      // Side secret perch for Relic 1
      { id: 'l1-secret1', x: -11, y: 2.4, z: -26, w: 5.5, h: 1.6, d: 5.5, style: 'stone' },
      // Stepping stones
      { id: 'l1-step1', x: 3.2, y: 1.8, z: -37, w: 5.5, h: 1.4, d: 5.5, style: 'grass' },
      { id: 'l1-step2', x: -2.2, y: 2.5, z: -46, w: 5.5, h: 1.4, d: 5.5, style: 'grass' },
      // Checkpoint Island
      { id: 'l1-cp', x: 0, y: 3.0, z: -57, w: 11, h: 2.2, d: 10, style: 'stone' },
      // Gentle moving stone slab
      { id: 'l1-move1', x: 0, y: 3.4, z: -70, w: 5.5, h: 1.2, d: 6.5, style: 'stone', moveAxis: 'x', moveAmp: 3.6, moveSpeed: 1.3 },
      // Pre-portal terrace with bounce pad up to high relic
      { id: 'l1-isle3', x: 0, y: 4.0, z: -83, w: 11, h: 2.2, d: 11, style: 'grass' },
      { id: 'l1-high-relic', x: 8.5, y: 7.4, z: -83, w: 4.8, h: 1.2, d: 4.8, style: 'marble' },
      // Goal Sanctuary
      { id: 'l1-goal', x: 0, y: 5.5, z: -100, w: 13, h: 2.4, d: 13, style: 'marble' },
    ],
    enemies: [
      { id: 'l1-e1', type: 'sentinel', x: 0, y: 1.2, z: -26, patrolAxis: 'x', patrolRange: 3.6, speed: 2.4 },
      { id: 'l1-e2', type: 'sentinel', x: 0, y: 4.0, z: -83, patrolAxis: 'x', patrolRange: 3.8, speed: 2.8 },
    ],
    coins: [
      ...coinLine(0, 1.3, -4, 0, 1.8, -17, 5, 0.3),
      ...coinRing(0, 2.3, -26, 3.6, 6),
      ...coinLine(3.2, 3.1, -37, -2.2, 3.8, -46, 4, 1.0),
      ...coinLine(0, 4.6, -66, 0, 4.6, -74, 4, 0.4),
      ...coinLine(0, 5.4, -88, 0, 6.9, -95, 4, 1.1),
    ],
    relics: [
      { id: 'l1-r1', x: -11, y: 3.8, z: -26 },
      { id: 'l1-r2', x: 0, y: 5.6, z: -70 },
      { id: 'l1-r3', x: 8.5, y: 8.9, z: -83 },
    ],
    powerUps: [
      { id: 'l1-p1', type: 'speed', x: 0, y: 1.5, z: -13 },
      { id: 'l1-p2', type: 'magnet', x: 0, y: 4.2, z: -55 },
      { id: 'l1-p3', type: 'shield', x: -3.5, y: 5.2, z: -81 },
    ],
    bouncePads: [
      { x: 3.8, y: 4.0, z: -83, power: 19.5 },
    ],
    spikes: [],
    sweepers: [],
    checkpoints: [
      { id: 'l1-chk1', x: -3.2, y: 3.0, z: -57 },
    ],
  },

  // =========================================================================
  // LEVEL 2: WINDMILL TERRACES (Alpine winds, moving bridges, sweepers, drones)
  // =========================================================================
  {
    id: 2,
    name: 'Windmill Terraces',
    subtitle: 'High-altitude sky bridges guarded by clockwork drones',
    biome: 'windmills',
    difficulty: 'Moderate',
    parTime: 55,
    missionText: 'Defeat 2 enemies and finish under 55 seconds',
    theme: {
      skyTop: 0x0284c7,
      skyBottom: 0xe0f2fe,
      fogColor: 0xcbe8f8,
      fogDensity: 0.0064,
      sunColor: 0xfff8e7,
      sunIntensity: 2.3,
      hemiSky: 0x7dd3fc,
      hemiGround: 0x64748b,
      hemiIntensity: 1.0,
      rimColor: 0xbae6fd,
      accentHex: '#10b981',
      accentNum: 0x10b981,
      cloudColor: 0xffffff,
    },
    spawn: { x: 0, y: 1.2, z: 0 },
    goal: { x: 0, y: 9.0, z: -124 },
    fallLimitY: -12,
    platforms: [
      { id: 'l2-start', x: 0, y: 0, z: 0, w: 11, h: 2.2, d: 11, style: 'grass' },
      { id: 'l2-m1', x: 0, y: 0.8, z: -13, w: 5.5, h: 1.2, d: 6.5, style: 'bridge', moveAxis: 'x', moveAmp: 3.8, moveSpeed: 1.5 },
      { id: 'l2-isle1', x: 0, y: 1.6, z: -26, w: 10, h: 2.0, d: 10, style: 'stone' },
      // Bounce pad climbs to high terrace
      { id: 'l2-high1', x: 0, y: 5.2, z: -40, w: 10, h: 2.0, d: 11, style: 'grass' },
      { id: 'l2-side-r', x: 10, y: 6.0, z: -40, w: 4.8, h: 1.4, d: 4.8, style: 'marble' },
      // Dual alternating platforms
      { id: 'l2-m2', x: -3.5, y: 5.6, z: -53, w: 5, h: 1.2, d: 6, style: 'bridge', moveAxis: 'y', moveAmp: 1.4, moveSpeed: 1.7 },
      { id: 'l2-m3', x: 3.5, y: 6.2, z: -63, w: 5, h: 1.2, d: 6, style: 'bridge', moveAxis: 'y', moveAmp: 1.4, moveSpeed: 1.7, movePhase: Math.PI },
      // Checkpoint plaza with rotating sweeper
      { id: 'l2-cp', x: 0, y: 6.8, z: -76, w: 12, h: 2.2, d: 12, style: 'stone' },
      // Gauntlet bridge
      { id: 'l2-bridge2', x: 0, y: 7.4, z: -92, w: 6.5, h: 1.4, d: 14, style: 'bridge' },
      { id: 'l2-m4', x: 0, y: 8.2, z: -107, w: 5.5, h: 1.2, d: 6.5, style: 'stone', moveAxis: 'x', moveAmp: 4.5, moveSpeed: 1.85 },
      // Goal
      { id: 'l2-goal', x: 0, y: 9.0, z: -122, w: 13, h: 2.4, d: 13, style: 'marble' },
    ],
    enemies: [
      { id: 'l2-e1', type: 'drone', x: 0, y: 2.4, z: -26, patrolAxis: 'x', patrolRange: 4.2, speed: 3.0 },
      { id: 'l2-e2', type: 'sentinel', x: 0, y: 5.2, z: -40, patrolAxis: 'x', patrolRange: 3.5, speed: 3.0 },
      { id: 'l2-e3', type: 'beetle', x: 0, y: 7.4, z: -92, patrolAxis: 'z', patrolRange: 4.5, speed: 4.2 },
    ],
    coins: [
      ...coinLine(0, 2.0, -9, 0, 2.0, -17, 4, 0.4),
      ...coinLine(0, 3.2, -29, 0, 7.2, -36, 4, 1.6),
      ...coinRing(0, 6.3, -40, 3.4, 6),
      ...coinLine(-3.5, 7.6, -53, 3.5, 8.2, -63, 4, 1.1),
      ...coinLine(0, 8.7, -86, 0, 8.7, -98, 6, 0.3),
      ...coinLine(0, 9.8, -104, 0, 10.4, -115, 4, 0.8),
    ],
    relics: [
      { id: 'l2-r1', x: 10, y: 7.4, z: -40 },
      { id: 'l2-r2', x: 0, y: 9.2, z: -76 },
      { id: 'l2-r3', x: 0, y: 10.6, z: -107 },
    ],
    powerUps: [
      { id: 'l2-p1', type: 'shield', x: -3.2, y: 2.8, z: -26 },
      { id: 'l2-p2', type: 'heart', x: 3.8, y: 8.0, z: -72 },
      { id: 'l2-p3', type: 'speed', x: 0, y: 8.7, z: -87 },
    ],
    bouncePads: [
      { x: 0, y: 1.6, z: -30, power: 21.5 },
    ],
    spikes: [
      { x: 0, y: 7.4, z: -92, w: 3.2, d: 2.2, cyclePeriod: 3.0, phase: 0 },
    ],
    sweepers: [
      { x: 0, y: 6.8, z: -76, radius: 4.2, speed: 1.55 },
    ],
    checkpoints: [
      { id: 'l2-chk1', x: -4.2, y: 6.8, z: -71.5 },
    ],
  },

  // =========================================================================
  // LEVEL 3: AMBER CANYON (Golden hour desert mesas, spike traps, ember beetles)
  // =========================================================================
  {
    id: 3,
    name: 'Amber Canyon',
    subtitle: 'Sun-scorched sandstone spires and rhythmic desert traps',
    biome: 'canyon',
    difficulty: 'Challenging',
    parTime: 62,
    missionText: 'Collect 20 coins and reach the Canyon Portal with at least 2 Hearts',
    theme: {
      skyTop: 0xc2410c,
      skyBottom: 0xfde68a,
      fogColor: 0xf5c07a,
      fogDensity: 0.0072,
      sunColor: 0xffd28a,
      sunIntensity: 2.45,
      hemiSky: 0xfdba74,
      hemiGround: 0x7c2d12,
      hemiIntensity: 0.95,
      rimColor: 0xfef08a,
      accentHex: '#f59e0b',
      accentNum: 0xf59e0b,
      cloudColor: 0xffedd5,
    },
    spawn: { x: 0, y: 1.2, z: 0 },
    goal: { x: 0, y: 10.5, z: -136 },
    fallLimitY: -12,
    platforms: [
      { id: 'l3-start', x: 0, y: 0, z: 0, w: 11, h: 2.4, d: 11, style: 'sand' },
      { id: 'l3-mesa1', x: 0, y: 1.0, z: -15, w: 8.5, h: 2.2, d: 12, style: 'sand' },
      // Zig-zag canyon pillars
      { id: 'l3-p1', x: -5.5, y: 2.0, z: -28, w: 5.2, h: 2.0, d: 5.5, style: 'sand' },
      { id: 'l3-p2', x: 4.5, y: 3.0, z: -37, w: 5.2, h: 2.0, d: 5.5, style: 'sand' },
      { id: 'l3-p3', x: -4.0, y: 4.0, z: -47, w: 5.5, h: 2.0, d: 5.5, style: 'sand' },
      // Wide sandstone plateau (Checkpoint)
      { id: 'l3-cp', x: 0, y: 4.8, z: -61, w: 12, h: 2.4, d: 12, style: 'sand' },
      // High relic perch accessible from plateau bounce pad
      { id: 'l3-high', x: -10.5, y: 8.6, z: -61, w: 5, h: 1.6, d: 5, style: 'stone' },
      // Dual moving canyon ferries
      { id: 'l3-m1', x: 0, y: 5.5, z: -76, w: 5.4, h: 1.2, d: 6.5, style: 'bridge', moveAxis: 'x', moveAmp: 4.8, moveSpeed: 1.9 },
      { id: 'l3-mesa2', x: 0, y: 6.4, z: -90, w: 10, h: 2.2, d: 12, style: 'sand' },
      { id: 'l3-m2', x: 0, y: 7.4, z: -105, w: 5.2, h: 1.2, d: 6.5, style: 'stone', moveAxis: 'z', moveAmp: 3.4, moveSpeed: 1.8 },
      { id: 'l3-ramp', x: 0, y: 8.6, z: -119, w: 7.5, h: 1.8, d: 9, style: 'sand' },
      // Goal
      { id: 'l3-goal', x: 0, y: 10.5, z: -134, w: 13, h: 2.4, d: 13, style: 'marble' },
    ],
    enemies: [
      { id: 'l3-e1', type: 'beetle', x: 0, y: 1.0, z: -15, patrolAxis: 'z', patrolRange: 4.0, speed: 4.5 },
      { id: 'l3-e2', type: 'drone', x: 0, y: 3.6, z: -37, patrolAxis: 'x', patrolRange: 5.5, speed: 3.4 },
      { id: 'l3-e3', type: 'sentinel', x: 0, y: 6.4, z: -90, patrolAxis: 'x', patrolRange: 3.6, speed: 3.4 },
      { id: 'l3-e4', type: 'beetle', x: 0, y: 8.6, z: -119, patrolAxis: 'x', patrolRange: 2.6, speed: 4.8 },
    ],
    coins: [
      ...coinLine(0, 2.2, -10, 0, 2.2, -20, 5),
      ...coinLine(-5.5, 3.2, -28, 4.5, 4.2, -37, 5, 1.3),
      ...coinLine(4.5, 4.2, -37, -4.0, 5.2, -47, 5, 1.3),
      ...coinRing(0, 6.0, -61, 4.2, 6),
      ...coinLine(0, 7.6, -85, 0, 7.6, -95, 5),
      ...coinLine(0, 9.8, -116, 0, 11.8, -129, 5, 1.2),
    ],
    relics: [
      { id: 'l3-r1', x: 4.5, y: 4.5, z: -37 },
      { id: 'l3-r2', x: -10.5, y: 10.1, z: -61 },
      { id: 'l3-r3', x: 0, y: 9.0, z: -105 },
    ],
    powerUps: [
      { id: 'l3-p1', type: 'magnet', x: -5.5, y: 3.2, z: -28 },
      { id: 'l3-p2', type: 'shield', x: 3.5, y: 6.0, z: -58 },
      { id: 'l3-p3', type: 'heart', x: -3.2, y: 7.6, z: -90 },
      { id: 'l3-p4', type: 'speed', x: 0, y: 9.8, z: -116 },
    ],
    bouncePads: [
      { x: -4.2, y: 4.8, z: -61, power: 21.0 },
      { x: 0, y: 8.6, z: -122.5, power: 18.5 },
    ],
    spikes: [
      { x: 0, y: 1.0, z: -15, w: 3.5, d: 2.2, cyclePeriod: 2.8, phase: 0 },
      { x: 0, y: 6.4, z: -87, w: 3.8, d: 2.0, cyclePeriod: 2.6, phase: 0.7 },
      { x: 0, y: 6.4, z: -93, w: 3.8, d: 2.0, cyclePeriod: 2.6, phase: 2.0 },
    ],
    sweepers: [
      { x: 0, y: 4.8, z: -61, radius: 4.5, speed: 1.8 },
    ],
    checkpoints: [
      { id: 'l3-chk1', x: 4.0, y: 4.8, z: -56.5 },
    ],
  },

  // =========================================================================
  // LEVEL 4: AZURE CITADEL (Twilight floating marble temple, multi-tier lifts)
  // =========================================================================
  {
    id: 4,
    name: 'Azure Citadel',
    subtitle: 'Starlit marble sanctuaries suspended in twilight mist',
    biome: 'citadel',
    difficulty: 'Hard',
    parTime: 68,
    missionText: 'Collect all 3 Star Relics in the twilight sanctuary',
    theme: {
      skyTop: 0x0f172a,
      skyBottom: 0x3b82f6,
      fogColor: 0x1e3a5f,
      fogDensity: 0.0075,
      sunColor: 0xc4b5fd,
      sunIntensity: 2.1,
      hemiSky: 0x60a5fa,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.95,
      rimColor: 0x38bdf8,
      accentHex: '#a855f7',
      accentNum: 0xa855f7,
      cloudColor: 0x94a3b8,
    },
    spawn: { x: 0, y: 1.2, z: 0 },
    goal: { x: 0, y: 14.0, z: -146 },
    fallLimitY: -12,
    platforms: [
      { id: 'l4-start', x: 0, y: 0, z: 0, w: 11, h: 2.2, d: 11, style: 'marble' },
      { id: 'l4-m1', x: 0, y: 1.0, z: -13, w: 5.0, h: 1.2, d: 6.0, style: 'marble', moveAxis: 'x', moveAmp: 4.6, moveSpeed: 2.0 },
      { id: 'l4-courtyard', x: 0, y: 2.0, z: -28, w: 12, h: 2.2, d: 12, style: 'marble' },
      // Vertical lift tower
      { id: 'l4-lift1', x: 0, y: 4.4, z: -42, w: 5.2, h: 1.2, d: 5.5, style: 'stone', moveAxis: 'y', moveAmp: 2.4, moveSpeed: 1.6 },
      { id: 'l4-upper1', x: 0, y: 6.8, z: -56, w: 10, h: 2.0, d: 11, style: 'marble' },
      { id: 'l4-side-l', x: -10.5, y: 7.4, z: -56, w: 4.6, h: 1.4, d: 4.6, style: 'marble' },
      // Checkpoint terrace
      { id: 'l4-cp', x: 0, y: 7.8, z: -73, w: 11, h: 2.2, d: 11, style: 'stone' },
      // Narrow temple causeway with alternating spikes & drones
      { id: 'l4-causeway', x: 0, y: 8.6, z: -92, w: 6.8, h: 1.6, d: 18, style: 'marble' },
      // Fast dual crossing pads
      { id: 'l4-m2', x: -3.0, y: 9.8, z: -110, w: 5.0, h: 1.2, d: 5.5, style: 'marble', moveAxis: 'x', moveAmp: 4.2, moveSpeed: 2.2 },
      { id: 'l4-m3', x: 3.0, y: 11.0, z: -122, w: 5.0, h: 1.2, d: 5.5, style: 'marble', moveAxis: 'x', moveAmp: 4.2, moveSpeed: 2.2, movePhase: Math.PI },
      // High bounce terrace before Goal
      { id: 'l4-pregoal', x: 0, y: 11.4, z: -133, w: 7.5, h: 1.8, d: 7.5, style: 'stone' },
      { id: 'l4-goal', x: 0, y: 14.0, z: -146, w: 13, h: 2.4, d: 13, style: 'marble' },
    ],
    enemies: [
      { id: 'l4-e1', type: 'sentinel', x: -3.2, y: 2.0, z: -28, patrolAxis: 'z', patrolRange: 3.6, speed: 3.4 },
      { id: 'l4-e2', type: 'drone', x: 0, y: 8.0, z: -56, patrolAxis: 'x', patrolRange: 4.8, speed: 3.8 },
      { id: 'l4-e3', type: 'beetle', x: 0, y: 8.6, z: -92, patrolAxis: 'z', patrolRange: 6.5, speed: 5.2 },
      { id: 'l4-e4', type: 'drone', x: 0, y: 10.6, z: -116, patrolAxis: 'x', patrolRange: 5.8, speed: 4.0 },
    ],
    coins: [
      ...coinLine(0, 2.2, -9, 0, 2.2, -17, 4),
      ...coinRing(0, 3.2, -28, 4.2, 6),
      ...coinLine(0, 8.0, -51, 0, 8.0, -61, 4),
      ...coinLine(0, 9.8, -84, 0, 9.8, -100, 7, 0.4),
      ...coinLine(-3, 11.4, -110, 3, 12.6, -122, 5, 1.0),
      ...coinLine(0, 13.0, -135, 0, 15.6, -142, 4, 1.2),
    ],
    relics: [
      { id: 'l4-r1', x: 0, y: 4.4, z: -28 },
      { id: 'l4-r2', x: -10.5, y: 9.0, z: -56 },
      { id: 'l4-r3', x: 0, y: 12.8, z: -116 },
    ],
    powerUps: [
      { id: 'l4-p1', type: 'shield', x: 3.8, y: 3.2, z: -25 },
      { id: 'l4-p2', type: 'magnet', x: 0, y: 9.0, z: -71 },
      { id: 'l4-p3', type: 'heart', x: 0, y: 9.8, z: -85 },
      { id: 'l4-p4', type: 'speed', x: 0, y: 12.6, z: -132 },
    ],
    bouncePads: [
      { x: 0, y: 11.4, z: -135, power: 19.5 },
    ],
    spikes: [
      { x: 0, y: 8.6, z: -88, w: 3.8, d: 2.2, cyclePeriod: 2.3, phase: 0 },
      { x: 0, y: 8.6, z: -96, w: 3.8, d: 2.2, cyclePeriod: 2.3, phase: 1.15 },
    ],
    sweepers: [
      { x: 0, y: 2.0, z: -28, radius: 4.6, speed: 2.0 },
      { x: 0, y: 6.8, z: -56, radius: 4.2, speed: -2.1 },
    ],
    checkpoints: [
      { id: 'l4-chk1', x: -3.8, y: 7.8, z: -70 },
    ],
  },

  // =========================================================================
  // LEVEL 5: CROWN OF SOLARA (Volcanic sunset summit gauntlet, final mastery)
  // =========================================================================
  {
    id: 5,
    name: 'Crown of Solara',
    subtitle: 'The volcanic sky-summit where the Grand Sun Relic awaits',
    biome: 'summit',
    difficulty: 'Master',
    parTime: 76,
    missionText: 'Conquer the Crown Summit and claim at least 2 Star Relics',
    theme: {
      skyTop: 0x1e112a,
      skyBottom: 0xea580c,
      fogColor: 0x4a202c,
      fogDensity: 0.0074,
      sunColor: 0xff9f43,
      sunIntensity: 2.5,
      hemiSky: 0xfb923c,
      hemiGround: 0x2e1065,
      hemiIntensity: 0.9,
      rimColor: 0xfbbf24,
      accentHex: '#fbbf24',
      accentNum: 0xfbbf24,
      cloudColor: 0xfdba74,
    },
    spawn: { x: 0, y: 1.2, z: 0 },
    goal: { x: 0, y: 16.5, z: -164 },
    fallLimitY: -12,
    platforms: [
      { id: 'l5-start', x: 0, y: 0, z: 0, w: 11, h: 2.4, d: 11, style: 'obsidian' },
      { id: 'l5-b1', x: 0, y: 1.0, z: -15, w: 7, h: 1.6, d: 11, style: 'obsidian' },
      { id: 'l5-m1', x: -3.5, y: 2.2, z: -28, w: 5.0, h: 1.2, d: 5.5, style: 'stone', moveAxis: 'x', moveAmp: 4.5, moveSpeed: 2.2 },
      { id: 'l5-m2', x: 3.5, y: 3.4, z: -39, w: 5.0, h: 1.2, d: 5.5, style: 'stone', moveAxis: 'x', moveAmp: 4.5, moveSpeed: 2.2, movePhase: Math.PI },
      // First Obsidian Bastion
      { id: 'l5-bastion1', x: 0, y: 4.6, z: -53, w: 12, h: 2.4, d: 12, style: 'obsidian' },
      { id: 'l5-side-r', x: 11, y: 8.2, z: -53, w: 4.8, h: 1.6, d: 4.8, style: 'marble' },
      // Rising vertical stones
      { id: 'l5-lift1', x: 0, y: 6.4, z: -67, w: 5.0, h: 1.2, d: 5.5, style: 'obsidian', moveAxis: 'y', moveAmp: 2.2, moveSpeed: 1.9 },
      // Checkpoint Citadel
      { id: 'l5-cp', x: 0, y: 8.6, z: -81, w: 12, h: 2.4, d: 11, style: 'stone' },
      // Ember Gauntlet
      { id: 'l5-gauntlet', x: 0, y: 9.6, z: -101, w: 7.5, h: 1.8, d: 19, style: 'obsidian' },
      // Sky Sprint moving islands
      { id: 'l5-m3', x: 0, y: 11.0, z: -119, w: 5.0, h: 1.2, d: 6.0, style: 'bridge', moveAxis: 'x', moveAmp: 5.2, moveSpeed: 2.4 },
      { id: 'l5-m4', x: 0, y: 12.4, z: -132, w: 5.0, h: 1.2, d: 6.0, style: 'bridge', moveAxis: 'z', moveAmp: 3.5, moveSpeed: 2.2 },
      // Final Ascent Pad
      { id: 'l5-ascent', x: 0, y: 13.4, z: -146, w: 9, h: 2.0, d: 9, style: 'obsidian' },
      // Grand Crown Sanctuary
      { id: 'l5-goal', x: 0, y: 16.5, z: -162, w: 14, h: 2.6, d: 14, style: 'marble' },
    ],
    enemies: [
      { id: 'l5-e1', type: 'beetle', x: 0, y: 1.0, z: -15, patrolAxis: 'z', patrolRange: 3.8, speed: 5.2 },
      { id: 'l5-e2', type: 'sentinel', x: 0, y: 4.6, z: -53, patrolAxis: 'x', patrolRange: 4.2, speed: 3.8 },
      { id: 'l5-e3', type: 'drone', x: 0, y: 10.6, z: -96, patrolAxis: 'x', patrolRange: 4.8, speed: 4.2 },
      { id: 'l5-e4', type: 'beetle', x: 0, y: 9.6, z: -105, patrolAxis: 'x', patrolRange: 2.8, speed: 5.4 },
      { id: 'l5-e5', type: 'sentinel', x: 0, y: 13.4, z: -146, patrolAxis: 'x', patrolRange: 3.2, speed: 4.0 },
    ],
    coins: [
      ...coinLine(0, 2.2, -10, 0, 2.2, -20, 5),
      ...coinLine(-3.5, 3.8, -28, 3.5, 5.0, -39, 5, 1.0),
      ...coinRing(0, 5.8, -53, 4.4, 6),
      ...coinLine(0, 10.8, -93, 0, 10.8, -109, 7, 0.3),
      ...coinLine(0, 12.8, -119, 0, 14.2, -132, 5, 1.0),
      ...coinRing(0, 17.8, -162, 4.5, 8),
    ],
    relics: [
      { id: 'l5-r1', x: 11, y: 9.8, z: -53 },
      { id: 'l5-r2', x: 0, y: 12.2, z: -101 },
      { id: 'l5-r3', x: 0, y: 14.8, z: -132 },
    ],
    powerUps: [
      { id: 'l5-p1', type: 'shield', x: 0, y: 2.2, z: -11 },
      { id: 'l5-p2', type: 'heart', x: 3.8, y: 9.8, z: -79 },
      { id: 'l5-p3', type: 'speed', x: 0, y: 10.8, z: -92 },
      { id: 'l5-p4', type: 'magnet', x: -3.2, y: 14.6, z: -144 },
    ],
    bouncePads: [
      { x: 4.5, y: 4.6, z: -53, power: 21.5 },
      { x: 0, y: 13.4, z: -149.2, power: 20.5 },
    ],
    spikes: [
      { x: 0, y: 1.0, z: -15, w: 3.4, d: 2.0, cyclePeriod: 2.4, phase: 0 },
      { x: 0, y: 9.6, z: -96, w: 4.0, d: 2.2, cyclePeriod: 2.2, phase: 0.4 },
      { x: 0, y: 9.6, z: -104, w: 4.0, d: 2.2, cyclePeriod: 2.2, phase: 1.5 },
    ],
    sweepers: [
      { x: 0, y: 4.6, z: -53, radius: 4.6, speed: 2.2 },
      { x: 0, y: 13.4, z: -146, radius: 4.0, speed: -2.4 },
    ],
    checkpoints: [
      { id: 'l5-chk1', x: -4.0, y: 8.6, z: -78.5 },
    ],
  },
];

export function getLevelById(id: number): LevelDef {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
