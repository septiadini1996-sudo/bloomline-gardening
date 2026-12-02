// BLOOMLINE interactive controller: mouse and keyboard play on the same scenes
// the dossier shows. Plant, water and cut by hand; SPACE sends the bees out and
// the chain animates pop by pop; fairs and nights resolve through the sim.
import { FLOWERS, TOTAL_DAYS } from './data.mjs';
import {
  newGame, planFlights, fillHoneys, resolveNight, resolveFair,
  plant, water, harvest, buySeed, buyTool, isBlooming,
} from './sim.mjs';
import {
  renderDayScene, renderNightScene, renderLedger, renderFair,
  plotPos, card, text, INK, W,
} from './render.mjs';
import { LEDGER_PICKS } from './render.mjs';

const HANDS = ['seed', 'water', 'shears'];

export function startGame(canvas, seed = 7) {
  const ctx = canvas.getContext('2d');
  let state = newGame(seed);
  let phase = 'day'; // day | flight | night | fair | over
  let screen = 'garden'; // garden | ledger
  let hand = 'seed';
  let selectedSeed = 12;
  let market = 0;
  let flown = false;
  let flight = null;
  let poppedCount = 0;
  let flightClock = 0;
  let toast = null;
  let toastUntil = 0;

  function showToast(msg) {
    toast = msg;
    toastUntil = performance.now() + 2800;
  }

  function ownedRows() {
    return Object.entries(state.seeds).filter(([, c]) => c > 0).slice(0, 5);
  }

  function plotAt(x, y) {
    for (let i = 0; i < state.plots.length; i++) {
      const p = plotPos(i);
      if (Math.abs(x - p.x) < 58 && y > p.soilY - 78 && y < p.soilY + 18) return i;
    }
    return -1;
  }

  function startFlight() {
    if (flown || phase !== 'day') return;
    flight = planFlights(state);
    flown = true;
    poppedCount = 0;
    flightClock = 0;
    phase = 'flight';
    if (flight.grounded) showToast('The bees stay home in this weather — the garden drinks instead.');
  }

  function endDay() {
    if (phase !== 'day') return;
    if (!flown) flight = planFlights(state);
    fillHoneys(state, flight.byFamily, flight.chainPeak, flight.visits.length, 0);
    if (state.day % 8 === 0) {
      resolveFair(state);
      phase = 'fair';
    } else {
      doNight();
    }
  }

  function doNight() {
    resolveNight(state);
    phase = state.day > TOTAL_DAYS ? 'over' : 'night';
  }

  function advance() {
    if (phase === 'fair') doNight();
    else if (phase === 'night') {
      phase = 'day';
      flown = false;
      flight = null;
      poppedCount = 0;
    } else if (phase === 'over') {
      state = newGame(seed + state.day);
      phase = 'day';
      flown = false;
      flight = null;
    }
  }

  function clickGarden(x, y) {
    if (phase === 'night' || phase === 'fair' || phase === 'over') { advance(); return; }
    if (phase !== 'day') return;
    // hand chips
    HANDS.forEach((h, i) => {
      if (x >= 32 + i * 68 && x <= 94 + i * 68 && y >= 340 && y <= 380) hand = h;
    });
    // seed pouch rows select the seed in hand
    ownedRows().forEach(([key], i) => {
      if (x >= 16 && x <= 236 && y >= 150 + i * 19 && y <= 169 + i * 19) selectedSeed = Number(key);
    });
    // market row cycles the market variety
    if (x >= 28 && x <= 224 && y >= 252 && y <= 282) market = (market + 1) % FLOWERS.length;
    // the hives send the bees out
    if (x >= 16 && x <= 236 && y >= 548 && y <= 678) startFlight();
    // end day button
    if (x >= 1078 && x <= 1250 && y >= 712 && y <= 772) { endDay(); return; }
    // plots
    const idx = plotAt(x, y);
    if (idx >= 0) {
      const plot = state.plots[idx];
      if (hand === 'seed') {
        if (plot.variety < 0) {
          if (plant(state, idx, selectedSeed)) showToast(`Planted ${FLOWERS[selectedSeed].name}.`);
          else showToast(`No ${FLOWERS[selectedSeed].name} seeds — press B to buy from the market.`);
        }
      } else if (hand === 'water') {
        if (plot.variety >= 0) water(state, idx);
      } else if (hand === 'shears') {
        if (isBlooming(plot)) {
          harvest(state, idx);
          showToast('Cut for the bouquet basket.');
        }
      }
    }
  }

  function clickLedger(x, y) {
    if (x >= 1090 && x <= 1240 && y >= 22 && y <= 56) { screen = 'garden'; return; }
    LEDGER_PICKS.forEach((vi, i) => {
      const cx = 36 + (i % 4) * 224;
      const cy = 178 + Math.floor(i / 4) * 168;
      if (x >= cx && x <= cx + 212 && y >= cy && y <= cy + 156) {
        if (buySeed(state, vi)) showToast(`Bought a ${FLOWERS[vi].name} seed.`);
        else showToast('Not enough pence for that seed.');
      }
    });
    for (let i = 0; i < 8; i++) {
      const y0 = 464 + i * 15.4;
      if (x >= 932 && x <= 1244 && y >= y0 && y <= y0 + 15) {
        if (buyTool(state, i)) showToast('Tool bought — its effect is live.');
        else if (!state.toolsOwned[i]) showToast('Not enough pence for that tool.');
      }
    }
  }

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (W / rect.width);
    const y = (ev.clientY - rect.top) * (800 / rect.height);
    if (screen === 'ledger') clickLedger(x, y);
    else clickGarden(x, y);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === '1') hand = 'seed';
    else if (ev.key === '2') hand = 'water';
    else if (ev.key === '3') hand = 'shears';
    else if (ev.key === ' ') {
      ev.preventDefault();
      if (screen === 'garden') {
        if (phase === 'day') startFlight();
        else if (phase !== 'flight') advance();
      }
    } else if (ev.key === 'Enter') {
      if (screen === 'garden' && phase === 'day') endDay();
    } else if (ev.key === 'l' || ev.key === 'L') {
      if (phase === 'day') screen = screen === 'ledger' ? 'garden' : 'ledger';
    } else if (ev.key === 'b' || ev.key === 'B') {
      if (screen === 'garden' && phase === 'day') {
        if (buySeed(state, market)) { selectedSeed = market; showToast(`Bought a ${FLOWERS[market].name} seed.`); }
        else showToast('Not enough pence for that seed.');
      }
    } else if (ev.key === 'm' || ev.key === 'M') {
      market = (market + 1) % FLOWERS.length;
    }
  });

  let lastTs = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
    lastTs = ts;
    if (phase === 'flight' && flight) {
      flightClock += dt;
      poppedCount = Math.min(flight.visits.length, Math.floor(flightClock / 0.22));
      if (flightClock > flight.visits.length * 0.22 + 0.9) {
        phase = 'day';
        showToast(flight.grounded ? 'A quiet day in the garden.' : 'The bees are home. Cut the blooms, then end the day.');
      }
    }
    if (screen === 'ledger') {
      renderLedger(ctx, state);
      card(ctx, 1090, 22, 150, 34, { fill: '#FFF1CF', edge: '#E3B34E' });
      text(ctx, '← GARDEN (L)', 1165, 45, { px: 14, align: 'center', weight: 700 });
      text(ctx, 'click a flower card to buy its seed · click a tool row to buy the tool', 36, 788, { px: 12.5, colour: '#7A6353', weight: 500 });
    } else if (phase === 'day' || phase === 'flight') {
      renderDayScene(ctx, state, {
        flight: phase === 'flight' || flown ? flight : null,
        poppedCount: phase === 'flight' ? poppedCount : flown && flight ? flight.visits.length : 0,
        hand,
        market,
      });
      if (phase === 'day') {
        card(ctx, 1078, 712, 172, 60, { fill: '#FFB627', edge: INK });
        text(ctx, 'END DAY ▸', 1164, 749, { px: 19, align: 'center', weight: 700 });
        text(ctx, 'click plots to tend them · SPACE flies the bees · L opens the ledger', 272, 792 - 4, { px: 12, colour: '#7A6353', weight: 500 });
      }
    } else if (phase === 'night') {
      renderNightScene(ctx, state);
      text(ctx, 'click or press SPACE for the morning', 640, 792 - 4, { px: 12.5, align: 'center', colour: '#B9C4E8', weight: 500 });
    } else {
      renderFair(ctx, state);
      if (phase === 'fair') text(ctx, 'click or press SPACE to see the night', 640, 792 - 4, { px: 12.5, align: 'center', colour: '#7A6353', weight: 600 });
      if (phase === 'over') text(ctx, 'the year is done — click to garden again', 640, 792 - 4, { px: 12.5, align: 'center', colour: '#7A6353', weight: 600 });
    }
    if (toast && performance.now() < toastUntil) {
      card(ctx, 390, 112, 500, 36, { fill: '#46332A', edge: '#46332A' });
      text(ctx, toast, 640, 136, { px: 14.5, align: 'center', colour: '#FFF7E6', weight: 600 });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
