// BLOOMLINE simulation core. Pure and deterministic: no DOM, no clock, no Math.random.
// The browser game animates what this module decides; the headless verifier runs the
// same module for a full 96-day campaign and checks the score ledger balances.
import {
  FLOWERS, HONEYS, FAIRS, WEATHERS, TOOLS, RIVALS, TERRACES,
  DAYS_PER_SEASON, TOTAL_DAYS, PLOTS_PER_TERRACE, GRADE_BANDS,
} from './data.mjs';

export const PLOT_COUNT = TERRACES.length * PLOTS_PER_TERRACE; // 32
export const HIVE_POS = 7.5; // the hives stand at the end of Hivebank Terrace (plots 8..15)

// mulberry32: a tiny seeded rng whose whole state is one number on the game state.
export function rngNext(state) {
  state.rngState = (state.rngState + 0x6D2B79F5) | 0;
  let t = state.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

// Chain multiplier tiers: the badges the day frame shows (x2 x4 x8).
export function chainMult(chainSoFar) {
  if (chainSoFar >= 16) return 8;
  if (chainSoFar >= 8) return 4;
  if (chainSoFar >= 4) return 2;
  return 1;
}

export function stageOf(plot) {
  if (plot.variety < 0) return -1;
  const grow = FLOWERS[plot.variety].grow;
  const frac = plot.progress / grow;
  if (frac <= 0) return 0; // seed
  if (frac < 0.3) return 1; // sprout
  if (frac < 0.6) return 2; // stem
  if (frac < 1) return 3; // bud
  return 4; // full bloom
}

export function isBlooming(plot) {
  return plot.variety >= 0 && stageOf(plot) === 4;
}

export function terraceOf(plotIdx) {
  return Math.floor(plotIdx / PLOTS_PER_TERRACE);
}

export function newGame(seed) {
  const state = {
    seed,
    rngState: (seed * 2654435761) | 0,
    day: 1,
    nightCount: 0,
    weather: 0,
    nextWeather: 0,
    pence: 40,
    score: { blooms: 0, night: 0, fairs: 0 },
    audit: [], // every booking, so the ledger can be re-summed and asserted
    plots: Array.from({ length: PLOT_COUNT }, () => ({
      variety: -1, progress: 0, moisture: 2, dryNights: 0,
    })),
    seeds: { 0: 3, 6: 3, 12: 4 }, // Sunwhirl Aster, Dawnchime Bell, Firstlight Clover
    bouquets: [], // { variety, terrace } waiting for the next fair
    jars: {}, // honey index -> filled jars in the pantry
    toolsOwned: TOOLS.map(() => false),
    counters: {
      pollinations: 0, bestChain: 0, bestDayBlooms: 0, fullBeds: 0, allTerraces: 0,
      jarsFilled: 0, fairsWon: 0, grandWon: 0, bestNight: 0, bestMoonOpen: 0,
      stormNight: 0, wilts: 0, harvests: 0,
    },
    varietiesSeen: new Set(),
    honeyKinds: new Set(),
    featsEarned: new Set(),
    fairHistory: [],
    lastFlight: null,
    lastNight: null,
    lastFair: null,
  };
  state.weather = rollWeather(state, seasonOf(1));
  state.nextWeather = rollWeather(state, seasonOf(1));
  return state;
}

const WEATHER_WEIGHTS = [4, 2, 2, 2, 2, 1];
export function rollWeather(state, season) {
  const weights = WEATHER_WEIGHTS.slice();
  if (season >= 2) weights[5] += 1; // storms gather in Amberfall and Frostmere
  let total = 0;
  for (const w of weights) total += w;
  let pick = rngNext(state) * total;
  for (let i = 0; i < weights.length; i++) {
    pick -= weights[i];
    if (pick <= 0) return i;
  }
  return 0;
}

export function hasTool(state, effect) {
  return TOOLS.some((t, i) => t.effect === effect && state.toolsOwned[i]);
}

export function book(state, source, points, why) {
  if (points === 0) return;
  state.score[source] += points;
  state.audit.push({ day: state.day, source, points, why });
}

export function totalScore(state) {
  return state.score.blooms + state.score.night + state.score.fairs;
}

// The ledger must balance: re-sum the audit trail and compare with the booked totals.
export function assertLedger(state) {
  const sums = { blooms: 0, night: 0, fairs: 0 };
  for (const row of state.audit) sums[row.source] += row.points;
  const ok =
    sums.blooms === state.score.blooms &&
    sums.night === state.score.night &&
    sums.fairs === state.score.fairs;
  if (!ok) throw new Error(`ledger mismatch: audit ${JSON.stringify(sums)} vs booked ${JSON.stringify(state.score)}`);
  return true;
}

// ---- gardener actions -------------------------------------------------------

export function buySeed(state, variety) {
  const cost = FLOWERS[variety].seed;
  if (state.pence < cost) return false;
  state.pence -= cost;
  state.seeds[variety] = (state.seeds[variety] || 0) + 1;
  return true;
}

export function buyTool(state, toolIdx) {
  if (state.toolsOwned[toolIdx] || state.pence < TOOLS[toolIdx].cost) return false;
  state.pence -= TOOLS[toolIdx].cost;
  state.toolsOwned[toolIdx] = true;
  return true;
}

export function plant(state, plotIdx, variety) {
  const plot = state.plots[plotIdx];
  if (!plot || plot.variety >= 0 || !(state.seeds[variety] > 0)) return false;
  state.seeds[variety] -= 1;
  plot.variety = variety;
  plot.progress = 0;
  plot.dryNights = 0;
  if (state.plots.every((p) => p.variety >= 0)) state.counters.fullBeds = 1;
  return true;
}

export function water(state, plotIdx) {
  const targets = [plotIdx];
  if (hasTool(state, 'splash')) {
    if (plotIdx % PLOTS_PER_TERRACE > 0) targets.push(plotIdx - 1);
    else if (plotIdx % PLOTS_PER_TERRACE < PLOTS_PER_TERRACE - 1) targets.push(plotIdx + 1);
  }
  for (const idx of targets) {
    const plot = state.plots[idx];
    if (plot && plot.variety >= 0) plot.moisture = Math.min(3, plot.moisture + 2);
  }
  return targets;
}

export function harvest(state, plotIdx) {
  const plot = state.plots[plotIdx];
  if (!plot || !isBlooming(plot)) return false;
  state.bouquets.push({ variety: plot.variety, terrace: terraceOf(plotIdx) });
  state.counters.harvests += 1;
  plot.variety = -1;
  plot.progress = 0;
  plot.dryNights = 0;
  return true;
}

// ---- the day's bee flights --------------------------------------------------
// Bees leave the Hivebank hives and walk the bloomline: each visits the nearest
// unvisited day-blooming flower within its remaining range, and every pop adds
// +1 range, so a well-planted row cascades. The day's chain is shared by all bees.
export function planFlights(state) {
  const weather = WEATHERS[state.weather];
  const visits = [];
  const byFamily = {};
  let points = 0;
  if (weather.grounded) {
    state.lastFlight = { visits, points: 0, chainPeak: 0, byFamily, grounded: true };
    return state.lastFlight;
  }
  const visited = new Set();
  let chain = 0;
  let chainPeak = 0;
  const season = seasonOf(state.day);

  const doVisit = (plotIdx, byBrush) => {
    const plot = state.plots[plotIdx];
    const flower = FLOWERS[plot.variety];
    const mult = chainMult(chain);
    const effNectar = flower.nectar + (flower.season === season ? 1 : 0);
    const pts = Math.round(effNectar * mult * weather.nectar);
    visits.push({ plot: plotIdx, variety: plot.variety, chainBefore: chain, mult, points: pts, brush: !!byBrush });
    visited.add(plotIdx);
    byFamily[flower.family] = (byFamily[flower.family] || 0) + 1;
    state.varietiesSeen.add(plot.variety);
    points += pts;
    chain += 1;
    chainPeak = Math.max(chainPeak, chain);
  };

  // The Pollen Brush opens the day: one hand-pollination of the richest bloom.
  if (hasTool(state, 'brush')) {
    let best = -1;
    for (let i = 0; i < PLOT_COUNT; i++) {
      const p = state.plots[i];
      if (isBlooming(p) && !FLOWERS[p.variety].night) {
        if (best < 0 || FLOWERS[p.variety].nectar > FLOWERS[state.plots[best].variety].nectar) best = i;
      }
    }
    if (best >= 0) doVisit(best, true);
  }

  const beeCount = 6 + (hasTool(state, 'bees') ? 2 : 0);
  let range = 9 * weather.range * (hasTool(state, 'range') ? 1.4 : 1);
  for (let bee = 0; bee < beeCount; bee++) {
    let pos = HIVE_POS;
    let fuel = range;
    let beeVisits = 0;
    while (fuel > 0) {
      let target = -1;
      let targetDist = Infinity;
      for (let i = 0; i < PLOT_COUNT; i++) {
        if (visited.has(i)) continue;
        const p = state.plots[i];
        if (!isBlooming(p) || FLOWERS[p.variety].night) continue;
        let dist = Math.abs(i - pos);
        if (terraceOf(i) === 1) dist *= 0.85; // Hivebank Terrace: the bees' home turf
        if (dist <= fuel && dist < targetDist) { target = i; targetDist = dist; }
      }
      if (target < 0) break;
      fuel -= targetDist;
      fuel += 1; // the pop carries the bee onward: the cascade
      pos = target;
      beeVisits += 1;
      doVisit(target, false);
    }
    // A Gustfront gust that strands a bee at the hive breaks the day's chain.
    if (state.weather === 2 && beeVisits === 0 && chain > 0) chain = 0;
  }

  state.counters.pollinations += visits.length;
  state.counters.bestChain = Math.max(state.counters.bestChain, chainPeak);
  state.counters.bestDayBlooms = Math.max(state.counters.bestDayBlooms, visits.length);
  book(state, 'blooms', points, `day ${state.day} flights`);
  state.lastFlight = { visits, points, chainPeak, byFamily, grounded: false };
  return state.lastFlight;
}

// Honey recipes are judged on a single day's pollinations (plus night for Moonmilk).
export function fillHoneys(state, byFamily, chainPeak, dayBlooms, nightBlooms) {
  const filled = [];
  HONEYS.forEach((honey, idx) => {
    let met = false;
    if (honey.chain) met = chainPeak >= honey.chain;
    else if (honey.blooms) met = dayBlooms >= honey.blooms;
    else if (honey.night) met = nightBlooms >= honey.night;
    else met = Object.entries(honey.families).every(([fam, need]) => (byFamily[fam] || 0) >= need);
    if (met) {
      state.jars[idx] = (state.jars[idx] || 0) + 1;
      state.counters.jarsFilled += 1;
      state.honeyKinds.add(idx);
      filled.push(idx);
    }
  });
  return filled;
}

// ---- night: growth, moths, wilting ------------------------------------------

export function resolveNight(state) {
  const weather = WEATHERS[state.weather];
  const season = seasonOf(state.day);
  state.nightCount += 1;
  const report = { terraces: [], points: 0, moonOpen: 0, mothVisits: 0, wilted: [], jarsFilled: [] };

  // Moisture first: rain and storm soak every bed; other nights dry by the weather.
  for (const plot of state.plots) {
    if (plot.variety < 0) continue;
    if (state.weather === 3 || state.weather === 5) plot.moisture = 3;
    else {
      let dry = weather.dry;
      if (hasTool(state, 'compost') && state.nightCount % 2 === 1) dry = Math.max(0, dry - 1);
      plot.moisture = Math.max(0, plot.moisture - dry);
    }
  }

  // Growth: watered soil grows a full day, dry soil creeps. Season and terrace help.
  state.plots.forEach((plot, idx) => {
    if (plot.variety < 0) return;
    const flower = FLOWERS[plot.variety];
    let rate = plot.moisture > 0 ? 1 : 0.35;
    if (flower.season === season) rate *= 1.3;
    if (terraceOf(idx) === 0 && season === 0) rate *= 1.25; // Dawnstep in spring
    plot.progress = Math.min(flower.grow, plot.progress + rate);
  });

  // Wilting: a bloom left two nights without water is lost.
  state.plots.forEach((plot, idx) => {
    if (plot.variety < 0) return;
    if (isBlooming(plot) && plot.moisture === 0) plot.dryNights += 1;
    else plot.dryNights = 0;
    if (plot.dryNights >= 2) {
      report.wilted.push(idx);
      state.counters.wilts += 1;
      plot.variety = -1;
      plot.progress = 0;
      plot.dryNights = 0;
    }
  });

  // Moths work the night shift on the moonflowers.
  const moonPlots = [];
  state.plots.forEach((plot, idx) => {
    if (isBlooming(plot) && FLOWERS[plot.variety].night) moonPlots.push(idx);
  });
  report.moonOpen = moonPlots.length;
  state.counters.bestMoonOpen = Math.max(state.counters.bestMoonOpen, moonPlots.length);
  const moths = 4 + (hasTool(state, 'moths') ? 2 : 0);
  let visitsLeft = moths * 3;
  let nightPoints = 0;
  for (const idx of moonPlots) {
    if (visitsLeft <= 0) break;
    const flower = FLOWERS[state.plots[idx].variety];
    let pts = Math.round(flower.nectar * 2 * weather.nightBonus);
    if (terraceOf(idx) === 3) pts = Math.round(pts * 1.5); // Moonwell Terrace
    nightPoints += pts;
    report.mothVisits += 1;
    visitsLeft -= 1;
    state.varietiesSeen.add(state.plots[idx].variety);
  }
  report.points = nightPoints;
  book(state, 'night', nightPoints, `night ${state.day} moths`);
  state.counters.bestNight = Math.max(state.counters.bestNight, report.mothVisits);
  if (state.weather === 5) state.counters.stormNight = Math.max(state.counters.stormNight, nightPoints);

  // Moonmilk Honey is filled by the night's work; the day recipes were filled at dusk.
  if (report.mothVisits >= (HONEYS[7].night || 5)) {
    state.jars[7] = (state.jars[7] || 0) + 1;
    state.counters.jarsFilled += 1;
    state.honeyKinds.add(7);
    report.jarsFilled.push(7);
  }

  // Per-terrace night report: blooms open, moonflowers open, wilts.
  for (let t = 0; t < TERRACES.length; t++) {
    let blooms = 0, moons = 0, wilts = 0;
    for (let i = t * PLOTS_PER_TERRACE; i < (t + 1) * PLOTS_PER_TERRACE; i++) {
      if (isBlooming(state.plots[i])) {
        blooms += 1;
        if (FLOWERS[state.plots[i].variety].night) moons += 1;
      }
    }
    wilts = report.wilted.filter((i) => terraceOf(i) === t).length;
    report.terraces.push({ terrace: t, blooms, moons, wilts });
  }

  // A bloom standing on every terrace at once.
  if (report.terraces.every((r) => r.blooms > 0)) state.counters.allTerraces = 1;

  state.lastNight = report;
  state.day += 1;
  state.weather = state.nextWeather;
  state.nextWeather = rollWeather(state, seasonOf(Math.min(TOTAL_DAYS, state.day)));
  checkFeats(state);
  return report;
}

// ---- fairs -------------------------------------------------------------------

export function resolveFair(state) {
  const fairIdx = state.fairHistory.length;
  const fair = FAIRS[fairIdx];
  const season = seasonOf(state.day);
  let points = 0;
  const lines = [];
  for (const b of state.bouquets) {
    const flower = FLOWERS[b.variety];
    let value = flower.bouquet;
    if (flower.family === fair.bonus) value *= 1.5;
    if (hasTool(state, 'secateurs')) value *= 1.25;
    if (b.terrace === 2 && season === 2) value *= 1.25; // Amberfall Ledge in autumn
    points += Math.round(value);
  }
  lines.push({ label: `${state.bouquets.length} bouquet${state.bouquets.length === 1 ? '' : 's'}`, points });
  let jarPoints = 0;
  let jarCount = 0;
  for (const [idx, count] of Object.entries(state.jars)) {
    jarPoints += HONEYS[idx].jars * count;
    jarCount += count;
  }
  points += jarPoints;
  lines.push({ label: `${jarCount} honey jar${jarCount === 1 ? '' : 's'}`, points: jarPoints });

  const rivals = RIVALS.map((r) => ({
    name: r.name,
    score: Math.round((r.base + r.growth * fairIdx) * (0.85 + rngNext(state) * 0.4)),
  }));
  const place = 1 + rivals.filter((r) => r.score > points).length;
  const pence = Math.round(points / 2) + 10;
  state.pence += pence;
  book(state, 'fairs', points, fair.name);
  if (place === 1) {
    state.counters.fairsWon += 1;
    if (fairIdx === FAIRS.length - 1) state.counters.grandWon = 1;
  }
  const result = {
    fair: fairIdx, name: fair.name, points, need: fair.need, met: points >= fair.need,
    place, rivals, pence, lines,
    bouquets: state.bouquets.length, jars: jarCount,
  };
  state.fairHistory.push({ fair: fairIdx, points, place, need: fair.need });
  state.bouquets = [];
  state.jars = {};
  state.lastFair = result;
  checkFeats(state);
  return result;
}

// ---- feats -------------------------------------------------------------------

const FEAT_CHECKS = [
  (s) => s.counters.pollinations >= 1,
  (s) => s.counters.bestChain >= 4,
  (s) => s.counters.bestChain >= 8,
  (s) => s.counters.bestChain >= 16,
  (s) => s.counters.bestDayBlooms >= 30,
  (s) => s.counters.fullBeds >= 1,
  (s) => s.counters.allTerraces >= 1,
  (s) => s.counters.jarsFilled >= 1,
  (s) => s.counters.jarsFilled >= 5,
  (s) => s.honeyKinds.size >= 10,
  (s) => s.counters.fairsWon >= 1,
  (s) => s.counters.fairsWon >= 3,
  (s) => s.counters.grandWon >= 1,
  (s) => s.counters.bestNight >= 10,
  (s) => s.counters.bestMoonOpen >= 6,
  (s) => s.varietiesSeen.size >= 24,
  (s) => s.varietiesSeen.size >= 36,
  (s) => s.counters.stormNight >= 20,
];

export function checkFeats(state) {
  FEAT_CHECKS.forEach((fn, idx) => {
    if (!state.featsEarned.has(idx) && fn(state)) state.featsEarned.add(idx);
  });
  return state.featsEarned;
}

export function gradeOf(score) {
  for (const band of GRADE_BANDS) if (score >= band.min) return band;
  return GRADE_BANDS[GRADE_BANDS.length - 1];
}

// ---- the tireless bot gardener (headless verification + shot scenes) ---------

function botChooseVariety(state, plotIdx) {
  const season = seasonOf(state.day);
  const fair = FAIRS[Math.min(FAIRS.length - 1, state.fairHistory.length)];
  let best = -1;
  let bestScore = -Infinity;
  for (const [key, count] of Object.entries(state.seeds)) {
    if (count <= 0) continue;
    const v = Number(key);
    const f = FLOWERS[v];
    let s = f.nectar * 2 - f.grow;
    if (f.season === season) s += 6;
    if (f.family === fair.bonus) s += 4;
    if (f.night && terraceOf(plotIdx) === 3) s += 5;
    if (s > bestScore) { bestScore = s; best = v; }
  }
  return best;
}

// Everything the bot does before the bees fly: dawn harvest, restock, plant, water.
// Exported so the screenshot scenes can freeze a garden mid-morning, mid-chain.
export function botPrepareDay(state) {
  // Dawn: cut last night's moonflowers before they fade.
  state.plots.forEach((plot, idx) => {
    if (isBlooming(plot) && FLOWERS[plot.variety].night) harvest(state, idx);
  });
  // Restock seeds for empty beds, keeping a small reserve.
  let empties = state.plots.filter((p) => p.variety < 0).length;
  const season = seasonOf(state.day);
  const candidates = FLOWERS.map((f, i) => ({ f, i }))
    .filter(({ f }) => f.season === season || f.season === -1)
    .sort((a, b) => a.f.seed - b.f.seed);
  let guard = 0;
  while (empties > 0 && guard < 40) {
    guard += 1;
    const owned = Object.values(state.seeds).reduce((a, b) => a + b, 0);
    if (owned >= empties) break;
    const pick = candidates[Math.floor(rngNext(state) * Math.min(6, candidates.length))];
    if (!buySeed(state, pick.i)) break;
  }
  // Buy tools when comfortably rich, in shelf order.
  TOOLS.forEach((tool, idx) => {
    if (!state.toolsOwned[idx] && state.pence > tool.cost + 30) buyTool(state, idx);
  });
  // Plant every empty plot.
  state.plots.forEach((plot, idx) => {
    if (plot.variety >= 0) return;
    const v = botChooseVariety(state, idx);
    if (v >= 0) plant(state, idx, v);
  });
  // Water anything thirsty.
  state.plots.forEach((plot, idx) => {
    if (plot.variety >= 0 && plot.moisture < 2) water(state, idx);
  });
}

export function botDay(state) {
  botPrepareDay(state);
  // The bees fly.
  const flight = planFlights(state);
  // Dusk: cut the day's blooms for the fair, fill the day's honeys.
  state.plots.forEach((plot, idx) => {
    if (isBlooming(plot) && !FLOWERS[plot.variety].night) harvest(state, idx);
  });
  const filled = fillHoneys(state, flight.byFamily, flight.chainPeak, flight.visits.length, 0);
  // Fair night, every 8th day.
  let fair = null;
  if (state.day % 8 === 0) fair = resolveFair(state);
  // Night falls.
  const night = resolveNight(state);
  return { flight, filled, fair, night };
}

export function runCampaign(seed) {
  const state = newGame(seed);
  const days = [];
  while (state.day <= TOTAL_DAYS) days.push(botDay(state));
  assertLedger(state);
  return {
    state,
    days,
    summary: {
      score: totalScore(state),
      blooms: state.score.blooms,
      night: state.score.night,
      fairs: state.score.fairs,
      grade: gradeOf(totalScore(state)).grade,
      pollinations: state.counters.pollinations,
      bestChain: state.counters.bestChain,
      bestDayBlooms: state.counters.bestDayBlooms,
      jarsFilled: state.counters.jarsFilled,
      fairsWon: state.counters.fairsWon,
      feats: state.featsEarned.size,
      wilts: state.counters.wilts,
      harvests: state.counters.harvests,
      pence: state.pence,
      auditRows: state.audit.length,
    },
  };
}
