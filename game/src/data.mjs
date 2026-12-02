// BLOOMLINE content tables: every number the dossier advertises lives here and is
// read by the simulation, so the catalogue can never claim what the game lacks.
// 36 flower varieties in 6 families, 10 honeys, 18 feats, 12 fairs, 6 weathers,
// 8 tools, 5 rivals, 4 terraces, 4 seasons of 24 days = a 96-day campaign.

// Petal shapes the renderer knows how to draw, one per family.
export const FAMILIES = [
  { id: 'aster', name: 'Aster', shape: 'daisy', colour: '#E8B4D8' },
  { id: 'bell', name: 'Bell', shape: 'bell', colour: '#9FB6E8' },
  { id: 'clover', name: 'Clover', shape: 'puff', colour: '#F2A7C3' },
  { id: 'poppy', name: 'Poppy', shape: 'cup', colour: '#F0836B' },
  { id: 'rose', name: 'Rose', shape: 'spiral', colour: '#E86A7A' },
  { id: 'spike', name: 'Spike', shape: 'spike', colour: '#B49FE0' },
];

// season: 0 Spring, 1 Sunhigh, 2 Amberfall, 3 Frostmere, -1 blooms in any season.
// grow: days of watered growth from seed to full bloom. nectar: points per bee visit.
// bouquet: pence value when the bloom is cut and judged at a fair.
export const FLOWERS = [
  // Aster family — daisies, steady and cheerful.
  { name: 'Sunwhirl Aster', family: 0, colour: '#F7C948', nectar: 3, grow: 3, season: 0, night: false, seed: 3, bouquet: 7, love: 'BEES LOVE: a flat landing pad, first stop of the morning' },
  { name: 'Pale Comet Aster', family: 0, colour: '#F2E6F5', nectar: 4, grow: 4, season: 0, night: false, seed: 4, bouquet: 8, love: 'BEES LOVE: pale petals they can spot through spring mist' },
  { name: 'Rosy Nebula Aster', family: 0, colour: '#EF8FBF', nectar: 5, grow: 4, season: 1, night: false, seed: 4, bouquet: 9, love: 'BEES LOVE: a warm centre that holds the noon heat' },
  { name: 'Golden Hour Aster', family: 0, colour: '#F59E42', nectar: 6, grow: 5, season: 1, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: opening exactly when the light turns to honey' },
  { name: 'Violet Drift Aster', family: 0, colour: '#9B7ED9', nectar: 5, grow: 5, season: 2, night: false, seed: 5, bouquet: 10, love: 'BEES LOVE: a late-season nectar when little else flowers' },
  { name: 'Snowcap Aster', family: 0, colour: '#FBF7EF', nectar: 6, grow: 6, season: 3, night: false, seed: 6, bouquet: 12, love: 'BEES LOVE: braving the frost so winter bees still eat' },
  // Bell family — hanging bells the bees climb inside.
  { name: 'Dawnchime Bell', family: 1, colour: '#A8C3EC', nectar: 4, grow: 3, season: 0, night: false, seed: 3, bouquet: 8, love: 'BEES LOVE: a bell that rings them awake at first light' },
  { name: 'Honeydew Bell', family: 1, colour: '#BFE3C8', nectar: 5, grow: 4, season: 0, night: false, seed: 4, bouquet: 9, love: 'BEES LOVE: dew pooled sweet inside every cup' },
  { name: 'Pixie Parasol Bell', family: 1, colour: '#D3B8F0', nectar: 4, grow: 4, season: 1, night: false, seed: 4, bouquet: 8, love: 'BEES LOVE: shade to work under on the hottest days' },
  { name: 'Twilight Toll Bell', family: 1, colour: '#7E93D6', nectar: 6, grow: 5, season: 2, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: the last nectar run before the hive doors close' },
  { name: 'Emberglow Bell', family: 1, colour: '#EFA08A', nectar: 6, grow: 5, season: 2, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: petals warm as embers on cold evenings' },
  { name: 'Moonchime Bell', family: 1, colour: '#DCE9F7', nectar: 8, grow: 6, season: -1, night: true, seed: 7, bouquet: 14, love: 'BEES LOVE: nothing — the moths keep this one for themselves' },
  // Clover family — round puffs, the hive's bread and butter.
  { name: 'Firstlight Clover', family: 2, colour: '#F6D8E4', nectar: 3, grow: 2, season: 0, night: false, seed: 2, bouquet: 6, love: 'BEES LOVE: the fastest breakfast in the whole garden' },
  { name: 'Honeypot Clover', family: 2, colour: '#F2A7C3', nectar: 5, grow: 3, season: 0, night: false, seed: 3, bouquet: 8, love: 'BEES LOVE: a hundred tiny straws in every puff' },
  { name: 'Fourleaf Parade Clover', family: 2, colour: '#A8D8A8', nectar: 5, grow: 4, season: 1, night: false, seed: 4, bouquet: 10, love: 'BEES LOVE: luck — four leaves mean four landings' },
  { name: 'Crimson Crown Clover', family: 2, colour: '#D95F76', nectar: 6, grow: 4, season: 1, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: a red flag they can see from the hive roof' },
  { name: 'Meadowfoam Clover', family: 2, colour: '#FBF0F5', nectar: 5, grow: 5, season: 2, night: false, seed: 4, bouquet: 9, love: 'BEES LOVE: foam-soft petals for tired autumn wings' },
  { name: 'Duskberry Clover', family: 2, colour: '#B6789E', nectar: 7, grow: 6, season: 3, night: false, seed: 6, bouquet: 12, love: 'BEES LOVE: deep winter stores in a dusky puff' },
  // Poppy family — paper cups that open all at once.
  { name: 'Scarlet Post Poppy', family: 3, colour: '#E84A3C', nectar: 4, grow: 3, season: 0, night: false, seed: 3, bouquet: 8, love: 'BEES LOVE: a red envelope they cannot resist opening' },
  { name: 'Blush Letter Poppy', family: 3, colour: '#F5AFA0', nectar: 5, grow: 4, season: 1, night: false, seed: 4, bouquet: 9, love: 'BEES LOVE: pollen dusted thick as blush powder' },
  { name: 'Sunmail Poppy', family: 3, colour: '#F7B733', nectar: 6, grow: 4, season: 1, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: a stamp of gold in the middle of the cup' },
  { name: 'Velvet Stamp Poppy', family: 3, colour: '#B03A5B', nectar: 7, grow: 5, season: 2, night: false, seed: 6, bouquet: 13, love: 'BEES LOVE: velvet petals that hold the day\u2019s last warmth' },
  { name: 'Cloudscript Poppy', family: 3, colour: '#F3E9E2', nectar: 5, grow: 5, season: 2, night: false, seed: 4, bouquet: 10, love: 'BEES LOVE: white petals written over with pollen trails' },
  { name: 'Midnight Post Poppy', family: 3, colour: '#5B4A8A', nectar: 9, grow: 6, season: -1, night: true, seed: 7, bouquet: 15, love: 'BEES LOVE: nothing — it posts its letters to the moths' },
  // Rose family — spirals, slow to open, worth the wait.
  { name: 'Teacup Rose', family: 4, colour: '#F2B8C6', nectar: 5, grow: 5, season: 0, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: a spiral staircase down to the nectar' },
  { name: 'Firstblush Rose', family: 4, colour: '#F08CA0', nectar: 6, grow: 5, season: 1, night: false, seed: 5, bouquet: 12, love: 'BEES LOVE: blushing petals that scent the whole terrace' },
  { name: 'Amber Jam Rose', family: 4, colour: '#E8863C', nectar: 7, grow: 6, season: 1, night: false, seed: 6, bouquet: 14, love: 'BEES LOVE: nectar thick as jam on toast' },
  { name: 'Copper Kettle Rose', family: 4, colour: '#C96F4A', nectar: 7, grow: 6, season: 2, night: false, seed: 6, bouquet: 13, love: 'BEES LOVE: a warm copper glow in the autumn beds' },
  { name: 'Winterhearth Rose', family: 4, colour: '#C24555', nectar: 8, grow: 7, season: 3, night: false, seed: 7, bouquet: 15, love: 'BEES LOVE: a hearth of nectar in the coldest weeks' },
  { name: 'Moonmilk Rose', family: 4, colour: '#F5EFE0', nectar: 9, grow: 7, season: -1, night: true, seed: 8, bouquet: 16, love: 'BEES LOVE: nothing — it pours its milk for moths alone' },
  // Spike family — lavender towers, chain lightning for bees.
  { name: 'Purple Hush Spike', family: 5, colour: '#8E7CC3', nectar: 5, grow: 4, season: 0, night: false, seed: 4, bouquet: 9, love: 'BEES LOVE: a tower of forty doors, all open' },
  { name: 'Honeysmoke Spike', family: 5, colour: '#B49FE0', nectar: 6, grow: 5, season: 1, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: climbing a smokestack of sweetness' },
  { name: 'Cathedral Spike', family: 5, colour: '#7A68B8', nectar: 7, grow: 6, season: 1, night: false, seed: 6, bouquet: 13, love: 'BEES LOVE: bells all the way up the spire' },
  { name: 'Embermint Spike', family: 5, colour: '#6FA287', nectar: 6, grow: 5, season: 2, night: false, seed: 5, bouquet: 11, love: 'BEES LOVE: mint-cool nectar after hot work' },
  { name: 'Silvermist Spike', family: 5, colour: '#C9CDE0', nectar: 7, grow: 6, season: 3, night: false, seed: 6, bouquet: 12, love: 'BEES LOVE: a misty tower that never dries out' },
  { name: 'Starlight Spike', family: 5, colour: '#4A5AA8', nectar: 9, grow: 7, season: -1, night: true, seed: 8, bouquet: 16, love: 'BEES LOVE: nothing — its stars open for the night shift' },
];

// The 10 honeys. A jar fills when one day's pollinations meet the recipe:
// families: counts needed per family id; night: nocturnal blooms needed instead.
export const HONEYS = [
  { name: 'Firstlight Honey', families: { 2: 6 }, jars: 30, note: 'pure clover, the hive\u2019s first jar of spring' },
  { name: 'Bellmead Honey', families: { 1: 6 }, jars: 30, note: 'pale and ringing-clear, from bell nectar' },
  { name: 'Poppygold Honey', families: { 3: 6 }, jars: 30, note: 'amber-red, tastes of summer post' },
  { name: 'Rosepetal Honey', families: { 4: 6 }, jars: 32, note: 'blushing, slow-set, the fair judges\u2019 favourite' },
  { name: 'Asterlight Honey', families: { 0: 6 }, jars: 30, note: 'bright and daisy-fresh' },
  { name: 'Spikemint Honey', families: { 5: 6 }, jars: 32, note: 'cool mint finish from the spike towers' },
  { name: 'Crossbloom Honey', families: { 0: 3, 2: 3, 3: 3 }, jars: 36, note: 'three families in one jar, a garden in a spoon' },
  { name: 'Moonmilk Honey', families: {}, night: 5, jars: 40, note: 'made by moths at midnight, silver-pale' },
  { name: 'Royal Cascade Honey', families: {}, chain: 12, jars: 44, note: 'needs a chain of 12 blooms in a single day' },
  { name: 'Thousand-Petal Honey', families: {}, blooms: 20, jars: 48, note: 'needs 20 blooms pollinated in a single day' },
];

// The 18 feats. `test` names a counter on the run state the sim maintains.
export const FEATS = [
  { name: 'First Pollen', hint: 'one flower pollinated', test: 'pollinations>=1' },
  { name: 'Chain Reaction', hint: 'a chain of 4 blooms', test: 'bestChain>=4' },
  { name: 'Full Cascade', hint: 'a chain of 8 blooms', test: 'bestChain>=8' },
  { name: 'River of Bees', hint: 'a chain of 16 blooms', test: 'bestChain>=16' },
  { name: 'Bloomstorm', hint: '30 pollinations in one day', test: 'bestDayBlooms>=30' },
  { name: 'Full Terraces', hint: 'all 32 plots planted at once', test: 'fullBeds>=1' },
  { name: 'Every Terrace Singing', hint: 'a bloom open on all 4 terraces', test: 'allTerraces>=1' },
  { name: 'First Jar', hint: 'fill one honey jar', test: 'jarsFilled>=1' },
  { name: 'Pantry Shelf', hint: 'fill 5 honey jars', test: 'jarsFilled>=5' },
  { name: 'Honey Baron', hint: 'make all 10 honeys', test: 'honeyKinds>=10' },
  { name: 'Fair Favourite', hint: 'place first at any fair', test: 'fairsWon>=1' },
  { name: 'Rosette Collector', hint: 'win 3 fairs', test: 'fairsWon>=3' },
  { name: 'Grand Champion', hint: 'win the Great Honey Fair', test: 'grandWon>=1' },
  { name: 'Night Gardener', hint: '10 moth visits in one night', test: 'bestNight>=10' },
  { name: 'Moonlit Row', hint: '6 moonflowers open in one night', test: 'bestMoonOpen>=6' },
  { name: 'Botanist', hint: '24 varieties pollinated', test: 'varietiesSeen>=24' },
  { name: 'Full Catalogue', hint: 'all 36 varieties pollinated', test: 'varietiesSeen>=36' },
  { name: 'Storm Singer', hint: '20 night points in a storm', test: 'stormNight>=20' },
];

// The 12 fairs, one every 8 days. bonus: family id paid at 1.5x that day.
export const FAIRS = [
  { name: 'Spring Tithe Fair', bonus: 2, need: 200 },
  { name: 'First Honey Fair', bonus: 0, need: 262 },
  { name: 'Poppyday Fair', bonus: 3, need: 324 },
  { name: 'Sunhigh Fair', bonus: 4, need: 386 },
  { name: 'Longest Day Fair', bonus: 5, need: 448 },
  { name: 'Meadowlark Fair', bonus: 2, need: 510 },
  { name: 'Amberfall Fair', bonus: 0, need: 572 },
  { name: 'Harvest Moon Fair', bonus: 1, need: 634 },
  { name: 'First Frost Fair', bonus: 4, need: 696 },
  { name: 'Hearthlight Fair', bonus: 3, need: 758 },
  { name: 'Deepwinter Fair', bonus: 5, need: 820 },
  { name: 'The Great Honey Fair', bonus: -1, need: 900 },
];

// The 6 weathers. range: bee flight range multiplier. dry: nightly moisture loss.
// grounded: no bee flights that day. nectar: point multiplier. nightBonus: moth multiplier.
export const WEATHERS = [
  { name: 'Bright Calm', icon: 'sun', range: 1.0, dry: 1, grounded: false, nectar: 1.0, nightBonus: 1.0, note: 'a plain good day for wings' },
  { name: 'Honey Heat', icon: 'heat', range: 1.3, dry: 2, grounded: false, nectar: 1.0, nightBonus: 1.0, note: 'bees fly far, soil dries fast' },
  { name: 'Gustfront', icon: 'wind', range: 0.7, dry: 1, grounded: false, nectar: 1.0, nightBonus: 1.0, note: 'gusts scatter the bees, chains break' },
  { name: 'Soft Rain', icon: 'rain', range: 0, dry: 0, grounded: true, nectar: 1.0, nightBonus: 1.0, note: 'bees stay home, every bed drinks deep' },
  { name: 'Golden Haze', icon: 'haze', range: 1.0, dry: 1, grounded: false, nectar: 1.5, nightBonus: 1.0, note: 'nectar runs half again as sweet' },
  { name: 'Stormwatch', icon: 'storm', range: 0, dry: 0, grounded: true, nectar: 1.0, nightBonus: 2.0, note: 'no flights, but the moonflowers love it' },
];

// The 8 tools, bought with pence, each with a real effect in the sim.
export const TOOLS = [
  { name: 'Smoker', cost: 60, note: 'calm bees fly 40% further', effect: 'range' },
  { name: 'Glass Watering Can', cost: 45, note: 'watering splashes 2 plots at once', effect: 'splash' },
  { name: 'Pollen Brush', cost: 50, note: 'hand-pollinate one flower a day', effect: 'brush' },
  { name: 'Wide Hive Gates', cost: 70, note: 'two more bees on every flight', effect: 'bees' },
  { name: 'Moth Lantern', cost: 55, note: 'moths make half again as many visits', effect: 'moths' },
  { name: 'Compost Fork', cost: 40, note: 'soil holds its moisture twice as long', effect: 'compost' },
  { name: 'Gilded Secateurs', cost: 65, note: 'bouquets judge 25% higher', effect: 'secateurs' },
  { name: 'Weather Vane', cost: 35, note: 'tomorrow\u2019s weather, told today', effect: 'vane' },
];

// The 5 rival growers on the fair leaderboard.
export const RIVALS = [
  { name: 'Marigold Vane', base: 120, growth: 62, quote: 'Bees are just gossip with wings; I simply listen faster.' },
  { name: 'Old Tom Thistledown', base: 105, growth: 56, quote: 'Forty years I\u2019ve gardened. The bees grade on a curve.' },
  { name: 'Priya Larkspur', base: 135, growth: 68, quote: 'I plant for the chain, not the flower. Watch the badges.' },
  { name: 'The Holloway Twins', base: 95, growth: 52, quote: 'Two gardeners, one hive, no mercy.' },
  { name: 'Baron von Bloom', base: 112, growth: 60, quote: 'A garden without a ledger is just weeds with hopes.' },
];

// The 4 terraces, 8 plots each, with their real bonuses.
export const TERRACES = [
  { name: 'Dawnstep Terrace', note: 'spring growth +25%', bonus: 'spring' },
  { name: 'Hivebank Terrace', note: 'bee range +15%', bonus: 'range' },
  { name: 'Amberfall Ledge', note: 'autumn bouquets +25%', bonus: 'autumn' },
  { name: 'Moonwell Terrace', note: 'night blooms +50%', bonus: 'night' },
];

export const SEASONS = ['Spring', 'Sunhigh', 'Amberfall', 'Frostmere'];
export const DAYS_PER_SEASON = 24;
export const TOTAL_DAYS = 96;
export const PLOTS_PER_TERRACE = 8;
export const GRADE_BANDS = [
  { grade: 'S', min: 11000, label: 'Grand Keeper of the Bloomline' },
  { grade: 'A', min: 8000, label: 'Keeper of the Bloomline' },
  { grade: 'B', min: 5200, label: 'Friend of Bees' },
  { grade: 'C', min: 2600, label: 'Promising Gardener' },
  { grade: 'D', min: 0, label: 'Seedling' },
];
