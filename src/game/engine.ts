import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { getLevelById } from './levels';
import {
  CheckpointRig,
  createBouncePadModel,
  createCheckpointModel,
  createCoinModel,
  createDecorTree,
  createEnemyModel,
  createPlayerModel,
  createPortalModel,
  createPowerUpModel,
  createRelicModel,
  createRuinPillar,
  createSpikeTrapModel,
  createSweeperModel,
  EnemyRig,
  PlayerRig,
  PortalRig,
} from './models';
import { ParticleSystem } from './particles';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  GameSettings,
  HudSnapshot,
  InputState,
  LevelDef,
  LevelResult,
  PlatformDef,
  PowerUpType,
  Vec3,
} from './types';

// Reusable scratch math helpers (zero GC in render loop)
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

interface LivePlatform {
  def: PlatformDef;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
}

interface LiveEnemy {
  id: string;
  type: 'sentinel' | 'beetle' | 'drone';
  rig: EnemyRig;
  originX: number;
  originY: number;
  originZ: number;
  patrolAxis: 'x' | 'z';
  patrolRange: number;
  speed: number;
  phase: number;
  alive: boolean;
  x: number;
  y: number;
  z: number;
}

interface LiveCoin {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseY: number;
  collected: boolean;
  phase: number;
}

interface LiveRelic {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface LivePowerUp {
  id: string;
  type: PowerUpType;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface LiveBouncePad {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  power: number;
  squash: number;
}

interface LiveSpike {
  root: THREE.Group;
  spikesGroup: THREE.Group;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  cyclePeriod: number;
  phase: number;
  extended: boolean;
}

interface LiveSweeper {
  root: THREE.Group;
  spinner: THREE.Group;
  x: number;
  y: number;
  z: number;
  radius: number;
  speed: number;
  angle: number;
}

interface LiveCheckpoint {
  id: string;
  rig: CheckpointRig;
  x: number;
  y: number;
  z: number;
  activated: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelComplete: (result: LevelResult, runStats: { jumps: number; dashes: number }) => void;
  onGameOver: (result: LevelResult, runStats: { jumps: number; dashes: number }) => void;
  onToast: (title: string, subtitle: string | undefined, kind: 'checkpoint' | 'powerup' | 'relic') => void;
  onContextLost: (lost: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SolaraGameEngine {
  private readonly container: HTMLElement;
  private readonly sound: SoundEngine;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private particles: ParticleSystem;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyDome: THREE.Mesh;

  private levelRoot: THREE.Group;
  private playerRig: PlayerRig;
  private portalRig: PortalRig | null = null;
  private cloudMesh: THREE.InstancedMesh | null = null;

  private currentLevel: LevelDef;
  private platforms: LivePlatform[] = [];
  private enemies: LiveEnemy[] = [];
  private coins: LiveCoin[] = [];
  private relics: LiveRelic[] = [];
  private powerUps: LivePowerUp[] = [];
  private bouncePads: LiveBouncePad[] = [];
  private spikes: LiveSpike[] = [];
  private sweepers: LiveSweeper[] = [];
  private checkpoints: LiveCheckpoint[] = [];

  // Mode & Loop state
  private mode: 'menu' | 'playing' | 'paused' | 'ended' = 'menu';
  private frameId = 0;
  private lastTimestamp = 0;
  private worldTime = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  // Player Physics & Gameplay State
  private px = 0;
  private py = 1.2;
  private pz = 0;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private facingYaw = Math.PI;
  private grounded = false;
  private standingPlatform: LivePlatform | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private doubleJumpAvailable = true;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private invulnTimer = 0;
  private squashY = 1;
  private runCycle = 0;

  // Camera state
  private camYawOffset = 0;
  private camShake = 0;
  private camCurrentLook = new THREE.Vector3();

  // Score, health, power-ups, stats
  private health = 3;
  private readonly maxHealth = 3;
  private lives = 3;
  private score = 0;
  private coinsCollected = 0;
  private relicsCollected = 0;
  private enemiesDefeated = 0;
  private elapsedTime = 0;
  private combo = 0;
  private comboTimer = 0;
  private respawnPoint: Vec3 = { x: 0, y: 1.5, z: 0 };
  private shieldActive = false;
  private speedTimer = 0;
  private magnetTimer = 0;
  private runJumps = 0;
  private runDashes = 0;

  // External input & settings
  private settings: GameSettings;
  public input: InputState = {
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
    jumpHeld: false,
    dashPressed: false,
    cameraYawDelta: 0,
  };

  private readonly onResizeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.sound = sound;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 420);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialSettings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyGraphicsQuality(initialSettings.graphicsQuality);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Mandatory studio environment reflection via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Procedural Canvas2D textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // 3-point warm/cool outdoor sky lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x4d7c4f, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 2.2);
    this.sunLight.position.set(22, 36, 18);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 26;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xfde68a, 0.7);
    this.rimLight.position.set(-18, 16, -24);
    this.scene.add(this.rimLight);

    // Gradient sky dome
    this.skyDome = this.createSkyDome();
    this.scene.add(this.skyDome);

    // Level & actor containers
    this.levelRoot = new THREE.Group();
    this.scene.add(this.levelRoot);

    this.playerRig = createPlayerModel(this.textures.contactShadow);
    this.scene.add(this.playerRig.root);
    this.scene.add(this.playerRig.shadowDisc);

    this.particles = new ParticleSystem();
    this.scene.add(this.particles.mesh);

    // Load Level 1 immediately for the animated live 3D menu backdrop
    this.currentLevel = getLevelById(1);
    this.buildLevel(this.currentLevel);
    this.mode = 'menu';

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event Listeners
    this.onResizeBound = () => this.handleResize();
    window.addEventListener('resize', this.onResizeBound);

    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onContextLost(false);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    // Start frame loop
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private createSkyDome(): THREE.Mesh {
    const geo = new THREE.SphereGeometry(260, 24, 16);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    return new THREE.Mesh(geo, mat);
  }

  private updateSkyDomeColors(topHex: number, bottomHex: number): void {
    const geo = this.skyDome.geometry;
    const pos = geo.attributes.position;
    const colAttr = geo.attributes.color as THREE.BufferAttribute;
    const top = new THREE.Color(topHex);
    const bot = new THREE.Color(bottomHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = THREE.MathUtils.clamp((y + 60) / 280, 0, 1);
      tmp.copy(bot).lerp(top, Math.pow(t, 0.72));
      colAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    colAttr.needsUpdate = true;
  }

  public applySettings(settings: GameSettings): void {
    const qualityChanged = settings.graphicsQuality !== this.settings.graphicsQuality;
    this.settings = { ...settings };
    if (qualityChanged) {
      this.applyGraphicsQuality(settings.graphicsQuality);
    }
  }

  private applyGraphicsQuality(quality: GameSettings['graphicsQuality']): void {
    const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    const shadows = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    if (this.sunLight) {
      this.sunLight.castShadow = shadows;
    }
  }

  public showMenuBackdrop(levelId = 1): void {
    const lvl = getLevelById(levelId);
    if (this.currentLevel.id !== lvl.id || this.mode === 'ended') {
      this.currentLevel = lvl;
      this.buildLevel(lvl);
    }
    this.mode = 'menu';
    this.resetPlayerToSpawn();
  }

  public startLevel(levelId: number): void {
    const lvl = getLevelById(levelId);
    this.currentLevel = lvl;
    this.buildLevel(lvl);
    this.resetRunState();
    this.mode = 'playing';
    this.sound.setBiome(lvl.biome);
    this.sound.startMusic(lvl.biome);
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (this.mode === 'playing' && paused) {
      this.mode = 'paused';
    } else if (this.mode === 'paused' && !paused) {
      this.mode = 'playing';
      this.lastTimestamp = performance.now();
    }
  }

  private clearLevelMeshes(): void {
    while (this.levelRoot.children.length > 0) {
      const child = this.levelRoot.children[0];
      this.levelRoot.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
    }
    this.platforms = [];
    this.enemies = [];
    this.coins = [];
    this.relics = [];
    this.powerUps = [];
    this.bouncePads = [];
    this.spikes = [];
    this.sweepers = [];
    this.checkpoints = [];
    this.portalRig = null;
    this.cloudMesh = null;
    this.particles.clear();
  }

  private createPlatformMesh(def: PlatformDef): THREE.Group {
    const group = new THREE.Group();
    const style = def.style ?? 'grass';

    let topTex = this.textures.grassTop;
    let sideColor = 0x7c5b3e;
    let topRough = 0.78;
    let topMetal = 0.05;

    if (style === 'stone') {
      topTex = this.textures.stoneBlock;
      sideColor = 0x64748b;
      topRough = 0.72;
      topMetal = 0.14;
    } else if (style === 'sand') {
      topTex = this.textures.sandTile;
      sideColor = 0x9a552a;
      topRough = 0.82;
      topMetal = 0.04;
    } else if (style === 'marble') {
      topTex = this.textures.marbleTile;
      sideColor = 0x94a3b8;
      topRough = 0.34;
      topMetal = 0.25;
    } else if (style === 'obsidian') {
      topTex = this.textures.obsidianRock;
      sideColor = 0x1e1b26;
      topRough = 0.52;
      topMetal = 0.36;
    } else if (style === 'bridge') {
      topTex = this.textures.bridgePlank;
      sideColor = 0x5c3a1e;
      topRough = 0.76;
      topMetal = 0.1;
    }

    const topMat = new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: topRough,
      metalness: topMetal,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: sideColor,
      roughness: 0.85,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: def.moveAxis ? 0xf59e0b : 0x475569,
      roughness: 0.32,
      metalness: 0.75,
    });

    // Main top deck (top face sits precisely at local y = 0!)
    const capH = Math.min(0.45, def.h * 0.35);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(def.w, capH, def.d), topMat);
    cap.position.y = -capH / 2;
    cap.receiveShadow = true;
    cap.castShadow = true;
    group.add(cap);

    // Sculpted rocky / stone underside body
    const bodyH = Math.max(0.4, def.h - capH);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.92, bodyH, def.d * 0.92),
      sideMat
    );
    body.position.y = -capH - bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Tapered floating island rock keel underneath static islands
    if (!def.moveAxis && def.w >= 7) {
      const keel = new THREE.Mesh(
        new THREE.ConeGeometry(Math.min(def.w, def.d) * 0.44, def.h * 1.45, 6),
        sideMat
      );
      keel.rotation.x = Math.PI;
      keel.position.y = -def.h - def.h * 0.65;
      group.add(keel);
    }

    // Moving platform golden trim & glowing underside thruster core
    if (def.moveAxis) {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(def.w + 0.16, 0.14, def.d + 0.16),
        trimMat
      );
      rim.position.y = -capH;
      group.add(rim);

      const glow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.35, 0.25, 10),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.4,
          roughness: 0.2,
        })
      );
      glow.position.y = -def.h - 0.1;
      group.add(glow);
    }

    return group;
  }

  private buildLevel(lvl: LevelDef): void {
    this.clearLevelMeshes();

    // Apply biome theme atmosphere
    const t = lvl.theme;
    this.scene.background = new THREE.Color(t.fogColor);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);
    this.updateSkyDomeColors(t.skyTop, t.skyBottom);

    this.sunLight.color.setHex(t.sunColor);
    this.sunLight.intensity = t.sunIntensity;
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);
    this.hemiLight.intensity = t.hemiIntensity;
    this.rimLight.color.setHex(t.rimColor);

    // 1. Platforms + natural island scenery (trees/pillars near corners of large static islands)
    const foliageColor =
      lvl.biome === 'canyon'
        ? 0xd97706
        : lvl.biome === 'citadel'
          ? 0x38bdf8
          : lvl.biome === 'summit'
            ? 0xea580c
            : 0x2e8b57;

    for (const pDef of lvl.platforms) {
      const mesh = this.createPlatformMesh(pDef);
      mesh.position.set(pDef.x, pDef.y, pDef.z);
      this.levelRoot.add(mesh);

      // Decorative trees or ancient pillars along safe outer corners of big islands
      if (!pDef.moveAxis && pDef.w >= 10 && pDef.d >= 10 && pDef.id !== lvl.platforms[lvl.platforms.length - 1].id) {
        const cornerX = pDef.w * 0.41;
        const cornerZ = pDef.d * 0.41;
        if (pDef.style === 'grass') {
          const tree1 = createDecorTree(foliageColor);
          tree1.position.set(-cornerX, 0, -cornerZ);
          tree1.scale.setScalar(0.85);
          mesh.add(tree1);

          const tree2 = createDecorTree(foliageColor);
          tree2.position.set(cornerX, 0, cornerZ);
          tree2.scale.setScalar(0.7);
          mesh.add(tree2);
        } else {
          const pillar1 = createRuinPillar(pDef.style === 'obsidian' ? 0x3f3f46 : 0xcbd5e1, 2.8);
          pillar1.position.set(-cornerX, 0, -cornerZ);
          mesh.add(pillar1);

          const pillar2 = createRuinPillar(pDef.style === 'obsidian' ? 0x3f3f46 : 0xcbd5e1, 2.2);
          pillar2.position.set(cornerX, 0, -cornerZ);
          mesh.add(pillar2);
        }
      }

      this.platforms.push({
        def: pDef,
        mesh,
        x: pDef.x,
        y: pDef.y,
        z: pDef.z,
        prevX: pDef.x,
        prevY: pDef.y,
        prevZ: pDef.z,
      });
    }

    // 2. Distant Sky Clouds & Background Floating Islands (InstancedMesh for high mobile FPS)
    const cloudCount = 65;
    const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: t.cloudColor,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.85,
    });
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < cloudCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const cx = side * (22 + ((i * 19) % 75));
      const cy = -10 + ((i * 13) % 28);
      const cz = 18 - i * 3.1;
      dummy.position.set(cx, cy, cz);
      dummy.scale.set(4.5 + (i % 5) * 1.4, 1.8 + (i % 3) * 0.6, 3.8 + (i % 4) * 1.2);
      dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
      dummy.updateMatrix();
      clouds.setMatrixAt(i, dummy.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
    clouds.computeBoundingSphere();
    this.levelRoot.add(clouds);
    this.cloudMesh = clouds;

    // Distant horizon floating spire silhouettes (natural non-boxed sky perimeter)
    const spireCount = 24;
    const spireGeo = new THREE.ConeGeometry(5.5, 16, 6);
    const spireMat = new THREE.MeshStandardMaterial({
      color: lvl.biome === 'summit' ? 0x3b1d2e : lvl.biome === 'citadel' ? 0x334155 : 0x64748b,
      roughness: 0.85,
      metalness: 0.08,
    });
    const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
    for (let i = 0; i < spireCount; i++) {
      const angle = (i / spireCount) * Math.PI * 2;
      const dist = 68 + (i % 4) * 18;
      const sx = Math.cos(angle) * dist;
      const sz = -70 + Math.sin(angle) * (dist * 1.15);
      const sy = -6 + (i % 5) * 5;
      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(Math.PI, angle, 0);
      const sc = 0.85 + (i % 3) * 0.45;
      dummy.scale.set(sc, sc * 1.1, sc);
      dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
    }
    spires.instanceMatrix.needsUpdate = true;
    spires.computeBoundingSphere();
    this.levelRoot.add(spires);

    // 3. Enemies
    for (let i = 0; i < lvl.enemies.length; i++) {
      const eDef = lvl.enemies[i];
      const rig = createEnemyModel(eDef.type);
      rig.root.position.set(eDef.x, eDef.y, eDef.z);
      this.levelRoot.add(rig.root);
      this.enemies.push({
        id: eDef.id,
        type: eDef.type,
        rig,
        originX: eDef.x,
        originY: eDef.y,
        originZ: eDef.z,
        patrolAxis: eDef.patrolAxis,
        patrolRange: eDef.patrolRange,
        speed: eDef.speed,
        phase: i * 1.3,
        alive: true,
        x: eDef.x,
        y: eDef.y,
        z: eDef.z,
      });
    }

    // 4. Coins
    for (let i = 0; i < lvl.coins.length; i++) {
      const c = lvl.coins[i];
      const mesh = createCoinModel();
      mesh.position.set(c.x, c.y, c.z);
      this.levelRoot.add(mesh);
      this.coins.push({
        mesh,
        x: c.x,
        y: c.y,
        z: c.z,
        baseY: c.y,
        collected: false,
        phase: i * 0.45,
      });
    }

    // 5. Star Relics
    for (const r of lvl.relics) {
      const mesh = createRelicModel();
      mesh.position.set(r.x, r.y, r.z);
      this.levelRoot.add(mesh);
      this.relics.push({
        id: r.id,
        mesh,
        x: r.x,
        y: r.y,
        z: r.z,
        collected: false,
      });
    }

    // 6. Power-ups
    for (const p of lvl.powerUps) {
      const mesh = createPowerUpModel(p.type);
      mesh.position.set(p.x, p.y, p.z);
      this.levelRoot.add(mesh);
      this.powerUps.push({
        id: p.id,
        type: p.type,
        mesh,
        x: p.x,
        y: p.y,
        z: p.z,
        collected: false,
      });
    }

    // 7. Bounce Pads
    for (const b of lvl.bouncePads) {
      const mesh = createBouncePadModel();
      mesh.position.set(b.x, b.y, b.z);
      this.levelRoot.add(mesh);
      this.bouncePads.push({ mesh, x: b.x, y: b.y, z: b.z, power: b.power, squash: 0 });
    }

    // 8. Spikes
    for (const s of lvl.spikes) {
      const { root, spikesGroup } = createSpikeTrapModel(s.w, s.d);
      root.position.set(s.x, s.y, s.z);
      this.levelRoot.add(root);
      this.spikes.push({
        root,
        spikesGroup,
        x: s.x,
        y: s.y,
        z: s.z,
        w: s.w,
        d: s.d,
        cyclePeriod: s.cyclePeriod ?? 0,
        phase: s.phase ?? 0,
        extended: true,
      });
    }

    // 9. Rotating Sweepers
    for (const sw of lvl.sweepers) {
      const { root, spinner } = createSweeperModel(sw.radius);
      root.position.set(sw.x, sw.y, sw.z);
      this.levelRoot.add(root);
      this.sweepers.push({
        root,
        spinner,
        x: sw.x,
        y: sw.y,
        z: sw.z,
        radius: sw.radius,
        speed: sw.speed,
        angle: 0,
      });
    }

    // 10. Checkpoints
    for (const cp of lvl.checkpoints) {
      const rig = createCheckpointModel();
      rig.root.position.set(cp.x, cp.y, cp.z);
      this.levelRoot.add(rig.root);
      this.checkpoints.push({
        id: cp.id,
        rig,
        x: cp.x,
        y: cp.y,
        z: cp.z,
        activated: false,
      });
    }

    // 11. Goal Victory Portal
    this.portalRig = createPortalModel(t.accentNum);
    this.portalRig.root.position.set(lvl.goal.x, lvl.goal.y, lvl.goal.z);
    this.levelRoot.add(this.portalRig.root);

    this.resetPlayerToSpawn();
  }

  private resetPlayerToSpawn(): void {
    const sp = this.currentLevel.spawn;
    this.px = sp.x;
    this.py = sp.y;
    this.pz = sp.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facingYaw = Math.PI;
    this.camYawOffset = 0;
    this.grounded = false;
    this.standingPlatform = null;
    this.doubleJumpAvailable = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.respawnPoint = { x: sp.x, y: sp.y + 0.5, z: sp.z };

    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.facingYaw;
    this.playerRig.root.visible = true;
    this.playerRig.shieldAura.visible = false;

    this.camera.position.set(this.px, this.py + 5.8, this.pz + 11.2);
    this.camCurrentLook.set(this.px, this.py + 1.5, this.pz - 3);
    this.camera.lookAt(this.camCurrentLook);
  }

  private resetRunState(): void {
    this.resetPlayerToSpawn();
    this.health = this.maxHealth;
    this.lives = 3;
    this.score = 0;
    this.coinsCollected = 0;
    this.relicsCollected = 0;
    this.enemiesDefeated = 0;
    this.elapsedTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.shieldActive = false;
    this.speedTimer = 0;
    this.magnetTimer = 0;
    this.runJumps = 0;
    this.runDashes = 0;
    this.camShake = 0;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // Software-WebGL-safe frame pacing using fenceSync + 80ms cooldown (per Three.js skill spec)
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.mode === 'playing') {
      this.worldTime += dt;
      this.elapsedTime += dt;
      this.updateWorldObjects(dt);
      this.updatePlayerPhysics(dt);
      this.checkGameplayCollisions(dt);
      this.updatePlayerAnimation(dt);
      this.updatePlayCamera(dt);
      this.particles.update(dt);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.065) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    } else if (this.mode === 'menu') {
      this.worldTime += dt;
      this.updateWorldObjects(dt);
      this.updatePlayerIdleMenu(dt);
      this.updateMenuCamera(dt);
      this.particles.update(dt);
    } else {
      // Paused or Ended: gently animate ambient particles/vortex only
      this.particles.update(dt * 0.4);
    }

    // Keep sky dome centered on camera
    this.skyDome.position.copy(this.camera.position);

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateWorldObjects(dt: number): void {
    // 1. Moving platforms
    for (const p of this.platforms) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      if (p.def.moveAxis && p.def.moveAmp && p.def.moveSpeed) {
        const offset = Math.sin(this.worldTime * p.def.moveSpeed + (p.def.movePhase ?? 0)) * p.def.moveAmp;
        p.x = p.def.x + (p.def.moveAxis === 'x' ? offset : 0);
        p.y = p.def.y + (p.def.moveAxis === 'y' ? offset : 0);
        p.z = p.def.z + (p.def.moveAxis === 'z' ? offset : 0);
        p.mesh.position.set(p.x, p.y, p.z);
      }
    }

    // 2. Enemies patrol & limb animation
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const oldX = e.x;
      const oldZ = e.z;
      const offset = Math.sin(this.worldTime * (e.speed / Math.max(1, e.patrolRange)) + e.phase) * e.patrolRange;
      e.x = e.originX + (e.patrolAxis === 'x' ? offset : 0);
      e.z = e.originZ + (e.patrolAxis === 'z' ? offset : 0);
      e.y = e.originY + (e.type === 'drone' ? Math.sin(this.worldTime * 3.2 + e.phase) * 0.35 : 0);

      e.rig.root.position.set(e.x, e.y, e.z);
      const dx = e.x - oldX;
      const dz = e.z - oldZ;
      if (dx * dx + dz * dz > 0.00001) {
        e.rig.root.rotation.y = Math.atan2(dx, dz);
      }

      if (e.rig.leftLimb && e.rig.rightLimb) {
        const swing = Math.sin(this.worldTime * 8 + e.phase) * 0.38;
        e.rig.leftLimb.rotation.x = swing;
        e.rig.rightLimb.rotation.x = -swing;
      }
      if (e.rig.ring) {
        e.rig.ring.rotation.z += dt * 4.5;
      }
    }

    // 3. Coins spin & gentle bob
    for (const c of this.coins) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 3.0;
      c.mesh.position.y = c.baseY + Math.sin(this.worldTime * 3.2 + c.phase) * 0.16;
    }

    // 4. Relics float & counter-rotate
    for (const r of this.relics) {
      if (r.collected) continue;
      r.mesh.rotation.y += dt * 1.9;
      r.mesh.position.y = r.y + Math.sin(this.worldTime * 2.5) * 0.24;
    }

    // 5. Power-ups spin
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      pu.mesh.rotation.y += dt * 2.4;
      pu.mesh.position.y = pu.y + Math.sin(this.worldTime * 3.1) * 0.2;
    }

    // 6. Bounce pads spring recovery
    for (const bp of this.bouncePads) {
      if (bp.squash > 0) {
        bp.squash = Math.max(0, bp.squash - dt * 4.5);
        const s = 1 + Math.sin(bp.squash * Math.PI) * 0.35;
        bp.mesh.scale.set(1 + (s - 1) * 0.3, s, 1 + (s - 1) * 0.3);
      }
    }

    // 7. Rhythmic spikes
    for (const sp of this.spikes) {
      if (sp.cyclePeriod > 0) {
        const cyc = ((this.worldTime + sp.phase) % sp.cyclePeriod) / sp.cyclePeriod;
        // Extended for 50% of period
        const targetY = cyc < 0.5 ? 0 : -0.74;
        sp.spikesGroup.position.y = THREE.MathUtils.damp(sp.spikesGroup.position.y, targetY, 16, dt);
        sp.extended = sp.spikesGroup.position.y > -0.35;
      } else {
        sp.extended = true;
      }
    }

    // 8. Rotating sweepers
    for (const sw of this.sweepers) {
      sw.angle += sw.speed * dt;
      sw.spinner.rotation.y = sw.angle;
    }

    // 9. Checkpoints animation
    for (const cp of this.checkpoints) {
      cp.rig.crystal.rotation.y += dt * (cp.activated ? 3.5 : 1.0);
      cp.rig.ring.rotation.z += dt * (cp.activated ? 2.6 : 0.6);
    }

    // 10. Portal vortex animation
    if (this.portalRig) {
      this.portalRig.runeRing.rotation.z += dt * 1.4;
      this.portalRig.innerVortex.rotation.z -= dt * 2.2;
      const pulse = 1 + Math.sin(this.worldTime * 3.4) * 0.06;
      this.portalRig.innerVortex.scale.set(pulse, pulse, 1);
    }

    // Subtle drifting cloud field
    if (this.cloudMesh) {
      this.cloudMesh.position.x = Math.sin(this.worldTime * 0.08) * 3.5;
    }
  }

  private updatePlayerPhysics(dt: number): void {
    // Cooldowns & power-up timers
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.speedTimer > 0) this.speedTimer = Math.max(0, this.speedTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Camera yaw adjustment from optional keys/drag
    if (Math.abs(this.input.cameraYawDelta) > 0.0001) {
      this.camYawOffset += this.input.cameraYawDelta * this.settings.cameraSensitivity;
      this.input.cameraYawDelta = 0;
    }

    // Carry player with moving platform they're standing on
    if (this.grounded && this.standingPlatform) {
      this.px += this.standingPlatform.x - this.standingPlatform.prevX;
      this.py += this.standingPlatform.y - this.standingPlatform.prevY;
      this.pz += this.standingPlatform.z - this.standingPlatform.prevZ;
    }

    // Input consumption (jump buffer & dash)
    if (this.input.jumpPressed) {
      this.jumpBufferTimer = 0.14;
      this.input.jumpPressed = false;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded) {
      this.coyoteTimer = 0.13;
      this.doubleJumpAvailable = true;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Movement vector relative to camera yaw
    const ix = this.input.moveX;
    const iz = this.input.moveZ;
    const inputMag = Math.min(1, Math.hypot(ix, iz));
    const cosY = Math.cos(this.camYawOffset);
    const sinY = Math.sin(this.camYawOffset);
    // Forward is -Z when camYawOffset == 0
    _moveDir.set(ix * cosY + iz * sinY, 0, -ix * sinY + iz * cosY);
    if (_moveDir.lengthSq() > 0.0001) _moveDir.normalize();

    const maxSpeed = this.speedTimer > 0 ? 13.6 : 9.6;

    // Dash trigger
    if (this.input.dashPressed) {
      this.input.dashPressed = false;
      if (this.dashCooldown <= 0 && this.dashTimer <= 0) {
        this.dashTimer = 0.18;
        this.dashCooldown = 1.05;
        this.runDashes++;
        if (inputMag > 0.15) {
          this.dashDirX = _moveDir.x;
          this.dashDirZ = _moveDir.z;
        } else {
          this.dashDirX = Math.sin(this.facingYaw);
          this.dashDirZ = Math.cos(this.facingYaw);
        }
        this.vy = Math.max(this.vy, 1.5);
        this.sound.playDash();
        this.particles.burst(this.px, this.py + 0.9, this.pz, 0x38bdf8, 14, 5.2, 0.42, 3);
      }
    }

    // Horizontal velocity update
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 19.5;
      this.vx = this.dashDirX * dashSpeed;
      this.vz = this.dashDirZ * dashSpeed;
      this.facingYaw = Math.atan2(this.dashDirX, this.dashDirZ);
      this.particles.burst(this.px, this.py + 0.8, this.pz, 0xfde047, 2, 2.2, 0.25, 1);
    } else {
      const targetVx = _moveDir.x * maxSpeed * inputMag;
      const targetVz = _moveDir.z * maxSpeed * inputMag;
      const accel = this.grounded ? 16 : 9.5;
      this.vx = THREE.MathUtils.damp(this.vx, targetVx, accel, dt);
      this.vz = THREE.MathUtils.damp(this.vz, targetVz, accel, dt);

      if (inputMag > 0.12) {
        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * (1 - Math.exp(-15 * dt));
      }
    }

    // Jump & Double Jump Execution
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        // Primary jump
        this.vy = 13.4;
        this.grounded = false;
        this.standingPlatform = null;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashY = 1.24;
        this.runJumps++;
        this.sound.playJump(false);
        this.particles.burst(this.px, this.py + 0.1, this.pz, 0xe2e8f0, 8, 3.2, 0.35, 6);
      } else if (this.doubleJumpAvailable) {
        // Air double jump
        this.vy = 12.2;
        this.doubleJumpAvailable = false;
        this.jumpBufferTimer = 0;
        this.squashY = 1.28;
        this.runJumps++;
        this.sound.playJump(true);
        this.particles.burst(this.px, this.py + 0.3, this.pz, 0xfbbf24, 12, 4.4, 0.4, 4);
      }
    }

    // Gravity (with light variable jump cut when releasing jump early)
    const gravity = this.vy > 0 && !this.input.jumpHeld ? 42 : 32;
    this.vy -= gravity * dt;
    this.vy = Math.max(this.vy, -32);

    // Integrate position
    const prevY = this.py;
    this.px += this.vx * dt;
    this.py += this.vy * dt;
    this.pz += this.vz * dt;

    // Platform AABB collisions
    const playerR = 0.42;
    const playerH = 1.7;
    const wasGrounded = this.grounded;
    this.grounded = false;
    this.standingPlatform = null;

    let highestGroundBelow = -999;

    for (const p of this.platforms) {
      const halfW = p.def.w / 2 + playerR;
      const halfD = p.def.d / 2 + playerR;
      const topY = p.y;
      const botY = p.y - p.def.h;

      if (Math.abs(this.px - p.x) <= halfW && Math.abs(this.pz - p.z) <= halfD) {
        if (topY <= this.py + 0.35 && topY > highestGroundBelow) {
          highestGroundBelow = topY;
        }
        // Landing on top of platform
        if (this.vy <= 0 && prevY >= topY - 0.32 && this.py <= topY + 0.08) {
          this.py = topY;
          this.vy = 0;
          this.grounded = true;
          this.standingPlatform = p;
          if (!wasGrounded) {
            this.squashY = 0.78;
            this.particles.burst(this.px, this.py + 0.08, this.pz, 0xdbeafe, 6, 2.4, 0.28, 7);
          }
          continue;
        }

        // Hitting head on underside
        if (this.vy > 0 && prevY + playerH <= botY + 0.25 && this.py + playerH >= botY) {
          this.py = botY - playerH;
          this.vy = 0;
          continue;
        }

        // Horizontal push-out from platform sides
        if (this.py < topY - 0.18 && this.py + playerH > botY + 0.1) {
          const penX = halfW - Math.abs(this.px - p.x);
          const penZ = halfD - Math.abs(this.pz - p.z);
          if (penX < penZ) {
            this.px += this.px > p.x ? penX : -penX;
            this.vx = 0;
          } else {
            this.pz += this.pz > p.z ? penZ : -penZ;
            this.vz = 0;
          }
        }
      }
    }

    // Speed boost trail particles
    if (this.speedTimer > 0 && (Math.abs(this.vx) > 2 || Math.abs(this.vz) > 2)) {
      if (Math.random() < 0.45) {
        this.particles.burst(this.px, this.py + 0.4, this.pz, 0xfacc15, 1, 1.4, 0.25, 1);
      }
    }

    // Update contact shadow disc right below player on nearest platform
    if (highestGroundBelow > -900) {
      const dist = Math.max(0, this.py - highestGroundBelow);
      this.playerRig.shadowDisc.visible = dist < 10;
      this.playerRig.shadowDisc.position.set(this.px, highestGroundBelow + 0.03, this.pz);
      const scale = Math.max(0.32, 1.0 - dist * 0.09);
      this.playerRig.shadowDisc.scale.set(scale, scale, 1);
      (this.playerRig.shadowDisc.material as THREE.MeshBasicMaterial).opacity = Math.max(0.12, 0.65 - dist * 0.06);
    } else {
      this.playerRig.shadowDisc.visible = false;
    }

    // Fall into sky abyss
    if (this.py < this.currentLevel.fallLimitY) {
      this.handleFallOut();
    }
  }

  private checkGameplayCollisions(dt: number): void {
    const pCenterY = this.py + 0.9;

    // 1. Coins (with Magnet pull!)
    const magnetRange = this.magnetTimer > 0 ? 7.8 : 0;
    for (const c of this.coins) {
      if (c.collected) continue;
      const dx = this.px - c.x;
      const dy = pCenterY - c.mesh.position.y;
      const dz = this.pz - c.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (magnetRange > 0 && distSq < magnetRange * magnetRange && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const pull = 16 * dt;
        c.x += (dx / dist) * pull;
        c.baseY += (dy / dist) * pull;
        c.z += (dz / dist) * pull;
        c.mesh.position.set(c.x, c.baseY, c.z);
      }

      if (distSq < 1.15 * 1.15) {
        c.collected = true;
        c.mesh.visible = false;
        this.coinsCollected++;
        this.combo++;
        this.comboTimer = 2.6;
        const mult = Math.min(4, 1 + Math.floor(this.combo / 4));
        this.score += 50 * mult;
        this.sound.playCoin(this.combo);
        this.particles.burst(c.x, c.mesh.position.y, c.z, 0xfbbf24, 10, 4.2, 0.42, 6);
      }
    }

    // 2. Star Relics
    for (const r of this.relics) {
      if (r.collected) continue;
      const dx = this.px - r.x;
      const dy = pCenterY - r.mesh.position.y;
      const dz = this.pz - r.z;
      if (dx * dx + dy * dy + dz * dz < 1.55 * 1.55) {
        r.collected = true;
        r.mesh.visible = false;
        this.relicsCollected++;
        this.score += 500;
        this.sound.playRelic();
        this.particles.burst(r.x, r.mesh.position.y, r.z, 0x38bdf8, 22, 6.2, 0.65, 5);
        this.callbacks.onToast(
          `Star Relic ${this.relicsCollected}/${this.relics.length}`,
          '+500 Relic Bonus',
          'relic'
        );
        this.emitHud();
      }
    }

    // 3. Power-Ups
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      const dx = this.px - pu.x;
      const dy = pCenterY - pu.mesh.position.y;
      const dz = this.pz - pu.z;
      if (dx * dx + dy * dy + dz * dz < 1.35 * 1.35) {
        pu.collected = true;
        pu.mesh.visible = false;
        this.sound.playPowerUp();
        if (pu.type === 'shield') {
          this.shieldActive = true;
          this.particles.burst(pu.x, pu.y, pu.z, 0x38bdf8, 16, 5, 0.5, 4);
          this.callbacks.onToast('Aegis Shield Active', 'Blocks next enemy or trap hit', 'powerup');
        } else if (pu.type === 'speed') {
          this.speedTimer = 8.5;
          this.particles.burst(pu.x, pu.y, pu.z, 0xfacc15, 16, 5, 0.5, 4);
          this.callbacks.onToast('Wind Surge Boost', 'Increased speed for 8.5s', 'powerup');
        } else if (pu.type === 'magnet') {
          this.magnetTimer = 10.5;
          this.particles.burst(pu.x, pu.y, pu.z, 0xc084fc, 16, 5, 0.5, 4);
          this.callbacks.onToast('Relic Magnet Active', 'Pulls nearby gold coins for 10.5s', 'powerup');
        } else {
          if (this.health < this.maxHealth) {
            this.health++;
            this.callbacks.onToast('Heart Restored', '+1 Health', 'powerup');
          } else {
            this.score += 250;
            this.callbacks.onToast('Full Health Bonus', '+250 Score', 'powerup');
          }
          this.particles.burst(pu.x, pu.y, pu.z, 0xf43f5e, 16, 5, 0.5, 4);
        }
        this.emitHud();
      }
    }

    // 4. Bounce Pads
    for (const bp of this.bouncePads) {
      const dx = this.px - bp.x;
      const dz = this.pz - bp.z;
      const dy = this.py - bp.y;
      if (dx * dx + dz * dz < 1.25 * 1.25 && dy >= -0.3 && dy <= 0.75 && this.vy <= 2) {
        this.vy = bp.power;
        this.grounded = false;
        this.standingPlatform = null;
        this.doubleJumpAvailable = true;
        this.squashY = 1.32;
        bp.squash = 1.0;
        this.sound.playBounce();
        this.particles.burst(bp.x, bp.y + 0.5, bp.z, 0x10b981, 16, 5.8, 0.45, 5);
      }
    }

    // 5. Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.activated) continue;
      const dx = this.px - cp.x;
      const dz = this.pz - cp.z;
      const dy = Math.abs(this.py - cp.y);
      if (dx * dx + dz * dz < 2.2 * 2.2 && dy < 2.5) {
        cp.activated = true;
        cp.rig.crystalMat.color.setHex(0xfbbf24);
        cp.rig.crystalMat.emissive.setHex(0xf59e0b);
        cp.rig.crystalMat.emissiveIntensity = 1.6;
        this.respawnPoint = { x: cp.x, y: cp.y + 1.2, z: cp.z };
        this.score += 150;
        this.sound.playCheckpoint();
        this.particles.burst(cp.x, cp.y + 2.8, cp.z, 0xfbbf24, 20, 5.5, 0.65, 3);
        this.callbacks.onToast('Checkpoint Reached', 'Respawn point saved', 'checkpoint');
        this.emitHud();
      }
    }

    // 6. Enemies (Stomp from above vs Damage from side)
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const horizSq = dx * dx + dz * dz;
      const enemyCenterY = e.y + (e.type === 'beetle' ? 0.5 : 0.9);
      const dy = this.py - e.y;

      if (horizSq < 1.15 * 1.15 && dy > -0.8 && dy < 1.65) {
        // Stomp check: descending and player feet near/above enemy torso
        const isStomp = this.vy < -0.5 && this.py >= enemyCenterY - 0.25;
        if (isStomp) {
          e.alive = false;
          e.rig.root.visible = false;
          this.vy = 11.8;
          this.doubleJumpAvailable = true;
          this.enemiesDefeated++;
          this.combo += 2;
          this.comboTimer = 3.0;
          this.score += 250;
          this.camShake = 0.22;
          this.sound.playStomp();
          this.particles.burst(e.x, enemyCenterY, e.z, 0xf97316, 20, 6.2, 0.55, 8);
          this.emitHud();
        } else if (this.invulnTimer <= 0 && this.dashTimer <= 0) {
          this.damagePlayer(dx, dz);
        }
      }
    }

    // 7. Spikes
    if (this.invulnTimer <= 0) {
      for (const sp of this.spikes) {
        if (!sp.extended) continue;
        if (
          Math.abs(this.px - sp.x) <= sp.w / 2 + 0.25 &&
          Math.abs(this.pz - sp.z) <= sp.d / 2 + 0.25 &&
          this.py >= sp.y - 0.2 &&
          this.py <= sp.y + 0.72
        ) {
          this.damagePlayer(this.px - sp.x, this.pz - sp.z);
          break;
        }
      }
    }

    // 8. Rotating Sweepers
    if (this.invulnTimer <= 0 && this.dashTimer <= 0) {
      for (const sw of this.sweepers) {
        const beamY = sw.y + 0.75;
        // Player can jump cleanly over beam!
        if (this.py > beamY + 0.35 || this.py + 1.5 < beamY - 0.35) continue;

        const rx = this.px - sw.x;
        const rz = this.pz - sw.z;
        const distSq = rx * rx + rz * rz;
        if (distSq > (sw.radius + 0.4) * (sw.radius + 0.4)) continue;

        // Project onto rotating bar direction (cos(angle), -sin(angle)) in XZ
        const bx = Math.cos(sw.angle);
        const bz = -Math.sin(sw.angle);
        const proj = rx * bx + rz * bz;
        if (Math.abs(proj) <= sw.radius + 0.2) {
          const perpX = rx - proj * bx;
          const perpZ = rz - proj * bz;
          if (perpX * perpX + perpZ * perpZ < 0.52 * 0.52) {
            this.damagePlayer(perpX || rx, perpZ || rz);
            break;
          }
        }
      }
    }

    // 9. Victory Portal Check
    const goal = this.currentLevel.goal;
    const gdx = this.px - goal.x;
    const gdz = this.pz - goal.z;
    const gdy = this.py - goal.y;
    if (gdx * gdx + gdz * gdz < 2.25 * 2.25 && gdy > -0.5 && gdy < 3.4) {
      this.handleVictory();
    }
  }

  private damagePlayer(knockX: number, knockZ: number): void {
    this.invulnTimer = 1.45;
    this.camShake = 0.36;

    const len = Math.hypot(knockX, knockZ) || 1;
    this.vx = (knockX / len) * 7.5;
    this.vz = (knockZ / len) * 7.5;
    this.vy = 7.2;
    this.grounded = false;

    if (this.shieldActive) {
      this.shieldActive = false;
      this.sound.playHurt(true);
      this.particles.burst(this.px, this.py + 1.0, this.pz, 0x38bdf8, 18, 5.8, 0.5, 4);
      this.emitHud();
      return;
    }

    this.health--;
    this.combo = 0;
    this.sound.playHurt(false);
    this.particles.burst(this.px, this.py + 1.0, this.pz, 0xf43f5e, 16, 5.5, 0.5, 7);

    if (this.health <= 0) {
      this.lives--;
      if (this.lives <= 0) {
        this.handleGameOver();
        return;
      }
      // Respawn at last checkpoint with full health
      this.health = this.maxHealth;
      this.px = this.respawnPoint.x;
      this.py = this.respawnPoint.y + 0.5;
      this.pz = this.respawnPoint.z;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.invulnTimer = 1.8;
    }
    this.emitHud();
  }

  private handleFallOut(): void {
    this.sound.playHurt(false);
    this.lives--;
    this.combo = 0;
    this.camShake = 0.35;

    if (this.lives <= 0) {
      this.health = 0;
      this.handleGameOver();
      return;
    }

    this.health = this.maxHealth;
    this.px = this.respawnPoint.x;
    this.py = this.respawnPoint.y + 0.8;
    this.pz = this.respawnPoint.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.invulnTimer = 1.8;
    this.particles.burst(this.px, this.py + 0.6, this.pz, 0xfbbf24, 14, 4.5, 0.45, 3);
    this.emitHud();
  }

  private evaluateMission(): boolean {
    const id = this.currentLevel.id;
    if (id === 1) return this.relicsCollected >= 2;
    if (id === 2) return this.enemiesDefeated >= 2 && this.elapsedTime <= 55;
    if (id === 3) return this.coinsCollected >= 20 && this.health >= 2;
    if (id === 4) return this.relicsCollected >= 3;
    return this.relicsCollected >= 2;
  }

  private handleVictory(): void {
    this.mode = 'ended';
    this.sound.playVictory();
    this.particles.burst(this.px, this.py + 1.4, this.pz, 0xfbbf24, 34, 7.5, 0.9, 4);

    const timeBonus = Math.max(0, Math.round((this.currentLevel.parTime - this.elapsedTime) * 25));
    const healthBonus = this.health * 150 + this.lives * 100;
    const totalScore = this.score + timeBonus + healthBonus;

    const coinRatio = this.coins.length > 0 ? this.coinsCollected / this.coins.length : 1;
    let stars = 1;
    if (coinRatio >= 0.55 || this.relicsCollected >= 2) stars = 2;
    if (this.relicsCollected >= this.relics.length || (coinRatio >= 0.75 && this.elapsedTime <= this.currentLevel.parTime)) {
      stars = 3;
    }

    const result: LevelResult = {
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      victory: true,
      score: totalScore,
      baseScore: this.score,
      timeBonus,
      healthBonus,
      coins: this.coinsCollected,
      totalCoins: this.coins.length,
      relics: this.relicsCollected,
      totalRelics: this.relics.length,
      enemiesDefeated: this.enemiesDefeated,
      elapsedTime: this.elapsedTime,
      parTime: this.currentLevel.parTime,
      stars,
      isNewBest: false,
      missionCompleted: this.evaluateMission(),
      unlockedAchievements: [],
    };
    this.emitHud();
    this.callbacks.onLevelComplete(result, { jumps: this.runJumps, dashes: this.runDashes });
  }

  private handleGameOver(): void {
    this.mode = 'ended';
    this.sound.playGameOver();
    const result: LevelResult = {
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      victory: false,
      score: this.score,
      baseScore: this.score,
      timeBonus: 0,
      healthBonus: 0,
      coins: this.coinsCollected,
      totalCoins: this.coins.length,
      relics: this.relicsCollected,
      totalRelics: this.relics.length,
      enemiesDefeated: this.enemiesDefeated,
      elapsedTime: this.elapsedTime,
      parTime: this.currentLevel.parTime,
      stars: 0,
      isNewBest: false,
      missionCompleted: false,
      unlockedAchievements: [],
    };
    this.emitHud();
    this.callbacks.onGameOver(result, { jumps: this.runJumps, dashes: this.runDashes });
  }

  private updatePlayerAnimation(dt: number): void {
    const speed = Math.hypot(this.vx, this.vz);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.facingYaw;

    // Invulnerability blink feedback
    if (this.invulnTimer > 0) {
      this.playerRig.root.visible = Math.floor(this.invulnTimer * 16) % 2 === 0;
    } else {
      this.playerRig.root.visible = true;
    }

    // Shield bubble visual
    this.playerRig.shieldAura.visible = this.shieldActive;
    if (this.shieldActive) {
      this.playerRig.shieldAura.rotation.y += dt * 1.8;
    }

    // Squash & stretch recovery
    this.squashY = THREE.MathUtils.damp(this.squashY, 1.0, 12, dt);
    const invSquash = 1 / Math.sqrt(this.squashY);
    this.playerRig.bodyPivot.scale.set(invSquash, this.squashY, invSquash);

    // Limb run cycle vs jump pose
    if (this.grounded && speed > 0.4) {
      this.runCycle += dt * speed * 1.45;
      const swing = Math.sin(this.runCycle) * Math.min(0.85, speed * 0.085);
      this.playerRig.leftLeg.rotation.x = swing;
      this.playerRig.rightLeg.rotation.x = -swing;
      this.playerRig.leftArm.rotation.x = -swing * 0.85;
      this.playerRig.rightArm.rotation.x = swing * 0.85;
      this.playerRig.bodyPivot.position.y = Math.abs(Math.sin(this.runCycle)) * 0.08;
      this.playerRig.bodyPivot.rotation.x = Math.min(0.18, speed * 0.014);
    } else if (!this.grounded) {
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0.42, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, -0.35, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, -0.75, 10, dt);
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, -0.75, 10, dt);
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.playerRig.bodyPivot.rotation.x,
        this.dashTimer > 0 ? 0.34 : 0.05,
        10,
        dt
      );
    } else {
      // Idle breathing
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 10, dt);
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, 0, 10, dt);
      this.playerRig.bodyPivot.position.y = Math.sin(this.worldTime * 3.0) * 0.03;
      this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.x, 0, 10, dt);
    }

    // Flowing scarf reacts to speed & air
    this.playerRig.scarf.rotation.x = -0.25 - Math.min(0.85, speed * 0.065) + Math.sin(this.worldTime * 11) * 0.1;

    // Jetpack flame glow during dash or air double jump
    const jetMat = this.playerRig.jetGlow.material as THREE.MeshStandardMaterial;
    const wantGlow = this.dashTimer > 0 || (!this.grounded && !this.doubleJumpAvailable && this.vy > 0);
    jetMat.opacity = THREE.MathUtils.damp(jetMat.opacity, wantGlow ? 0.92 : 0.0, 18, dt);

    // Move sun shadow frustum with player for crisp shadows everywhere
    this.sunLight.position.set(this.px + 22, this.py + 34, this.pz + 18);
    this.sunLight.target.position.set(this.px, this.py, this.pz - 6);
    this.sunLight.target.updateMatrixWorld();
  }

  private updatePlayerIdleMenu(dt: number): void {
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.y = Math.sin(this.worldTime * 0.6) * 0.35 + 0.3;
    this.playerRig.bodyPivot.position.y = Math.sin(this.worldTime * 2.6) * 0.04;
    this.playerRig.scarf.rotation.x = -0.35 + Math.sin(this.worldTime * 6) * 0.12;
    this.playerRig.shadowDisc.visible = true;
    this.playerRig.shadowDisc.position.set(0, 0.03, 0);
    this.playerRig.shadowDisc.scale.set(1, 1, 1);
    (this.playerRig.jetGlow.material as THREE.MeshStandardMaterial).opacity = 0;
    this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 8, dt);
    this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, 0, 8, dt);
  }

  private updateMenuCamera(dt: number): void {
    const orbitAngle = this.worldTime * 0.16;
    const radius = 14.5;
    _camTargetPos.set(
      Math.sin(orbitAngle) * radius,
      5.2 + Math.sin(this.worldTime * 0.35) * 0.9,
      Math.cos(orbitAngle) * radius - 5.5
    );
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 3, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 3, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 3, dt);
    _camLookAt.set(0, 2.0, -10);
    this.camCurrentLook.lerp(_camLookAt, 1 - Math.exp(-3 * dt));
    this.camera.lookAt(this.camCurrentLook);
  }

  private updatePlayCamera(dt: number): void {
    const dist = 11.2;
    const height = 5.4;
    const sinY = Math.sin(this.camYawOffset);
    const cosY = Math.cos(this.camYawOffset);

    _camTargetPos.set(
      this.px + sinY * dist,
      this.py + height,
      this.pz + cosY * dist
    );

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 7.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 6.0, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 7.5, dt);

    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.4);
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
    }

    // Dynamic FOV boost when dashing or speed-boosted
    const targetFov = this.dashTimer > 0 ? 67 : this.speedTimer > 0 ? 63 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 9, dt);
      this.camera.updateProjectionMatrix();
    }

    _camLookAt.set(this.px - sinY * 2.5, this.py + 1.5, this.pz - cosY * 2.5);
    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _camLookAt.x, 10, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _camLookAt.y, 8, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _camLookAt.z, 10, dt);
    this.camera.lookAt(this.camCurrentLook);
  }

  private emitHud(): void {
    const startZ = this.currentLevel.spawn.z;
    const goalZ = this.currentLevel.goal.z;
    const progress = THREE.MathUtils.clamp((startZ - this.pz) / Math.max(1, startZ - goalZ), 0, 1);

    this.callbacks.onHudUpdate({
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      health: this.health,
      maxHealth: this.maxHealth,
      lives: this.lives,
      score: this.score,
      coins: this.coinsCollected,
      totalCoins: this.coins.length,
      relics: this.relicsCollected,
      totalRelics: this.relics.length,
      enemiesDefeated: this.enemiesDefeated,
      elapsedTime: this.elapsedTime,
      combo: this.combo,
      dashCooldown: Math.min(1, this.dashCooldown / 1.05),
      progress,
      powerUps: {
        shield: this.shieldActive,
        speedTimer: this.speedTimer,
        magnetTimer: this.magnetTimer,
      },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.clearLevelMeshes();
    this.particles.dispose();
    this.textures.dispose();
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
