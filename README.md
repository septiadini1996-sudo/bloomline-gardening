# bloomline-gardening

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/septiadini1996-sudo/bloomline-gardening/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/septiadini1996-sudo/bloomline-gardening/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**BLOOMLINE — the bee-kept garden.** A side-view terraced flower garden where the bees do the gardening in plain sight: they fly from bloom to bloom along dotted pollen trails, every visit pops a flower open, and every pop carries the next bee further, so a well-planted row cascades through chain multipliers of x2, x4 and x8. By day you plant, water and time the hive gates; by night the moonflowers open, moths work the night shift, and the day's blooms become honey. 36 flower varieties at 5 growth stages, 32 plots on 4 terraces, 96 days across 4 seasons, 12 fairs against 5 rival growers, 10 honeys, 18 feats, 6 weathers and 8 tools — every number in the game is computed by its own deterministic simulation, and the score ledger balances to the point.

Play it: click plots with the seed hand, watering can or shears; SPACE sends the bees out; L opens the Flower Ledger, where seeds and tools are bought; END DAY settles the garden, and every 8th day is a fair.

## Run it

```sh
node serve.ts   # serve the game at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in (out/dossier.json)
node tools/sim-run.mjs   # verify a full 96-day campaign headlessly
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=5c10w57m&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
