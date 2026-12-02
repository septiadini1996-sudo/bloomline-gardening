// Headless verification: run whole 96-day campaigns with the bot gardener and
// print the headline numbers. The sim asserts its own score ledger as it goes.
// Usage: node tools/sim-run.mjs [seed ...]
import { runCampaign } from '../game/src/sim.mjs';

const seeds = process.argv.slice(2).map(Number);
const list = seeds.length > 0 ? seeds : [7, 21, 42];
for (const seed of list) {
  const { summary, state } = runCampaign(seed);
  console.log(`seed ${seed}:`, JSON.stringify(summary));
  console.log(
    `  fairs: ${state.fairHistory.map((f) => `#${f.fair + 1}:${f.points}pts/${f.place}${ordinal(f.place)}`).join(' ')}`,
  );
  console.log(`  feats earned: ${[...state.featsEarned].join(',') || 'none'}`);
}
function ordinal(n) {
  return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
}
