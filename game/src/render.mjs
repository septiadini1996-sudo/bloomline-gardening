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

export function plotPos(idx) {
  const t = terraceOf(idx);
  const col = idx % PLOTS_PER_TERRACE;
  return {
    x: GARDEN_X + (col + 0.5) * (GARDEN_W / PLOTS_PER_TERRACE),
    soilY: TERRACE_Y[t] + 66,
    headY: TERRACE_Y[t] + 14,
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

// ---- the flowers -------------------------------------------------------------
// One procedural drawing per family shape, at any of the 5 growth stages.

export function drawFlower(ctx, x, soilY, flower, stage, { scale = 1, night = false, pop = 0 } = {}) {
  if (stage < 0) return;
  const stemTop = soilY - [0, 12, 28, 40, 46][stage] * scale;
  ctx.save();
  // soil mound
  ellipse(ctx, x, soilY + 2, 20 * scale, 5 * scale, night ? '#3A3358' : '#8A6642');
  if (stage === 0) {
    ellipse(ctx, x, soilY - 2 * scale, 6 * scale, 4 * scale, night ? '#57507E' : '#6E4F30');
    ctx.restore();
    return;
  }
  // stem and leaves
  ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, soilY);
  ctx.quadraticCurveTo(x + 3 * scale, (soilY + stemTop) / 2, x, stemTop);
  ctx.stroke();
  ctx.fillStyle = night ? '#3F6B4C' : LEAF;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * 7 * scale, soilY - 12 * scale, 7 * scale, 3.4 * scale, side * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 1) {
    ellipse(ctx, x, stemTop, 4.4 * scale, 6 * scale, night ? '#4C7A57' : '#6FA85C');
    ctx.restore();
    return;
  }
  if (stage === 2) {
    ellipse(ctx, x, stemTop - 2 * scale, 4 * scale, 7 * scale, night ? '#4C7A57' : '#6FA85C');
    ctx.restore();
    return;
  }
  const colour = flower.colour;
  if (stage === 3) {
    // closed bud
    ctx.beginPath();
    ctx.ellipse(x, stemTop - 4 * scale, 6 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(x - 5 * scale, stemTop + 2 * scale);
    ctx.quadraticCurveTo(x, stemTop - 12 * scale, x + 5 * scale, stemTop + 2 * scale);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // stage 4: full bloom, drawn per family shape; pop swells it briefly
  const r = (15 + pop * 5) * scale;
  const cy = stemTop - 6 * scale;
  if (night && flower.night) {
    // moonlight halo: two flat translucent discs, no gradient
    ellipse(ctx, x, cy, r * 2.5, r * 2.5, 'rgba(255, 244, 190, 0.13)');
    ellipse(ctx, x, cy, r * 1.7, r * 1.7, 'rgba(255, 244, 190, 0.16)');
  }
  ctx.fillStyle = colour;
  ctx.strokeStyle = 'rgba(70, 51, 42, 0.35)';
  ctx.lineWidth = 1.2 * scale;
  const shape = FAMILIES[flower.family].shape;
  if (shape === 'daisy') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.52, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ellipse(ctx, x, cy, r * 0.42, r * 0.42, '#B97A1E');
  } else if (shape === 'bell') {
    // three bells at staggered heights, wide flares, air between them
    for (const [dx, dy] of [[-0.58, 2], [0, -3.5], [0.58, 2]]) {
      const bx = x + dx * r;
      const by = cy + dy * scale;
      ctx.beginPath();
      ctx.moveTo(bx - r * 0.3, by - r * 0.52);
      ctx.quadraticCurveTo(bx - r * 0.38, by + r * 0.5, bx - r * 0.58, by + r * 0.74);
      ctx.lineTo(bx + r * 0.58, by + r * 0.74);
      ctx.quadraticCurveTo(bx + r * 0.38, by + r * 0.5, bx + r * 0.3, by - r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ellipse(ctx, x, cy + r * 0.8, r * 0.18, r * 0.11, '#B97A1E');
  } else if (shape === 'puff') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const d = r * 0.45;
      ellipse(ctx, x + Math.cos(a) * d, cy + Math.sin(a) * d, r * 0.42, r * 0.42, colour);
    }
    ellipse(ctx, x, cy, r * 0.55, r * 0.55, colour);
    ellipse(ctx, x - r * 0.2, cy - r * 0.2, r * 0.16, r * 0.16, 'rgba(255,255,255,0.5)');
  } else if (shape === 'cup') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.62, r * 0.4, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ellipse(ctx, x, cy, r * 0.34, r * 0.34, '#5B3A29');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, x + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, r * 0.07, r * 0.07, ACCENT_FILL);
    }
  } else if (shape === 'spiral') {
    for (let ring = 0; ring < 3; ring++) {
      const rr = r * (1 - ring * 0.28);
      ctx.beginPath();
      ctx.arc(x, cy, rr, ring * 1.2, ring * 1.2 + Math.PI * 1.55);
      ctx.lineWidth = r * 0.3;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
    ellipse(ctx, x, cy, r * 0.2, r * 0.2, '#B97A1E');
  } else {
    // spike: a tower of small bells up a central stem
    ctx.strokeStyle = night ? '#3F6B4C' : LEAF;
    ctx.lineWidth = 2.4 * scale;
    ctx.beginPath();
    ctx.moveTo(x, soilY);
    ctx.lineTo(x, stemTop - 16 * scale);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const yy = stemTop - 2 * scale - i * 4.6 * scale;
      const side = i % 2 === 0 ? -1 : 1;
      ellipse(ctx, x + side * 4.4 * scale, yy, 4.6 * scale, 3.6 * scale, colour);
    }
    ellipse(ctx, x, stemTop - 26 * scale, 4 * scale, 5 * scale, colour);
  }
  ctx.restore();
}

// ---- bees, moths, gardener ----------------------------------------------------

export function drawBee(ctx, x, y, { dir = 1, t = 0, scale = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  // wings (blurred ellipses, offset by wingbeat phase t)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  const flap = Math.sin(t * 40) * 3;
  ctx.beginPath();
  ctx.ellipse(-1, -8 + flap * 0.4, 7, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(3, -8 - flap * 0.4, 6, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = ACCENT_FILL;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,51,42,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(-4.5, -6.4, 3.4, 12.8);
  ctx.fillRect(2.2, -6.6, 3.4, 13.2);
  ellipse(ctx, 8.6, -1.4, 1.4, 1.4, INK); // eye
  ctx.restore();
}

export function drawMoth(ctx, x, y, { t = 0, scale = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flap = Math.sin(t * 22) * 0.35;
  ctx.fillStyle = 'rgba(240, 238, 255, 0.9)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 6, -2, 7, 3.6, side * (0.5 + flap), 0, Math.PI * 2);
    ctx.fill();
  }
  ellipse(ctx, 0, 0, 3.2, 5, '#CFC8E8');
  ctx.restore();
}

export function drawTrail(ctx, points, { colour = ACCENT, alpha = 0.55, dash = [2, 7] } = {}) {
  if (points.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.4;
  ctx.setLineDash(dash);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2 - 6;
    ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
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

export function drawGardener(ctx, x, soilY, { watering = false } = {}) {
  ctx.save();
  ctx.translate(x, soilY);
  // legs + boots
  ctx.fillStyle = '#7A4A35';
  ctx.fillRect(-11, -26, 8, 22);
  ctx.fillRect(4, -26, 8, 22);
  ctx.fillStyle = '#4A3226';
  ctx.fillRect(-13, -6, 12, 6);
  ctx.fillRect(3, -6, 12, 6);
  // apron body
  roundRect(ctx, -15, -58, 30, 36, 8);
  ctx.fillStyle = '#7FA65C';
  ctx.fill();
  roundRect(ctx, -10, -50, 20, 22, 5);
  ctx.fillStyle = '#F2C14E';
  ctx.fill();
  // head + hat
  ellipse(ctx, 0, -70, 11, 12, '#F2C29B');
  ctx.fillStyle = '#E8B84B';
  ctx.beginPath();
  ctx.ellipse(0, -79, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -84, 10, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // arm + watering can, tilted with droplets when watering
  ctx.strokeStyle = '#F2C29B';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -52);
  ctx.lineTo(30, -40);
  ctx.stroke();
  ctx.save();
  ctx.translate(38, -36);
  ctx.rotate(watering ? 0.5 : 0.12);
  ctx.fillStyle = '#C96F4A';
  roundRect(ctx, -6, -10, 22, 16, 4);
  ctx.fill();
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
    ctx.fillStyle = 'rgba(90, 160, 220, 0.8)';
    for (let i = 0; i < 7; i++) {
      const dx = 58 + (i % 3) * 7;
      const dy = -18 + Math.floor(i / 3) * 9 + (i % 2) * 3;
      ellipse(ctx, dx, dy, 2.2, 3.2, 'rgba(90,160,220,0.8)');
    }
  }
  ctx.restore();
}

export function drawHive(ctx, x, y, { night = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = night ? '#6B543A' : '#C98F3D';
  for (let i = 0; i < 3; i++) {
    roundRect(ctx, -20 + i * 2, -46 + i * 14, 40 - i * 4, 12, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,51,42,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ellipse(ctx, 0, -12, 5, 4, night ? '#2E2440' : '#5B3A29'); // door
  ctx.fillStyle = night ? '#57507E' : '#8A6642';
  ctx.fillRect(-16, 0, 4, 10);
  ctx.fillRect(12, 0, 4, 10);
  ctx.restore();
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
    ellipse(ctx, 1170, 52, 30, 30, '#F5EFE0');
    ellipse(ctx, 1158, 44, 26, 26, '#141C3E');
  } else {
    // sun: two flat concentric discs, low over the hills
    ellipse(ctx, 120, 126, 40, 40, 'rgba(255, 214, 107, 0.35)');
    ellipse(ctx, 120, 126, 22, 22, '#FFD66B');
    // clouds in the visible sky band
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[360, 122, 0.9], [720, 112, 0.7], [1030, 128, 1.0]]) {
      ellipse(ctx, cx, cy, 34 * s, 13 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx + 24 * s, cy + 3 * s, 24 * s, 10 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx - 26 * s, cy + 4 * s, 22 * s, 9 * s, 'rgba(255,255,255,0.85)');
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
    ctx.fillStyle = night ? 'rgba(255,255,255,0.06)' : 'rgba(70,51,42,0.10)';
    for (let sx = 0; sx < 9; sx++) ctx.fillRect(GARDEN_X + 30 + sx * 112, y + 66, 3, 18);
    // grass lip
    ctx.fillStyle = night ? '#2E4A3E' : '#79A85E';
    roundRect(ctx, GARDEN_X - 14, y - 30, GARDEN_W + 28, 20, 9);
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

export function drawPlots(ctx, state, { night = false, popped = new Set(), popScale = new Map() } = {}) {
  state.plots.forEach((plot, idx) => {
    if (plot.variety < 0) return;
    const p = plotPos(idx);
    const flower = FLOWERS[plot.variety];
    const stage = stageOf(plot);
    const isPop = popped.has(idx);
    drawFlower(ctx, p.x, p.soilY, flower, stage, {
      night,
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

function drawTerraceLabels(ctx, { night = false } = {}) {
  for (let t = 0; t < 4; t++) {
    const y = TERRACE_Y[t];
    // indented past the gardener, who stands at the left end of Hivebank
    text(ctx, TERRACES[t].name.toUpperCase(), GARDEN_X + 78, y - 15, {
      px: 12.5, colour: night ? '#C9D4F2' : '#3E5A34', weight: 700,
    });
    setFont(ctx, 12.5, 700);
    const nw = ctx.measureText(TERRACES[t].name.toUpperCase()).width;
    text(ctx, `· ${TERRACES[t].note}`, GARDEN_X + 84 + nw, y - 15, {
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
  drawSky(ctx, { weather: state.weather });
  drawTerraces(ctx);
  drawPlots(ctx, state, { popped, popScale });
  drawTerraceLabels(ctx);
  // hives on Hivebank's right end, gardener at its left, can in hand
  drawHive(ctx, 1228, TERRACE_Y[1] + 66);
  drawGardener(ctx, 268, TERRACE_Y[1] + 66, { watering: scene.hand === 'water' || !scene.hand });
  if (flight && poppedCount > 0) {
    // the bloomline the bees walked, dotted in amber
    const path = flight.visits.slice(0, poppedCount).map((v) => {
      const p = plotPos(v.plot);
      return { x: p.x, y: p.soilY - 56 };
    });
    drawTrail(ctx, [{ x: 1228, y: TERRACE_Y[1] + 10 }, ...path]);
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
    }
    // floating points on the last three pops, high above the badge line
    flight.visits.slice(Math.max(0, poppedCount - 3), poppedCount).forEach((v) => {
      const p = plotPos(v.plot);
      text(ctx, `+${v.points}`, p.x, p.soilY - 120, { px: 15, colour: ACCENT, align: 'center', weight: 700 });
    });
    // bees: two resting on recent pops, one mid-flight to the next bloom
    const beeSpots = flight.visits.slice(Math.max(0, poppedCount - 2), poppedCount);
    beeSpots.forEach((v, i) => {
      const p = plotPos(v.plot);
      drawBee(ctx, p.x + 16, p.soilY - 62, { dir: i % 2 === 0 ? 1 : -1, t: i * 1.7 });
    });
    const next = flight.visits[poppedCount];
    if (next) {
      const a = plotPos(last.plot);
      const b = plotPos(next.plot);
      drawBee(ctx, (a.x + b.x) / 2, (a.soilY + b.soilY) / 2 - 66, { dir: b.x > a.x ? 1 : -1, t: 0.6 });
      drawTrail(ctx, [{ x: a.x, y: a.soilY - 56 }, { x: (a.x + b.x) / 2, y: (a.soilY + b.soilY) / 2 - 66 }], { alpha: 0.35 });
    }
  }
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
  drawSky(ctx, { night: true });
  drawTerraces(ctx, { night: true });
  // fireflies over the beds: flat dots at fixed, deterministic spots
  for (let i = 0; i < 16; i++) {
    const fx = 290 + ((i * 173) % 930);
    const fy = 168 + ((i * 97) % 470);
    ellipse(ctx, fx, fy, 2.4, 2.4, 'rgba(255, 230, 150, 0.75)');
  }
  drawPlots(ctx, state, { night: true });
  drawTerraceLabels(ctx, { night: true });
  drawHive(ctx, 1228, TERRACE_Y[1] + 66, { night: true });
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
      drawMoth(ctx, (a.x + b.x) / 2, (a.y + b.y) / 2 - 14 - (m % 3) * 6, { t: m * 1.3 });
    }
  }
  moonIdx.slice(0, 3).forEach((i) => {
    const p = plotPos(i);
    drawMoth(ctx, p.x + 14, p.soilY - 64, { t: i });
  });
  // repaint the terrace names last: a resting moth must never hide one
  drawTerraceLabels(ctx, { night: true });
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
  drawSky(ctx, { weather: 0 });
  // bunting across the top of the garden
  for (let i = 0; i < 16; i++) {
    const x = 252 + i * 64;
    ctx.fillStyle = ['#E86A7A', '#F2C14E', '#7FA65C', '#7E93D6'][i % 4];
    ctx.beginPath();
    ctx.moveTo(x, 108);
    ctx.lineTo(x + 30, 108);
    ctx.lineTo(x + 15, 130);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,51,42,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(252, 108);
  ctx.lineTo(1264, 108);
  ctx.stroke();
  drawTerraces(ctx);
  drawPlots(ctx, state);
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
    drawFlower(ctx, x, 566, FLOWERS[vi], 4, { scale: 0.8 });
  });
  Object.keys(HONEYS).slice(0, 5).forEach((_, i) => {
    drawJar(ctx, 960 + i * 52, 596, 0.65 + (i % 3) * 0.15, { h: 38 });
  });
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
