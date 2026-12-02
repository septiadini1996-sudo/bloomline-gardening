// BLOOMLINE boot: load the Fredoka face, then either start the interactive game
// or — with ?shot=day|night|ledger|fair — stage one deterministic dossier frame
// with the game's own sim and renderer, and flag when it is ready to capture.
import { FLOWERS, WEATHERS } from './data.mjs';
import {
  newGame, botDay, botPrepareDay, planFlights, fillHoneys, resolveNight,
  harvest, plant, water, isBlooming, runCampaign, stageOf,
} from './sim.mjs';
import { renderDayScene, renderNightScene, renderLedger, renderFair, setBackdrops } from './render.mjs';
import { startGame } from './game.mjs';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Freeze a morning mid-chain: the garden prepared, the flight planned, and the
// first 19 pops already bloomed — badges at x2, x4 and x8 all on show.
function buildDayShot(seed) {
  let s = newGame(seed);
  let fallback = null;
  while (s.day <= 62) {
    const probe = structuredClone(s);
    botPrepareDay(probe);
    if (!WEATHERS[probe.weather].grounded && probe.day >= 30) {
      const flight = planFlights(probe);
      if (flight.visits.length >= 19) return growIn(probe, flight);
      fallback = { state: probe, flight };
    }
    botDay(s);
  }
  return fallback ? growIn(fallback.state, fallback.flight) : fallback;
}

// The photograph is taken a few watered evenings after the morning the flight
// was planned: every bed the bot had planted stands grown to bloom (one bud
// on Dawnstep still a breath from opening), so the terraces read full. Only
// plot growth moves — the flight, the day, the purse and every printed
// number still describe the morning they were booked.
function growIn(state, flight) {
  state.plots.forEach((p, i) => {
    if (p.variety < 0 || stageOf(p) >= 4) return;
    const grow = FLOWERS[p.variety].grow;
    p.progress = i === 0 ? grow * 0.85 : grow;
  });
  return { state, flight };
}

// Stage a moon garden across all four terraces, grow it through six real
// nights, then capture the seventh: moonflowers open on every terrace, moths
// at work the whole garden over, the pantry filling.
function buildNightShot(seed) {
  const s = newGame(seed);
  while (s.day < 40) botDay(s);
  const nightVars = [35, 29, 23, 11]; // Starlight Spike, Moonmilk Rose, Midnight Post Poppy, Moonchime Bell
  const dayVars = [1, 7, 8, 14, 15, 19, 20, 30]; // grow-4 day varieties, mixed families
  nightVars.forEach((v) => { s.seeds[v] = (s.seeds[v] || 0) + 10; });
  dayVars.forEach((v) => { s.seeds[v] = (s.seeds[v] || 0) + 10; });
  // the keeper replants EVERY bed: five moonflower beds on each terrace now,
  // the other three beds per terrace left ready for the day varieties below —
  // so the photographed night shift works the whole garden, not one terrace
  const nightLocal = new Set([0, 2, 4, 5, 7]);
  s.plots.forEach((p) => { p.variety = -1; p.progress = 0; p.dryNights = 0; });
  let nk = 0;
  const daySpots = [];
  s.plots.forEach((p, i) => {
    if (nightLocal.has(i % 8)) plant(s, i, nightVars[nk++ % nightVars.length]);
    else daySpots.push(i);
  });
  for (let n = 0; n < 6; n++) {
    // three nights in, the fast day varieties go into the remaining beds:
    // three watered nights bring them only to bud, so the dusk harvest below
    // passes them by — and the seventh night opens them with the moonflowers
    if (n === 3) daySpots.forEach((i, k) => plant(s, i, dayVars[k % dayVars.length]));
    s.plots.forEach((p, i) => { if (p.variety >= 0 && p.moisture < 3) water(s, i); });
    resolveNight(s);
  }
  const flight = planFlights(s);
  s.plots.forEach((p, i) => { if (isBlooming(p) && !FLOWERS[p.variety].night) harvest(s, i); });
  fillHoneys(s, flight.byFamily, flight.chainPeak, flight.visits.length, 0);
  // one last drink all round before the photographed night, so the slow
  // seven-night moonflowers (Starlight Spike, Moonmilk Rose) still open
  s.plots.forEach((p, i) => { if (p.variety >= 0 && p.moisture < 3) water(s, i); });
  resolveNight(s);
  return { state: s };
}

async function boot() {
  try {
    const face = new FontFace('Fredoka', "url('assets/fredoka.ttf')");
    await face.load();
    document.fonts.add(face);
  } catch {
    // the canvas falls back to a system rounded sans; the game still plays
  }
  try {
    // the painted stage: hang the two garden paintings before anything is
    // drawn; if either fails to arrive, the vector sky and terraces stand in
    const load = (src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    const [day, night] = await Promise.race([
      Promise.all([load('assets/garden-day.jpg'), load('assets/garden-night.jpg')]),
      new Promise((r) => setTimeout(() => r([null, null]), 5000)),
    ]);
    setBackdrops({ day, night });
  } catch {
    // no paintings: the game still plays on its vector stage
  }
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? 7);
  const shot = params.get('shot');
  if (!shot) {
    startGame(canvas, seed);
    return;
  }
  if (shot === 'day') {
    const { state, flight } = buildDayShot(seed);
    renderDayScene(ctx, state, {
      flight,
      poppedCount: Math.min(19, flight.visits.length),
      hand: 'water',
    });
  } else if (shot === 'night') {
    const { state } = buildNightShot(seed);
    renderNightScene(ctx, state);
  } else if (shot === 'ledger') {
    const s = newGame(seed);
    while (s.day <= 50) botDay(s);
    renderLedger(ctx, s);
  } else if (shot === 'fair') {
    const { state } = runCampaign(seed);
    // The campaign ends in deep winter with bare beds; the keeper re-sows a
    // spread of varieties — none slower than grow 6, the three slowest being
    // Frostmere kinds the season hurries — and grows them five watered
    // nights so the fair photograph shows the garden in full bloom. The
    // spread holds no night varieties, so the extra nights book no night
    // points and the fair's own numbers stand untouched.
    const spread = [0, 12, 30, 6, 18, 15, 5, 17, 34, 24, 9, 21];
    state.plots.forEach((p) => { p.variety = -1; p.progress = 0; p.dryNights = 0; });
    spread.forEach((v) => { state.seeds[v] = (state.seeds[v] || 0) + 3; });
    state.plots.forEach((p, i) => {
      const v = spread[i % spread.length];
      if ((state.seeds[v] || 0) > 0) plant(state, i, v);
    });
    for (let n = 0; n < 5; n++) {
      state.plots.forEach((p, i) => { if (p.variety >= 0) water(state, i); });
      resolveNight(state);
    }
    renderFair(ctx, state);
  }
  window.__shotReady = true;
}

boot();
