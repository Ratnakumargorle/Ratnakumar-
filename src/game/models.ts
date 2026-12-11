import * as THREE from 'three';
import { EnemyType, PowerUpType } from './types';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarf: THREE.Mesh;
  jetGlow: THREE.Mesh;
  shieldAura: THREE.Mesh;
  shadowDisc: THREE.Mesh;
}

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLimb?: THREE.Object3D;
  rightLimb?: THREE.Object3D;
  ring?: THREE.Object3D;
  coreMat: THREE.MeshStandardMaterial;
}

export interface CheckpointRig {
  root: THREE.Group;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
}

export interface PortalRig {
  root: THREE.Group;
  innerVortex: THREE.Mesh;
  runeRing: THREE.Mesh;
  beaconLight: THREE.PointLight;
}

/**
 * Hero Skyrunner: 11-part articulated composite 3D character with bottom-center pivot (y=0 at boot soles).
 */
export function createPlayerModel(shadowTex: THREE.CanvasTexture): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.62,
    metalness: 0.08,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.28,
    metalness: 0.55,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.8,
    metalness: 0.05,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.8,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.75,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Torso (primary silhouette)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.68, 12), tunicMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Chest cuirass plate + glowing sun core
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.44), armorMat);
  chestPlate.position.set(0, 1.0, 0.03);
  chestPlate.castShadow = true;
  bodyPivot.add(chestPlate);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), leatherMat);
  belt.position.y = 0.66;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), goldTrimMat);
  buckle.position.set(0, 0.66, 0.28);
  bodyPivot.add(buckle);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), visorMat);
  chestCore.position.set(0, 1.04, 0.27);
  bodyPivot.add(chestCore);

  // Relic Jetpack on back
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.22), armorMat);
  pack.position.set(0, 1.02, -0.26);
  pack.castShadow = true;
  bodyPivot.add(pack);

  const packNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.16, 10), goldTrimMat);
  packNozzle.position.set(0, 0.77, -0.27);
  bodyPivot.add(packNozzle);

  const jetGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    transparent: true,
    opacity: 0.0,
  });
  const jetGlow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.48, 8), jetGlowMat);
  jetGlow.rotation.x = Math.PI;
  jetGlow.position.set(0, 0.48, -0.27);
  bodyPivot.add(jetGlow);

  // Head + Explorer Helmet + Goggle Visor + Crest
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), armorMat);
  skull.position.y = 0.2;
  skull.castShadow = true;
  head.add(skull);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.22), visorMat);
  visor.position.set(0, 0.21, 0.2);
  head.add(visor);

  const helmetBand = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.035, 8, 18), goldTrimMat);
  helmetBand.rotation.x = Math.PI / 2;
  helmetBand.position.y = 0.28;
  head.add(helmetBand);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), goldTrimMat);
  crest.position.set(0, 0.52, -0.02);
  crest.rotation.x = -0.25;
  head.add(crest);

  // Flowing Explorer Scarf
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.62), scarfMat);
  scarf.position.set(0, 1.28, -0.36);
  scarf.rotation.x = -0.22;
  scarf.castShadow = true;
  bodyPivot.add(scarf);

  // Left & Right Arms (pivoted at shoulders)
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.36, 1.18, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), goldTrimMat);
    arm.add(pauldron);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.42, 8), tunicMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    arm.add(upper);
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), armorMat);
    gauntlet.position.y = -0.44;
    gauntlet.castShadow = true;
    arm.add(gauntlet);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Left & Right Legs (pivoted at hips, soles hit y=0)
  const makeLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.6, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.38, 8), tunicMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    leg.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.28), leatherMat);
    boot.position.set(0, -0.48, 0.04);
    boot.castShadow = true;
    leg.add(boot);
    const bootTrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.29), goldTrimMat);
    bootTrim.position.set(0, -0.37, 0.04);
    leg.add(bootTrim);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Shield Power-Up Translucent Energy Bubble
  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.26,
      roughness: 0.15,
      metalness: 0.3,
      depthWrite: false,
    })
  );
  shieldAura.position.y = 0.95;
  shieldAura.visible = false;
  shieldAura.renderOrder = 5;
  root.add(shieldAura);

  // Dynamic Contact Shadow Disc (positioned by engine at ground height below player)
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;

  return {
    root,
    bodyPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarf,
    jetGlow,
    shieldAura,
    shadowDisc,
  };
}

/**
 * Multi-part procedural Enemy models (Sentinel Golem, Ember Beetle, Sky Drone)
 */
export function createEnemyModel(type: EnemyType): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: 0xe11d48,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.5,
  });

  if (type === 'sentinel') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.78,
      metalness: 0.18,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.3,
      metalness: 0.85,
    });

    // Armored chassis
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.78), stoneMat);
    hull.position.y = 0.88;
    hull.castShadow = true;
    hull.receiveShadow = true;
    body.add(hull);

    // Crown cap (stomp target visual cue)
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 8), bronzeMat);
    crown.position.y = 1.4;
    crown.castShadow = true;
    body.add(crown);

    // Glowing visor eye
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.12), coreMat);
    eye.position.set(0, 1.0, 0.38);
    body.add(eye);

    // Shoulder pauldrons
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.52), bronzeMat);
    pLeft.position.set(-0.58, 1.04, 0);
    pLeft.castShadow = true;
    const pRight = pLeft.clone();
    pRight.position.x = 0.58;
    body.add(pLeft, pRight);

    // Legs
    const leftLimb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.34), stoneMat);
    leftLimb.position.set(-0.24, 0.23, 0);
    leftLimb.castShadow = true;
    const rightLimb = leftLimb.clone();
    rightLimb.position.x = 0.24;
    body.add(leftLimb, rightLimb);

    return { root, body, leftLimb, rightLimb, coreMat };
  }

  if (type === 'beetle') {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.22,
      metalness: 0.72,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.7,
      roughness: 0.35,
      metalness: 0.4,
    });

    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 10), shellMat);
    carapace.scale.set(1.0, 0.65, 1.25);
    carapace.position.y = 0.48;
    carapace.castShadow = true;
    body.add(carapace);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.15), accentMat);
    stripe.position.set(0, 0.78, 0);
    body.add(stripe);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), coreMat);
    eyeL.position.set(-0.2, 0.46, 0.66);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.2;
    body.add(eyeL, eyeR);

    // Mandibles
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), accentMat);
    hornL.rotation.x = Math.PI / 2.2;
    hornL.rotation.z = -0.2;
    hornL.position.set(-0.22, 0.32, 0.82);
    const hornR = hornL.clone();
    hornR.position.x = 0.22;
    hornR.rotation.z = 0.2;
    body.add(hornL, hornR);

    const leftLimb = new THREE.Group();
    const rightLimb = new THREE.Group();
    for (let i = -1; i <= 1; i++) {
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 6), shellMat);
      legL.position.set(-0.56, 0.22, i * 0.34);
      legL.rotation.z = 0.45;
      leftLimb.add(legL);

      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.42, 6), shellMat);
      legR.position.set(0.56, 0.22, i * 0.34);
      legR.rotation.z = -0.45;
      rightLimb.add(legR);
    }
    body.add(leftLimb, rightLimb);

    return { root, body, leftLimb, rightLimb, coreMat };
  }

  // Hovering Sky Drone
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.9,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.78,
  });

  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), darkMetal);
  orb.position.y = 0.95;
  orb.castShadow = true;
  body.add(orb);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), coreMat);
  eye.position.set(0, 0.95, 0.36);
  body.add(eye);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.075, 8, 22), brassMat);
  ring.position.y = 0.95;
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = true;
  body.add(ring);

  const finTop = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 6), brassMat);
  finTop.position.y = 1.54;
  body.add(finTop);

  return { root, body, ring, coreMat };
}

/**
 * Embossed spinning Gold Coin
 */
export function createCoinModel(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.3,
    roughness: 0.18,
    metalness: 0.94,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.14,
    metalness: 0.96,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16), goldMat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  group.add(disc);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 8, 18), rimMat);
  group.add(rim);

  const innerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), rimMat);
  innerGem.scale.set(1, 1, 0.55);
  group.add(innerGem);

  return group;
}

/**
 * Large Star Relic Crystal (3 per level)
 */
export function createRelicModel(): THREE.Group {
  const group = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.1,
    metalness: 0.65,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.2,
    metalness: 0.92,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  core.scale.set(0.85, 1.35, 0.85);
  core.castShadow = true;
  group.add(core);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 22), frameMat);
  ringA.rotation.x = Math.PI / 3;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 22), frameMat);
  ringB.rotation.y = Math.PI / 3;
  group.add(ringB);

  return group;
}

/**
 * Power-up composite models (Shield, Speed, Magnet, Heart)
 */
export function createPowerUpModel(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();

  const colorMap: Record<PowerUpType, { main: number; emissive: number }> = {
    shield: { main: 0x38bdf8, emissive: 0x0369a1 },
    speed: { main: 0xfacc15, emissive: 0xa16207 },
    magnet: { main: 0xc084fc, emissive: 0x7e22ce },
    heart: { main: 0xf43f5e, emissive: 0xbe123c },
  };
  const palette = colorMap[type];

  const coreMat = new THREE.MeshStandardMaterial({
    color: palette.main,
    emissive: palette.emissive,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.6,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.85,
  });

  if (type === 'shield') {
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), coreMat);
    group.add(body);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 20), ringMat);
    group.add(halo);
  } else if (type === 'speed') {
    const bolt1 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.64, 5), coreMat);
    bolt1.position.y = 0.18;
    const bolt2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 5), coreMat);
    bolt2.rotation.x = Math.PI;
    bolt2.position.y = -0.22;
    group.add(bolt1, bolt2);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 8, 18), ringMat);
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
  } else if (type === 'magnet') {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 10, 18, Math.PI), coreMat);
    const tipL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 8), ringMat);
    tipL.position.set(-0.36, -0.12, 0);
    const tipR = tipL.clone();
    tipR.position.x = 0.36;
    group.add(arc, tipL, tipR);
  } else {
    // Heart crystal
    const left = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), coreMat);
    left.position.set(-0.18, 0.14, 0);
    const right = left.clone();
    right.position.x = 0.18;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.52, 8), coreMat);
    tip.rotation.x = Math.PI;
    tip.position.set(0, -0.18, 0);
    group.add(left, right, tip);
  }

  return group;
}

/**
 * Bouncy Emerald Spring Pad (bottom-center pivot y=0)
 */
export function createBouncePadModel(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.75,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.88,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.22, 14), baseMat);
  base.position.y = 0.11;
  base.receiveShadow = true;
  group.add(base);

  const spring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 20), goldMat);
  spring.rotation.x = Math.PI / 2;
  spring.position.y = 0.26;
  group.add(spring);

  const topPad = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.18, 14), padMat);
  topPad.position.y = 0.36;
  topPad.castShadow = true;
  group.add(topPad);

  return group;
}

/**
 * Retractable Floor Spike Trap (bottom-center pivot y=0)
 */
export function createSpikeTrapModel(w: number, d: number): { root: THREE.Group; spikesGroup: THREE.Group } {
  const root = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.55,
    metalness: 0.72,
  });
  const warnMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.45,
    metalness: 0.5,
  });
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.92,
  });

  const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), plateMat);
  plate.position.y = 0.06;
  plate.receiveShadow = true;
  root.add(plate);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.08, d + 0.12), warnMat);
  trim.position.y = 0.04;
  root.add(trim);

  const spikesGroup = new THREE.Group();
  root.add(spikesGroup);

  const cols = Math.max(2, Math.round(w / 0.85));
  const rows = Math.max(2, Math.round(d / 0.85));
  const spikeGeo = new THREE.ConeGeometry(0.18, 0.78, 6);

  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      const sx = -w / 2 + (w / cols) * (ix + 0.5);
      const sz = -d / 2 + (d / rows) * (iz + 0.5);
      const cone = new THREE.Mesh(spikeGeo, spikeMat);
      cone.position.set(sx, 0.42, sz);
      cone.castShadow = true;
      spikesGroup.add(cone);
    }
  }

  return { root, spikesGroup };
}

/**
 * Rotating Ancient Hazard Sweeper Turret (bottom-center pivot y=0)
 */
export function createSweeperModel(radius: number): { root: THREE.Group; spinner: THREE.Group } {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.8,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.88,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.4,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.85, 10), baseMat);
  pedestal.position.y = 0.425;
  pedestal.castShadow = true;
  root.add(pedestal);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), bronzeMat);
  cap.position.y = 0.92;
  root.add(cap);

  const spinner = new THREE.Group();
  spinner.position.y = 0.75;
  root.add(spinner);

  // Two opposing sweeping energy arms
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, radius * 2, 10), beamMat);
  bar.rotation.z = Math.PI / 2;
  bar.castShadow = true;
  spinner.add(bar);

  const tipL = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bronzeMat);
  tipL.position.x = -radius;
  const tipR = tipL.clone();
  tipR.position.x = radius;
  spinner.add(tipL, tipR);

  return { root, spinner };
}

/**
 * Checkpoint Lantern Pillar (bottom-center pivot y=0)
 */
export function createCheckpointModel(): CheckpointRig {
  const root = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.7,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.85,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x334155,
    emissiveIntensity: 0.3,
    roughness: 0.18,
    metalness: 0.5,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.28, 8), stoneMat);
  base.position.y = 0.14;
  base.receiveShadow = true;
  root.add(base);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8), stoneMat);
  pillar.position.y = 1.24;
  pillar.castShadow = true;
  root.add(pillar);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.24, 8), goldMat);
  collar.position.y = 2.38;
  root.add(collar);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
  crystal.position.y = 2.95;
  root.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 8, 20), goldMat);
  ring.position.y = 2.95;
  ring.rotation.x = Math.PI / 2;
  root.add(ring);

  return { root, crystal, crystalMat, ring };
}

/**
 * Grand Victory Relic Portal Archway (bottom-center pivot y=0)
 */
export function createPortalModel(accentHex: number): PortalRig {
  const root = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.58,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Stepped dais
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.28, 16), stoneMat);
  dais1.position.y = 0.14;
  dais1.receiveShadow = true;
  root.add(dais1);

  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.2, 16), goldMat);
  dais2.position.y = 0.38;
  root.add(dais2);

  // Outer carved arch ring
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.28, 12, 28, Math.PI), stoneMat);
  arch.position.y = 2.1;
  arch.castShadow = true;
  root.add(arch);

  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.0, 10), stoneMat);
  pillarL.position.set(-1.95, 1.25, 0);
  pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.95;
  root.add(pillarL, pillarR);

  // Rotating golden rune ring
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.075, 8, 26), goldMat);
  runeRing.position.y = 2.3;
  root.add(runeRing);

  // Luminous swirling inner vortex disc
  const vortexMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.72,
    roughness: 0.1,
    side: THREE.DoubleSide,
  });
  const innerVortex = new THREE.Mesh(new THREE.CircleGeometry(1.42, 24), vortexMat);
  innerVortex.position.y = 2.3;
  root.add(innerVortex);

  const beaconLight = new THREE.PointLight(accentHex, 2.4, 14, 1.6);
  beaconLight.position.set(0, 2.6, 0);
  root.add(beaconLight);

  return { root, innerVortex, runeRing, beaconLight };
}

/**
 * Stylized multi-part Tree for island scenery (bottom-center pivot y=0)
 */
export function createDecorTree(foliageColor: number): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.88,
    metalness: 0.04,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.68,
    metalness: 0.05,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.9, 8), trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  tree.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.55, 8), leafMat);
  tier1.position.y = 2.15;
  tier1.castShadow = true;
  tree.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 8), leafMat);
  tier2.position.y = 3.05;
  tier2.castShadow = true;
  tree.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.0, 8), leafMat);
  tier3.position.y = 3.85;
  tree.add(tier3);

  return tree;
}

/**
 * Ancient Ruin Pillar decoration (bottom-center pivot y=0)
 */
export function createRuinPillar(stoneColor: number, height = 3.2): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: stoneColor,
    roughness: 0.72,
    metalness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.35,
    metalness: 0.75,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 1.05), mat);
  plinth.position.y = 0.175;
  g.add(plinth);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, height, 10), mat);
  shaft.position.y = 0.35 + height / 2;
  shaft.castShadow = true;
  g.add(shaft);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.96), trimMat);
  cap.position.y = 0.35 + height + 0.13;
  g.add(cap);

  return g;
}
