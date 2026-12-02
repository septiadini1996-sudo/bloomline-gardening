// BLOOMLINE renderer: every dossier frame and the live game are drawn here from
// simulation state, on one 1280x800 canvas, in one visual system — warm cream
// cards, dark ink text, Fredoka everywhere, amber reserved for bees and chains,
// brick red only for wilts and storms.
import {
  FLOWERS, FAMILIES, HONEYS, FEATS, FAIRS, WEATHERS, TOOLS, RIVALS, TERRACES,
  SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, PLOTS_PER_TERRACE,
} from './data.mjs';
import { stageOf, isBlooming, terraceOf, seasonOf, totalScore, chainMult, gradeOf, PLOT_COUNT } from './sim.mjs';

export const W = 1280;
export const H = 800;

export const INK = '#46332A';
export const INK_SOFT = '#7A6353';
export const CREAM = '#FFF7E6';
export const CREAM_EDGE = '#E8D3AC';
export const PAPER = '#F7E8CE';
export const ACCENT = '#E8930C';
export const ACCENT_FILL = '#FFB627';
export const LEAF = '#5E8C4F';
export const DANGER = '#C2452D';
export const NIGHT_CARD = '#2C3A66';
export const NIGHT_INK = '#F3ECD9';

const TERRACE_Y = [196, 320, 444, 568];
const GARDEN_X = 252;
const GARDEN_W = 1012;

// ---- painted-stage staging -----------------------------------------------------
// The two paintings were not composed on the game's flat grid, so when a
// painting is hung, each plot's soil line is probed from that painting —
// per terrace, per column, in stage coordinates — and the flat grid stands
// down. (Probed from the paintings' own terrace lines: the bottom edge of
// each band, where a tread's front lip falls.) Without a painting, the
// vector terraces keep the old flat rows.
// The quiet pair (hung for the final) is all mist and calm bands: the day
// terraces run level under a band of distant blurred bloom — the only
// flower colour in the backdrop, kept far away so the game's own blooms
// are the most bloomed things in frame — and the night terraces are dark
// treads under the moon, their edges found by luminance ridge and drift.
const STAGED_SOIL = {
  day: [
    [289, 289, 289, 289, 289, 289, 289, 289],
    [393, 393, 393, 393, 393, 393, 393, 393],
    [495, 495, 495, 495, 495, 495, 495, 495],
    [601, 601, 601, 601, 601, 601, 601, 601],
  ],
  night: [
    [386, 387, 399, 400, 401, 405, 413, 409],
    [482, 478, 478, 478, 478, 479, 479, 488],
    [581, 571, 571, 572, 573, 573, 575, 576],
    [657, 658, 656, 660, 662, 662, 661, 652],
  ],
};

// Which painted stage the scene being drawn (or last drawn, for the game's
// click map) is playing on: 'day' | 'night' | null for the vector stage.
let stagingMode = null;

export function setStagingMode(mode) {
  stagingMode = mode;
}

export function soilAt(t, col) {
  if (stagingMode && backdropReady(stagingMode === 'night')) {
    return STAGED_SOIL[stagingMode][t][col];
  }
  return TERRACE_Y[t] + 66;
}

export function plotPos(idx) {
  const t = terraceOf(idx);
  const col = idx % PLOTS_PER_TERRACE;
  const soilY = soilAt(t, col);
  return {
    x: GARDEN_X + (col + 0.5) * (GARDEN_W / PLOTS_PER_TERRACE),
    soilY,
    headY: soilY - 52,
    terrace: t,
    col,
  };
}

export function terraceRect(t) {
  return { x: GARDEN_X - 10, y: TERRACE_Y[t] - 26, w: GARDEN_W + 20, h: 118 };
}

// ---- small drawing helpers ---------------------------------------------------

export function setFont(ctx, px, weight = 600) {
  ctx.font = `${weight} ${px}px Fredoka, sans-serif`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function card(ctx, x, y, w, h, { fill = CREAM, edge = CREAM_EDGE, r = 14, shadow = true } = {}) {
  if (shadow) {
    // one flat shadow tone, offset — a vector silhouette, never a blur
    roundRect(ctx, x + 3, y + 4, w, h, r);
    ctx.fillStyle = 'rgba(70, 45, 20, 0.18)';
    ctx.fill();
  }
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
}

export function text(ctx, str, x, y, { px = 16, colour = INK, align = 'left', weight = 600, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  setFont(ctx, px, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function fitPx(ctx, str, maxW, startPx, weight = 600) {
  let px = startPx;
  setFont(ctx, px, weight);
  while (px > 9 && ctx.measureText(str).width > maxW) {
    px -= 1;
    setFont(ctx, px, weight);
  }
  return px;
}

export function drawFitText(ctx, str, x, y, maxW, { px = 16, colour = INK, align = 'left', weight = 600 } = {}) {
  const use = fitPx(ctx, str, maxW, px, weight);
  text(ctx, str, x, y, { px: use, colour, align, weight });
}

export function wrapLines(ctx, str, maxW, px, weight = 500) {
  setFont(ctx, px, weight);
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > maxW && line !== '') {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== '') lines.push(line);
  return lines;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Deterministic per-instance variation: the same spot in the same frame always
// hashes the same, so stills stay reproducible while no two plants, bees or
// moths are stamped from one mould.
export function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// A halo of light: three nested translucent discs, largest faintest — layered
// flat vector light, never a gradient.
export function glowDiscs(ctx, x, y, r, rgb, alphas = [0.05, 0.07, 0.09]) {
  const scales = [1.9, 1.4, 1.0];
  scales.forEach((s, i) => {
    ellipse(ctx, x, y, r * s, r * s, `rgba(${rgb}, ${alphas[i]})`);
  });
}

// A pool of light gathered on the ground: three nested translucent ellipses.
export function lightPool(ctx, x, y, rx, ry, rgb, alpha) {
  ellipse(ctx, x, y, rx * 1.55, ry * 1.7, `rgba(${rgb}, ${alpha * 0.45})`);
  ellipse(ctx, x, y, rx * 1.18, ry * 1.25, `rgba(${rgb}, ${alpha * 0.7})`);
  ellipse(ctx, x, y, rx, ry, `rgba(${rgb}, ${alpha})`);
}

// Deepen the frame's edges in three flat steps so the garden sits inside a
// pool of light. Drawn over the scene, under every panel and line of text.
export function vignette(ctx, { night = false } = {}) {
  const rgb = night ? '5, 8, 26' : '58, 36, 14';
  ctx.save();
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(${rgb}, ${0.05 + i * 0.014})`;
    ctx.lineWidth = 16;
    ctx.strokeRect(8 + i * 15, 8 + i * 15, W - 16 - i * 30, H - 16 - i * 30);
  }
  ctx.restore();
}

// ---- the flowers -------------------------------------------------------------
// One procedural drawing per family shape, at any of the 5 growth stages.

export function drawFlower(ctx, x, soilY, flower, stage, { scale = 1, night = false, pop = 0 } = {}) {
  if (stage < 0) return;
  // every plant an individual: a hash of its spot leans the stem, turns the
  // bloom and swells or slims the whole plant a touch — same spot, same plant,
  // every render, so the stills stay deterministic
  const h1 = hash01(Math.round(x * 3.1 + soilY * 5.3 + stage * 7.7));
  const h2 = hash01(Math.round(x * 7.9 + soilY * 1.3 + stage * 3.1));
  const vs = scale * (0.93 + h1 * 0.14);
  const lean = (h2 - 0.5) * 9 * scale;
  const stemTop = soilY - [0, 12, 28, 40, 46][stage] * vs;
  const headX = x + lean * (stage >= 2 ? 1 : 0.4);
  ctx.save();
  // soil mound
  ellipse(ctx, x, soilY + 2, 20 * scale, 5 * scale, night ? '#3A3358' : '#8A6642');
  if (stage === 0) {
    ellipse(ctx, x, soilY - 2 * scale, 6 * scale, 4 * scale, night ? '#57507E' : '#6E4F30');
    ctx.restore();
    return;
  }
  // stem: a real curve, bowing with the lean
  ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
  ctx.lineWidth = 3 * vs;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, soilY);
  ctx.quadraticCurveTo(x + lean * 0.3 + 3 * vs, (soilY + stemTop) / 2, headX, stemTop);
  ctx.stroke();
  // two leaves at varied heights, angles and lengths along the stem
  ctx.fillStyle = night ? '#3F6B4C' : LEAF;
  const leafAt = (frac, side, len, ang) => {
    const ly = soilY - (soilY - stemTop) * frac;
    const lx = x + lean * frac * 0.8;
    ctx.beginPath();
    ctx.ellipse(lx + side * len * vs * 0.55, ly, len * vs, len * 0.42 * vs, side * ang, 0, Math.PI * 2);
    ctx.fill();
  };
  leafAt(0.30 + h1 * 0.12, -1, 6.2 + h2 * 2.4, 0.50 + h1 * 0.35);
  leafAt(0.54 + h2 * 0.12, 1, 5.4 + h1 * 2.6, 0.45 + h2 * 0.40);
  if (stage === 1) {
    ellipse(ctx, headX, stemTop, 4.4 * vs, 6 * vs, night ? '#4C7A57' : '#6FA85C');
    ctx.restore();
    return;
  }
  if (stage === 2) {
    ellipse(ctx, headX, stemTop - 2 * vs, 4 * vs, 7 * vs, night ? '#4C7A57' : '#6FA85C');
    ctx.restore();
    return;
  }
  const colour = flower.colour;
  if (stage >= 3) {
    // the bloom's own soft shadow, pooled on the bed behind and below the
    // head: it anchors the flower to its soil and gives the petals one
    // dark ground to read against, however busy the scene behind them is
    const shR = (stage === 4 ? 15 : 8) * vs;
    ellipse(ctx, x + lean * 0.6, soilY - 4 * vs, shR * 1.5, shR * 0.42, night ? 'rgba(10, 10, 28, 0.30)' : 'rgba(74, 44, 18, 0.26)');
  }
  if (stage === 3) {
    // closed bud, cupped by a sepal arc that follows the lean
    ctx.beginPath();
    ctx.ellipse(headX, stemTop - 4 * vs, 6 * vs, 9 * vs, lean * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
    ctx.lineWidth = 1.6 * vs;
    ctx.beginPath();
    ctx.moveTo(headX - 5 * vs, stemTop + 2 * vs);
    ctx.quadraticCurveTo(headX, stemTop - 12 * vs, headX + 5 * vs, stemTop + 2 * vs);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // stage 4: full bloom, drawn per family shape; pop swells it briefly
  const r = (15 + pop * 5) * vs;
  const cy = stemTop - 6 * vs;
  const rot = (h1 - 0.5) * 0.9;
  if (night && flower.night) {
    // moonlight halo: three flat translucent discs, no gradient
    ellipse(ctx, headX, cy, r * 3.4, r * 3.4, 'rgba(255, 244, 190, 0.07)');
    ellipse(ctx, headX, cy, r * 2.5, r * 2.5, 'rgba(255, 244, 190, 0.13)');
    ellipse(ctx, headX, cy, r * 1.7, r * 1.7, 'rgba(255, 244, 190, 0.16)');
  }
  ctx.fillStyle = colour;
  ctx.strokeStyle = 'rgba(70, 51, 42, 0.62)';
  ctx.lineWidth = 1.7 * vs;
  const shape = FAMILIES[flower.family].shape;
  if (shape !== 'spike') {
    // one soft shadow pooled behind the bloom head, so the ring of petals
    // reads as a single flower against whatever grows behind it
    ellipse(ctx, headX, cy + r * 0.18, r * 1.14, r * 1.04, night ? 'rgba(10, 10, 30, 0.26)' : 'rgba(74, 44, 18, 0.20)');
  }
  if (shape === 'daisy') {
    for (let i = 0; i < 8; i++) {
      const a = rot + (i / 8) * Math.PI * 2;
      const pr = r * (i % 2 === 0 ? 0.52 : 0.46);
      ctx.beginPath();
      ctx.ellipse(headX + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, pr, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ellipse(ctx, headX, cy, r * 0.42, r * 0.42, '#B97A1E');
    for (let i = 0; i < 3; i++) {
      const a = rot * 2 + i * 2.1;
      ellipse(ctx, headX + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, r * 0.07, r * 0.07, '#8A5A18');
    }
  } else if (shape === 'bell') {
    // three bells at staggered heights, wide flares, air between them
    [[-0.58, 2, 0.94], [0, -3.5, 1.06], [0.58, 2, 0.97]].forEach(([dx, dy, bs], bi) => {
      const bx = headX + dx * r;
      const by = cy + dy * vs;
      const br = r * bs;
      ctx.beginPath();
      ctx.moveTo(bx - br * 0.3, by - br * 0.52);
      ctx.quadraticCurveTo(bx - br * 0.38, by + br * 0.5, bx - br * 0.58, by + br * 0.74);
      ctx.lineTo(bx + br * 0.58, by + br * 0.74);
      ctx.quadraticCurveTo(bx + br * 0.38, by + br * 0.5, bx + br * 0.3, by - br * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (bi === 1) ellipse(ctx, bx - br * 0.18, by + br * 0.1, br * 0.13, br * 0.3, 'rgba(255,252,235,0.35)');
    });
    ellipse(ctx, headX, cy + r * 0.8, r * 0.18, r * 0.11, '#B97A1E');
  } else if (shape === 'puff') {
    for (let i = 0; i < 9; i++) {
      const a = rot + (i / 9) * Math.PI * 2;
      const d = r * 0.45 * (0.88 + hash01(Math.round(x + i * 13.7)) * 0.24);
      ellipse(ctx, headX + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.42, r * 0.42, colour);
    }
    ellipse(ctx, headX, cy, r * 0.55, r * 0.55, colour);
    ellipse(ctx, headX - r * 0.2, cy - r * 0.2, r * 0.16, r * 0.16, 'rgba(255,255,255,0.5)');
    ellipse(ctx, headX + r * 0.3, cy + r * 0.18, r * 0.09, r * 0.09, 'rgba(255,255,255,0.45)');
  } else if (shape === 'cup') {
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(headX + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.62, r * 0.4, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ellipse(ctx, headX, cy, r * 0.34, r * 0.34, '#5B3A29');
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2;
      ellipse(ctx, headX + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, r * 0.07, r * 0.07, ACCENT_FILL);
    }
  } else if (shape === 'spiral') {
    for (let ring = 0; ring < 3; ring++) {
      const rr = r * (1 - ring * 0.28);
      ctx.beginPath();
      ctx.arc(headX, cy, rr, rot * 2 + ring * 1.2, rot * 2 + ring * 1.2 + Math.PI * 1.55);
      ctx.lineWidth = r * 0.3;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
    ellipse(ctx, headX, cy, r * 0.2, r * 0.2, '#B97A1E');
  } else {
    // spike: a tower of small bells up a stem that follows the lean
    ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
    ctx.lineWidth = 2.4 * vs;
    ctx.beginPath();
    ctx.moveTo(x, soilY);
    ctx.quadraticCurveTo(x + lean * 0.5, (soilY + stemTop) / 2, headX, stemTop - 16 * vs);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const yy = stemTop - 2 * vs - i * 4.6 * vs;
      const side = i % 2 === 0 ? -1 : 1;
      const jx = (hash01(Math.round(x * 2.3 + i * 17.9)) - 0.5) * 2.4 * vs;
      ellipse(ctx, headX + side * 4.4 * vs + jx, yy, (4.6 - i * 0.28) * vs, (3.6 - i * 0.2) * vs, colour);
    }
    ellipse(ctx, headX, stemTop - 26 * vs, 4 * vs, 5 * vs, colour);
    ellipse(ctx, headX - 1.4 * vs, stemTop - 27.5 * vs, 1.5 * vs, 2 * vs, 'rgba(255,252,235,0.4)');
  }
  if (shape !== 'spike') {
    // the key light catches the bloom's upper left: one soft flat highlight
    ctx.save();
    ctx.translate(headX, cy);
    ctx.rotate(-0.5);
    ellipse(ctx, -r * 0.3, -r * 0.34, r * 0.44, r * 0.24, night ? 'rgba(255, 250, 220, 0.16)' : 'rgba(255, 252, 235, 0.20)');
    ctx.restore();
  }
  ctx.restore();
}

// ---- bees, moths, gardener ----------------------------------------------------

export function drawBee(ctx, x, y, { dir = 1, t = 0, scale = 1, rot = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(dir * scale, scale);
  const flap = Math.sin(t * 40);
  // legs: three little bent strokes under the body
  ctx.strokeStyle = 'rgba(70,51,42,0.75)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (const lx of [-4.5, 0, 4.5]) {
    ctx.beginPath();
    ctx.moveTo(lx, 5.2);
    ctx.lineTo(lx - 1.6, 9.2);
    ctx.stroke();
  }
  // wings: the ghost of the last beat, then two layered wings at this beat's
  // pose — each bee's t puts its wings somewhere different in the stroke
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-1, -8.8 - flap * 1.6, 7.4, 3.1, -0.5 - flap * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-1.6, -8 + flap * 1.8, 7, 3.4, -0.55 + flap * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(235, 242, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(3.4, -7.4 - flap * 1.4, 5.6, 2.7, 0.5 - flap * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // body: amber, with the stripes clipped inside its curve
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = ACCENT_FILL;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.fillRect(-5.4, -7.5, 3.2, 15);
  ctx.fillRect(1.2, -7.5, 3.2, 15);
  ctx.restore();
  // a soft sheen along the back, toward the light
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.clip();
  ellipse(ctx, -2.5, -4.6, 6.4, 2.6, 'rgba(255, 246, 200, 0.45)');
  ctx.restore();
  // stinger
  ctx.beginPath();
  ctx.moveTo(-9.4, -1.7);
  ctx.lineTo(-13.2, 0);
  ctx.lineTo(-9.4, 1.7);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(70,51,42,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // head: a dark cap at the front with one bright eye
  ellipse(ctx, 8.2, -0.4, 4.3, 4.6, INK);
  ellipse(ctx, 9.4, -1.9, 1.3, 1.3, '#FFF7E6');
  // antennae: two fine curves with dotted tips
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(9.5, -3.6);
  ctx.quadraticCurveTo(13, -8.5, 15.5, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8.2, -4.4);
  ctx.quadraticCurveTo(10.5, -10, 13.4, -10.6);
  ctx.stroke();
  ellipse(ctx, 15.5, -8, 1.2, 1.2, INK);
  ellipse(ctx, 13.4, -10.6, 1.2, 1.2, INK);
  ctx.restore();
}

export function drawMoth(ctx, x, y, { t = 0, scale = 1, rot = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  const flap = Math.sin(t * 22);
  for (const side of [-1, 1]) {
    // the ghost of the last beat, fainter and further open
    ctx.fillStyle = 'rgba(240, 238, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(side * 6.4, -1.4, 7.6, 3.8, side * (0.66 - flap * 0.3), 0, Math.PI * 2);
    ctx.fill();
    // hindwing: lower, smaller, a shade deeper
    ctx.fillStyle = 'rgba(214, 208, 245, 0.75)';
    ctx.beginPath();
    ctx.ellipse(side * 4.6, 2.4, 5.2, 2.8, side * (0.25 + flap * 0.2), 0, Math.PI * 2);
    ctx.fill();
    // forewing
    ctx.fillStyle = 'rgba(243, 240, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(side * 6.4, -2.2, 7.6, 3.9, side * (0.5 + flap * 0.35), 0, Math.PI * 2);
    ctx.fill();
    // one soft eyespot on each forewing
    ellipse(ctx, side * 8.8, -3.1, 1.7, 1.2, 'rgba(190, 180, 235, 0.8)');
  }
  // body: a soft segmented teardrop with a pale head
  ellipse(ctx, 0, 0, 3.3, 5.2, '#CFC8E8');
  ctx.strokeStyle = 'rgba(90, 80, 140, 0.5)';
  ctx.lineWidth = 1;
  for (const yy of [-1.8, 0.4, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(-2.6, yy);
    ctx.quadraticCurveTo(0, yy + 1.1, 2.6, yy);
    ctx.stroke();
  }
  ellipse(ctx, 0, -5.2, 2.1, 2.1, '#B9B0DE');
  ellipse(ctx, -0.7, -5.8, 0.7, 0.7, 'rgba(255,255,255,0.7)');
  // feathery antennae: a curved rib with three fine barbs
  ctx.strokeStyle = 'rgba(220, 214, 248, 0.9)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 1.2, -6.4);
    ctx.quadraticCurveTo(side * 4.4, -9.8, side * 7.4, -9.2);
    ctx.stroke();
    for (let b = 0; b < 3; b++) {
      const bx = side * (2.6 + b * 1.7);
      ctx.beginPath();
      ctx.moveTo(bx, -7.8 - b * 0.7);
      ctx.lineTo(bx + side * 0.8, -9.6 - b * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawTrail(ctx, points, { colour = ACCENT, alpha = 0.55, dash = [2, 7] } = {}) {
  if (points.length < 2) return;
  // one smooth curve through every point (Catmull-Rom carried by beziers),
  // so a flight reads as a single gliding line, never a zig-zag
  const pts = [points[0], ...points, points[points.length - 1]];
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < pts.length - 2; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2];
      ctx.bezierCurveTo(
        p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
        p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6,
        p2.x, p2.y,
      );
    }
  };
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  // the glow the path leaves hanging in the air
  trace();
  ctx.globalAlpha = alpha * 0.28;
  ctx.lineWidth = 6.5;
  ctx.stroke();
  // the dotted line itself
  trace();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 2.4;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
  // drifting pollen: dots of varied size sprinkled along the curve's length,
  // bowed a little above the straight line between stops, as if on the air
  const segLens = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const seg = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    segLens.push(seg);
    total += seg;
  }
  for (let d = 15; d < total - 6; d += 26) {
    let walk = d;
    let i = 0;
    while (walk > segLens[i]) { walk -= segLens[i]; i++; }
    const a = points[i];
    const b = points[i + 1];
    const f = segLens[i] === 0 ? 0 : walk / segLens[i];
    const px = a.x + (b.x - a.x) * f;
    const py = a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * 7;
    const hh = hash01(Math.round(px * 1.7 + py * 2.9));
    ctx.globalAlpha = alpha * (0.35 + hh * 0.5);
    ellipse(ctx, px, py, 1.4 + hh * 1.9, 1.4 + hh * 1.9, colour);
  }
  ctx.restore();
}

export function drawBadge(ctx, x, y, label, { fill = ACCENT_FILL, px = 17 } = {}) {
  setFont(ctx, px, 700);
  const w = ctx.measureText(label).width + 20;
  roundRect(ctx, x - w / 2 + 2, y - px * 0.95 + 3, w, px * 1.7, px * 0.85);
  ctx.fillStyle = 'rgba(70, 45, 20, 0.22)';
  ctx.fill();
  roundRect(ctx, x - w / 2, y - px * 0.95, w, px * 1.7, px * 0.85);
  ctx.fillStyle = fill;
  ctx.fill();
  roundRect(ctx, x - w / 2, y - px * 0.95, w, px * 1.7, px * 0.85);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  text(ctx, label, x, y + px * 0.36, { px, colour: INK, align: 'center', weight: 700 });
  return w;
}

export function drawGardener(ctx, x, soilY, { watering = false, scale = 1, hero = false } = {}) {
  ctx.save();
  ctx.translate(x, soilY);
  if (scale !== 1) ctx.scale(scale, scale);
  // legs + boots: rounded, planted a half-step apart
  ctx.fillStyle = '#7A4A35';
  roundRect(ctx, -11, -27, 8.6, 22, 3.5);
  ctx.fill();
  roundRect(ctx, 3.4, -26, 8.6, 21, 3.5);
  ctx.fill();
  ctx.fillStyle = '#4A3226';
  roundRect(ctx, -13.5, -7, 12.5, 6.5, 3);
  ctx.fill();
  roundRect(ctx, 2.5, -6, 13, 6.5, 3);
  ctx.fill();
  // far arm, resting at the hip
  ctx.strokeStyle = '#6E9450';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-13, -50);
  ctx.quadraticCurveTo(-20, -38, -14, -28);
  ctx.stroke();
  ellipse(ctx, -14, -27, 3.4, 3.4, '#F2C29B');
  // apron body, a stitched pocket, a red neckerchief
  roundRect(ctx, -15, -58, 30, 36, 8);
  ctx.fillStyle = '#7FA65C';
  ctx.fill();
  roundRect(ctx, -10, -50, 20, 22, 5);
  ctx.fillStyle = '#F2C14E';
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,51,42,0.35)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  roundRect(ctx, -6, -34, 12, 9, 3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#C2452D';
  ctx.beginPath();
  ctx.moveTo(-6, -57);
  ctx.lineTo(6, -57);
  ctx.lineTo(0, -48);
  ctx.closePath();
  ctx.fill();
  // head: hair swept under the hat, one eye, a small smile
  ellipse(ctx, 0, -73, 11.4, 10, '#8A5A33');
  ellipse(ctx, 0, -68, 10.2, 10.6, '#F2C29B');
  ellipse(ctx, 4.2, -68, 1.3, 1.6, INK);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(2.4, -63.5, 3.2, Math.PI * 0.15, Math.PI * 0.75);
  ctx.stroke();
  ctx.fillStyle = '#E8B84B';
  ctx.beginPath();
  ctx.ellipse(0, -79, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -84, 10, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, -3, -86, 3.4, 1.8, 'rgba(255,246,200,0.55)');
  // near arm: a green sleeve, then the hand on the can
  ctx.strokeStyle = '#7FA65C';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(12, -52);
  ctx.quadraticCurveTo(19, -47, 24, -43);
  ctx.stroke();
  ctx.strokeStyle = '#F2C29B';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(24, -43);
  ctx.lineTo(31, -39);
  ctx.stroke();
  ctx.save();
  ctx.translate(38, -36);
  ctx.rotate(watering ? 0.5 : 0.12);
  ctx.fillStyle = '#C96F4A';
  roundRect(ctx, -6, -10, 22, 16, 4);
  ctx.fill();
  roundRect(ctx, -3, -8, 7, 12, 2.5);
  ctx.fillStyle = 'rgba(255, 220, 190, 0.5)';
  ctx.fill();
  ctx.fillStyle = '#C96F4A';
  ctx.beginPath(); // spout
  ctx.moveTo(14, -4);
  ctx.lineTo(26, 4);
  ctx.lineTo(15, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C96F4A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(5, -12, 7, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (watering) {
    // the stream arcs out of the spout before it breaks into droplets
    ctx.strokeStyle = 'rgba(90, 160, 220, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(60, -20);
    ctx.quadraticCurveTo(68, -10, 69, 2);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const dx = 58 + (i % 3) * 7;
      const dy = -18 + Math.floor(i / 3) * 9 + (i % 2) * 3;
      ellipse(ctx, dx, dy, 2.2, 3.2, 'rgba(90,160,220,0.8)');
    }
    if (hero) {
      // the hero's stream caught mid-pour: a bright core inside the arc,
      // a longer spray of droplets, and the splash where it lands
      ctx.strokeStyle = 'rgba(190, 225, 250, 0.75)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(60, -21);
      ctx.quadraticCurveTo(67, -11, 68, 0);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const dx = 63 + (i % 3) * 6.5 + Math.floor(i / 3) * 2.5;
        const dy = -14 + Math.floor(i / 3) * 10 + (i % 2) * 4;
        ellipse(ctx, dx, dy, 1.8, 2.8, 'rgba(120, 185, 235, 0.85)');
      }
      ellipse(ctx, 69, 3.5, 7.5, 2.4, 'rgba(150, 200, 240, 0.5)');
      ellipse(ctx, 69, 3, 4, 1.5, 'rgba(220, 240, 255, 0.7)');
    }
  }
  ctx.restore();
}

export function drawHive(ctx, x, y, { night = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  // a domed cap over the stacked bands
  ctx.beginPath();
  ctx.ellipse(0, -45, 21.5, 9.5, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = night ? '#7A5F40' : '#D9A44A';
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,51,42,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = night ? '#6B543A' : '#C98F3D';
  for (let i = 0; i < 3; i++) {
    roundRect(ctx, -20 + i * 2, -46 + i * 14, 40 - i * 4, 12, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,51,42,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // the shade each band throws on the one below
    ctx.fillStyle = 'rgba(70,51,42,0.16)';
    ctx.fillRect(-17 + i * 2, -46 + i * 14 + 9.6, 34 - i * 4, 2.4);
    // and the light it catches along its top edge
    ctx.fillStyle = night ? 'rgba(255, 220, 150, 0.14)' : 'rgba(255, 240, 190, 0.30)';
    ctx.fillRect(-17 + i * 2, -46 + i * 14 + 1, 34 - i * 4, 1.8);
  }
  // the door: an arch, lamplit from inside after dark
  roundRect(ctx, -4.6, -19, 9.2, 11, 4.6);
  ctx.fillStyle = night ? '#FFD66B' : '#5B3A29';
  ctx.fill();
  if (night) ellipse(ctx, 0, -14.5, 1.6, 2.2, 'rgba(255, 250, 220, 0.85)');
  ctx.fillStyle = night ? '#57507E' : '#8A6642';
  ctx.fillRect(-16, 0, 4, 10);
  ctx.fillRect(12, 0, 4, 10);
  ctx.restore();
}

// ---- the painted stage ---------------------------------------------------------
// Two paintings hang behind the garden: golden-hour terraces by day, the
// moonflower terraces by night. The vector actors — keeper, bees, moths, the
// game's own blooms — play on top of them, and one wash of scene light plus
// the vignette settle painting and actors into a single world. If a painting
// has not loaded, the flat vector sky and terraces stand in, unchanged.

const BACKDROPS = { day: null, night: null };

export function setBackdrops({ day = null, night = null } = {}) {
  BACKDROPS.day = day;
  BACKDROPS.night = night;
}

export function backdropReady(night = false) {
  const img = night ? BACKDROPS.night : BACKDROPS.day;
  return !!(img && img.complete && img.naturalWidth > 0);
}

const STAGE = { x: 236, y: 104, w: W - 236, h: 596 };

export function drawBackdrop(ctx, { night = false } = {}) {
  const img = night ? BACKDROPS.night : BACKDROPS.day;
  ctx.save();
  roundRect(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, 18);
  ctx.clip();
  ctx.drawImage(img, STAGE.x, STAGE.y, STAGE.w, STAGE.h);
  // one light over the whole stage: warm gold by day, a cool moonwash by night
  ctx.fillStyle = night ? 'rgba(16, 24, 66, 0.10)' : 'rgba(255, 178, 74, 0.05)';
  ctx.fillRect(STAGE.x, STAGE.y, STAGE.w, STAGE.h);
  ctx.restore();
  // a keyline in the panel colours, so the stage sits in the page like a card
  roundRect(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, 18);
  ctx.lineWidth = 2;
  ctx.strokeStyle = night ? '#4A5A8E' : CREAM_EDGE;
  ctx.stroke();
}

// ---- the garden base -----------------------------------------------------------

export function drawSky(ctx, { night = false, weather = 0 } = {}) {
  // flat vector bands: one sky tone, one horizon tone, no gradients anywhere
  ctx.fillStyle = night ? '#141C3E' : '#AEE1F2';
  ctx.fillRect(0, 0, W, 240);
  ctx.fillStyle = night ? '#232C52' : '#DDF0E4';
  ctx.fillRect(0, 168, W, 72);
  if (night) {
    ctx.fillStyle = '#F5EFE0';
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 197) % 1240) + 20;
      const sy = ((i * 89) % 130) + 8;
      ctx.globalAlpha = 0.35 + ((i * 13) % 10) / 18;
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
    // moonlight: a layered halo round the moon, and a cool wash pooled along
    // the horizon where the light lands
    glowDiscs(ctx, 1170, 52, 30, '228, 238, 255', [0.05, 0.07, 0.10]);
    ellipse(ctx, 640, 232, 720, 55, 'rgba(150, 170, 255, 0.05)');
    ellipse(ctx, 1170, 52, 30, 30, '#F5EFE0');
    ellipse(ctx, 1158, 44, 26, 26, '#141C3E');
  } else {
    // golden-hour key light: layered glow round the sun, warmth pooled along
    // the horizon, then the sun itself — two flat discs, low over the hills
    glowDiscs(ctx, 120, 126, 27, '255, 205, 95', [0.06, 0.09, 0.13]);
    ellipse(ctx, 640, 234, 720, 58, 'rgba(255, 196, 100, 0.10)');
    ellipse(ctx, 120, 126, 40, 40, 'rgba(255, 214, 107, 0.35)');
    ellipse(ctx, 120, 126, 22, 22, '#FFD66B');
    ellipse(ctx, 113, 119, 7, 7, 'rgba(255, 250, 220, 0.65)');
    // clouds in the visible sky band, each with a soft shaded belly
    for (const [cx, cy, s] of [[360, 122, 0.9], [720, 112, 0.7], [1030, 128, 1.0]]) {
      ellipse(ctx, cx + 2 * s, cy + 8 * s, 32 * s, 10 * s, 'rgba(168, 205, 228, 0.45)');
      ellipse(ctx, cx, cy, 34 * s, 13 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx + 24 * s, cy + 3 * s, 24 * s, 10 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx - 26 * s, cy + 4 * s, 22 * s, 9 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx - 8 * s, cy - 5 * s, 18 * s, 7 * s, 'rgba(255,255,255,0.9)');
    }
    if (weather === 3 || weather === 5) {
      ctx.fillStyle = 'rgba(120, 130, 150, 0.35)';
      ctx.fillRect(0, 0, W, 150);
    }
  }
  // distant hills
  ctx.fillStyle = night ? '#232C52' : '#A9CBA0';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(240, 140, 520, 196);
  ctx.quadraticCurveTo(820, 244, 1060, 186);
  ctx.quadraticCurveTo(1180, 160, 1280, 196);
  ctx.lineTo(1280, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();
}

export function drawTerraces(ctx, { night = false } = {}) {
  for (let t = 0; t < 4; t++) {
    const y = TERRACE_Y[t];
    // stone retaining wall
    ctx.fillStyle = night ? '#3B3A5E' : '#C9B18C';
    roundRect(ctx, GARDEN_X - 14, y + 62, GARDEN_W + 28, 26, 6);
    ctx.fill();
    // the light the wall's cap catches
    ctx.fillStyle = night ? 'rgba(200, 215, 255, 0.10)' : 'rgba(255, 246, 214, 0.35)';
    ctx.fillRect(GARDEN_X - 8, y + 63.5, GARDEN_W + 16, 2.2);
    ctx.fillStyle = night ? 'rgba(255,255,255,0.06)' : 'rgba(70,51,42,0.10)';
    for (let sx = 0; sx < 9; sx++) ctx.fillRect(GARDEN_X + 30 + sx * 112, y + 66, 3, 18);
    // grass lip, with a bright worn line along its top edge
    ctx.fillStyle = night ? '#2E4A3E' : '#79A85E';
    roundRect(ctx, GARDEN_X - 14, y - 30, GARDEN_W + 28, 20, 9);
    ctx.fill();
    ctx.fillStyle = night ? 'rgba(190, 230, 200, 0.10)' : 'rgba(240, 255, 205, 0.38)';
    roundRect(ctx, GARDEN_X - 10, y - 29, GARDEN_W + 20, 3.4, 1.7);
    ctx.fill();
    // soil bed: flat fill with one flat shadow strip along the base
    ctx.fillStyle = night ? '#453658' : '#8A6642';
    roundRect(ctx, GARDEN_X - 8, y - 12, GARDEN_W + 16, 78, 10);
    ctx.fill();
    ctx.fillStyle = night ? '#382C4C' : '#7A5638';
    roundRect(ctx, GARDEN_X - 8, y + 44, GARDEN_W + 16, 22, 10);
    ctx.fill();
    // plot patches
    for (let c = 0; c < PLOTS_PER_TERRACE; c++) {
      const p = plotPos(t * PLOTS_PER_TERRACE + c);
      ctx.fillStyle = night ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.13)';
      roundRect(ctx, p.x - 52, y + 44, 104, 22, 9);
      ctx.fill();
    }
  }
}

export function drawPlots(ctx, state, { night = false, popped = new Set(), popScale = new Map(), lush = 1 } = {}) {
  const painted = backdropReady(night);
  state.plots.forEach((plot, idx) => {
    const p = plotPos(idx);
    if (painted) {
      // every plot gets its own bed on the painted stage: a soft mound of
      // soil in the painting's own tones, shadowed at its base, so a plant
      // reads as planted IN the painted garden — never pasted in front of
      // it, and never rooted in sky where a terrace tread has ended
      ellipse(ctx, p.x, p.soilY + 5, night ? 52 : 57, 11, night ? 'rgba(12, 10, 30, 0.40)' : 'rgba(80, 52, 26, 0.42)');
      ellipse(ctx, p.x, p.soilY + 2.5, night ? 43 : 47, 8.5, night ? '#1F2A3E' : '#77552F');
      ellipse(ctx, p.x, p.soilY, night ? 35 : 38, 6.5, night ? '#2C3D59' : '#8A6642');
      ellipse(ctx, p.x - 8, p.soilY - 1.5, 22, 3.4, night ? 'rgba(190, 200, 255, 0.13)' : 'rgba(255, 240, 200, 0.20)');
    }
    if (plot.variety < 0) return;
    const flower = FLOWERS[plot.variety];
    const stage = stageOf(plot);
    const sc = night ? 1.3 : lush;
    if (stage >= 4) {
      // a pool of light gathers on the soil under every open bloom — warm
      // gold by day; at night the moonflowers pool moonlight, the rest sit
      // in a faint cool wash
      if (night) {
        lightPool(ctx, p.x, p.soilY + 4, 42, 8, flower.night ? '255, 240, 190' : '165, 180, 255', flower.night ? 0.13 : 0.08);
      } else {
        lightPool(ctx, p.x, p.soilY + 4, 44 * lush, 8, '255, 213, 120', lush > 1 ? 0.17 : 0.13);
      }
    }
    if (painted && stage >= 3) {
      // a breath of backlight behind every opening bloom: the backdrop is
      // mist and hush, so the game's own flowers wear a soft halo of the
      // scene's light and stand as the brightest living things on stage
      glowDiscs(ctx, p.x, p.soilY - 50 * sc, 23, night ? '205, 214, 255' : '255, 238, 190', [0.05, 0.08, 0.11]);
    }
    const isPop = popped.has(idx);
    drawFlower(ctx, p.x, p.soilY, flower, stage, {
      night,
      scale: sc,
      pop: isPop ? (popScale.get(idx) ?? 0.5) : 0,
    });
    if (isPop) {
      ctx.save();
      ctx.strokeStyle = ACCENT_FILL;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.soilY - 52, 24 + (popScale.get(idx) ?? 0.5) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // moisture drops under thirsty plants
    if (!night && plot.variety >= 0 && plot.moisture === 0) {
      text(ctx, 'dry!', p.x, p.soilY + 20, { px: 11, colour: DANGER, align: 'center', weight: 700 });
    }
  });
}

// ---- top HUD: title, day, weather, score, calendar -----------------------------

export function drawTopBar(ctx, state, { night = false } = {}) {
  const dayShown = Math.min(state.day, TOTAL_DAYS);
  const season = seasonOf(dayShown);
  card(ctx, 16, 10, 300, 50);
  text(ctx, 'BLOOMLINE', 34, 44, { px: 27, colour: INK, weight: 700 });
  drawFitText(ctx, 'the bee-kept garden', 192, 44, 112, { px: 12.5, colour: INK_SOFT, weight: 500 });

  card(ctx, 330, 10, 268, 50);
  text(ctx, `DAY ${dayShown} OF ${TOTAL_DAYS}`, 348, 33, { px: 17, weight: 700 });
  text(ctx, `${SEASONS[season]} · week ${Math.floor(((dayShown - 1) % 24) / 7) + 1} of the season`, 348, 53, { px: 12.5, colour: INK_SOFT, weight: 500 });

  const weather = WEATHERS[state.weather];
  card(ctx, 612, 10, 300, 50, weather.grounded ? { fill: '#F3E2D8', edge: '#D9A58C' } : {});
  text(ctx, weather.name.toUpperCase(), 630, 33, { px: 17, weight: 700, colour: weather.grounded ? DANGER : INK });
  drawFitText(ctx, weather.note, 630, 53, 268, { px: 12.5, colour: INK_SOFT, weight: 500 });

  card(ctx, 926, 10, 338, 50, { fill: '#FFF1CF', edge: '#E3B34E' });
  text(ctx, `SCORE ${totalScore(state).toLocaleString('en-US')}`, 944, 33, { px: 19, weight: 700 });
  text(ctx, `${state.pence} pence in the purse`, 944, 53, { px: 12.5, colour: INK_SOFT, weight: 500 });
  const nextFair = FAIRS[state.fairHistory.length];
  if (nextFair) {
    const fairDay = (state.fairHistory.length + 1) * 8;
    text(ctx, `next fair in ${Math.max(0, fairDay - state.day + 1)}d`, 1252, 33, { px: 13, align: 'right', weight: 700, colour: ACCENT });
    text(ctx, `needs ${nextFair.need}`, 1252, 53, { px: 12, align: 'right', colour: INK_SOFT, weight: 500 });
  }
}

export function drawCalendar(ctx, state, { night = false } = {}) {
  const x0 = 16;
  const y = 70;
  const w = W - 32;
  card(ctx, x0, y, w, 30, { fill: night ? NIGHT_CARD : CREAM, edge: night ? '#4A5A8E' : CREAM_EDGE, shadow: false });
  const seasonColours = ['#A8D8A8', '#F2C14E', '#E8863C', '#B8CCE8'];
  const cellW = (w - 16) / TOTAL_DAYS;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const cx = x0 + 8 + (d - 1) * cellW;
    ctx.fillStyle = seasonColours[seasonOf(d)];
    ctx.globalAlpha = d <= state.day ? 0.95 : 0.35;
    ctx.fillRect(cx, y + 6, Math.max(2, cellW - 1.6), 8);
    ctx.globalAlpha = 1;
    if (d % 8 === 0) {
      // fair flag
      ctx.fillStyle = ACCENT;
      ctx.fillRect(cx + cellW / 2 - 0.8, y + 15, 1.6, 6);
      ctx.beginPath();
      ctx.moveTo(cx + cellW / 2 + 0.8, y + 15);
      ctx.lineTo(cx + cellW / 2 + 6.4, y + 17.6);
      ctx.lineTo(cx + cellW / 2 + 0.8, y + 20.2);
      ctx.closePath();
      ctx.fill();
    }
  }
  const todayX = x0 + 8 + (Math.min(state.day, TOTAL_DAYS) - 1) * cellW + cellW / 2;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(todayX - 5, y + 24);
  ctx.lineTo(todayX + 5, y + 24);
  ctx.lineTo(todayX, y + 29);
  ctx.closePath();
  ctx.fill();
  for (let s = 0; s < 4; s++) {
    const sx = x0 + 10 + s * DAYS_PER_SEASON * cellW;
    text(ctx, SEASONS[s].toUpperCase(), sx, y + 27, {
      px: 9.5, colour: night ? '#B9C4E8' : INK_SOFT, weight: 700,
    });
  }
}

// ---- shared scene pieces -------------------------------------------------------

function drawTerraceLabels(ctx, { night = false, shift = {} } = {}) {
  for (let t = 0; t < 4; t++) {
    // the label rides 81px above its row's soil line — on the painted stage
    // that line is the probed one, read at the label's own end of the row
    const y = soilAt(t, 1) - 66;
    // indented past the gardener, who stands at the left end of Hivebank —
    // the day frame's hero keeper stands taller, so his two terraces'
    // names shift further right to stay clear of his hat and his can
    const dx = shift[t] ?? 0;
    if (backdropReady(night)) {
      // over a painting the names need a quiet patch of page to sit on: a
      // translucent slip in the panel colours behind the whole label line
      setFont(ctx, 12.5, 700);
      const nameW = ctx.measureText(TERRACES[t].name.toUpperCase()).width;
      setFont(ctx, 11.5, 500);
      const noteW = ctx.measureText(`· ${TERRACES[t].note}`).width;
      roundRect(ctx, GARDEN_X + 70 + dx, y - 33, nameW + noteW + 22, 27, 8);
      ctx.fillStyle = night ? 'rgba(20, 26, 54, 0.58)' : 'rgba(255, 247, 230, 0.62)';
      ctx.fill();
    }
    text(ctx, TERRACES[t].name.toUpperCase(), GARDEN_X + 78 + dx, y - 15, {
      px: 12.5, colour: night ? '#C9D4F2' : '#3E5A34', weight: 700,
    });
    setFont(ctx, 12.5, 700);
    const nw = ctx.measureText(TERRACES[t].name.toUpperCase()).width;
    text(ctx, `· ${TERRACES[t].note}`, GARDEN_X + 84 + nw + dx, y - 15, {
      px: 11.5, colour: night ? '#8FA0CC' : '#5E7A52', weight: 500,
    });
  }
}

export function drawJar(ctx, x, y, fill01, { h = 44, label = '' } = {}) {
  const w = 30;
  ctx.save();
  // honey fill
  ctx.beginPath();
  roundRect(ctx, x - w / 2 + 3, y - h + 6 + (h - 12) * (1 - fill01), w - 6, (h - 12) * fill01, 5);
  ctx.fillStyle = '#E8A41C';
  ctx.fill();
  // glass
  roundRect(ctx, x - w / 2, y - h, w, h, 7);
  ctx.strokeStyle = 'rgba(70,51,42,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  roundRect(ctx, x - w / 2, y - h, w, h, 7);
  ctx.fill();
  // lid
  ctx.fillStyle = '#8A6642';
  roundRect(ctx, x - w / 2 - 2, y - h - 6, w + 4, 8, 3);
  ctx.fill();
  if (label) text(ctx, label, x, y + 13, { px: 9.5, colour: INK_SOFT, align: 'center', weight: 600 });
  ctx.restore();
}

function drawSidePanel(ctx, state, { hand = 'water', flight = null, market = 0 } = {}) {
  // SEED POUCH
  card(ctx, 16, 116, 220, 176);
  text(ctx, 'SEED POUCH', 32, 140, { px: 15, weight: 700 });
  const owned = Object.entries(state.seeds).filter(([, c]) => c > 0).slice(0, 5);
  if (owned.length === 0) text(ctx, 'empty — buy from the market', 32, 164, { px: 12, colour: INK_SOFT, weight: 500 });
  owned.forEach(([key, count], i) => {
    const f = FLOWERS[Number(key)];
    const y = 164 + i * 19;
    ellipse(ctx, 40, y - 4, 6, 6, f.colour);
    drawFitText(ctx, f.name, 54, y, 128, { px: 12.5, weight: 600 });
    text(ctx, `x${count}`, 226, y, { px: 12.5, align: 'right', weight: 700 });
  });
  // the market row: any of the 36 varieties, cycled with M, bought with B
  const mf = FLOWERS[market];
  ctx.fillStyle = '#F1E4C8';
  roundRect(ctx, 28, 252, 196, 30, 8);
  ctx.fill();
  ellipse(ctx, 42, 267, 6, 6, mf.colour);
  drawFitText(ctx, mf.name, 54, 271, 118, { px: 11.5, weight: 700 });
  text(ctx, `${mf.seed}p · B buys`, 216, 271, { px: 10.5, align: 'right', colour: ACCENT, weight: 700 });
  // IN HAND
  card(ctx, 16, 304, 220, 92, hand === 'water' ? { fill: '#EAF3FB', edge: '#9FC3E8' } : {});
  text(ctx, 'IN HAND', 32, 328, { px: 15, weight: 700 });
  const hands = [['seed', 'Seed Hand'], ['water', 'Watering Can'], ['shears', 'Shears']];
  hands.forEach(([id, label], i) => {
    const y = 352 + i * 0; // single row of chips below instead
    void y;
    const x = 32 + i * 68;
    const active = hand === id;
    roundRect(ctx, x, 340, 62, 40, 9);
    ctx.fillStyle = active ? ACCENT_FILL : '#F1E4C8';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = active ? INK : CREAM_EDGE;
    ctx.stroke();
    drawFitText(ctx, label.split(' ')[0].toUpperCase(), x + 31, 358, 56, { px: 11, align: 'center', weight: 700 });
    drawFitText(ctx, label.split(' ').slice(1).join(' ') || '·', x + 31, 373, 56, { px: 9.5, align: 'center', colour: INK_SOFT, weight: 600 });
  });
  if (hand === 'water') text(ctx, 'the watering can, ready', 32, 390, { px: 11.5, colour: '#3E6EA8', weight: 600 });
  // HARVEST BASKET
  card(ctx, 16, 408, 220, 128);
  text(ctx, 'HARVEST BASKET', 32, 432, { px: 15, weight: 700 });
  text(ctx, `${state.bouquets.length} bouquets cut`, 32, 456, { px: 13, weight: 600 });
  const famCounts = {};
  for (const b of state.bouquets) famCounts[FLOWERS[b.variety].family] = (famCounts[FLOWERS[b.variety].family] || 0) + 1;
  const famShown = Object.entries(famCounts).slice(0, 3);
  famShown.forEach(([fam, count], i) => {
    const y = 476 + i * 15;
    ellipse(ctx, 40, y - 4, 5.4, 5.4, FAMILIES[fam].colour);
    text(ctx, `${FAMILIES[fam].name} x${count}`, 54, y, { px: 12, weight: 500 });
  });
  const jarTotal = Object.values(state.jars).reduce((a, b) => a + b, 0);
  text(ctx, `${jarTotal} honey jar${jarTotal === 1 ? '' : 's'} in the pantry`, 32, 476 + famShown.length * 15 + 12, { px: 12, colour: INK_SOFT, weight: 600 });
  // THE HIVES
  card(ctx, 16, 548, 220, 130);
  text(ctx, 'THE HIVES', 32, 572, { px: 15, weight: 700 });
  const bees = 6 + (state.toolsOwned[3] ? 2 : 0);
  text(ctx, `${bees} bees on the wing`, 32, 596, { px: 13, weight: 600 });
  if (flight) {
    text(ctx, `${flight.visits.length} blooms visited today`, 32, 618, { px: 12.5, weight: 500 });
    text(ctx, `chain peak x${chainMult(flight.chainPeak)}`, 32, 638, { px: 12.5, weight: 700, colour: ACCENT });
    text(ctx, `+${flight.points} points in the full flight`, 32, 658, { px: 12.5, weight: 500 });
  } else {
    text(ctx, 'gates closed — press SPACE', 32, 618, { px: 12.5, colour: INK_SOFT, weight: 500 });
  }
}

// ---- FRAME 1: day action --------------------------------------------------------

export function renderDayScene(ctx, state, scene = {}) {
  setStagingMode('day');
  const flight = scene.flight ?? state.lastFlight;
  const poppedCount = scene.poppedCount ?? (flight ? flight.visits.length : 0);
  const popped = new Set();
  const popScale = new Map();
  if (flight) {
    flight.visits.slice(0, poppedCount).forEach((v, i) => {
      popped.add(v.plot);
      popScale.set(v.plot, i === poppedCount - 1 ? 0.9 : 0.45);
    });
  }
  if (backdropReady(false)) drawBackdrop(ctx);
  else {
    drawSky(ctx, { weather: state.weather });
    drawTerraces(ctx);
  }
  drawPlots(ctx, state, { popped, popScale, lush: 1.6 });
  drawTerraceLabels(ctx, { shift: { 0: 150, 1: 150 } });
  // hives on Hivebank's right end, gardener at its left, can in hand — both
  // standing on the staged soil of the terrace they belong to
  const hiveSoil = soilAt(1, PLOTS_PER_TERRACE - 1);
  glowDiscs(ctx, 1228, hiveSoil - 26, 30, '255, 205, 110', [0.04, 0.06, 0.08]);
  drawHive(ctx, 1228, hiveSoil);
  // the keeper, hero scale — two terraces tall, standing on Hivebank's path
  // in the golden light, his can mid-pour onto the plot beside him
  const keeperSoil = soilAt(1, 0);
  glowDiscs(ctx, 330, keeperSoil - 86, 60, '255, 205, 110', [0.05, 0.07, 0.09]);
  drawGardener(ctx, 282, keeperSoil, { watering: scene.hand === 'water' || !scene.hand, scale: 2.55, hero: true });
  // his bees swarm round him — over his hat, his can and the first Hivebank
  // blooms he is watering, each at its own tilt and wing-beat
  const swarmDy = keeperSoil - (TERRACE_Y[1] + 66);
  const swarm = [
    [352, 196, 1, 0.4, 1.3, -0.15], [408, 238, -1, 1.9, 1.45, 0.1],
    [330, 292, 1, 3.1, 1.2, 0.18], [462, 286, -1, 0.8, 1.38, -0.08],
    [392, 168, 1, 2.4, 1.15, -0.2], [505, 330, -1, 1.2, 1.28, 0.14],
    [300, 246, -1, 2.8, 1.22, 0.06],
  ];
  swarm.forEach(([bx, by, dir, t, sc, rot]) => drawBee(ctx, bx, by + swarmDy, { dir, t, scale: sc, rot }));
  if (flight && poppedCount > 0) {
    // the bloomline the bees walked, dotted in amber
    const path = flight.visits.slice(0, poppedCount).map((v) => {
      const p = plotPos(v.plot);
      return { x: p.x, y: p.soilY - 56 };
    });
    drawTrail(ctx, [{ x: 1228, y: hiveSoil - 56 }, ...path]);
    // chain tier badges on the first pop of each tier, and on the latest pop
    const badgeAt = new Map();
    flight.visits.slice(0, poppedCount).forEach((v) => {
      if (v.mult >= 2 && !badgeAt.has(v.mult)) badgeAt.set(v.mult, v);
    });
    for (const [mult, v] of badgeAt) {
      const p = plotPos(v.plot);
      drawBadge(ctx, p.x, p.soilY - 96, `x${mult}`, { px: 16 });
    }
    const last = flight.visits[poppedCount - 1];
    if (last && last.mult >= 2) {
      const p = plotPos(last.plot);
      drawBadge(ctx, p.x + 34, p.soilY - 78, `x${last.mult}`, { px: 19, fill: '#FFCF4D' });
      // the latest pop caught mid-burst at the top chain tier: sparkles
      // radiating off the bloom, loose petals and nectar glints in the air
      const bx = p.x;
      const by = p.soilY - 72;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 147, 12, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        const r0 = 30 + (i % 2) * 5;
        const r1 = r0 + 9 + (i % 3) * 3;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * r0, by + Math.sin(a) * r0 * 0.82);
        ctx.lineTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1 * 0.82);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.13 + 0.7;
        const d = 40 + (i % 3) * 9;
        ellipse(ctx, bx + Math.cos(a) * d, by + Math.sin(a) * d * 0.8, 2.4, 2.4, 'rgba(255, 182, 39, 0.9)');
      }
      // a four-point glint star at the burst's heart
      ctx.fillStyle = 'rgba(255, 246, 200, 0.95)';
      ctx.beginPath();
      ctx.moveTo(bx, by - 13);
      ctx.quadraticCurveTo(bx + 2.6, by - 2.6, bx + 13, by);
      ctx.quadraticCurveTo(bx + 2.6, by + 2.6, bx, by + 13);
      ctx.quadraticCurveTo(bx - 2.6, by + 2.6, bx - 13, by);
      ctx.quadraticCurveTo(bx - 2.6, by - 2.6, bx, by - 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // floating points on the last three pops, high above the badge line —
    // each with a small nectar glint still hanging in the air beside it
    flight.visits.slice(Math.max(0, poppedCount - 3), poppedCount).forEach((v) => {
      const p = plotPos(v.plot);
      text(ctx, `+${v.points}`, p.x, p.soilY - 120, { px: 15, colour: ACCENT, align: 'center', weight: 700 });
      ctx.save();
      ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
      const gx = p.x + 15;
      const gy = p.soilY - 92;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 6);
      ctx.quadraticCurveTo(gx + 1.4, gy - 1.4, gx + 6, gy);
      ctx.quadraticCurveTo(gx + 1.4, gy + 1.4, gx, gy + 6);
      ctx.quadraticCurveTo(gx - 1.4, gy + 1.4, gx - 6, gy);
      ctx.quadraticCurveTo(gx - 1.4, gy - 1.4, gx, gy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    // bees: two resting on recent pops — each tilted its own way, wings at
    // its own beat — two more working the burst, and one mid-flight, nose
    // along the climb to the next
    const beeSpots = flight.visits.slice(Math.max(0, poppedCount - 2), poppedCount);
    beeSpots.forEach((v, i) => {
      const p = plotPos(v.plot);
      drawBee(ctx, p.x + 16, p.soilY - 62, {
        dir: i % 2 === 0 ? 1 : -1, t: i * 1.7,
        rot: i % 2 === 0 ? -0.14 : 0.12, scale: 1.28 + i * 0.08,
      });
    });
    if (last) {
      const p = plotPos(last.plot);
      drawBee(ctx, p.x - 52, p.soilY - 96, { dir: 1, t: 2.2, scale: 1.34, rot: -0.18 });
      drawBee(ctx, p.x + 58, p.soilY - 44, { dir: -1, t: 0.9, scale: 1.22, rot: 0.16 });
    }
    const next = flight.visits[poppedCount];
    if (next) {
      const a = plotPos(last.plot);
      const b = plotPos(next.plot);
      const dir = b.x > a.x ? 1 : -1;
      const tilt = Math.max(-0.42, Math.min(0.42, (b.soilY - a.soilY) * 0.004)) * dir;
      drawBee(ctx, (a.x + b.x) / 2, (a.soilY + b.soilY) / 2 - 66, { dir, t: 0.6, rot: tilt, scale: 1.32 });
      drawTrail(ctx, [{ x: a.x, y: a.soilY - 56 }, { x: (a.x + b.x) / 2, y: (a.soilY + b.soilY) / 2 - 66 }], { alpha: 0.35 });
    }
  }
  // the grade: one warm breath of golden-hour light over painting and actors
  // alike, so nothing on the stage reads pasted
  ctx.fillStyle = 'rgba(255, 190, 84, 0.04)';
  ctx.fillRect(0, 0, W, H);
  vignette(ctx);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSidePanel(ctx, state, { hand: scene.hand ?? 'water', flight, market: scene.market ?? 0 });
  // bottom bar: the live chain maths
  card(ctx, GARDEN_X, 700, GARDEN_W, 84, { fill: '#FFF1CF', edge: '#E3B34E' });
  if (flight && poppedCount > 0) {
    const last = flight.visits[poppedCount - 1];
    const flower = FLOWERS[last.variety];
    drawBadge(ctx, GARDEN_X + 74, 742, `CHAIN ${poppedCount}`, { px: 20, fill: ACCENT_FILL });
    const line = `${poppedCount} BLOOMS POLLINATED · LAST POP: ${flower.name.toUpperCase()} NECTAR ${flower.nectar + (flower.season === seasonOf(state.day) ? 1 : 0)} x CHAIN x${last.mult} = ${last.points}`;
    drawFitText(ctx, line, GARDEN_X + 168, 736, GARDEN_W - 190, { px: 17, weight: 700 });
    const soFar = flight.visits.slice(0, poppedCount).reduce((a, v) => a + v.points, 0);
    text(ctx, `${soFar} points banked so far this flight · the chain pays x2 at 4, x4 at 8, x8 at 16 — plant in rows and let it run`, GARDEN_X + 168, 762, { px: 13, colour: INK_SOFT, weight: 500 });
  } else {
    text(ctx, 'Release the bees and watch the chain climb: x2 at 4 blooms, x4 at 8, x8 at 16.', GARDEN_X + 24, 748, { px: 16, weight: 600 });
  }
}

// ---- FRAME 2: night bloom -------------------------------------------------------

export function renderNightScene(ctx, state, report = state.lastNight) {
  setStagingMode('night');
  if (backdropReady(true)) drawBackdrop(ctx, { night: true });
  else {
    drawSky(ctx, { night: true });
    drawTerraces(ctx, { night: true });
  }
  // fireflies over the beds: flat dots at fixed, deterministic spots, each
  // its own size and brightness, the brightest wearing a faint halo
  for (let i = 0; i < 16; i++) {
    const fx = 290 + ((i * 173) % 930);
    const fy = 168 + ((i * 97) % 470);
    const fh = hash01(i * 3.7 + 11.3);
    if (fh > 0.55) ellipse(ctx, fx, fy, 5.5, 5.5, 'rgba(255, 230, 150, 0.10)');
    ellipse(ctx, fx, fy, 1.7 + fh * 1.6, 1.7 + fh * 1.6, `rgba(255, 230, 150, ${0.5 + fh * 0.35})`);
  }
  drawPlots(ctx, state, { night: true });
  drawTerraceLabels(ctx, { night: true });
  // warm honey light spills from the hive across its end of Hivebank,
  // standing on Hivebank's staged soil at the garden's right end
  const hiveSoil = soilAt(1, PLOTS_PER_TERRACE - 1);
  glowDiscs(ctx, 1228, hiveSoil - 26, 30, '255, 190, 90', [0.05, 0.08, 0.12]);
  drawHive(ctx, 1228, hiveSoil, { night: true });
  // moths drift between the moonflowers on pale dotted arcs
  const moonIdx = state.plots
    .map((p, i) => (isBlooming(p) && FLOWERS[p.variety].night ? i : -1))
    .filter((i) => i >= 0);
  if (moonIdx.length > 1) {
    const pts = moonIdx.map((i) => {
      const p = plotPos(i);
      return { x: p.x, y: p.soilY - 58 };
    });
    drawTrail(ctx, pts, { colour: '#D8D4F5', alpha: 0.5, dash: [2, 8] });
    for (let m = 0; m < Math.min(5, moonIdx.length); m++) {
      const a = pts[m];
      const b = pts[(m + 1) % pts.length];
      drawMoth(ctx, (a.x + b.x) / 2, (a.y + b.y) / 2 - 14 - (m % 3) * 6, {
        t: m * 1.3, rot: Math.sin(m * 2.1) * 0.22, scale: 0.92 + (m % 3) * 0.08,
      });
    }
  }
  moonIdx.slice(0, 3).forEach((i) => {
    const p = plotPos(i);
    drawMoth(ctx, p.x + 14, p.soilY - 64, { t: i, rot: Math.sin(i * 1.9) * 0.18 });
  });
  // repaint the terrace names last: a resting moth must never hide one
  drawTerraceLabels(ctx, { night: true });
  // the grade: one cool breath of moonlight over painting and actors alike
  ctx.fillStyle = 'rgba(40, 56, 130, 0.05)';
  ctx.fillRect(0, 0, W, H);
  vignette(ctx, { night: true });
  drawTopBar(ctx, state, { night: true });
  drawCalendar(ctx, state, { night: true });
  // left column: the per-terrace night reports
  text(ctx, `NIGHT OF DAY ${state.day - 1}`, 16, 140, { px: 19, colour: NIGHT_INK, weight: 700 });
  if (report) {
    report.terraces.forEach((r, t) => {
      const y = 152 + t * 118;
      card(ctx, 16, y, 220, 106, { fill: NIGHT_CARD, edge: '#4A5A8E' });
      drawFitText(ctx, TERRACES[t].name.toUpperCase(), 32, y + 28, 188, { px: 13.5, colour: NIGHT_INK, weight: 700 });
      text(ctx, `${r.blooms} blooms open`, 32, y + 52, { px: 13, colour: '#C9D4F2', weight: 500 });
      text(ctx, `${r.moons} moonflowers glowing`, 32, y + 72, { px: 13, colour: '#C9D4F2', weight: 500 });
      if (r.wilts > 0) text(ctx, `${r.wilts} WILTED — dry too long`, 32, y + 92, { px: 12.5, colour: '#FF9A86', weight: 700 });
      else text(ctx, 'no wilts tonight', 32, y + 92, { px: 12.5, colour: '#8FE3B0', weight: 600 });
    });
  }
  // bottom: the night shift summary + honey pantry
  card(ctx, GARDEN_X, 700, GARDEN_W, 84, { fill: NIGHT_CARD, edge: '#4A5A8E' });
  if (report) {
    text(ctx, 'THE NIGHT SHIFT', GARDEN_X + 24, 730, { px: 16, colour: NIGHT_INK, weight: 700 });
    text(ctx, `${report.mothVisits} moth visits · ${report.moonOpen} moonflowers open · +${report.points} points while you slept`, GARDEN_X + 24, 756, { px: 14.5, colour: '#C9D4F2', weight: 500 });
    if (report.jarsFilled.length > 0) {
      drawFitText(ctx, `FILLED TONIGHT: ${report.jarsFilled.map((i) => HONEYS[i].name.toUpperCase()).join(' · ')}`, 1000, 730, 430, { px: 13, colour: ACCENT_FILL, align: 'right', weight: 700 });
    }
  }
  // pantry jars along the bottom right
  const jarEntries = Object.entries(state.jars).filter(([, c]) => c > 0).slice(0, 6);
  if (jarEntries.length > 0) {
    text(ctx, 'PANTRY JARS', 992, 748, { px: 11, colour: '#8FA0CC', align: 'right', weight: 700 });
    jarEntries.forEach(([idx, count], i) => {
      const x = 1016 + i * 42;
      drawJar(ctx, x, 776, Math.min(1, count / 2), { h: 38 });
      text(ctx, `x${count}`, x, 726, { px: 10, colour: NIGHT_INK, align: 'center', weight: 700 });
    });
  }
}

// ---- FRAME 3: the flower ledger --------------------------------------------------

export const LEDGER_PICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24, 29, 30, 35];

export function renderLedger(ctx, state) {
  setStagingMode(null);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#D9BE8C';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  text(ctx, 'THE FLOWER LEDGER', 36, 58, { px: 34, weight: 700 });
  text(ctx, 'every variety in the ground — and every number below is read from the game\u2019s own tables', 38, 84, { px: 15, colour: INK_SOFT, weight: 500 });
  text(ctx, `the keeper has met ${state.varietiesSeen.size} of 36 varieties so far`, 1244, 58, { px: 14, align: 'right', colour: ACCENT, weight: 700 });

  // the crown of counts
  const crown = [
    ['36', 'FLOWERS'], ['180', 'STAGES'], ['32', 'PLOTS'], ['4', 'TERRACES'],
    ['96', 'DAYS'], ['12', 'FAIRS'], ['10', 'HONEYS'], ['18', 'FEATS'],
  ];
  crown.forEach(([num, label], i) => {
    const x = 36 + i * 151;
    card(ctx, x, 100, 140, 62, { fill: '#FFF1CF', edge: '#E3B34E', shadow: false });
    text(ctx, num, x + 70, 132, { px: 26, align: 'center', weight: 700 });
    text(ctx, label, x + 70, 152, { px: 11.5, align: 'center', colour: INK_SOFT, weight: 700 });
  });

  // twelve featured variety cards, 4 across x 3 down
  LEDGER_PICKS.forEach((vi, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 36 + col * 224;
    const y = 178 + row * 168;
    const f = FLOWERS[vi];
    card(ctx, x, y, 212, 156, { shadow: false });
    lightPool(ctx, x + 34, y + 110, 24, 5, '255, 213, 120', 0.16);
    drawFlower(ctx, x + 34, y + 108, f, 4, { scale: 0.92 });
    drawFitText(ctx, f.name, x + 64, y + 26, 140, { px: 14.5, weight: 700 });
    text(ctx, `${FAMILIES[f.family].name} · nectar ${f.nectar} · ${f.grow}d to bloom`, x + 64, y + 45, { px: 11, colour: INK_SOFT, weight: 600 });
    text(ctx, f.night ? 'opens at NIGHT for the moths' : `${['Spring', 'Sunhigh', 'Amberfall', 'Frostmere'][f.season] ?? 'any season'} favourite · bouquet ${f.bouquet}p`, x + 64, y + 62, { px: 10.5, colour: INK_SOFT, weight: 500 });
    // the five-stage strip: this variety at every age
    for (let s = 0; s < 5; s++) {
      const sx = x + 66 + s * 28;
      drawFlower(ctx, sx, y + 108, f, s, { scale: 0.34 });
      text(ctx, `${s + 1}`, sx, y + 124, { px: 9, colour: INK_SOFT, align: 'center', weight: 700 });
    }
    const love = wrapLines(ctx, f.love, 196, 10.5, 500);
    love.slice(0, 2).forEach((line, li) => {
      text(ctx, line, x + 10, y + 140 + li * 13, { px: 10.5, colour: '#8A5A18', weight: 500 });
    });
  });

  // right column: honeys, tools, rivals
  const rx = 932;
  card(ctx, rx, 178, 312, 236, { shadow: false });
  text(ctx, 'THE 10 HONEYS', rx + 16, 204, { px: 16, weight: 700 });
  HONEYS.forEach((h, i) => {
    const y = 228 + i * 18.4;
    const recipe = h.chain ? `chain of ${h.chain} in a day`
      : h.blooms ? `${h.blooms} blooms in a day`
        : h.night ? `${h.night} moth blooms a night`
          : Object.entries(h.families).map(([fam, n]) => `${FAMILIES[fam].name} x${n}`).join(' + ');
    drawFitText(ctx, h.name, rx + 16, y, 120, { px: 12, weight: 700 });
    drawFitText(ctx, recipe, rx + 140, y, 118, { px: 10.5, colour: INK_SOFT, weight: 500 });
    text(ctx, `${h.jars}p`, rx + 296, y, { px: 11, align: 'right', colour: ACCENT, weight: 700 });
  });
  card(ctx, rx, 426, 312, 168, { shadow: false });
  text(ctx, 'THE 8 TOOLS', rx + 16, 452, { px: 16, weight: 700 });
  TOOLS.forEach((t, i) => {
    const y = 476 + i * 15.4;
    drawFitText(ctx, t.name, rx + 16, y, 108, { px: 11.5, weight: 700 });
    drawFitText(ctx, t.note, rx + 128, y, 140, { px: 10, colour: INK_SOFT, weight: 500 });
    text(ctx, `${t.cost}p`, rx + 296, y, { px: 10.5, align: 'right', colour: ACCENT, weight: 700 });
  });
  card(ctx, rx, 606, 312, 140, { shadow: false });
  text(ctx, 'THE 5 RIVALS', rx + 16, 632, { px: 16, weight: 700 });
  RIVALS.forEach((r, i) => {
    drawFitText(ctx, r.name, rx + 16, 654 + i * 13.5, 200, { px: 11.5, weight: 600 });
  });
  const quote = wrapLines(ctx, `\u201C${RIVALS[0].quote}\u201D`, 280, 10, 500);
  quote.slice(0, 2).forEach((line, li) => {
    text(ctx, line, rx + 16, 726 + li * 12.5, { px: 10, colour: '#8A5A18', weight: 500 });
  });

  // footer: the rest of the catalogue, in small print, clear of the right column
  const rest = FLOWERS.filter((_, i) => !LEDGER_PICKS.includes(i)).map((f) => f.name).join('  ·  ');
  const lines = wrapLines(ctx, `ALSO IN THE GROUND: ${rest}`, 864, 11.5, 500);
  lines.slice(0, 2).forEach((line, li) => {
    text(ctx, line, 36, 700 + li * 16, { px: 11.5, colour: INK_SOFT, weight: 500 });
  });
  text(ctx, 'BLOOMLINE — plant in rows, water what you love, and let the chain run.', 36, 748, { px: 13, colour: INK, weight: 600 });
  text(ctx, '36 varieties x 5 stages = 180 drawings, all grown by the same code that plays the game', 1244, 748, { px: 11.5, align: 'right', colour: INK_SOFT, weight: 500 });
}

// ---- FRAME 4: the honey fair ------------------------------------------------------

export function renderFair(ctx, state, fair = state.lastFair) {
  setStagingMode('day');
  const painted = backdropReady(false);
  if (painted) drawBackdrop(ctx);
  else drawSky(ctx, { weather: 0 });
  // bunting across the top of the garden, on a string that sags between its
  // ties — every flag hangs from the curve at its own fluttering angle
  const sagY = (x) => 108 + Math.sin(((x - 252) % 128) / 128 * Math.PI) * 13;
  ctx.strokeStyle = 'rgba(70,51,42,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(252, sagY(252));
  for (let x = 252; x < 1264; x += 16) ctx.lineTo(x + 16, sagY(x + 16));
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const xm = 252 + i * 64 + 15;
    const fh = hash01(i * 5.3 + 2.1);
    ctx.save();
    ctx.translate(xm, sagY(xm));
    ctx.rotate(Math.cos(((xm - 252) % 128) / 128 * Math.PI) * 0.21);
    ctx.fillStyle = ['#E86A7A', '#F2C14E', '#7FA65C', '#7E93D6'][i % 4];
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.lineTo((fh - 0.5) * 5, 20 + fh * 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (!painted) drawTerraces(ctx);
  drawPlots(ctx, state, { lush: 1.6 });
  drawTerraceLabels(ctx);
  // the judging table over the lower terraces
  ctx.fillStyle = '#8A6642';
  roundRect(ctx, 252, 596, 1012, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#6E4F30';
  for (let lx = 0; lx < 6; lx++) ctx.fillRect(286 + lx * 180, 614, 12, 62);
  ctx.fillStyle = CREAM;
  roundRect(ctx, 252, 560, 1012, 38, 8);
  ctx.fill();
  ctx.strokeStyle = CREAM_EDGE;
  ctx.stroke();
  text(ctx, 'THE JUDGING TABLE', 272, 586, { px: 17, weight: 700 });
  // bouquets in vases + jars on the table
  const shown = state.fairHistory.length > 0 ? fair : null;
  const bouquetKinds = [18, 24, 3, 30, 12];
  bouquetKinds.forEach((vi, i) => {
    const x = 560 + i * 74;
    ctx.fillStyle = '#7E93D6';
    ctx.beginPath();
    ctx.moveTo(x - 10, 596);
    ctx.lineTo(x + 10, 596);
    ctx.lineTo(x + 6, 566);
    ctx.lineTo(x - 6, 566);
    ctx.closePath();
    ctx.fill();
    drawFlower(ctx, x, 566, FLOWERS[vi], 4, { scale: 0.95 });
  });
  Object.keys(HONEYS).slice(0, 5).forEach((_, i) => {
    drawJar(ctx, 960 + i * 52, 596, 0.65 + (i % 3) * 0.15, { h: 38 });
  });
  // the same golden grade as the day frame, so the fair sits in one world
  ctx.fillStyle = 'rgba(255, 190, 84, 0.04)';
  ctx.fillRect(0, 0, W, H);
  vignette(ctx);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  if (!shown) return;
  // left: your entry
  card(ctx, 16, 116, 220, 300, { fill: '#FFF1CF', edge: '#E3B34E' });
  drawFitText(ctx, fair.name.toUpperCase(), 32, 142, 188, { px: 15, weight: 700 });
  text(ctx, `${fair.points}`, 32, 196, { px: 44, weight: 700 });
  text(ctx, 'YOUR POINTS', 32, 218, { px: 12, colour: INK_SOFT, weight: 700 });
  fair.lines.forEach((line, i) => {
    text(ctx, line.label, 32, 248 + i * 22, { px: 12.5, weight: 500 });
    text(ctx, `${line.points}`, 226, 248 + i * 22, { px: 12.5, align: 'right', weight: 700 });
  });
  const needY = 248 + fair.lines.length * 22 + 12;
  roundRect(ctx, 32, needY, 188, 40, 9);
  ctx.fillStyle = fair.met ? '#DFF0DC' : '#F6DCD2';
  ctx.fill();
  drawFitText(ctx, fair.met ? `NEEDS ${fair.need} — MET!` : `NEEDS ${fair.need} — SHORT BY ${fair.need - fair.points}`, 126, needY + 26, 176, { px: 13.5, align: 'center', weight: 700, colour: fair.met ? '#2E6B2E' : DANGER });
  text(ctx, `the fair paid you ${fair.pence} pence`, 32, needY + 66, { px: 12, colour: INK_SOFT, weight: 500 });
  text(ctx, `${fair.place}${fair.place === 1 ? 'st' : fair.place === 2 ? 'nd' : fair.place === 3 ? 'rd' : 'th'} of 6 growers`, 32, needY + 88, { px: 13.5, weight: 700, colour: fair.place === 1 ? ACCENT : INK });
  // right: the leaderboard
  card(ctx, 1028, 116, 236, 268);
  text(ctx, 'THE LEADERBOARD', 1044, 142, { px: 15, weight: 700 });
  const rows = [
    { name: 'YOU — the Keeper', score: fair.points, you: true },
    ...fair.rivals.map((r) => ({ name: r.name, score: r.score, you: false })),
  ].sort((a, b) => b.score - a.score);
  rows.forEach((row, i) => {
    const y = 172 + i * 27;
    if (row.you) {
      roundRect(ctx, 1038, y - 17, 216, 24, 7);
      ctx.fillStyle = '#FFE9B0';
      ctx.fill();
    }
    text(ctx, `${i + 1}.`, 1046, y, { px: 13.5, weight: 700, colour: i === 0 ? ACCENT : INK });
    drawFitText(ctx, row.name, 1072, y, 128, { px: 12.5, weight: row.you ? 700 : 500 });
    text(ctx, `${row.score}`, 1246, y, { px: 13, align: 'right', weight: 700 });
    if (i === 0) drawBadge(ctx, 1224, y - 26, '1ST', { px: 11, fill: '#FFCF4D' });
  });
  const quote = wrapLines(ctx, `\u201C${RIVALS[2].quote}\u201D — Priya Larkspur`, 204, 11, 500);
  quote.slice(0, 3).forEach((line, li) => {
    text(ctx, line, 1044, 172 + 6 * 27 + 6 + li * 14, { px: 11, colour: '#8A5A18', weight: 500 });
  });
  // bottom: feats + (at the Great Fair) the grade medallion and final ledger
  card(ctx, 252, 700, 760, 84, { shadow: false });
  text(ctx, `FEATS ${state.featsEarned.size} OF 18`, 272, 726, { px: 13.5, weight: 700 });
  const latest = [...state.featsEarned].slice(-1)[0];
  if (latest !== undefined) {
    drawFitText(ctx, `· latest earned: ${FEATS[latest].name} — ${FEATS[latest].hint}`, 452, 726, 540, { px: 12, colour: INK_SOFT, weight: 600 });
  }
  for (let i = 0; i < 18; i++) {
    const x = 272 + i * 40;
    ctx.beginPath();
    ctx.arc(x + 8, 756, 8, 0, Math.PI * 2);
    ctx.fillStyle = state.featsEarned.has(i) ? ACCENT_FILL : '#E4D6B8';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  if (fair.fair === FAIRS.length - 1) {
    const band = gradeOf(totalScore(state));
    ctx.beginPath();
    ctx.arc(1139, 746, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70, 45, 20, 0.22)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1136, 742, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#FFCF4D';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1136, 742, 52, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1136, 742, 42, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, band.grade, 1136, 762, { px: 44, align: 'center', weight: 700 });
    card(ctx, 1028, 400, 236, 118, { shadow: false });
    text(ctx, 'THE FINAL LEDGER', 1044, 426, { px: 14, weight: 700 });
    text(ctx, `bee blooms`, 1044, 450, { px: 12.5, weight: 500 });
    text(ctx, `${state.score.blooms}`, 1246, 450, { px: 12.5, align: 'right', weight: 700 });
    text(ctx, `moth nights`, 1044, 472, { px: 12.5, weight: 500 });
    text(ctx, `${state.score.night}`, 1246, 472, { px: 12.5, align: 'right', weight: 700 });
    text(ctx, `the 12 fairs`, 1044, 494, { px: 12.5, weight: 500 });
    text(ctx, `${state.score.fairs}`, 1246, 494, { px: 12.5, align: 'right', weight: 700 });
    drawFitText(ctx, band.label, 1044, 512, 204, { px: 11.5, colour: ACCENT, weight: 700 });
  }
}
