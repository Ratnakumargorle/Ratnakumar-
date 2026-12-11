import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassTop: THREE.CanvasTexture;
  stoneBlock: THREE.CanvasTexture;
  sandTile: THREE.CanvasTexture;
  marbleTile: THREE.CanvasTexture;
  obsidianRock: THREE.CanvasTexture;
  bridgePlank: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Sunlit Emerald Grass Turf
  const [gCanvas, gCtx] = makeCanvas(256);
  const gGrad = gCtx.createLinearGradient(0, 0, 256, 256);
  gGrad.addColorStop(0, '#46a357');
  gGrad.addColorStop(0.5, '#3b924d');
  gGrad.addColorStop(1, '#317f42');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 256);
  const rGrass = seededRand(101);
  for (let i = 0; i < 650; i++) {
    const x = rGrass() * 256;
    const y = rGrass() * 256;
    const shade = rGrass() > 0.5 ? 'rgba(130, 219, 118, 0.28)' : 'rgba(28, 92, 46, 0.25)';
    gCtx.fillStyle = shade;
    gCtx.fillRect(x, y, 2 + rGrass() * 4, 2 + rGrass() * 8);
  }
  // Subtle wildflower specks
  for (let i = 0; i < 18; i++) {
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 236, 150, 0.7)' : 'rgba(255, 255, 255, 0.6)';
    gCtx.beginPath();
    gCtx.arc(rGrass() * 256, rGrass() * 256, 1.8, 0, Math.PI * 2);
    gCtx.fill();
  }
  const grassTop = finalizeColorTexture(gCanvas, maxAnisotropy, 2, 2);

  // 2. Ancient Carved Travertine / Stone Masonry
  const [sCanvas, sCtx] = makeCanvas(256);
  sCtx.fillStyle = '#a89f91';
  sCtx.fillRect(0, 0, 256, 256);
  const rStone = seededRand(202);
  const rows = 4;
  const cols = 4;
  const cellW = 256 / cols;
  const cellH = 256 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = (row % 2) * (cellW / 2);
    for (let col = -1; col <= cols; col++) {
      const bx = col * cellW + offset;
      const by = row * cellH;
      const tone = Math.floor(156 + rStone() * 26);
      sCtx.fillStyle = `rgb(${tone + 10}, ${tone + 4}, ${tone - 8})`;
      sCtx.fillRect(bx + 2, by + 2, cellW - 4, cellH - 4);
      // Highlight bevel top
      sCtx.fillStyle = 'rgba(255,250,240,0.16)';
      sCtx.fillRect(bx + 2, by + 2, cellW - 4, 3);
      // Shadow mortar bottom
      sCtx.fillStyle = 'rgba(42,36,30,0.28)';
      sCtx.fillRect(bx + 2, by + cellH - 4, cellW - 4, 2);
    }
  }
  for (let i = 0; i < 400; i++) {
    sCtx.fillStyle = rStone() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(30,25,20,0.1)';
    sCtx.fillRect(rStone() * 256, rStone() * 256, 3, 3);
  }
  const stoneBlock = finalizeColorTexture(sCanvas, maxAnisotropy, 2, 2);

  // 3. Warm Canyon Sandstone Tile
  const [saCanvas, saCtx] = makeCanvas(256);
  const saGrad = saCtx.createLinearGradient(0, 0, 0, 256);
  saGrad.addColorStop(0, '#d9995a');
  saGrad.addColorStop(0.5, '#cc8448');
  saGrad.addColorStop(1, '#ba733b');
  saCtx.fillStyle = saGrad;
  saCtx.fillRect(0, 0, 256, 256);
  const rSand = seededRand(303);
  for (let y = 0; y < 256; y += 16) {
    saCtx.fillStyle = 'rgba(120, 56, 24, 0.14)';
    saCtx.fillRect(0, y, 256, 2);
    saCtx.fillStyle = 'rgba(255, 228, 180, 0.12)';
    saCtx.fillRect(0, y + 2, 256, 2);
  }
  for (let i = 0; i < 500; i++) {
    saCtx.fillStyle = rSand() > 0.5 ? 'rgba(255, 232, 196, 0.15)' : 'rgba(95, 45, 18, 0.14)';
    saCtx.fillRect(rSand() * 256, rSand() * 256, 4, 2);
  }
  const sandTile = finalizeColorTexture(saCanvas, maxAnisotropy, 2, 2);

  // 4. Azure Citadel Marble & Gold Inlay
  const [mCanvas, mCtx] = makeCanvas(256);
  mCtx.fillStyle = '#cfd8e6';
  mCtx.fillRect(0, 0, 256, 256);
  const rMarb = seededRand(404);
  for (let i = 0; i < 24; i++) {
    mCtx.strokeStyle = 'rgba(96, 118, 152, 0.16)';
    mCtx.lineWidth = 1.5;
    mCtx.beginPath();
    const sy = rMarb() * 256;
    mCtx.moveTo(0, sy);
    mCtx.bezierCurveTo(85, sy + (rMarb() - 0.5) * 40, 170, sy + (rMarb() - 0.5) * 40, 256, sy + (rMarb() - 0.5) * 20);
    mCtx.stroke();
  }
  mCtx.strokeStyle = 'rgba(202, 162, 74, 0.55)';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(8, 8, 240, 240);
  mCtx.strokeStyle = 'rgba(72, 94, 130, 0.3)';
  mCtx.lineWidth = 2;
  mCtx.beginPath();
  mCtx.moveTo(128, 0);
  mCtx.lineTo(128, 256);
  mCtx.moveTo(0, 128);
  mCtx.lineTo(256, 128);
  mCtx.stroke();
  const marbleTile = finalizeColorTexture(mCanvas, maxAnisotropy, 2, 2);

  // 5. Volcanic Summit Basalt & Ember Veins
  const [oCanvas, oCtx] = makeCanvas(256);
  oCtx.fillStyle = '#2d2934';
  oCtx.fillRect(0, 0, 256, 256);
  const rObs = seededRand(505);
  for (let i = 0; i < 65; i++) {
    const x = rObs() * 256;
    const y = rObs() * 256;
    const sz = 16 + rObs() * 28;
    const shade = Math.floor(38 + rObs() * 24);
    oCtx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade + 10})`;
    oCtx.fillRect(x, y, sz, sz * 0.7);
  }
  // Subtle molten gold/amber cracks
  oCtx.strokeStyle = 'rgba(245, 132, 38, 0.45)';
  oCtx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    oCtx.beginPath();
    let cx = rObs() * 256;
    let cy = rObs() * 256;
    oCtx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rObs() - 0.5) * 70;
      cy += (rObs() - 0.5) * 70;
      oCtx.lineTo(cx, cy);
    }
    oCtx.stroke();
  }
  const obsidianRock = finalizeColorTexture(oCanvas, maxAnisotropy, 2, 2);

  // 6. Sunlit Timber Bridge Planks
  const [bCanvas, bCtx] = makeCanvas(256);
  bCtx.fillStyle = '#8b5c34';
  bCtx.fillRect(0, 0, 256, 256);
  const rBridge = seededRand(606);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const shade = Math.floor(126 + rBridge() * 26);
    bCtx.fillStyle = `rgb(${shade + 18}, ${Math.floor(shade * 0.68)}, ${Math.floor(shade * 0.4)})`;
    bCtx.fillRect(0, y + 2, 256, 28);
    bCtx.fillStyle = 'rgba(42, 22, 10, 0.55)';
    bCtx.fillRect(0, y, 256, 2);
    // Brass bolts
    bCtx.fillStyle = '#d4a64a';
    bCtx.beginPath();
    bCtx.arc(16, y + 16, 3, 0, Math.PI * 2);
    bCtx.arc(240, y + 16, 3, 0, Math.PI * 2);
    bCtx.fill();
  }
  const bridgePlank = finalizeColorTexture(bCanvas, maxAnisotropy, 1, 2);

  // 7. Radial Soft Contact Shadow Texture
  const [shCanvas, shCtx] = makeCanvas(128);
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(6, 10, 20, 0.62)');
  shGrad.addColorStop(0.55, 'rgba(6, 10, 20, 0.28)');
  shGrad.addColorStop(1, 'rgba(6, 10, 20, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    grassTop,
    stoneBlock,
    sandTile,
    marbleTile,
    obsidianRock,
    bridgePlank,
    contactShadow,
    dispose() {
      grassTop.dispose();
      stoneBlock.dispose();
      sandTile.dispose();
      marbleTile.dispose();
      obsidianRock.dispose();
      bridgePlank.dispose();
      contactShadow.dispose();
    },
  };
}
