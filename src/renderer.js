import { RED_MOON_INTERVAL, TILE_WIDTH, TILE_HEIGHT, TILE_TYPES } from './config.js';
import { gridToWorld } from './iso.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function adjustRgb(r, g, b, delta) {
  return `rgb(${clamp(Math.round(r + delta), 0, 255)}, ${clamp(Math.round(g + delta), 0, 255)}, ${clamp(Math.round(b + delta), 0, 255)})`;
}

function createVisualRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class IsoRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');

    this.terrainCache = null;
    this.fogCache = null;
    this.aoSprite = this._createAoSprite();
    this.vignetteCanvas = null;
    this.mistWisps = [];
    this.innerMistWisps = [];

    this.particles = [];
    this._initParticles();

    this.resize();
  }

  _initParticles() {
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        kind: 'smoke',
        x: 0,
        y: 0,
        vx: 4 + Math.random() * 5,
        vy: -(12 + Math.random() * 12),
        life: Math.random(),
        size: 3.5 + Math.random() * 5.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        kind: 'spark',
        x: 0,
        y: 0,
        vx: (Math.random() - 0.5) * 14,
        vy: -(22 + Math.random() * 24),
        life: Math.random(),
        size: 1.0 + Math.random() * 1.4,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        kind: 'chimney',
        x: 0,
        y: 0,
        vx: 5 + Math.random() * 4,
        vy: -(8 + Math.random() * 7),
        life: Math.random(),
        size: 2.5 + Math.random() * 3.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
    for (let i = 0; i < 26; i++) {
      this.particles.push({
        kind: 'ambient',
        x: (Math.random() - 0.5) * 540,
        y: (Math.random() - 0.5) * 300,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 3.5,
        life: Math.random(),
        size: 1.1 + Math.random() * 1.5,
        seed: Math.random() * Math.PI * 2,
      });
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.lightCanvas.width = Math.max(1, Math.round(this.width * 0.5));
    this.lightCanvas.height = Math.max(1, Math.round(this.height * 0.5));

    // Cacheia a vinheta na resolução atual (evita createRadialGradient tela cheia todo frame)
    this.vignetteCanvas = document.createElement('canvas');
    this.vignetteCanvas.width = Math.max(1, Math.round(this.width * 0.5));
    this.vignetteCanvas.height = Math.max(1, Math.round(this.height * 0.5));
    const vctx = this.vignetteCanvas.getContext('2d');
    const vw = this.vignetteCanvas.width;
    const vh = this.vignetteCanvas.height;
    const outerR = Math.hypot(vw * 0.5, vh * 0.5);
    const grad = vctx.createRadialGradient(vw * 0.5, vh * 0.5, outerR * 0.48, vw * 0.5, vh * 0.5, outerR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(5, 8, 10, 1)');
    vctx.fillStyle = grad;
    vctx.fillRect(0, 0, vw, vh);
  }

  _createAoSprite() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 32;
    const g = c.getContext('2d');
    g.save();
    g.translate(32, 16);
    g.scale(1, 0.5);
    const grad = g.createRadialGradient(0, 0, 4, 0, 0, 30);
    grad.addColorStop(0, 'rgba(4, 7, 5, 1)');
    grad.addColorStop(0.65, 'rgba(4, 7, 5, 0.45)');
    grad.addColorStop(1, 'rgba(4, 7, 5, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 30, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return c;
  }

  /**
   * Cria padrão procedural de micro-textura de solo úmido (granulação + fibras)
   */
  _createSoilNoisePattern(targetCtx) {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 128;
    pCanvas.height = 128;
    const pctx = pCanvas.getContext('2d');
    const rng = createVisualRng(4411);

    for (let i = 0; i < 950; i++) {
      const x = rng() * 128;
      const y = rng() * 128;
      const dark = rng() < 0.58;
      pctx.fillStyle = dark
        ? `rgba(12, 16, 11, ${(0.04 + rng() * 0.09).toFixed(3)})`
        : `rgba(170, 162, 130, ${(0.03 + rng() * 0.06).toFixed(3)})`;
      pctx.fillRect(x, y, 1 + rng() * 2.2, 1 + rng() * 1.4);
    }
    return targetCtx.createPattern(pCanvas, 'repeat');
  }

  /**
   * Pré-renderiza o terreno procedural rico (solo úmido, trilhas desgastadas,
   * raízes expostas, folhas secas, pedras com relevo e neblina de guerra suave).
   */
  _ensureWorldCaches(world) {
    if (this.terrainCache && this.fogCache) return;

    const padX = 120;
    const padY = 120;
    const minX = -world.size * TILE_WIDTH * 0.5 - padX;
    const maxX = world.size * TILE_WIDTH * 0.5 + padX;
    const minY = -padY;
    const maxY = world.size * TILE_HEIGHT + padY;
    const w = Math.ceil(maxX - minX);
    const h = Math.ceil(maxY - minY);

    const terrainCanvas = document.createElement('canvas');
    terrainCanvas.width = w;
    terrainCanvas.height = h;
    const tctx = terrainCanvas.getContext('2d');

    tctx.save();
    tctx.translate(-minX, -minY);

    const top = gridToWorld(0, 0);
    const right = gridToWorld(world.size - 1, 0);
    const bottom = gridToWorld(world.size - 1, world.size - 1);
    const left = gridToWorld(0, world.size - 1);
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;

    tctx.beginPath();
    tctx.moveTo(top.x, top.y - hh);
    tctx.lineTo(right.x + hw, right.y);
    tctx.lineTo(bottom.x, bottom.y + hh);
    tctx.lineTo(left.x - hw, left.y);
    tctx.closePath();
    tctx.clip();

    // 1. Base de solo úmido de mata fechada
    tctx.fillStyle = '#1b241b';
    tctx.fillRect(minX, minY, w, h);

    const centerPos = gridToWorld(world.center, world.center);
    const hq = world.structures.find((s) => s.kind === 'treehouse');
    const hqPos = hq
      ? gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5)
      : centerPos;
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : centerPos;
    const depot = world.structures.find((s) => s.kind === 'depot');
    const depotPos = depot ? gridToWorld(depot.col, depot.row) : null;
    const watchpost = world.structures.find((s) => s.kind === 'watchpost');
    const watchPos = watchpost ? gridToWorld(watchpost.col, watchpost.row) : null;

    const paintIsoBlob = (cx, cy, rx, innerColor, midColor, outerColor) => {
      tctx.save();
      tctx.translate(cx, cy);
      tctx.scale(1, 0.5);
      const grad = tctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0, innerColor);
      if (midColor) grad.addColorStop(0.55, midColor);
      grad.addColorStop(1, outerColor);
      tctx.fillStyle = grad;
      tctx.beginPath();
      tctx.arc(0, 0, rx, 0, Math.PI * 2);
      tctx.fill();
      tctx.restore();
    };

    // 2. Clareira de grama orgânica com transição gradual para solo de floresta
    paintIsoBlob(
      centerPos.x,
      centerPos.y,
      380,
      'rgba(62, 76, 49, 0.96)',
      'rgba(45, 58, 39, 0.86)',
      'rgba(27, 36, 27, 0)'
    );

    const rng = createVisualRng(90210);

    // 3. Micro-variações amplas de solo úmido, musgo, barro e relva seca
    for (let i = 0; i < 85; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = 30 + rng() * 330;
      const px = centerPos.x + Math.cos(ang) * dist;
      const py = centerPos.y + Math.sin(ang) * dist * 0.5;
      const r = 24 + rng() * 72;
      const roll = rng();
      if (roll < 0.34) {
        paintIsoBlob(px, py, r, 'rgba(75, 88, 54, 0.35)', 'rgba(62, 74, 47, 0.14)', 'rgba(62, 74, 47, 0)');
      } else if (roll < 0.68) {
        paintIsoBlob(px, py, r, 'rgba(32, 43, 30, 0.42)', 'rgba(28, 38, 27, 0.16)', 'rgba(28, 38, 27, 0)');
      } else if (roll < 0.86) {
        paintIsoBlob(px, py, r, 'rgba(88, 79, 51, 0.30)', 'rgba(74, 66, 44, 0.12)', 'rgba(74, 66, 44, 0)');
      } else {
        // Solo úmido / barro escuro
        paintIsoBlob(px, py, r * 0.8, 'rgba(46, 39, 31, 0.38)', 'rgba(42, 36, 29, 0.14)', 'rgba(42, 36, 29, 0)');
      }
    }

    // 4. Terra batida desgastada ao redor da Casa na Árvore, Fogueira e construções
    paintIsoBlob(hqPos.x, hqPos.y + 4, 175, 'rgba(84, 69, 50, 0.92)', 'rgba(72, 60, 44, 0.6)', 'rgba(58, 52, 39, 0)');
    paintIsoBlob(firePos.x, firePos.y, 102, 'rgba(92, 75, 53, 0.9)', 'rgba(76, 62, 45, 0.48)', 'rgba(66, 56, 41, 0)');
    if (depotPos) paintIsoBlob(depotPos.x, depotPos.y, 76, 'rgba(80, 67, 49, 0.78)', 'rgba(68, 58, 43, 0.32)', 'rgba(68, 58, 43, 0)');
    if (watchPos) paintIsoBlob(watchPos.x, watchPos.y, 72, 'rgba(76, 64, 48, 0.7)', 'rgba(62, 54, 40, 0.28)', 'rgba(62, 54, 40, 0)');

    // 5. Trilhas de terra batida desgastadas com núcleo claro e borda de barro úmido
    const paintWornTrail = (p1, p2, width) => {
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wobX = Math.sin(t * Math.PI * 2.2) * 8;
        const wobY = Math.cos(t * Math.PI * 2.2) * 4;
        const x = lerp(p1.x, p2.x, t) + wobX;
        const y = lerp(p1.y, p2.y, t) + wobY;
        // Borda úmida mais escura
        paintIsoBlob(x, y, width * 1.15, 'rgba(56, 46, 34, 0.36)', 'rgba(48, 40, 30, 0.14)', 'rgba(48, 40, 30, 0)');
        // Centro pisoteado mais seco
        paintIsoBlob(x, y, width * 0.72, 'rgba(96, 80, 58, 0.44)', 'rgba(84, 70, 51, 0.18)', 'rgba(84, 70, 51, 0)');
      }
    };
    paintWornTrail(hqPos, firePos, 36);
    if (depotPos) paintWornTrail(hqPos, depotPos, 30);
    if (watchPos) paintWornTrail(hqPos, watchPos, 28);
    if (depotPos) paintWornTrail(firePos, depotPos, 24);

    // 6. Aplica padrão de granulação procedural de solo úmido sobre toda a área
    const soilPattern = this._createSoilNoisePattern(tctx);
    if (soilPattern) {
      tctx.fillStyle = soilPattern;
      tctx.fillRect(minX, minY, w, h);
    }

    // 7. Raízes expostas serpenteando pelo solo a partir do carvalho central
    const drawExposedRoot = (sx, sy, angle, len, thick) => {
      const ex = sx + Math.cos(angle) * len;
      const ey = sy + Math.sin(angle) * len * 0.52;
      const mx = (sx + ex) * 0.5 + Math.cos(angle + 1.2) * (len * 0.14);
      const my = (sy + ey) * 0.5 + Math.sin(angle + 1.2) * (len * 0.08);

      // Oclusão escura sob a raiz
      tctx.strokeStyle = 'rgba(12, 10, 8, 0.55)';
      tctx.lineWidth = thick + 2.2;
      tctx.lineCap = 'round';
      tctx.beginPath();
      tctx.moveTo(sx, sy + 1.8);
      tctx.quadraticCurveTo(mx, my + 2, ex, ey + 1.4);
      tctx.stroke();

      // Corpo da raiz
      tctx.strokeStyle = '#4a3524';
      tctx.lineWidth = thick;
      tctx.beginPath();
      tctx.moveTo(sx, sy);
      tctx.quadraticCurveTo(mx, my, ex, ey);
      tctx.stroke();

      // Realce superior da casca
      tctx.strokeStyle = '#6c5037';
      tctx.lineWidth = Math.max(1, thick * 0.42);
      tctx.beginPath();
      tctx.moveTo(sx, sy - thick * 0.25);
      tctx.quadraticCurveTo(mx, my - thick * 0.25, ex, ey - thick * 0.15);
      tctx.stroke();
    };

    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      drawExposedRoot(hqPos.x + Math.cos(ang) * 18, hqPos.y + Math.sin(ang) * 9, ang, 34 + rng() * 34, 2.6 + rng() * 2.0);
    }

    // Leito de cinzas e terra queimada sob a fogueira
    paintIsoBlob(firePos.x, firePos.y, 28, 'rgba(20, 17, 15, 0.86)', 'rgba(42, 34, 28, 0.48)', 'rgba(42, 34, 28, 0)');

    // 8. Folhas secas, tufos de mato em 2 tons e pedras com relevo sombreado
    for (let i = 0; i < 820; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 380;
      const gx = centerPos.x + Math.cos(ang) * dist;
      const gy = centerPos.y + Math.sin(ang) * dist * 0.5;
      const dHq = Math.hypot(gx - hqPos.x, (gy - hqPos.y) * 2);
      const dFire = Math.hypot(gx - firePos.x, (gy - firePos.y) * 2);

      // Folhas secas caídas (mais concentradas sob o carvalho e na borda da mata)
      if (rng() < 0.46) {
        const leafColors = ['rgba(116, 78, 44, 0.42)', 'rgba(134, 96, 52, 0.36)', 'rgba(92, 68, 40, 0.42)'];
        tctx.fillStyle = leafColors[Math.floor(rng() * leafColors.length)];
        tctx.beginPath();
        tctx.ellipse(gx, gy, 1.8 + rng() * 2.2, 0.9 + rng() * 1.1, rng() * Math.PI, 0, Math.PI * 2);
        tctx.fill();
        continue;
      }

      // Tufos de mato orgânicos
      if (dHq > 86 && dFire > 52 && rng() < 0.72) {
        const blades = 3 + Math.floor(rng() * 3);
        const hBlade = 4.2 + rng() * 6;
        const shade = Math.floor(rng() * 18 - 9);
        tctx.fillStyle = 'rgba(10, 15, 10, 0.28)';
        tctx.beginPath();
        tctx.ellipse(gx, gy + 0.9, 4.4, 1.9, 0, 0, Math.PI * 2);
        tctx.fill();

        tctx.strokeStyle = adjustRgb(56, 75, 44, shade);
        tctx.lineWidth = 1.15;
        tctx.lineCap = 'round';
        for (let b = 0; b < blades; b++) {
          const spread = (b - (blades - 1) * 0.5) * 2.3;
          tctx.beginPath();
          tctx.moveTo(gx + spread * 0.35, gy);
          tctx.quadraticCurveTo(gx + spread * 0.85, gy - hBlade * 0.6, gx + spread * 1.4, gy - hBlade * (0.75 + rng() * 0.35));
          tctx.stroke();
        }
      } else if (dHq > 54 && dFire > 30) {
        // Pedra com relevo sombreado (sombra + base escura + topo iluminado)
        const rx = 2.0 + rng() * 3.2;
        const ry = rx * (0.5 + rng() * 0.22);
        tctx.fillStyle = 'rgba(8, 10, 8, 0.35)';
        tctx.beginPath();
        tctx.ellipse(gx + 1.2, gy + 1.1, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
        tctx.fill();

        const stoneBase = 68 + Math.floor(rng() * 24);
        tctx.fillStyle = `rgb(${stoneBase}, ${stoneBase + 2}, ${stoneBase - 2})`;
        tctx.beginPath();
        tctx.ellipse(gx, gy, rx, ry, rng() * 0.5, 0, Math.PI * 2);
        tctx.fill();

        tctx.fillStyle = `rgb(${stoneBase + 26}, ${stoneBase + 28}, ${stoneBase + 22})`;
        tctx.beginPath();
        tctx.ellipse(gx - rx * 0.24, gy - ry * 0.25, rx * 0.52, ry * 0.45, 0, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    tctx.restore();
    this.terrainCache = { canvas: terrainCanvas, minX, minY, w, h };

    // =========================================================
    // Cache suave de Neblina de Guerra (Fog of War)
    // =========================================================
    const fogCanvas = document.createElement('canvas');
    fogCanvas.width = Math.ceil(w * 0.5);
    fogCanvas.height = Math.ceil(h * 0.5);
    const fctx = fogCanvas.getContext('2d');

    fctx.save();
    fctx.scale(0.5, 0.5);
    fctx.translate(-minX, -minY);

    fctx.fillStyle = 'rgba(8, 12, 14, 0.96)';
    fctx.fillRect(minX, minY, w, h);

    fctx.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        const visibility = 1 - tile.fog;
        if (visibility <= 0.02) continue;

        const pos = gridToWorld(c, r);
        fctx.save();
        fctx.translate(pos.x, pos.y);
        fctx.scale(1, 0.56);
        const rad = 68 + visibility * 24;
        const grad = fctx.createRadialGradient(0, 0, rad * 0.18, 0, 0, rad);
        grad.addColorStop(0, `rgba(0, 0, 0, ${clamp(visibility * 1.15, 0, 1).toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(0, 0, 0, ${(visibility * 0.52).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        fctx.fillStyle = grad;
        fctx.beginPath();
        fctx.arc(0, 0, rad, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }
    }
    fctx.restore();

    this.fogCache = { canvas: fogCanvas, minX, minY, w, h };

    // Névoa volumétrica externa e interna serpenteando entre as árvores
    this.mistWisps = [];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + rng() * 0.25;
      const dist = 235 + rng() * 155;
      this.mistWisps.push({
        baseX: centerPos.x + Math.cos(ang) * dist,
        baseY: centerPos.y + Math.sin(ang) * dist * 0.52,
        rx: 80 + rng() * 75,
        ry: 34 + rng() * 32,
        speed: 0.14 + rng() * 0.2,
        phase: rng() * Math.PI * 2,
        alpha: 0.13 + rng() * 0.14,
      });
    }
  }

  /**
   * Iluminação direcional realista: vetor solar muda ângulo e comprimento das sombras
   * (longas ao amanhecer/entardecer, curtas ao meio-dia) + intensidade de god rays.
   */
  getLightingState(dayFraction, isRedMoon = false) {
    let darkness = 0;
    let tint = { r: 14, g: 24, b: 42 };
    let warmGlow = 0;
    let shadowDx = 12;
    let shadowDy = 4;
    let shadowLen = 1.0;
    let shadowAlpha = 0.38;
    let sunIntensity = 0;
    let sunDirX = -1; // -1 = luz vem da esquerda, +1 = luz vem da direita

    const nightTint = isRedMoon ? { r: 68, g: 12, b: 18 } : { r: 9, g: 17, b: 33 };

    if (dayFraction < 0.22) {
      darkness = isRedMoon ? 0.72 : 0.77;
      tint = nightTint;
      warmGlow = 1;
      shadowDx = -8;
      shadowDy = 4;
      shadowLen = 0.85;
      shadowAlpha = 0.26;
      sunIntensity = 0;
    } else if (dayFraction < 0.32) {
      // Amanhecer: sombras muito longas para a esquerda, luz quente rasante
      const t = (dayFraction - 0.22) / 0.1;
      darkness = lerp(0.76, 0.05, t);
      tint = {
        r: Math.round(lerp(nightTint.r, 78, Math.sin(t * Math.PI))),
        g: Math.round(lerp(nightTint.g, 46, Math.sin(t * Math.PI))),
        b: Math.round(lerp(nightTint.b, 28, t)),
      };
      warmGlow = lerp(1, 0.14, t);
      shadowDx = lerp(-24, -15, t);
      shadowDy = lerp(7, 4, t);
      shadowLen = lerp(1.9, 1.35, t);
      shadowAlpha = lerp(0.28, 0.44, t);
      sunIntensity = t * 0.85;
      sunDirX = 1;
    } else if (dayFraction < 0.73) {
      // Dia: sol cruza o céu (sombras longas -> curtas ao meio-dia -> longas à tarde)
      const t = (dayFraction - 0.32) / 0.41; // 0 = manhã, 0.5 = meio-dia, 1 = fim da tarde
      const noonProx = 1 - Math.abs(t - 0.5) * 2; // 1 ao meio-dia, 0 nas pontas
      darkness = 0.03;
      tint = { r: 20, g: 26, b: 22 };
      warmGlow = 0.1;
      shadowDx = lerp(-16, 17, t);
      shadowDy = lerp(5, 2.2, noonProx);
      shadowLen = lerp(1.45, 0.65, noonProx);
      shadowAlpha = lerp(0.42, 0.48, noonProx);
      sunIntensity = 0.55 + noonProx * 0.35;
      sunDirX = t < 0.5 ? 1 : -1;
    } else if (dayFraction < 0.83) {
      // Crepúsculo: sombras muito longas para a direita, tons âmbar/ferrugem
      const t = (dayFraction - 0.73) / 0.1;
      darkness = lerp(0.04, isRedMoon ? 0.72 : 0.77, t);
      const duskPeak = Math.sin(t * Math.PI);
      tint = {
        r: Math.round(lerp(nightTint.r, 118, duskPeak * 0.68)),
        g: Math.round(lerp(nightTint.g, 42, duskPeak * 0.46)),
        b: Math.round(lerp(nightTint.b, 24, duskPeak * 0.38)),
      };
      warmGlow = lerp(0.14, 1, t);
      shadowDx = lerp(18, 25, t);
      shadowDy = lerp(4, 8, t);
      shadowLen = lerp(1.5, 2.0, t);
      shadowAlpha = lerp(0.44, 0.25, t);
      sunIntensity = (1 - t) * 0.75;
      sunDirX = -1;
    } else {
      darkness = isRedMoon ? 0.72 : 0.77;
      tint = nightTint;
      warmGlow = 1;
      shadowDx = 8;
      shadowDy = 4;
      shadowLen = 0.85;
      shadowAlpha = 0.26;
      sunIntensity = 0;
    }

    return { darkness, tint, warmGlow, shadowDx, shadowDy, shadowLen, shadowAlpha, sunIntensity, sunDirX };
  }

  /**
   * Calcula vetor de sombra local: durante o dia usa o sol; à noite reage à fogueira!
   */
  _getLocalShadowVec(x, y, firePos, lighting, elapsed) {
    if (lighting.warmGlow > 0.55 && firePos) {
      const dx = x - firePos.x;
      const dy = y - firePos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14 && dist < 210) {
        const flicker = 1 + Math.sin(elapsed * 12 + x * 0.05) * 0.1;
        const influence = (1 - dist / 210) * lighting.warmGlow;
        const awayX = (dx / dist) * 20 * flicker;
        const awayY = (dy / dist) * 10 * flicker;
        return {
          dx: lerp(lighting.shadowDx, awayX, influence),
          dy: lerp(lighting.shadowDy, awayY, influence),
          alpha: clamp(lighting.shadowAlpha + influence * 0.22, 0.2, 0.55),
        };
      }
    }
    return { dx: lighting.shadowDx, dy: lighting.shadowDy, alpha: lighting.shadowAlpha };
  }

  render(world, camera, state, elapsed, dt) {
    const cw = Math.round(this.canvas.clientWidth || window.innerWidth);
    const ch = Math.round(this.canvas.clientHeight || window.innerHeight);
    if (cw > 0 && ch > 0 && (Math.abs(cw - this.width) > 1 || Math.abs(ch - this.height) > 1)) {
      this.resize();
    }

    this._ensureWorldCaches(world);

    const ctx = this.ctx;
    const isRedMoon = state.day > 0 && state.day % RED_MOON_INTERVAL === 0;
    const lighting = this.getLightingState(state.dayFraction, isRedMoon);
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : null;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = '#090d0f';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 1. Terreno procedural em cache
    ctx.drawImage(
      this.terrainCache.canvas,
      this.terrainCache.minX,
      this.terrainCache.minY,
      this.terrainCache.w,
      this.terrainCache.h
    );

    if (state.showGrid) {
      this._drawBuildGrid(ctx, world);
    }

    if (state.selected && state.selected.type === 'structure' && state.selected.entity.rangeTiles) {
      const s = state.selected.entity;
      const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
      this._drawRangeCircle(ctx, pos.x, pos.y, s.rangeTiles, 'rgba(216, 170, 88, 0.78)');
    }
    if (
      state.placement &&
      state.placement.blueprint &&
      state.placement.blueprint.rangeTiles &&
      state.placement.cells &&
      state.placement.cells.length > 0
    ) {
      const lastCell = state.placement.cells[state.placement.cells.length - 1];
      const pos = gridToWorld(lastCell.col, lastCell.row);
      this._drawRangeCircle(
        ctx,
        pos.x,
        pos.y,
        state.placement.blueprint.rangeTiles,
        lastCell.valid ? 'rgba(116, 206, 130, 0.78)' : 'rgba(220, 88, 88, 0.72)'
      );
    }

    // 2. Painter's Algorithm com Frustum Culling (pula tiles/árvores fora da tela)
    const halfViewW = (this.width * 0.5) / camera.zoom + 110;
    const halfViewH = (this.height * 0.5) / camera.zoom + 120;
    const viewMinX = camera.x - halfViewW;
    const viewMaxX = camera.x + halfViewW;
    const viewMinY = camera.y - halfViewH;
    const viewMaxY = camera.y + halfViewH;

    const drawList = [];

    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        if (tile.fog >= 0.97) continue;
        if (tile.props.length === 0 && tile.trees.length === 0) continue;

        const pos = gridToWorld(c, r);
        if (pos.x < viewMinX || pos.x > viewMaxX || pos.y < viewMinY || pos.y > viewMaxY) {
          continue;
        }

        for (const p of tile.props) {
          drawList.push({
            depth: c + r + p.oy * 0.02,
            draw: () => this._drawProp(ctx, pos.x + p.ox, pos.y + p.oy, p, lighting),
          });
        }
        for (const t of tile.trees) {
          drawList.push({
            depth: c + r + 0.15 + t.oy * 0.02,
            draw: () => this._drawTree(ctx, pos.x + t.ox, pos.y + t.oy, t, lighting, firePos, elapsed),
          });
        }
      }
    }

    // Índice rápido de células conectáveis (muralhas e portões construídos + prévia atual)
    const wallLookup = this._buildWallLookup(world, state.placement);

    for (const s of world.structures) {
      const centerCol = s.col + (s.width - 1) * 0.5;
      const centerRow = s.row + (s.height - 1) * 0.5;
      const isSelected = state.selected && state.selected.type === 'structure' && state.selected.entity.id === s.id;
      const depth = s.col + s.width - 1 + (s.row + s.height - 1) + 0.25;
      const conns =
        s.kind === 'wall' || s.kind === 'gate'
          ? this._getWallConnections(wallLookup, s.col, s.row)
          : null;

      drawList.push({
        depth,
        draw: () => {
          const pos = gridToWorld(centerCol, centerRow);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawStructureByKind(ctx, s.kind, pos.x, pos.y, lighting, sv, elapsed, isSelected, s.integrity, conns);
          if (s.repairable && s.integrity < s.maxIntegrity - 0.5) {
            this._drawIntegrityBar(ctx, pos.x, pos.y + 13, s.integrity / s.maxIntegrity);
          }
        },
      });
    }

    if (world.dog && !world.dog.onExpedition) {
      const dog = world.dog;
      const isDogSelected = state.selected && state.selected.type === 'dog';
      drawList.push({
        depth: dog.col + dog.row + 0.34,
        draw: () => {
          const pos = gridToWorld(dog.col, dog.row);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawGuardDog(ctx, pos.x, pos.y, dog, sv, elapsed, isDogSelected);
        },
      });
    }

    if (world.enemies) {
      for (const enemy of world.enemies) {
        drawList.push({
          depth: enemy.col + enemy.row + 0.36,
          draw: () => {
            const pos = gridToWorld(enemy.col, enemy.row);
            const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
            this._drawEnemy(ctx, pos.x, pos.y, enemy, sv, elapsed);
          },
        });
      }
    }

    if (state.placement && state.placement.blueprint && state.placement.cells) {
      const bp = state.placement.blueprint;
      for (const cell of state.placement.cells) {
        const pos = gridToWorld(cell.col, cell.row);
        const conns =
          bp.kind === 'wall' || bp.kind === 'gate'
            ? this._getWallConnections(wallLookup, cell.col, cell.row)
            : null;
        drawList.push({
          depth: cell.col + cell.row + 0.45,
          draw: () => this._drawPlacementPreview(ctx, pos.x, pos.y, bp, cell.valid, lighting, elapsed, conns),
        });
      }
    }

    for (let i = 0; i < world.survivors.length; i++) {
      const surv = world.survivors[i];
      if (surv.onExpedition) continue;
      const isSelected = state.selected && state.selected.type === 'survivor' && state.selected.entity.id === surv.id;
      const distFire = campfire ? Math.hypot(surv.col - campfire.col, surv.row - campfire.row) : 99;
      drawList.push({
        depth: surv.col + surv.row + 0.35,
        draw: () => {
          const pos = gridToWorld(surv.col, surv.row);
          const sv = this._getLocalShadowVec(pos.x, pos.y, firePos, lighting, elapsed);
          this._drawSurvivor(ctx, pos.x, pos.y, surv, lighting, sv, elapsed, i, distFire < 2.3, isSelected);
        },
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);
    for (const item of drawList) {
      item.draw();
    }

    // 3. Partículas, projéteis, explosões e alertas do Cão
    this._updateAndDrawParticles(ctx, world, dt, state.speed, lighting, elapsed);
    this._drawProjectilesAndExplosions(ctx, world);
    if (world.dog && world.dog.alertActive && !world.dog.onExpedition && state.nextWaveDirs) {
      this._drawWaveAlertBeacons(ctx, world, state.nextWaveDirs, elapsed, isRedMoon);
    }

    // 4. Neblina de Guerra + neblina volumétrica serpenteando nas bordas (com culling)
    this._drawFogOfWar(ctx, elapsed, lighting.darkness, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 4.5 Poeira de construção, alertas sobre estruturas paradas e textos flutuantes
    this._drawDustBursts(ctx, world.dustBursts);
    this._drawStructureAlerts(ctx, world, state, elapsed);
    this._drawFloatingTexts(ctx, world.floatingTexts);

    ctx.restore(); // fim da câmera

    // 5. God Rays (raios de sol atravessando a copa das árvores durante o dia)
    if (lighting.sunIntensity > 0.15) {
      this._drawGodRays(ctx, lighting, elapsed);
    }

    // 6. Iluminação Dinâmica Dia/Noite + Luzes Quentes
    this._drawLightingOverlay(ctx, world, camera, lighting, elapsed);

    // 7. Vinheta atmosférica
    this._drawVignette(ctx, lighting.darkness);

    ctx.restore();
  }

  _drawGodRays(ctx, lighting, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const intensity = lighting.sunIntensity * 0.085;
    const tilt = lighting.shadowDx * 5.5;

    for (let i = 0; i < 5; i++) {
      const baseX = this.width * (0.12 + i * 0.2) + Math.sin(elapsed * 0.25 + i) * 18;
      const wTop = 44 + (i % 2) * 28;
      const wBot = wTop * 2.2;
      const rayAlpha = intensity * (0.7 + Math.sin(elapsed * 0.6 + i * 1.4) * 0.3);

      const grad = ctx.createLinearGradient(baseX, 0, baseX + tilt, this.height * 0.85);
      grad.addColorStop(0, `rgba(255, 224, 165, ${rayAlpha.toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(240, 205, 145, ${(rayAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(240, 205, 145, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - wTop * 0.5, -10);
      ctx.lineTo(baseX + wTop * 0.5, -10);
      ctx.lineTo(baseX + tilt + wBot * 0.5, this.height * 0.9);
      ctx.lineTo(baseX + tilt - wBot * 0.5, this.height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBuildGrid(ctx, world) {
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;
    ctx.strokeStyle = 'rgba(214, 224, 204, 0.14)';
    ctx.lineWidth = 0.85;

    for (let r = 0; r < world.size; r++) {
      for (let c = 0; c < world.size; c++) {
        const tile = world.tiles[r][c];
        if (tile.fog > 0.5 || tile.type === TILE_TYPES.DENSE_FOREST) continue;
        const { x, y } = gridToWorld(c, r);
        ctx.beginPath();
        ctx.moveTo(x, y - hh);
        ctx.lineTo(x + hw, y);
        ctx.lineTo(x, y + hh);
        ctx.lineTo(x - hw, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  _drawAmbientOcclusion(ctx, rx, ry, alpha = 0.44) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.aoSprite, -rx, 1 - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  _drawProp(ctx, x, y, prop, lighting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(prop.scale, prop.scale);

    // Oclusão + sombra projetada direcional
    this._drawAmbientOcclusion(ctx, 8.5, 4.2, 0.34);
    ctx.fillStyle = `rgba(5, 8, 6, ${(lighting.shadowAlpha * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(lighting.shadowDx * 0.28, lighting.shadowDy * 0.25 + 1.5, 8.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (prop.kind === 'rock') {
      ctx.fillStyle = '#4e5450';
      ctx.beginPath();
      ctx.moveTo(-8, 1);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(8.5, -1);
      ctx.lineTo(5, 3.2);
      ctx.lineTo(-5.5, 3.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#70776f';
      ctx.beginPath();
      ctx.moveTo(-5, -5.5);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(1, -1);
      ctx.lineTo(-5.5, -0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(72, 92, 56, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-2, -4.5, 3.2, 1.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'stump') {
      ctx.fillStyle = '#463222';
      ctx.beginPath();
      ctx.moveTo(-5.5, 2);
      ctx.lineTo(-4.2, -4.8);
      ctx.lineTo(4.2, -4.8);
      ctx.lineTo(5.8, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7c5f42';
      ctx.beginPath();
      ctx.ellipse(0, -4.8, 4.3, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'bush') {
      ctx.fillStyle = '#22311f';
      ctx.beginPath();
      ctx.arc(-5, -0.5, 5.4, 0, Math.PI * 2);
      ctx.arc(4, -1, 5.5, 0, Math.PI * 2);
      ctx.arc(0, -4.4, 5.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3e5536';
      ctx.beginPath();
      ctx.arc(-2.5, -3.8, 3.5, 0, Math.PI * 2);
      ctx.arc(2.5, -3.2, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Pinheiros e árvores de floresta densa com volume, base escura,
   * pontas iluminadas pelo sol, ambient occlusion e sombra direcional projetada.
   */
  _drawTree(ctx, x, y, tree, lighting, firePos, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const s = tree.scale;
    const sway = Math.sin(elapsed * 0.95 + x * 0.04 + y * 0.02) * 1.15 * s;
    const sv = this._getLocalShadowVec(x, y, firePos, lighting, elapsed);

    // 1. Ambient Occlusion colado na base do tronco
    this._drawAmbientOcclusion(ctx, 10 * s, 5 * s, 0.42);

    // 2. Sombra direcional projetada (silhueta cônica alongada conforme ângulo solar)
    ctx.fillStyle = `rgba(4, 8, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-7 * s, 1);
    ctx.lineTo(7 * s, 1);
    ctx.lineTo(sv.dx * 1.35 * s, sv.dy * 1.2 * s + 2);
    ctx.closePath();
    ctx.fill();

    if (tree.variant === 'dead') {
      ctx.strokeStyle = '#342a22';
      ctx.lineWidth = 3.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(-2 * s, -12 * s, sway * 0.4, -31 * s);
      ctx.stroke();

      ctx.strokeStyle = '#4c3e32';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.moveTo(-1 * s, -14 * s);
      ctx.quadraticCurveTo(-8 * s, -18 * s, -12 * s, -24 * s);
      ctx.moveTo(0, -20 * s);
      ctx.quadraticCurveTo(6 * s, -24 * s, 10 * s, -31 * s);
      ctx.stroke();
    } else if (tree.variant === 'birch') {
      ctx.fillStyle = '#473d34';
      ctx.beginPath();
      ctx.moveTo(-3.2 * s, 2);
      ctx.lineTo(-2 * s, -17 * s);
      ctx.lineTo(2 * s, -17 * s);
      ctx.lineTo(3.4 * s, 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = adjustRgb(18, 30, 21, tree.shade * 34);
      ctx.beginPath();
      ctx.arc(-8 * s + sway * 0.5, -21 * s, 10.5 * s, 0, Math.PI * 2);
      ctx.arc(8 * s + sway * 0.5, -20 * s, 10 * s, 0, Math.PI * 2);
      ctx.arc(sway * 0.7, -28 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = adjustRgb(32, 48, 32, tree.shade * 36);
      ctx.beginPath();
      ctx.arc(-5 * s + sway * 0.6, -24 * s, 8.2 * s, 0, Math.PI * 2);
      ctx.arc(5 * s + sway * 0.6, -23 * s, 7.8 * s, 0, Math.PI * 2);
      ctx.arc(sway * 0.8, -31 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.fill();

      // Pontas iluminadas
      ctx.fillStyle = adjustRgb(52, 72, 46, tree.shade * 32);
      ctx.beginPath();
      ctx.arc(lighting.sunDirX * 3 * s + sway * 0.85, -34 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pinheiro denso em 5 camadas com galhos escuros na base e pontas iluminadas
      ctx.fillStyle = '#2e2017';
      ctx.beginPath();
      ctx.moveTo(-3.6 * s, 2);
      ctx.lineTo(-2.2 * s, -15 * s);
      ctx.lineTo(2.2 * s, -15 * s);
      ctx.lineTo(3.6 * s, 2);
      ctx.closePath();
      ctx.fill();

      const tiers = [
        { y: -8, w: 18.5, h: 14, r: 15, g: 27, b: 21 },
        { y: -16, w: 16.0, h: 14.5, r: 19, g: 34, b: 25 },
        { y: -24, w: 13.0, h: 14, r: 24, g: 43, b: 31 },
        { y: -32, w: 9.6, h: 13.5, r: 30, g: 52, b: 37 },
        { y: -39, w: 6.2, h: 11.5, r: 38, g: 64, b: 43 },
      ];

      for (let i = 0; i < tiers.length; i++) {
        const tier = tiers[i];
        const ty = tier.y * s;
        const tw = tier.w * s;
        const th = tier.h * s;
        const tierSway = sway * ((i + 1) / tiers.length);

        // Corpo da camada recortada
        ctx.fillStyle = adjustRgb(tier.r, tier.g, tier.b, tree.shade * 36);
        ctx.beginPath();
        ctx.moveTo(tierSway, ty - th);
        ctx.lineTo(tw * 0.65 + tierSway * 0.4, ty - th * 0.32);
        ctx.lineTo(tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(tw * 0.48, ty + 4.2 * s);
        ctx.lineTo(0, ty + 2.4 * s);
        ctx.lineTo(-tw * 0.48, ty + 4.2 * s);
        ctx.lineTo(-tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(-tw * 0.65 + tierSway * 0.4, ty - th * 0.32);
        ctx.closePath();
        ctx.fill();

        // Lado sombreado oposto ao sol
        const shadeSide = -lighting.sunDirX;
        ctx.fillStyle = 'rgba(6, 12, 9, 0.32)';
        ctx.beginPath();
        ctx.moveTo(tierSway, ty - th);
        ctx.lineTo(shadeSide * tw + tierSway * 0.25, ty + 1.8 * s);
        ctx.lineTo(shadeSide * tw * 0.45, ty + 4.0 * s);
        ctx.lineTo(0, ty + 2.4 * s);
        ctx.closePath();
        ctx.fill();

        // Pontas iluminadas nos galhos superiores
        if (i >= 2 && lighting.sunIntensity > 0.15) {
          ctx.fillStyle = `rgba(98, 134, 86, ${(0.24 * lighting.sunIntensity).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(tierSway, ty - th);
          ctx.lineTo(lighting.sunDirX * tw * 0.72 + tierSway * 0.35, ty - th * 0.2);
          ctx.lineTo(0, ty - th * 0.35);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  /**
   * Casa na Árvore detalhada: AO na base, sombra direcional, veios nas tábuas,
   * sacos de suprimentos na varanda, telhado de zinco enferrujado e copa volumétrica.
   */
  _drawTreehouse(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    // 1. Ambient Occlusion forte na base do carvalho + sombra projetada direcional
    this._drawAmbientOcclusion(ctx, 42, 20, 0.56);
    ctx.fillStyle = `rgba(4, 7, 6, ${(sv.alpha * 1.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 1.15, sv.dy * 0.9 + 7, 58 * (0.85 + lighting.shadowLen * 0.2), 27, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 5, 56, 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Raízes monumentais com sombreamento
    ctx.fillStyle = '#332216';
    ctx.beginPath();
    ctx.moveTo(-33, 12);
    ctx.quadraticCurveTo(-21, -1, -15, -18);
    ctx.lineTo(15, -18);
    ctx.quadraticCurveTo(22, 0, 34, 10);
    ctx.quadraticCurveTo(18, 16, 7, 11);
    ctx.quadraticCurveTo(0, 18, -10, 12);
    ctx.quadraticCurveTo(-22, 17, -33, 12);
    ctx.closePath();
    ctx.fill();

    // Tronco central largo com casca detalhada e lado iluminado/sombreado
    ctx.fillStyle = '#4d3726';
    ctx.fillRect(-14.5, -46, 29, 50);
    ctx.fillStyle = '#312116';
    ctx.fillRect(2, -46, 12.5, 50);

    ctx.strokeStyle = 'rgba(22, 14, 8, 0.58)';
    ctx.lineWidth = 1.2;
    for (const bx of [-11, -6, -1.5, 4.5, 9.5]) {
      ctx.beginPath();
      ctx.moveTo(bx, -43);
      ctx.quadraticCurveTo(bx + (bx < 0 ? -1.6 : 1.6), -18, bx * 1.15, 7);
      ctx.stroke();
    }

    // Cinta de ferro enferrujado com rebites
    ctx.strokeStyle = '#5c4d43';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, -15);
    ctx.quadraticCurveTo(0, -11, 15, -15);
    ctx.stroke();

    // Vigas diagonais (mãos-francesas) chanfradas
    const drawBrace = (x1, y1, x2, y2) => {
      ctx.strokeStyle = '#291c12';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 1.6);
      ctx.lineTo(x2, y2 + 1.6);
      ctx.stroke();
      ctx.strokeStyle = '#6b5037';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    drawBrace(-12, -13, -37, -27);
    drawBrace(12, -13, 37, -27);
    drawBrace(-6, -12, -19, -20);
    drawBrace(6, -12, 19, -20);

    // Escada detalhada com sombra e degraus duplos
    ctx.strokeStyle = 'rgba(12, 9, 6, 0.45)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.lineTo(16, -21);
    ctx.moveTo(17, 13);
    ctx.lineTo(23, -19);
    ctx.stroke();

    ctx.strokeStyle = '#826646';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(14, -22);
    ctx.moveTo(15, 12);
    ctx.lineTo(21, -20);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const lx = lerp(8, 14, t);
      const ly = lerp(8, -20, t);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 7, ly + 2);
      ctx.stroke();
    }

    // Plataforma (deck) com tábuas individuais e variação de cor/veios
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -47);
    ctx.lineTo(45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(-45, -27);
    ctx.closePath();
    ctx.fillStyle = '#6b5037';
    ctx.fill();
    ctx.clip();

    for (let i = -42; i <= 42; i += 6) {
      ctx.fillStyle = i % 12 === 0 ? 'rgba(92, 68, 45, 0.45)' : 'rgba(58, 41, 27, 0.35)';
      ctx.beginPath();
      ctx.moveTo(i - 22, -45);
      ctx.lineTo(i - 17, -45);
      ctx.lineTo(i + 28, -17);
      ctx.lineTo(i + 23, -17);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(28, 18, 11, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(i - 22, -44);
      ctx.lineTo(i + 24, -18);
      ctx.stroke();
    }
    ctx.restore();

    // Espessura frontal das vigas do deck
    ctx.fillStyle = '#493422';
    ctx.beginPath();
    ctx.moveTo(-45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(0, -1);
    ctx.lineTo(-45, -22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#332317';
    ctx.beginPath();
    ctx.moveTo(45, -27);
    ctx.lineTo(0, -6);
    ctx.lineTo(0, -1);
    ctx.lineTo(45, -22);
    ctx.closePath();
    ctx.fill();

    // Sacos de suprimentos e barril empilhados na varanda esquerda
    ctx.fillStyle = '#7e735c';
    ctx.beginPath();
    ctx.ellipse(-28, -24, 6.2, 3.6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c624d';
    ctx.beginPath();
    ctx.ellipse(-24, -27, 5.2, 3.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#486673';
    ctx.fillRect(-35, -31, 5.5, 7);

    // Guarda-corpo com postes verticais e travessa
    ctx.strokeStyle = '#826445';
    ctx.lineWidth = 1.7;
    for (const [px, py] of [[-41, -25], [-22, -16], [0, -6], [22, -16], [41, -25]]) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 9.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-41, -34.5);
    ctx.lineTo(0, -15.5);
    ctx.lineTo(41, -34.5);
    ctx.stroke();

    // Copa traseira densa do carvalho
    ctx.fillStyle = '#18251a';
    ctx.beginPath();
    ctx.arc(-29, -68, 25, 0, Math.PI * 2);
    ctx.arc(27, -69, 24, 0, Math.PI * 2);
    ctx.arc(0, -85, 29, 0, Math.PI * 2);
    ctx.fill();

    // Parede esquerda da cabine (tábuas individuais com veios + chapa de zinco rebitada)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-27, -33);
    ctx.lineTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.lineTo(-27, -68);
    ctx.closePath();
    ctx.fillStyle = '#624b37';
    ctx.fill();
    ctx.clip();

    for (let dy = -66; dy <= -22; dy += 5.2) {
      ctx.strokeStyle = 'rgba(28, 19, 12, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-28, dy);
      ctx.lineTo(2, dy + 12);
      ctx.stroke();
      // Veio sutil na tábua
      ctx.strokeStyle = 'rgba(116, 90, 62, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-25, dy + 2);
      ctx.lineTo(-4, dy + 10);
      ctx.stroke();
    }
    // Chapa de zinco rebitada
    ctx.fillStyle = '#5a6467';
    ctx.beginPath();
    ctx.moveTo(-23, -38);
    ctx.lineTo(-9, -32);
    ctx.lineTo(-9, -46);
    ctx.lineTo(-23, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c533c'; // ponto de ferrugem
    ctx.fillRect(-18, -44, 5, 4);
    ctx.restore();

    // Parede direita da cabine (sombreada + tábuas)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(27, -33);
    ctx.lineTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.lineTo(27, -68);
    ctx.closePath();
    ctx.fillStyle = '#403226';
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = 'rgba(18, 12, 8, 0.52)';
    ctx.lineWidth = 1;
    for (let dy = -66; dy <= -22; dy += 5.2) {
      ctx.beginPath();
      ctx.moveTo(28, dy);
      ctx.lineTo(-2, dy + 12);
      ctx.stroke();
    }
    // Sombra do beiral do telhado sobre a parede
    ctx.fillStyle = 'rgba(8, 10, 10, 0.36)';
    ctx.fillRect(0, -68, 28, 10);
    ctx.restore();

    // Viga central de canto
    ctx.strokeStyle = '#291e16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(0, -56);
    ctx.stroke();

    // Janela detalhada + derrame quente à noite
    const flicker = 0.91 + Math.sin(elapsed * 6.8) * 0.06 + Math.sin(elapsed * 13.4) * 0.03;
    const winAlpha = clamp(0.2 + lighting.warmGlow * 0.8, 0, 1) * flicker;

    if (lighting.warmGlow > 0.25) {
      const spillGrad = ctx.createRadialGradient(13, -43, 2, 18, -33, 38);
      spillGrad.addColorStop(0, `rgba(255, 190, 88, ${(0.45 * lighting.warmGlow * flicker).toFixed(3)})`);
      spillGrad.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = spillGrad;
      ctx.beginPath();
      ctx.arc(18, -33, 38, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#221912';
    ctx.beginPath();
    ctx.moveTo(7, -36);
    ctx.lineTo(19, -41.5);
    ctx.lineTo(19, -52.5);
    ctx.lineTo(7, -47);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(252, 188, 88, ${winAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(8.5, -37.5);
    ctx.lineTo(17.5, -41.6);
    ctx.lineTo(17.5, -50.8);
    ctx.lineTo(8.5, -46.7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2c2017';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(13, -39.5);
    ctx.lineTo(13, -48.8);
    ctx.moveTo(8.5, -42.1);
    ctx.lineTo(17.5, -46.2);
    ctx.stroke();

    // Chaminé metálica
    ctx.fillStyle = '#3d4244';
    ctx.fillRect(-13, -84, 5.5, 16);
    ctx.fillStyle = '#5a6264';
    ctx.fillRect(-14.2, -85.5, 8, 2.5);

    // Telhado de zinco enferrujado e telhas texturizadas
    ctx.fillStyle = '#73513d';
    ctx.beginPath();
    ctx.moveTo(-34, -64);
    ctx.lineTo(0, -83);
    ctx.lineTo(0, -49);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4e595c';
    ctx.beginPath();
    ctx.moveTo(0, -83);
    ctx.lineTo(34, -64);
    ctx.lineTo(0, -49);
    ctx.closePath();
    ctx.fill();

    // Manchas de ferrugem + vincos corrugados
    ctx.fillStyle = 'rgba(138, 72, 42, 0.42)';
    ctx.beginPath();
    ctx.moveTo(6, -74);
    ctx.lineTo(22, -66);
    ctx.lineTo(12, -58);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(18, 24, 26, 0.42)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 6; i++) {
      const t = i / 7;
      ctx.beginPath();
      ctx.moveTo(lerp(0, 34, t), lerp(-83, -64, t));
      ctx.lineTo(lerp(0, 34, t) - 11, lerp(-49, -64, t) + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lerp(0, -34, t), lerp(-83, -64, t));
      ctx.lineTo(lerp(0, -34, t) + 11, lerp(-49, -64, t) + 3);
      ctx.stroke();
    }

    ctx.strokeStyle = '#8a7e70';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -83);
    ctx.lineTo(0, -49);
    ctx.stroke();

    // Folhagem densa do carvalho em 3 camadas (sombra -> médio -> pontas iluminadas)
    ctx.fillStyle = '#223322';
    ctx.beginPath();
    ctx.arc(-21, -83, 17, 0, Math.PI * 2);
    ctx.arc(19, -81, 16, 0, Math.PI * 2);
    ctx.arc(0, -93, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334b31';
    ctx.beginPath();
    ctx.arc(-13, -88, 11, 0, Math.PI * 2);
    ctx.arc(7, -93, 12, 0, Math.PI * 2);
    ctx.arc(15, -84, 9, 0, Math.PI * 2);
    ctx.fill();

    if (lighting.sunIntensity > 0.15) {
      ctx.fillStyle = `rgba(92, 126, 78, ${(0.38 * lighting.sunIntensity).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lighting.sunDirX * 8, -98, 9, 0, Math.PI * 2);
      ctx.arc(lighting.sunDirX * 14 - 4, -89, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lampião pendurado na varanda
    ctx.strokeStyle = '#2b221a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(0, -16);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 204, 108, ${(0.42 + lighting.warmGlow * 0.58).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -15, 2.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawCampfire(ctx, x, y, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const pulse = 0.88 + Math.sin(elapsed * 9.5) * 0.12;
    const emberGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    emberGrad.addColorStop(0, `rgba(255, 130, 38, ${(0.42 * pulse).toFixed(2)})`);
    emberGrad.addColorStop(1, 'rgba(255, 110, 28, 0)');
    ctx.fillStyle = emberGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const px = Math.cos(ang) * 11.5;
      const py = Math.sin(ang) * 5.8;
      ctx.fillStyle = '#484b47';
      ctx.beginPath();
      ctx.ellipse(px, py, 3.4, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c7069';
      ctx.beginPath();
      ctx.ellipse(px - 0.6, py - 0.5, 1.8, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#3d2616';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, 2.2);
    ctx.lineTo(7.5, -3.2);
    ctx.moveTo(-6.5, -3.2);
    ctx.lineTo(7.5, 2.2);
    ctx.stroke();

    const flicker = Math.sin(elapsed * 14) * 2.2;
    const sway = Math.cos(elapsed * 9) * 1.6;

    ctx.fillStyle = 'rgba(225, 86, 26, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-6.5, 0);
    ctx.quadraticCurveTo(-5.5, -13, sway, -20 + flicker);
    ctx.quadraticCurveTo(6.5, -12, 6.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(248, 160, 48, 0.94)';
    ctx.beginPath();
    ctx.moveTo(-4.2, -0.5);
    ctx.quadraticCurveTo(-3, -10, sway * 0.65, -15 + flicker * 0.7);
    ctx.quadraticCurveTo(4, -9, 4.2, -0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 232, 148, 0.95)';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.quadraticCurveTo(-1.2, -6, sway * 0.35, -9.5 + flicker * 0.45);
    ctx.quadraticCurveTo(1.8, -6, 2, -1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawDepot(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawAmbientOcclusion(ctx, 22, 11, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.55, sv.dy * 0.45 + 3, 22, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6c5339';
    ctx.fillRect(-14, -10, 12, 11);
    ctx.strokeStyle = '#473422';
    ctx.lineWidth = 1;
    ctx.strokeRect(-14, -10, 12, 11);
    ctx.fillStyle = '#466775';
    ctx.fillRect(2, -9, 9, 10);

    ctx.strokeStyle = '#4a3828';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.lineTo(-16, -15);
    ctx.moveTo(16, 2);
    ctx.lineTo(16, -14);
    ctx.stroke();

    ctx.fillStyle = '#4f5e48';
    ctx.beginPath();
    ctx.moveTo(-19, -14);
    ctx.lineTo(0, -24);
    ctx.lineTo(19, -13);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3d4937';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(19, -13);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawWatchpost(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 11.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c4632';
    ctx.lineWidth = 3;
    for (let i = -14; i <= 14; i += 7) {
      ctx.beginPath();
      ctx.moveTo(i, 3);
      ctx.lineTo(i + (i < 0 ? -3 : 3), -13);
      ctx.stroke();
    }

    ctx.fillStyle = '#6c4f41';
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.lineTo(15, -7);
    ctx.lineTo(14, -1);
    ctx.lineTo(-16, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3f352d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.lineTo(12, -22);
    ctx.stroke();

    const pulse = 0.88 + Math.sin(elapsed * 5) * 0.12;
    if (lighting.warmGlow > 0.3) {
      const glow = ctx.createRadialGradient(12, -22, 1, 12, -22, 16);
      glow.addColorStop(0, `rgba(255, 200, 102, ${(0.55 * lighting.warmGlow * pulse).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(12, -22, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(246, 194, 100, ${(0.35 + lighting.warmGlow * 0.65) * pulse})`;
    ctx.beginPath();
    ctx.arc(12, -22, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Personagens Articulados e Proporcionais em perspectiva isométrica:
   * cabeça + boné/chapéu, tronco/jaqueta com contraste, braços e pernas animados,
   * mochila detalhada, sombra humana projetada direcional e arma/ferramenta nas mãos!
   */
  _drawSurvivor(ctx, x, y, surv, lighting, sv, elapsed, index, nearCampfire, isSelected) {
    ctx.save();
    ctx.translate(x, y);

    const isMoving = Math.hypot(surv.targetCol - surv.col, surv.targetRow - surv.row) > 0.12;
    const f = surv.facing || 1;
    const walkSin = isMoving ? Math.sin(surv.walkPhase) : 0;
    const walkBob = isMoving ? Math.abs(Math.cos(surv.walkPhase)) * 1.6 : 0;
    const breath = !isMoving ? Math.sin(elapsed * 2.4 + index * 1.3) * 0.45 : 0;
    const fireSway = !isMoving && nearCampfire ? Math.sin(elapsed * 1.6 + index) * 0.6 : 0;

    if (isSelected) {
      ctx.strokeStyle = '#e8b260';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 1. Ambient Occlusion nos pés + Sombra Humana Projetada Direcional
    this._drawAmbientOcclusion(ctx, 6.2, 2.8, 0.48);
    ctx.save();
    ctx.fillStyle = `rgba(4, 7, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-3.2, 0.8);
    ctx.lineTo(3.2, 0.8);
    ctx.lineTo(sv.dx * 0.72 + 2.5, sv.dy * 0.55 + 1.2);
    ctx.lineTo(sv.dx * 0.72 - 2.5, sv.dy * 0.55 + 1.2);
    ctx.closePath();
    ctx.fill();
    // Cabeça da sombra projetada
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.78, sv.dy * 0.6 + 1.2, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const hipY = -7.8 - walkBob;
    const shoulderY = -15.4 - walkBob - breath;

    // 2. Pernas articuladas (coxa -> canela -> bota)
    const legA = walkSin * 3.2;
    const legB = -walkSin * 3.2;

    const drawLeg = (hipX, strideX, isBack) => {
      const kneeX = hipX + strideX * 0.55;
      const kneeY = hipY + 4.0;
      const footX = hipX + strideX;
      const footY = 0.8 - Math.max(0, strideX * f * 0.28);

      ctx.strokeStyle = isBack ? '#202427' : '#2d3337';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Bota
      ctx.fillStyle = '#1b1714';
      ctx.beginPath();
      ctx.ellipse(footX + f * 0.8, footY, 2.0, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLeg(-f * 1.5, legB, true);
    drawLeg(f * 1.5, legA, false);

    // 3. Braço traseiro articulado
    const armBackSwing = -walkSin * 2.6;
    ctx.strokeStyle = '#2d3230';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-f * 3.2 + fireSway * 0.3, shoulderY + 1.4);
    ctx.lineTo(-f * 3.6 + armBackSwing * 0.6 + fireSway * 0.3, shoulderY + 5.2);
    ctx.lineTo(-f * 2.8 + armBackSwing + fireSway * 0.3, shoulderY + 8.0);
    ctx.stroke();

    // 4. Mochila proporcional nas costas
    const hasTacticalPack = surv.equipment && surv.equipment.pack === 'tactical_pack';
    const packX = f > 0 ? (hasTacticalPack ? -7.2 : -6.0) : 2.2;
    ctx.fillStyle = hasTacticalPack ? '#3b4b39' : '#403429';
    ctx.fillRect(packX + fireSway * 0.3, shoulderY + 0.6, hasTacticalPack ? 4.8 : 3.7, hasTacticalPack ? 8.2 : 6.8);
    ctx.fillStyle = hasTacticalPack ? '#7b6b4c' : '#635340';
    ctx.fillRect(packX + 0.4 + fireSway * 0.3, shoulderY - 0.6, hasTacticalPack ? 4.0 : 2.9, 1.8);

    // 5. Tronco proporcional (jaqueta com ombros, contraste e cinto)
    ctx.fillStyle = surv.coatColor;
    ctx.beginPath();
    ctx.moveTo(-4.3 + fireSway * 0.4, shoulderY);
    ctx.lineTo(4.3 + fireSway * 0.4, shoulderY);
    ctx.lineTo(3.4 + fireSway * 0.3, hipY + 0.5);
    ctx.lineTo(-3.4 + fireSway * 0.3, hipY + 0.5);
    ctx.closePath();
    ctx.fill();

    // Contraste lateral da jaqueta + gola + cinto
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(-f * 3.8 + fireSway * 0.35, shoulderY, 3.4, 7.6);
    ctx.fillStyle = '#25221f';
    ctx.fillRect(-3.4 + fireSway * 0.3, hipY - 1.1, 6.8, 1.5); // cinto
    ctx.fillStyle = '#33302c';
    ctx.fillRect(-2.6 + fireSway * 0.4, shoulderY - 0.4, 5.2, 1.7); // gola

    // Colete Improvisado (placa tática visível no tronco)
    if (surv.equipment && surv.equipment.armor === 'improvised_vest') {
      ctx.fillStyle = '#505b5e';
      ctx.fillRect(-3.2 + fireSway * 0.4, shoulderY + 1.4, 6.4, 5.4);
      ctx.strokeStyle = '#2c3336';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-3.2 + fireSway * 0.4, shoulderY + 1.4, 6.4, 5.4);
    }

    // 6. Pescoço, Cabeça e Chapéu/Boné/Gorro
    const headX = fireSway * 0.45;
    const headY = shoulderY - 3.3;
    ctx.fillStyle = '#b9977d';
    ctx.fillRect(headX - 1.1, shoulderY - 1.5, 2.2, 2.0);
    ctx.fillStyle = '#cfa98d';
    ctx.beginPath();
    ctx.arc(headX, headY, 3.0, 0, Math.PI * 2);
    ctx.fill();

    // Chapéu/boné diferenciado por profissão
    if (surv.profession === 'Guarda') {
      // Boné tático com aba
      ctx.fillStyle = '#2c3338';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.8, 3.1, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX + (f > 0 ? 0 : -4.4), headY - 1.4, 4.4, 1.2);
    } else if (surv.profession === 'Construtor') {
      // Capacete / chapéu de aba rústico
      ctx.fillStyle = '#6f593b';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.9, 3.2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(headX - 4.2, headY - 1.3, 8.4, 1.2);
    } else {
      // Gorro / cabelo sombrio
      ctx.fillStyle = '#272320';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.7, 3.1, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // 7. Braço frontal articulado + Arma / Ferramenta / Lanterna / Carga
    const armFrontSwing = walkSin * 2.8;
    const hasLantern = lighting.warmGlow > 0.32 && (surv.isGuard || isMoving);
    const handX = !isMoving && nearCampfire
      ? f * 5.6 + fireSway * 0.5
      : f * 3.8 + armFrontSwing * 0.75 + fireSway * 0.4;
    const handY = !isMoving && nearCampfire
      ? shoulderY + 4.4 + Math.sin(elapsed * 5.2 + index) * 0.45
      : shoulderY + 6.8;

    ctx.strokeStyle = surv.coatColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(f * 3.0 + fireSway * 0.4, shoulderY + 1.4);
    ctx.lineTo((f * 3.4 + handX) * 0.5, shoulderY + 4.6);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Mão
    ctx.fillStyle = '#cfa98d';
    ctx.beginPath();
    ctx.arc(handX, handY, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Arma ou Ferramenta visível na mão
    const eqWeapon = surv.equipment ? surv.equipment.weapon : null;
    if (eqWeapon === 'compound_bow') {
      ctx.strokeStyle = '#b48d59';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(handX + f * 1.4, handY - 1.2, 5.2, f > 0 ? -1.2 : 1.9, f > 0 ? 1.2 : 4.4);
      ctx.stroke();
    } else if (eqWeapon === 'hunting_rifle' || surv.profession === 'Guarda') {
      ctx.strokeStyle = '#33383b';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(handX - f * 2.5, handY + 1.2);
      ctx.lineTo(handX + f * 6.5, handY - 2.6);
      ctx.stroke();
    } else if (surv.profession === 'Construtor' && !surv.carrying) {
      // Martelo na mão
      ctx.strokeStyle = '#735336';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(handX + f * 3.6, handY - 3.6);
      ctx.stroke();
      ctx.fillStyle = '#6c7478';
      ctx.fillRect(handX + f * 3.0 - 1.5, handY - 5.2, 3.2, 2.0);
    } else if (surv.profession === 'Médico' && !surv.carrying) {
      // Bolsa médica discreta
      ctx.fillStyle = '#8b8a82';
      ctx.fillRect(handX - 2, handY, 4.2, 3.6);
      ctx.fillStyle = '#b84848';
      ctx.fillRect(handX - 0.5, handY + 1.1, 1.2, 1.4);
    }

    if (hasLantern) {
      const lx = handX + f * 2.0;
      const ly = handY - 0.6;
      const haloGrad = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
      haloGrad.addColorStop(0, `rgba(255, 220, 132, ${(0.68 * lighting.warmGlow).toFixed(2)})`);
      haloGrad.addColorStop(0.45, `rgba(245, 175, 82, ${(0.24 * lighting.warmGlow).toFixed(2)})`);
      haloGrad.addColorStop(1, 'rgba(245, 175, 82, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 238, 178, ${lighting.warmGlow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.0, 0, Math.PI * 2);
      ctx.fill();
    } else if (surv.carrying) {
      ctx.fillStyle = surv.carrying.color || '#c99b68';
      ctx.fillRect(handX - 2.2, handY - 2, 4.8, 3.8);
      ctx.strokeStyle = '#2b2219';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(handX - 2.2, handY - 2, 4.8, 3.8);
    }

    ctx.restore();
  }

  _updateAndDrawParticles(ctx, world, dt, speed, lighting, elapsed) {
    const campfire = world.structures.find((s) => s.kind === 'campfire');
    const firePos = campfire ? gridToWorld(campfire.col, campfire.row) : { x: 0, y: 0 };
    const hq = world.structures.find((s) => s.kind === 'treehouse');
    const hqPos = hq
      ? gridToWorld(hq.col + (hq.width - 1) * 0.5, hq.row + (hq.height - 1) * 0.5)
      : { x: 0, y: 0 };

    const simDt = dt * (speed === 0 ? 0.2 : speed);

    for (const p of this.particles) {
      if (p.kind === 'smoke') {
        p.life += simDt * 0.42;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 6;
          p.y = firePos.y - 16;
          p.vx = 4 + Math.random() * 6;
          p.vy = -(13 + Math.random() * 11);
        } else {
          p.x += (p.vx + Math.sin(elapsed * 2 + p.seed) * 3) * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = Math.sin(p.life * Math.PI) * 0.24;
        ctx.fillStyle = `rgba(178, 182, 176, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.65 + p.life * 1.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        p.life += simDt * 0.85;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 8;
          p.y = firePos.y - 8;
          p.vx = (Math.random() - 0.5) * 14 + 3;
          p.vy = -(22 + Math.random() * 24);
        } else {
          p.x += (p.vx + Math.sin(elapsed * 8 + p.seed) * 6) * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = (1 - p.life) * (0.55 + lighting.warmGlow * 0.45);
        ctx.fillStyle = `rgba(255, 196, 86, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - p.life * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'chimney') {
        p.life += simDt * 0.34;
        if (p.life >= 1) {
          p.life = 0;
          p.x = hqPos.x - 10 + (Math.random() - 0.5) * 3;
          p.y = hqPos.y - 86;
          p.vx = 5 + Math.random() * 4;
          p.vy = -(8 + Math.random() * 6);
        } else {
          p.x += p.vx * simDt;
          p.y += p.vy * simDt;
        }
        const alpha = Math.sin(p.life * Math.PI) * (0.14 + lighting.warmGlow * 0.12);
        ctx.fillStyle = `rgba(190, 194, 188, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + p.life * 1.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.life += simDt * 0.18;
        if (p.life >= 1) {
          p.life = 0;
          p.x = firePos.x + (Math.random() - 0.5) * 520;
          p.y = firePos.y + (Math.random() - 0.5) * 260;
        } else {
          p.x += p.vx * simDt;
          p.y += p.vy * simDt;
        }
        const pulse = Math.sin(p.life * Math.PI);
        if (lighting.warmGlow > 0.5) {
          ctx.fillStyle = `rgba(235, 192, 102, ${(pulse * 0.36).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(210, 215, 200, ${(pulse * 0.14).toFixed(3)})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawFogOfWar(ctx, elapsed, darkness, viewMinX, viewMaxX, viewMinY, viewMaxY) {
    ctx.drawImage(
      this.fogCache.canvas,
      this.fogCache.minX,
      this.fogCache.minY,
      this.fogCache.w,
      this.fogCache.h
    );

    const mistBoost = 1 + darkness * 0.42;
    for (const wisp of this.mistWisps) {
      const dx = Math.sin(elapsed * wisp.speed + wisp.phase) * 24;
      const dy = Math.cos(elapsed * wisp.speed * 0.68 + wisp.phase) * 9;
      const cx = wisp.baseX + dx;
      const cy = wisp.baseY + dy;

      if (cx + wisp.rx < viewMinX || cx - wisp.rx > viewMaxX || cy + wisp.ry < viewMinY || cy - wisp.ry > viewMaxY) {
        continue;
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, wisp.ry / wisp.rx);
      const grad = ctx.createRadialGradient(0, 0, wisp.rx * 0.1, 0, 0, wisp.rx);
      grad.addColorStop(0, `rgba(26, 38, 42, ${(wisp.alpha * mistBoost).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(12, 18, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, wisp.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawLightingOverlay(ctx, world, camera, lighting, elapsed) {
    if (lighting.darkness <= 0.03) return;

    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;
    const scaleX = lw / this.width;
    const scaleY = lh / this.height;

    lctx.save();
    lctx.clearRect(0, 0, lw, lh);

    lctx.fillStyle = `rgba(${lighting.tint.r}, ${lighting.tint.g}, ${lighting.tint.b}, ${lighting.darkness.toFixed(3)})`;
    lctx.fillRect(0, 0, lw, lh);

    if (lighting.warmGlow > 0.15) {
      lctx.globalCompositeOperation = 'destination-out';

      const punchLight = (worldX, worldY, radiusWorld, strength) => {
        const sx = ((worldX - camera.x) * camera.zoom + this.width * 0.5) * scaleX;
        const sy = ((worldY - camera.y) * camera.zoom + this.height * 0.5) * scaleY;
        const r = radiusWorld * camera.zoom * scaleX;
        if (sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;

        const grad = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
        grad.addColorStop(0, `rgba(0, 0, 0, ${(strength * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(0, 0, 0, ${(strength * 0.45 * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lctx.fillStyle = grad;
        lctx.beginPath();
        lctx.arc(sx, sy, r, 0, Math.PI * 2);
        lctx.fill();
      };

      const fireFlicker = 0.94 + Math.sin(elapsed * 11) * 0.06;
      for (const s of world.structures) {
        if (!s.lightRadius) continue;
        const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
        const radius = s.kind === 'campfire' ? s.lightRadius * fireFlicker : s.lightRadius;
        const offsetY = s.kind === 'treehouse' ? -30 : -6;
        punchLight(pos.x, pos.y + offsetY, radius, s.kind === 'campfire' ? 0.96 : 0.88);
      }

      for (const surv of world.survivors) {
        if (surv.onExpedition) continue;
        const isMoving = Math.hypot(surv.targetCol - surv.col, surv.targetRow - surv.row) > 0.12;
        if (!surv.isGuard && !isMoving) continue;
        const pos = gridToWorld(surv.col, surv.row);
        punchLight(pos.x + surv.facing * 6, pos.y - 10, surv.isGuard ? 76 : 54, surv.isGuard ? 0.8 : 0.58);
      }
    }

    lctx.restore();

    ctx.drawImage(this.lightCanvas, 0, 0, this.width, this.height);

    if (lighting.warmGlow > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of world.structures) {
        if (
          s.kind !== 'campfire' &&
          s.kind !== 'treehouse' &&
          s.kind !== 'watchtower' &&
          s.kind !== 'infirmary' &&
          s.kind !== 'bunkhouse'
        ) {
          continue;
        }
        const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
        const sx = (pos.x - camera.x) * camera.zoom + this.width * 0.5;
        const offsetY = s.kind === 'treehouse' ? 32 : s.kind === 'watchtower' ? 42 : 10;
        const sy = (pos.y - offsetY - camera.y) * camera.zoom + this.height * 0.5;
        const r = (s.kind === 'campfire' ? 110 : s.kind === 'treehouse' ? 130 : 84) * camera.zoom;

        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
        grad.addColorStop(0, `rgba(242, 152, 58, ${(0.23 * lighting.warmGlow).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(242, 152, 58, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _buildWallLookup(world, placement) {
    const set = new Set();
    for (const s of world.structures) {
      if (s.kind === 'wall' || s.kind === 'gate') {
        set.add(`${s.col},${s.row}`);
      }
    }
    if (
      placement &&
      placement.blueprint &&
      (placement.blueprint.kind === 'wall' || placement.blueprint.kind === 'gate') &&
      placement.cells
    ) {
      for (const cell of placement.cells) {
        if (cell.valid) set.add(`${cell.col},${cell.row}`);
      }
    }
    return set;
  }

  _getWallConnections(wallLookup, col, row) {
    return {
      ne: wallLookup.has(`${col},${row - 1}`),
      se: wallLookup.has(`${col + 1},${row}`),
      sw: wallLookup.has(`${col},${row + 1}`),
      nw: wallLookup.has(`${col - 1},${row}`),
    };
  }

  _drawStructureByKind(ctx, kind, x, y, lighting, sv, elapsed, isSelected, integrity = 100, conns = null) {
    switch (kind) {
      case 'treehouse':
        return this._drawTreehouse(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'campfire':
        return this._drawCampfire(ctx, x, y, elapsed, isSelected);
      case 'depot':
        return this._drawDepot(ctx, x, y, lighting, sv, isSelected);
      case 'watchpost':
        return this._drawWatchpost(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'wall':
        return this._drawWall(ctx, x, y, sv, isSelected, conns);
      case 'gate':
        return this._drawGate(ctx, x, y, lighting, sv, elapsed, isSelected, conns);
      case 'watchtower':
        return this._drawWatchtower(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'garden':
        return this._drawGarden(ctx, x, y, isSelected);
      case 'rain_collector':
        return this._drawRainCollector(ctx, x, y, sv, elapsed, isSelected);
      case 'workshop':
        return this._drawWorkshop(ctx, x, y, lighting, sv, isSelected);
      case 'infirmary':
        return this._drawInfirmary(ctx, x, y, lighting, sv, isSelected);
      case 'bunkhouse':
        return this._drawBunkhouse(ctx, x, y, lighting, sv, elapsed, isSelected);
      case 'spike_trap':
        return this._drawSpikeTrap(ctx, x, y, isSelected, integrity);
      case 'scrap_mine':
        return this._drawScrapMine(ctx, x, y, elapsed, isSelected, integrity);
      default:
        return this._drawDepot(ctx, x, y, lighting, sv, isSelected);
    }
  }

  _drawRangeCircle(ctx, x, y, rangeTiles, strokeColor) {
    const rx = rangeTiles * TILE_WIDTH * 0.5;
    const ry = rangeTiles * TILE_HEIGHT * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = strokeColor.replace(/[\d.]+\)$/, '0.09)');
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawIntegrityBar(ctx, x, y, ratio) {
    const clamped = clamp(ratio, 0, 1);
    const w = 28;
    const h = 4;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 13, 14, 0.8)';
    ctx.fillRect(x - w * 0.5 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = clamped > 0.6 ? '#7da86f' : clamped > 0.35 ? '#d89b48' : '#c94c4c';
    ctx.fillRect(x - w * 0.5, y, w * clamped, h);
    ctx.restore();
  }

  _drawPlacementPreview(ctx, x, y, blueprint, valid, lighting, elapsed, conns = null) {
    const hw = TILE_WIDTH * 0.5;
    const hh = TILE_HEIGHT * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - hh);
    ctx.lineTo(x + hw, y);
    ctx.lineTo(x, y + hh);
    ctx.lineTo(x - hw, y);
    ctx.closePath();

    ctx.fillStyle = valid ? 'rgba(92, 188, 108, 0.34)' : 'rgba(214, 72, 72, 0.38)';
    ctx.fill();
    ctx.strokeStyle = valid ? '#7ee08e' : '#f07171';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.globalAlpha = valid ? 0.78 : 0.45;
    const sv = { dx: lighting.shadowDx, dy: lighting.shadowDy, alpha: 0.2 };
    this._drawStructureByKind(ctx, blueprint.kind, x, y, lighting, sv, elapsed, false, 100, conns);
    ctx.restore();
  }

  _drawDustBursts(ctx, dustBursts) {
    if (!dustBursts || dustBursts.length === 0) return;
    ctx.save();
    for (const d of dustBursts) {
      const t = clamp(d.life / d.duration, 0, 1);
      const alpha = (1 - t) * 0.52;
      ctx.fillStyle = `rgba(176, 158, 130, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * (0.7 + t * 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawStructureAlerts(ctx, world, state, elapsed) {
    const activeSurvs = world.survivors.filter((u) => !u.onExpedition);
    const hasCollector = activeSurvs.some((u) => u.profession === 'Coletor');
    const hasBuilder = activeSurvs.some((u) => u.profession === 'Construtor');
    const hasMedic = activeSurvs.some((u) => u.profession === 'Médico');
    const noAmmo = (state.resources.ammo || 0) <= 0;
    const pulse = 0.72 + Math.sin(elapsed * 4.5) * 0.25;

    ctx.save();
    ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';

    for (const s of world.structures) {
      let label = null;
      let isDanger = false;

      if ((s.kind === 'watchtower' || s.kind === 'watchpost') && noAmmo) {
        label = 'SEM MUNIÇÃO';
        isDanger = true;
      } else if ((s.kind === 'garden' || s.kind === 'rain_collector') && !hasCollector) {
        label = 'SEM TRABALHADOR';
      } else if (s.kind === 'workshop' && !hasBuilder) {
        label = 'SEM TRABALHADOR';
      } else if (s.kind === 'infirmary' && !hasMedic) {
        label = 'SEM TRABALHADOR';
      }

      if (!label) continue;

      const pos = gridToWorld(s.col + (s.width - 1) * 0.5, s.row + (s.height - 1) * 0.5);
      const yOffset = s.kind === 'watchtower' ? -64 : -38;
      const w = ctx.measureText(label).width + 10;

      ctx.globalAlpha = pulse;
      ctx.fillStyle = isDanger ? 'rgba(168, 38, 38, 0.88)' : 'rgba(138, 92, 28, 0.88)';
      ctx.fillRect(pos.x - w * 0.5, pos.y + yOffset - 10, w, 14);
      ctx.fillStyle = '#f8efe2';
      ctx.fillText(label, pos.x, pos.y + yOffset);
    }
    ctx.restore();
  }

  _drawFloatingTexts(ctx, floatingTexts) {
    if (!floatingTexts || floatingTexts.length === 0) return;
    ctx.save();
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    for (const ft of floatingTexts) {
      const t = ft.life / ft.duration;
      const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = 'rgba(8, 11, 12, 0.82)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  /**
   * Muralha com Auto-Tiling Isométrico (retas, cantos 90°, junções em T e cruz sem vãos)
   */
  _drawWall(ctx, x, y, sv, isSelected, conns) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 23, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const c = conns || { ne: false, se: false, sw: false, nw: false };
    const hasAny = c.ne || c.se || c.sw || c.nw;

    // Helper: desenha um segmento contínuo de paliçada do centro (0,0) até (tx,ty)
    const drawSegment = (tx, ty) => {
      const steps = 4;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = tx * t;
        const py = ty * t;
        const h = 19 + (i % 2) * 1.6;
        ctx.fillStyle = i % 2 === 0 ? '#5e442f' : '#4d3725';
        ctx.beginPath();
        ctx.moveTo(px - 2.6, py + 2);
        ctx.lineTo(px - 2.6, py - h + 4);
        ctx.lineTo(px, py - h);
        ctx.lineTo(px + 2.6, py - h + 4);
        ctx.lineTo(px + 2.6, py + 2);
        ctx.closePath();
        ctx.fill();
      }
      // Travessa dupla conectando as estacas
      ctx.strokeStyle = '#382618';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(tx, ty - 7);
      ctx.stroke();

      ctx.strokeStyle = '#75593f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(tx, ty - 8);
      ctx.stroke();
    };

    // Desenha segmentos traseiros primeiro (NE, NW), depois pilar central, depois frontais (SE, SW)
    if (c.ne) drawSegment(17.5, -8.8);
    if (c.nw) drawSegment(-17.5, -8.8);

    if (!hasAny) {
      // Muralha isolada (segmento padrão)
      for (let i = -14; i <= 14; i += 4.6) {
        const h = 18.5 + (Math.abs(Math.round(i)) % 3);
        ctx.fillStyle = Math.round(i) % 2 === 0 ? '#5c432e' : '#4d3725';
        ctx.beginPath();
        ctx.moveTo(i - 2.3, 3);
        ctx.lineTo(i - 2.3, -h + 4);
        ctx.lineTo(i, -h);
        ctx.lineTo(i + 2.3, -h + 4);
        ctx.lineTo(i + 2.3, 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3b291b';
      ctx.fillRect(-17, -8, 34, 3.2);
      ctx.fillStyle = '#6e543b';
      ctx.fillRect(-17, -9, 34, 1.5);
    } else {
      // Poste de canto/junção central reforçado
      ctx.fillStyle = '#473221';
      ctx.beginPath();
      ctx.moveTo(-3.6, 3);
      ctx.lineTo(-3.6, -21);
      ctx.lineTo(0, -24);
      ctx.lineTo(3.6, -21);
      ctx.lineTo(3.6, 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#6a4e36';
      ctx.fillRect(-3.6, -20, 3.4, 22);
    }

    if (c.se) drawSegment(17.5, 8.8);
    if (c.sw) drawSegment(-17.5, 8.8);

    ctx.restore();
  }

  _drawGate(ctx, x, y, lighting, sv, elapsed, isSelected, conns) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 25, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 23, 10, 0.46);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.55, sv.dy * 0.45 + 3, 24, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Conectores laterais às muralhas adjacentes (elimina qualquer vão entre Portão e Muralha)
    if (conns) {
      ctx.strokeStyle = '#5a422d';
      ctx.lineWidth = 5;
      if (conns.ne) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, -19); ctx.stroke(); }
      if (conns.nw) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-18, -19); ctx.stroke(); }
      if (conns.se) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, -1); ctx.stroke(); }
      if (conns.sw) { ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-18, -1); ctx.stroke(); }
    }

    ctx.fillStyle = '#4a3524';
    ctx.fillRect(-20, -24, 6, 28);
    ctx.fillRect(14, -24, 6, 28);
    ctx.fillStyle = '#5f4936';
    ctx.fillRect(-14, -19, 13.5, 22);
    ctx.fillRect(0.5, -19, 13.5, 22);
    ctx.fillStyle = '#535d5f';
    ctx.fillRect(-12, -16, 10, 8);
    ctx.fillRect(2, -16, 10, 8);
    ctx.fillStyle = '#3c2b1d';
    ctx.fillRect(-22, -27, 44, 5);

    const pulse = 0.9 + Math.sin(elapsed * 6) * 0.1;
    ctx.fillStyle = `rgba(250, 194, 98, ${(0.35 + lighting.warmGlow * 0.65) * pulse})`;
    ctx.beginPath();
    ctx.arc(0, -22, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWatchtower(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 20, 9.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 1.1, sv.dy * 0.8 + 3, 25, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4c3827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.lineTo(-9, -30);
    ctx.moveTo(13, 3);
    ctx.lineTo(9, -30);
    ctx.moveTo(-5, 6);
    ctx.lineTo(-4, -28);
    ctx.moveTo(5, 6);
    ctx.lineTo(4, -28);
    ctx.stroke();

    ctx.strokeStyle = '#644b34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(10, -22);
    ctx.moveTo(12, -2);
    ctx.lineTo(-10, -22);
    ctx.stroke();

    ctx.fillStyle = '#6c5137';
    ctx.beginPath();
    ctx.moveTo(0, -37);
    ctx.lineTo(16, -29);
    ctx.lineTo(0, -22);
    ctx.lineTo(-16, -29);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#543e2a';
    ctx.fillRect(-14, -39, 28, 8);
    ctx.strokeStyle = '#3b2b1d';
    ctx.lineWidth = 1;
    ctx.strokeRect(-14, -39, 28, 8);

    ctx.strokeStyle = '#473424';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -39);
    ctx.lineTo(-12, -50);
    ctx.moveTo(12, -39);
    ctx.lineTo(12, -48);
    ctx.stroke();

    ctx.fillStyle = '#535e60';
    ctx.beginPath();
    ctx.moveTo(-16, -49);
    ctx.lineTo(0, -56);
    ctx.lineTo(16, -48);
    ctx.lineTo(0, -43);
    ctx.closePath();
    ctx.fill();

    const flicker = 0.92 + Math.sin(elapsed * 8) * 0.08;
    ctx.fillStyle = `rgba(255, 212, 120, ${(0.4 + lighting.warmGlow * 0.6) * flicker})`;
    ctx.beginPath();
    ctx.arc(0, -42, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawGarden(ctx, x, y, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 25, 12.5, 0.36);

    ctx.fillStyle = '#59412b';
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(24, -1);
    ctx.lineTo(0, 11);
    ctx.lineTo(-24, -1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#36271b';
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(20, -1);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(-20, -1);
    ctx.closePath();
    ctx.fill();

    const plants = [[-9, -2], [-3, -5], [3, -2], [9, -5], [-6, 2], [0, -1], [6, 2], [0, 4]];
    for (const [px, py] of plants) {
      ctx.fillStyle = '#436939';
      ctx.beginPath();
      ctx.arc(px, py - 2, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#659454';
      ctx.beginPath();
      ctx.arc(px - 0.8, py - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawRainCollector(ctx, x, y, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 19, 9.5, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.4 + 2.5, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const bx of [-7, 6]) {
      ctx.fillStyle = '#3f6270';
      ctx.fillRect(bx - 5, -10, 10, 12);
      ctx.fillStyle = '#537f91';
      ctx.beginPath();
      ctx.ellipse(bx, -10, 5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#56412d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-15, -20);
    ctx.moveTo(15, 2);
    ctx.lineTo(15, -20);
    ctx.stroke();

    ctx.fillStyle = '#546468';
    ctx.beginPath();
    ctx.moveTo(-17, -20);
    ctx.lineTo(0, -26);
    ctx.lineTo(17, -20);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    const shimmer = 0.55 + Math.sin(elapsed * 3.5) * 0.15;
    ctx.fillStyle = `rgba(116, 178, 204, ${shimmer.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, -18.5, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawWorkshop(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 25, 12.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 22, 11, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.6, sv.dy * 0.48 + 3, 23, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6b5138';
    ctx.fillRect(-15, -11, 20, 10);
    ctx.fillStyle = '#4f5759';
    ctx.fillRect(6, -8, 8, 9);

    ctx.strokeStyle = '#3d3025';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.lineTo(-17, -21);
    ctx.moveTo(17, 2);
    ctx.lineTo(17, -19);
    ctx.stroke();

    ctx.fillStyle = '#685042';
    ctx.beginPath();
    ctx.moveTo(-21, -20);
    ctx.lineTo(0, -30);
    ctx.lineTo(21, -19);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4e585a';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(21, -19);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 202, 110, ${(0.35 + lighting.warmGlow * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(-4, -15, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawInfirmary(ctx, x, y, lighting, sv, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 23, 11.5, 0.44);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.6, sv.dy * 0.48 + 3, 24, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#8b8a80';
    ctx.beginPath();
    ctx.moveTo(-19, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(0, -16);
    ctx.lineTo(-19, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6d6e66';
    ctx.beginPath();
    ctx.moveTo(19, -2);
    ctx.lineTo(0, 7);
    ctx.lineTo(0, -16);
    ctx.lineTo(19, -23);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9c9b90';
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.lineTo(0, -33);
    ctx.lineTo(21, -22);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b54646';
    ctx.fillRect(-1.8, -27.5, 3.6, 9);
    ctx.fillRect(-4.8, -24.5, 9.6, 3);

    ctx.fillStyle = `rgba(246, 198, 120, ${(0.22 + lighting.warmGlow * 0.72).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(13, 0);
    ctx.lineTo(13, -11);
    ctx.lineTo(6, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBunkhouse(ctx, x, y, lighting, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 24, 12, 0.46);
    ctx.fillStyle = `rgba(5, 8, 7, ${sv.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.65, sv.dy * 0.5 + 3, 25, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5e4937';
    ctx.beginPath();
    ctx.moveTo(-20, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(0, -15);
    ctx.lineTo(-20, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#443528';
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(0, -15);
    ctx.lineTo(20, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#525c5e';
    ctx.beginPath();
    ctx.moveTo(-23, -23);
    ctx.lineTo(0, -35);
    ctx.lineTo(23, -23);
    ctx.lineTo(0, -13);
    ctx.closePath();
    ctx.fill();

    const flicker = 0.92 + Math.sin(elapsed * 6) * 0.08;
    ctx.fillStyle = `rgba(248, 186, 88, ${(0.2 + lighting.warmGlow * 0.8) * flicker})`;
    ctx.fillRect(-13, -12, 5, 5);
    ctx.fillRect(7, -11, 5, 5);
    ctx.restore();
  }

  _drawSpikeTrap(ctx, x, y, isSelected, integrity) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 20, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    this._drawAmbientOcclusion(ctx, 15, 7, 0.45);
    const active = integrity > 0;
    for (const [sx, sy] of [[-10, 1], [-4, -3], [2, 2], [8, -2], [-2, 4], [5, 3]]) {
      ctx.strokeStyle = active ? '#6f5136' : '#4a3a2b';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (active ? 2.5 : 5), sy - (active ? 10 : 3));
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawScrapMine(ctx, x, y, elapsed, isSelected, integrity) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = 'rgba(232, 178, 96, 0.88)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 18, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (integrity <= 0) {
      ctx.fillStyle = 'rgba(18, 15, 14, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#484f51';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c5142';
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.45 + Math.abs(Math.sin(elapsed * 4.5)) * 0.55;
    ctx.fillStyle = `rgba(235, 72, 62, ${blink.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, -1, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawEnemy(ctx, x, y, enemy, sv, elapsed) {
    ctx.save();
    ctx.translate(x, y);
    const s = enemy.size || 1.0;
    const f = enemy.facing || 1;
    const walkSin = Math.sin(enemy.walkPhase);
    const bob = Math.abs(walkSin) * (enemy.kind === 'runner' ? 2.4 : 1.4);

    // AO + sombra direcional
    this._drawAmbientOcclusion(ctx, 6.5 * s, 3 * s, 0.44);
    ctx.fillStyle = `rgba(5, 7, 6, ${(sv.alpha * 0.85).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.45, sv.dy * 0.35 + 1.5, 7.5 * s, 3.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas articuladas
    ctx.strokeStyle = '#1e2220';
    ctx.lineWidth = 2.1 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.8 * s, -6.5 * s);
    ctx.lineTo(-2.2 * s - walkSin * 2.2 * s, 0.8);
    ctx.moveTo(1.8 * s, -6.5 * s);
    ctx.lineTo(2.2 * s + walkSin * 2.2 * s, 0.8);
    ctx.stroke();

    // Tronco curvado/inclinado
    const lean = enemy.kind === 'runner' ? f * 2.4 : f * 0.8;
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.moveTo(-4.4 * s + lean, -14.8 * s - bob);
    ctx.lineTo(4.4 * s + lean, -14.8 * s - bob);
    ctx.lineTo(3.4 * s, -6.2 * s - bob);
    ctx.lineTo(-3.4 * s, -6.2 * s - bob);
    ctx.closePath();
    ctx.fill();

    // Braços estendidos à frente
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 1.9 * s;
    ctx.beginPath();
    ctx.moveTo(f * 3 * s + lean, -13 * s - bob);
    ctx.lineTo(f * 7.2 * s + lean, -10.2 * s - bob + walkSin * 1.2);
    ctx.stroke();

    if (enemy.kind === 'spitter') {
      const pulse = 0.72 + Math.sin(elapsed * 7) * 0.25;
      ctx.fillStyle = `rgba(128, 224, 96, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(-f * 3.8, -11.8 - bob, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = enemy.kind === 'brute' ? '#635c5c' : '#7b8473';
    ctx.beginPath();
    ctx.arc(lean * 1.25, -17.4 * s - bob, 3.1 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = enemy.kind === 'spitter' ? '#a6ff7a' : '#e05b52';
    ctx.beginPath();
    ctx.arc(lean * 1.25 + f * 1.5, -17.6 * s - bob, 0.9, 0, Math.PI * 2);
    ctx.fill();

    if (enemy.hp < enemy.maxHp) {
      const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
      const bw = 18 * s;
      ctx.fillStyle = 'rgba(10, 12, 12, 0.8)';
      ctx.fillRect(-bw * 0.5, -24 * s - bob, bw, 3);
      ctx.fillStyle = '#d9534f';
      ctx.fillRect(-bw * 0.5, -24 * s - bob, bw * ratio, 3);
    }
    ctx.restore();
  }

  _drawGuardDog(ctx, x, y, dog, sv, elapsed, isSelected) {
    ctx.save();
    ctx.translate(x, y);
    if (isSelected) {
      ctx.strokeStyle = '#e8b260';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 1, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bob = Math.abs(Math.sin(dog.walkPhase)) * 1.3;
    const f = dog.facing || 1;

    this._drawAmbientOcclusion(ctx, 7, 3.2, 0.4);
    ctx.fillStyle = `rgba(5, 8, 7, ${(sv.alpha * 0.8).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(sv.dx * 0.3, sv.dy * 0.25 + 1.4, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3c2e22';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(-4.5, 1);
    ctx.moveTo(4, -3);
    ctx.lineTo(4.5, 1);
    ctx.stroke();

    ctx.fillStyle = '#6c523b';
    ctx.beginPath();
    ctx.ellipse(0, -5.5 - bob, 7, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3a2c21';
    ctx.beginPath();
    ctx.ellipse(-f * 1, -6.8 - bob, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c4430';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-f * 6.5, -6 - bob);
    ctx.lineTo(-f * 10, -9 - bob + Math.sin(elapsed * 10) * 1.4);
    ctx.stroke();

    ctx.fillStyle = '#755940';
    ctx.beginPath();
    ctx.arc(f * 6.5, -9 - bob, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#382a20';
    ctx.beginPath();
    ctx.moveTo(f * 5.5, -11.5 - bob);
    ctx.lineTo(f * 6.2, -15 - bob);
    ctx.lineTo(f * 7.8, -11.5 - bob);
    ctx.closePath();
    ctx.fill();

    if (dog.alertActive) {
      const waveT = (elapsed * 1.6) % 1;
      ctx.strokeStyle = `rgba(242, 184, 102, ${(1 - waveT) * 0.7})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(f * 9, -9 - bob, 4 + waveT * 12, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawProjectilesAndExplosions(ctx, world) {
    if (world.projectiles) {
      for (const p of world.projectiles) {
        const a = gridToWorld(p.fromCol, p.fromRow);
        const b = gridToWorld(p.toCol, p.toRow);
        const px = lerp(a.x, b.x, p.progress);
        const py = lerp(a.y - 12, b.y - 10, p.progress);

        if (p.kind === 'bullet') {
          const prevX = lerp(a.x, b.x, Math.max(0, p.progress - 0.16));
          const prevY = lerp(a.y - 12, b.y - 10, Math.max(0, p.progress - 0.16));
          ctx.strokeStyle = '#ffdf88';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else if (p.kind === 'arrow') {
          const prevX = lerp(a.x, b.x, Math.max(0, p.progress - 0.14));
          const prevY = lerp(a.y - 12, b.y - 10, Math.max(0, p.progress - 0.14));
          ctx.strokeStyle = '#d4b483';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else if (p.kind === 'acid') {
          ctx.fillStyle = '#8ef066';
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (world.explosions) {
      for (const ex of world.explosions) {
        const t = clamp(ex.life / ex.duration, 0, 1);
        const r = ex.radius * (0.25 + t * 0.95);
        const alpha = 1 - t;

        const grad = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, r);
        grad.addColorStop(0, `rgba(255, 224, 130, ${(alpha * 0.85).toFixed(2)})`);
        grad.addColorStop(0.55, `rgba(235, 108, 38, ${(alpha * 0.55).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(200, 60, 20, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ex.x, ex.y, r, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawWaveAlertBeacons(ctx, world, dirs, elapsed, isRedMoon) {
    const pulse = 0.55 + Math.sin(elapsed * 5.5) * 0.35;
    for (const dir of dirs) {
      const col = world.center + dir.dCol * 5.6;
      const row = world.center + dir.dRow * 5.6;
      const pos = gridToWorld(col, row);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.strokeStyle = isRedMoon
        ? `rgba(245, 72, 72, ${pulse.toFixed(2)})`
        : `rgba(238, 152, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '800 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isRedMoon ? '#ff7373' : '#f2b866';
      ctx.fillText(`⚠ ${dir.label.toUpperCase()}`, 0, -14);
      ctx.restore();
    }
  }

  _drawVignette(ctx, darkness) {
    if (!this.vignetteCanvas) return;
    ctx.save();
    ctx.globalAlpha = 0.26 + darkness * 0.34;
    ctx.drawImage(this.vignetteCanvas, 0, 0, this.width, this.height);
    ctx.restore();
  }
}
