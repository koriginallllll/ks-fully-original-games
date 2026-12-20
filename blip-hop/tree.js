// ===== Blip Hop: the upgrade tree (data + save) =====
// Square = normal upgrade, octagon = rare ability, big octagon = legendary.
// x/y are tree units from the middle (y up is negative). `from` = connected nodes: any one of them bought opens this one.

// language: the games list has an EN/DE switch (kgames.lang); ?lang=de works too
const LANG = (() => { try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'de' || q === 'en') localStorage.setItem('kgames.lang', q); return localStorage.getItem('kgames.lang') === 'de' ? 'de' : 'en' } catch (e) { return 'en' } })();
const DE = LANG === 'de', tr = (en, de) => DE ? de : en;
document.documentElement.lang = LANG;

const SAVE_KEY = 'kgames.blip-hop.save';
const SV = (() => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') } catch (e) {}
  s = Object.assign({v: 1, dust: 0, cores: 0, lv: {}, runs: 0, total: 0, pend: null, cheats: {}, crack: 0, autoOn: 0}, s || {});
  if (s.pend) { s.dust += s.pend.dust || 0; s.cores += s.pend.cores || 0; s.pend = null } // a run that got cut off still pays out
  return s;
})();
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)) } catch (e) {} }
const lvOf = id => SV.lv[id] || 0;

// colors per branch: light, base, dark
const CAT = {
  heart: ['#fff4d0', '#ff9a2e', '#9c4320'],
  dust: ['#f6e29a', '#e8c15a', '#8a5f1e'],
  aim: ['#cfe7fb', '#7fb4e8', '#2f4f8a'],
  tough: ['#b4e07a', '#6fae5a', '#2b5530'],
  gold: ['#f39ab4', '#d9577a', '#6f2445'],
  rare: ['#e9c7f2', '#b07ac8', '#55307a'],
  leg: ['#fff4d0', '#ffd34a', '#b8661f']
};
const CORE_C = ['#d6fbff', '#6fe3f0', '#2b8fa8'];

// 9x9 pixel icons
const ICONS = {
  heart: ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........'],
  spark: ['....#....', '...###...', '...###...', '.#######.', '#########', '.#######.', '...###...', '...###...', '....#....'],
  cloud: ['.........', '...##....', '..####.#.', '.#######.', '#########', '#########', '.........', '.#..#..#.', '...#..#..'],
  target: ['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..'],
  flame: ['....#....', '...##....', '..###.#..', '..#####..', '.###.###.', '.##...##.', '.##...##.', '..##.##..', '...###...'],
  coins: ['...#.#...', '....#....', '..#####..', '.#######.', '####.####', '###...###', '####.####', '.#######.', '..#####..'],
  storm: ['.#.......', '###...#..', '.#...###.', '......#..', '..#......', '.###..#..', '..#..###.', '......#..', '.........'],
  ring: ['...###...', '.##...##.', '.#.....#.', '#.......#', '#...#...#', '#.......#', '.#.....#.', '.##...##.', '...###...'],
  dots: ['....#####', '.......##', '......#.#', '.....#...', '.........', '...#.....', '.........', '.#.......', '#........'],
  orbit: ['..####...', '.#....#..', '#......#.', '#.....###', '#......#.', '#........', '.#....#..', '..####...', '.........'],
  eye: ['.........', '.........', '..#####..', '.#..#..#.', '#..###..#', '.#..#..#.', '..#####..', '.........', '.........'],
  clock: ['..#####..', '.#..#..#.', '#...#...#', '#...#...#', '#...###.#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
  zoom: ['..###....', '.#...#...', '#.....#..', '#.###.#..', '#.....#..', '.#...#...', '..###.#..', '.......#.', '........#'],
  pin: ['....#....', '...###...', '....#....', '....#....', '....#....', '#...#...#', '##..#..##', '.##.#.##.', '..#####..'],
  shell: ['.#######.', '#########', '####.####', '###...###', '.##...##.', '.###.###.', '..#####..', '...###...', '....#....'],
  regrow: ['.#######.', '####.####', '###...###', '####.####', '.#######.', '.#######.', '..#####..', '...###...', '....#....'],
  rock: ['.........', '...####..', '..######.', '.##.#####', '.########', '#####.##.', '.######..', '..####...', '.........'],
  rocket: ['....#....', '...###...', '...#.#...', '...###...', '...###...', '..#####..', '.##.#.##.', '.#..#..#.', '....#....'],
  magnet: ['##.....##', '##.....##', '.........', '##.....##', '##.....##', '.##...##.', '..#####..', '...###...', '.........'],
  motes: ['.#.......', '###...#..', '.#...###.', '......#..', '..#......', '.###.....', '..#...#..', '.....###.', '......#..'],
  lanes: ['......###', '.......##', '......#.#', '.........', '....#....', '.........', '..#......', '.........', '#........'],
  planet: ['.........', '...###...', '..#####..', '.#######.', '#########', '.#######.', '..#####..', '...###...', '.........'],
  crystal: ['....#....', '...###...', '..#####..', '.##.####.', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  nudge: ['.........', '....#....', '....##...', '#######..', '#...##...', '#...#....', '#........', '#........', '#........'],
  bounce: ['#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....', '.........', '#########', '.........', '.........'],
  phoenix: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..#####..', '...###...', '..#.#.#..', '.#..#..#.'],
  moon: ['..####...', '.###.....', '###......', '###......', '###......', '###......', '###......', '.###.....', '..####...'],
  warp: ['.#######.', '#.......#', '#.#####.#', '#.#...#.#', '#.#.#.#.#', '#.#.###.#', '#.#.....#', '#.#######', '.........'],
  pick: ['..####...', '.#....##.', '......##.', '.....#.#.', '....#....', '...#.....', '..#......', '.#.......', '#........'],
  star: ['.....#...', '.....#...', '..#######', '...#####.', '....###..', '...##.##.', '...#...#.', '.#.......', '#........'],
  x2: ['.........', '#.#..###.', '#.#....#.', '.#...###.', '#.#..#...', '#.#..###.', '.........', '.........', '.........'],
  gravity: ['#.......#', '.#.....#.', '...###...', '..#####..', '..#####..', '..#####..', '...###...', '.#.....#.', '#.......#'],
  iron: ['#........', '.#.......', '..#......', '...#.###.', '....#####', '...######', '...######', '....####.', '.....##..'],
  vacuum: ['#########', '.#######.', '..#####..', '...###...', '....##...', '....#....', '...##....', '...#.....', '.........'],
  plus: ['.........', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '.........'],
  bolt: ['....###..', '...###...', '..###....', '.#######.', '....###..', '...###...', '..##.....', '.##......', '.#.......'],
  q: ['..####...', '.##..##..', '.....##..', '....##...', '...##....', '...##....', '.........', '...##....', '...##....']
};

const n2 = n => n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : Math.round(n);
const pct = n => Math.round(n * 100) + '%';
const NODES = [
  {id: 'core', x: 0, y: 0, cat: 'heart', icon: 'heart', name: "Da Heart", max: 1, cost: [5, 1],
    desc: "Wakes up the whole upgrade tree bro. Every planet drops more dust for Blip.", fx: l => '+' + l + ' dust per planet'},

  // ---- north: dust ----
  {id: 'n1', x: 0, y: -1.3, from: ['core'], cat: 'dust', icon: 'spark', name: "Dust Drip", max: 5, cost: [10, 1.55],
    desc: "Blip shakes more dust off every planet it lands on. Free money fr.", fx: l => '+' + l + ' dust per planet'},
  {id: 'n2', x: 0, y: -2.6, from: ['n1'], cat: 'dust', icon: 'cloud', name: "Dust Everywhere", max: 4, cost: [24, 1.7],
    desc: "Way more lil dust motes floatin around in space.", fx: l => '+' + 40 * l + '% motes'},
  {id: 'n3', x: 0, y: -3.9, from: ['n2'], cat: 'dust', icon: 'target', name: "Headshot", max: 3, cost: [55, 1.8],
    desc: "Fly straight into the middle of a planet = HEADSHOT. Bonus dust every time.", fx: l => '+' + 3 * l + ' dust per headshot'},
  {id: 'n3a', x: -1.15, y: -4.6, from: ['n3'], cat: 'dust', icon: 'target', name: "Big Head Mode", max: 3, cost: [90, 1.8],
    desc: "The headshot zone in the middle of planets gets bigger. Easier headshots ngl.", fx: l => '+' + 20 * l + '% headshot zone'},
  {id: 'n4', x: 0, y: -5.2, from: ['n3'], cat: 'dust', icon: 'flame', name: "On Fire Streak", max: 3, cost: [150, 1.9],
    desc: "Hop planet after planet without goin round one more than 1.5 times. Every hop in a streak gives more dust (up to 10 in a row).", fx: l => '+' + 5 * l + '% per streak hop'},
  {id: 'n4a', x: 1.15, y: -5.9, from: ['n4'], cat: 'dust', icon: 'coins', name: "New Zone Bonus", max: 3, cost: [200, 1.8],
    desc: "Every 20 planets u fly into a new zone of space. U get a dust prize every time.", fx: l => '+' + 30 * l + ' dust per zone'},
  {id: 'n5', x: 0, y: -6.5, from: ['n4'], cat: 'dust', icon: 'coins', name: "Piggy Bank++", max: 5, cost: [380, 1.55],
    desc: "Extra dust at the end of every run. Stonks.", fx: l => '+' + 10 * l + '% dust at the end'},
  {id: 'n6', x: 0, y: -7.8, from: ['n5'], cat: 'dust', icon: 'storm', name: "Dust Storm fr fr", max: 3, cost: [3000, 2], core: 1,
    desc: "A WHOLE lot more dust from every planet. Like actually a lot.", fx: l => '+' + 2 * l + ' dust per planet'},
  {id: 'Ln', x: 0, y: -9.4, from: ['n6'], shape: 'leg', cat: 'leg', icon: 'x2', name: "Double Up No Cap", max: 1, cost: [30000, 1], core: 12,
    desc: "LEGENDARY. Every bit of dust u get is doubled. No cap.", fx: l => l ? 'ALL dust x2' : 'normal dust'},

  // ---- east: aim ----
  {id: 'e1', x: 1.3, y: 0, from: ['core'], cat: 'aim', icon: 'ring', name: "Chonky Rings", max: 4, cost: [10, 1.6],
    desc: "The landing rings around planets get chonkier so they're way easier to hit.", fx: l => '+' + 7 * l + '% ring size'},
  {id: 'e2', x: 2.6, y: 0, from: ['e1'], cat: 'aim', icon: 'dots', name: "Aim Assist", max: 5, cost: [20, 1.65],
    desc: "The aim dots that show where Blip flies stay for more hops. Basically aimbot but legal.", fx: l => l >= 5 ? 'always on' : 'first ' + (3 + 3 * l) + ' hops'},
  {id: 'e3', x: 3.9, y: 0, from: ['e2'], cat: 'aim', icon: 'orbit', name: "Chill Orbit", max: 3, cost: [65, 1.8],
    desc: "Blip goes round planets slower, so timin ur tap is way easier.", fx: l => '-' + 7 * l + '% orbit speed'},
  {id: 'e3a', x: 4.6, y: 1.15, from: ['e3'], cat: 'aim', icon: 'zoom', name: "Zoom Out Bro", max: 2, cost: [130, 2],
    desc: "See more of space around Blip.", fx: l => '+' + 8 * l + '% view'},
  {id: 'e4', x: 5.2, y: 0, from: ['e3'], cat: 'aim', icon: 'eye', name: "Eagle Eyes", max: 3, cost: [170, 1.9],
    desc: "The aim dots reach way further out.", fx: l => '+' + 35 * l + '% dot length'},
  {id: 'e4a', x: 5.9, y: -1.15, from: ['e4'], cat: 'aim', icon: 'pin', name: "Planets Chill Out", max: 3, cost: [230, 1.8],
    desc: "Moving planets swing around less. They finally calm down.", fx: l => '-' + 20 * l + '% swing'},
  {id: 'e5', x: 6.5, y: 0, from: ['e4'], cat: 'aim', icon: 'clock', name: "No Rush", max: 3, cost: [420, 1.8],
    desc: "Blip speeds up slower during a run. No rush bro.", fx: l => '-' + 20 * l + '% speed-up'},
  {id: 'e6', x: 7.8, y: 0, from: ['e5'], cat: 'aim', icon: 'ring', name: "Sticky Rings++", max: 3, cost: [3000, 2], core: 1,
    desc: "Even chonkier landing rings.", fx: l => '+' + 7 * l + '% ring size'},
  {id: 'Le', x: 9.4, y: 0, from: ['e6'], shape: 'leg', cat: 'leg', icon: 'gravity', name: "Planet Magnet 9000", max: 2, cost: [24000, 1.8], core: [10, 10],
    desc: "LEGENDARY. Planets u haven't been on yet pull Blip in when it flies close. Kinda OP ngl.", fx: l => ['no pull', 'pull', 'strong pull'][l]},

  // ---- south: toughness ----
  {id: 's1', x: 0, y: 1.3, from: ['core'], cat: 'tough', icon: 'rocket', name: "Skip Intro", max: 3, cost: [14, 2.1],
    desc: "Start every run a few planets in. U still get the dust for em.", fx: l => l ? 'start at planet ' + 4 * l : 'start at planet 0'},
  {id: 's2', x: 0, y: 2.6, from: ['s1'], cat: 'tough', icon: 'shell', name: "Rock Armor", max: 3, cost: [36, 2],
    desc: "Space rocks fly around after planet 10. Armor blocks one rock hit per run.", fx: l => l + (l === 1 ? ' armor' : ' armor')},
  {id: 's2a', x: -1.15, y: 3.3, from: ['s2'], cat: 'tough', icon: 'rock', name: "Rock Cash", max: 3, cost: [70, 1.8],
    desc: "Smashed space rocks drop dust. Rocks = money.", fx: l => '+' + 4 * l + ' dust per rock'},
  {id: 's3', x: 0, y: 3.9, from: ['s2'], cat: 'tough', icon: 'clock', name: "Rocks Come Later", max: 4, cost: [75, 1.7],
    desc: "Space rocks show up later in the run.", fx: l => 'rocks from planet ' + (10 + 5 * l)},
  {id: 's4', x: 0, y: 5.2, from: ['s3'], cat: 'tough', icon: 'rock', name: "Lazy Rocks", max: 3, cost: [190, 1.8],
    desc: "Space rocks drift slower. They lazy now.", fx: l => '-' + 15 * l + '% rock speed'},
  {id: 's4a', x: 1.15, y: 5.9, from: ['s4'], cat: 'tough', icon: 'rock', name: "Less Rocks Pls", max: 3, cost: [250, 1.8],
    desc: "Fewer space rocks in ur way.", fx: l => '-' + 15 * l + '% rocks'},
  {id: 's5', x: 0, y: 6.5, from: ['s4'], cat: 'tough', icon: 'regrow', name: "Armor Respawn", max: 3, cost: [460, 1.8],
    desc: "Broken armor grows back after some hops.", fx: l => l ? 'every ' + (18 - 3 * l) + ' hops' : 'never'},
  {id: 's6', x: 0, y: 7.8, from: ['s5'], cat: 'tough', icon: 'rocket', name: "Skip Intro++", max: 3, cost: [3000, 2], core: 1,
    desc: "Start every run even further in.", fx: l => '+' + 5 * l + ' start planets'},
  {id: 'Ls', x: 0, y: 9.4, from: ['s6'], shape: 'leg', cat: 'leg', icon: 'iron', name: "Unbreakable Blip", max: 1, cost: [30000, 1], core: 12,
    desc: "LEGENDARY. Space rocks can't hurt Blip anymore. Blip just smashes right thru em.", fx: l => l ? 'rocks get smashed' : 'rocks hurt'},

  // ---- west: treasure ----
  {id: 'w1', x: -1.3, y: 0, from: ['core'], cat: 'gold', icon: 'magnet', name: "Dust Magnet", max: 5, cost: [10, 1.55],
    desc: "Blip pulls in dust motes from further away.", fx: l => '+' + 10 * l + ' magnet range'},
  {id: 'w2', x: -2.6, y: 0, from: ['w1'], cat: 'gold', icon: 'motes', name: "Rich Dust", max: 4, cost: [28, 1.75],
    desc: "Every dust mote is worth more. We rich now.", fx: l => (1 + l) + ' dust per mote'},
  {id: 'w2a', x: -3.3, y: 1.15, from: ['w2'], cat: 'gold', icon: 'lanes', name: "Dust Highway", max: 3, cost: [85, 1.8],
    desc: "Lines of motes show up on the way to the next planet. Fly straight to grab em all.", fx: l => [0, 40, 70, 100][l] + '% of gaps'},
  {id: 'w3', x: -3.9, y: 0, from: ['w2'], cat: 'gold', icon: 'planet', name: "Gold Radar", max: 4, cost: [110, 1.8],
    desc: "Golden planets show up more often. Every golden planet gives a comet core. (Every 10th planet is always golden.)", fx: l => '+' + 2 * l + '% golden planets'},
  {id: 'w4', x: -5.2, y: 0, from: ['w3'], cat: 'gold', icon: 'crystal', name: "Crystal Radar", max: 3, cost: [240, 1.9],
    desc: "Comet core crystals float around in space more often.", fx: l => '+' + 2 * l + '% crystals'},
  {id: 'w4a', x: -5.9, y: -1.15, from: ['w4'], cat: 'gold', icon: 'coins', name: "Gold Drip", max: 3, cost: [280, 1.8],
    desc: "Golden planets also drop a fat pile of dust.", fx: l => '+' + 15 * l + ' dust per golden planet'},
  {id: 'w5', x: -6.5, y: 0, from: ['w4'], cat: 'gold', icon: 'magnet', name: "Mega Magnet", max: 3, cost: [480, 1.8],
    desc: "The magnet reaches further n pulls faster.", fx: l => '+' + 30 * l + '% magnet'},
  {id: 'w6', x: -7.8, y: 0, from: ['w5'], cat: 'gold', icon: 'planet', name: "Gold Rush fr", max: 2, cost: [3400, 2.1], core: 2,
    desc: "Golden planets give more comet cores.", fx: l => (1 + l) + ' cores per golden planet'},
  {id: 'Lw', x: -9.4, y: 0, from: ['w6'], shape: 'leg', cat: 'leg', icon: 'vacuum', name: "Dust Vacuum 3000", max: 1, cost: [30000, 1], core: 12,
    desc: "LEGENDARY. Every 5 hops Blip sucks up ALL the dust n crystals on the screen.", fx: l => l ? 'every 5 hops' : 'off'},

  // ---- NE ability: Nudge -> Overdrive ----
  {id: 'o_nudge', x: 2.3, y: -2.3, from: ['n2', 'e2'], shape: 'oct', cat: 'rare', icon: 'nudge', name: "Steer++", max: 1, cost: [55, 1], core: 1,
    desc: "NEW ABILITY. Tap while Blip is flyin to steer it toward the closest planet. 1 steer per run.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'nu1', x: 3.6, y: -2.8, from: ['o_nudge'], cat: 'rare', icon: 'plus', name: "More Steers", max: 3, cost: [80, 1.9],
    desc: "More steers every run.", fx: l => (1 + l) + ' steers per run'},
  {id: 'nu2', x: 2.8, y: -3.6, from: ['o_nudge'], cat: 'rare', icon: 'nudge', name: "Hard Steer", max: 3, cost: [80, 1.9],
    desc: "Every steer bends Blip way harder.", fx: l => '+' + 40 * l + '% bend'},
  {id: 'nu4', x: 5.0, y: -3.3, from: ['nu1'], cat: 'rare', icon: 'coins', name: "Steer Cash", max: 2, cost: [200, 2],
    desc: "Get dust when a steer helps u land on a planet.", fx: l => '+' + 6 * l + ' dust'},
  {id: 'nu3', x: 4.2, y: -4.2, from: ['nu1', 'nu2'], cat: 'rare', icon: 'regrow', name: "Steer Refill", max: 3, cost: [280, 2], core: 1,
    desc: "Get a used steer back after some hops.", fx: l => l ? 'every ' + (12 - 2 * l) + ' hops' : 'never'},
  {id: 'o_over', x: 5.5, y: -5.5, from: ['nu3'], shape: 'oct', cat: 'rare', icon: 'flame', name: "Beast Mode", max: 1, cost: [2500, 1], core: 6,
    desc: "NEW ABILITY. Hop 8 planets in a row without stallin and Blip goes BEAST MODE for 6 seconds: double dust n rocks get smashed.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'ov1', x: 6.8, y: -5.9, from: ['o_over'], cat: 'rare', icon: 'clock', name: "Stay Lit", max: 3, cost: [3000, 1.9],
    desc: "Beast mode lasts longer.", fx: l => (6 + 2 * l) + ' sec of beast mode'},
  {id: 'ov2', x: 5.9, y: -6.8, from: ['o_over'], cat: 'rare', icon: 'bolt', name: "Get Lit Faster", max: 3, cost: [3000, 1.9],
    desc: "Go beast mode with a shorter streak.", fx: l => 'beast mode after ' + (8 - l) + ' hops'},
  {id: 'ov3', x: 7.1, y: -7.1, from: ['ov1', 'ov2'], cat: 'rare', icon: 'flame', name: "Hotter Than Lava", max: 2, cost: [11000, 2], core: 3,
    desc: "Beast mode gives even more dust.", fx: l => 'x' + (2 + .5 * l) + ' dust in beast mode'},

  // ---- SE ability: Bouncy Walls -> Warp Gates ----
  {id: 'o_bounce', x: 2.3, y: 2.3, from: ['e2', 's2'], shape: 'oct', cat: 'rare', icon: 'bounce', name: "Boing Walls", max: 1, cost: [55, 1], core: 1,
    desc: "NEW ABILITY. Blip bounces off the sides of the screen instead of gettin lost. 1 boing per run.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'bo1', x: 3.6, y: 2.8, from: ['o_bounce'], cat: 'rare', icon: 'plus', name: "Extra Boing", max: 4, cost: [70, 1.8],
    desc: "More boings every run.", fx: l => (1 + l) + ' boings per run'},
  {id: 'bo2', x: 2.8, y: 3.6, from: ['o_bounce'], cat: 'rare', icon: 'coins', name: "Boing Cash", max: 3, cost: [85, 1.9],
    desc: "Every boing gives dust.", fx: l => '+' + 3 * l + ' dust per boing'},
  {id: 'bo4', x: 5.0, y: 3.3, from: ['bo1'], cat: 'rare', icon: 'target', name: "Trickshot", max: 2, cost: [220, 2],
    desc: "Land on a new planet right after a boing = TRICKSHOT. Bonus dust.", fx: l => '+' + 10 * l + ' dust'},
  {id: 'bo3', x: 4.2, y: 4.2, from: ['bo1', 'bo2'], cat: 'rare', icon: 'regrow', name: "Boing Refill", max: 3, cost: [300, 2], core: 1,
    desc: "Get a used boing back after some hops.", fx: l => l ? 'every ' + (12 - 2 * l) + ' hops' : 'never'},
  {id: 'o_warp', x: 5.5, y: 5.5, from: ['bo3'], shape: 'oct', cat: 'rare', icon: 'warp', name: "Portal Skip", max: 1, cost: [2500, 1], core: 6,
    desc: "NEW ABILITY. Swirly portals show up in space. Fly thru one to skip 3 planets ahead n get all their dust.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'wa1', x: 6.8, y: 5.9, from: ['o_warp'], cat: 'rare', icon: 'plus', name: "More Portals", max: 3, cost: [3000, 1.9],
    desc: "Portals show up more often.", fx: l => '+' + 50 * l + '% portals'},
  {id: 'wa2', x: 5.9, y: 6.8, from: ['o_warp'], cat: 'rare', icon: 'rocket', name: "Long Skip", max: 3, cost: [3000, 1.9],
    desc: "Portals skip u further.", fx: l => 'skip ' + (3 + l) + ' planets'},
  {id: 'wa3', x: 7.1, y: 7.1, from: ['wa1', 'wa2'], cat: 'rare', icon: 'crystal', name: "Portal Loot", max: 2, cost: [11000, 2], core: 3,
    desc: "Every portal drops dust n maybe a comet core.", fx: l => '+' + 20 * l + ' dust, ' + 25 * l + '% core'},

  // ---- SW ability: Phoenix -> Planet Miner ----
  {id: 'o_phoenix', x: -2.3, y: 2.3, from: ['s2', 'w2'], shape: 'oct', cat: 'rare', icon: 'phoenix', name: "Respawn", max: 1, cost: [70, 1], core: 1,
    desc: "NEW ABILITY. When Blip gets lost it respawns on the last planet. Once per run.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'ph1', x: -3.6, y: 2.8, from: ['o_phoenix'], cat: 'rare', icon: 'heart', name: "Extra Lives", max: 2, cost: [300, 2.4], core: 1,
    desc: "Respawn more times every run.", fx: l => (1 + l) + ' lives per run'},
  {id: 'ph2', x: -2.8, y: 3.6, from: ['o_phoenix'], cat: 'rare', icon: 'flame', name: "Respawn Boom", max: 2, cost: [110, 2],
    desc: "Respawning blasts out dust n smashes rocks nearby. BOOM.", fx: l => '+' + 15 * l + ' dust'},
  {id: 'ph4', x: -5.0, y: 3.3, from: ['ph1'], cat: 'rare', icon: 'shell', name: "Respawn Armor", max: 1, cost: [380, 1],
    desc: "Get free rock armor every time u respawn.", fx: l => l ? 'free armor' : 'no armor'},
  {id: 'ph3', x: -4.2, y: 4.2, from: ['ph1', 'ph2'], cat: 'rare', icon: 'flame', name: "Streak Saver", max: 1, cost: [450, 1], core: 1,
    desc: "Ur streak stays when u respawn.", fx: l => l ? 'streak stays' : 'streak lost'},
  {id: 'o_miner', x: -5.5, y: 5.5, from: ['ph3'], shape: 'oct', cat: 'rare', icon: 'pick', name: "Planet Mining", max: 1, cost: [2500, 1], core: 6,
    desc: "NEW ABILITY. Every full loop around a new planet mines dust (2 loops per planet). Careful: goin round more than 1.5 times ends a streak!", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'mi1', x: -6.8, y: 5.9, from: ['o_miner'], cat: 'rare', icon: 'coins', name: "OP Pickaxe", max: 3, cost: [3000, 1.9],
    desc: "Every loop mines more dust.", fx: l => (3 + 3 * l) + ' dust per loop'},
  {id: 'mi2', x: -5.9, y: 6.8, from: ['o_miner'], cat: 'rare', icon: 'plus', name: "Dig Deeper", max: 2, cost: [3600, 2],
    desc: "Mine more loops on every planet.", fx: l => (2 + l) + ' loops per planet'},
  {id: 'mi3', x: -7.1, y: 7.1, from: ['mi1', 'mi2'], cat: 'rare', icon: 'crystal', name: "Core Digger", max: 2, cost: [11000, 2], core: 3,
    desc: "Loops can dig up comet cores.", fx: l => 6 * l + '% core per loop'},

  // ---- NW ability: Moonlet -> Wishing Star ----
  {id: 'o_moon', x: -2.3, y: -2.3, from: ['w2', 'n2'], shape: 'oct', cat: 'rare', icon: 'moon', name: "Lil Moon", max: 1, cost: [60, 1], core: 1,
    desc: "NEW ABILITY. A tiny moon flies around Blip n grabs dust motes for u. Lil homie.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'mo1', x: -3.6, y: -2.8, from: ['o_moon'], cat: 'rare', icon: 'orbit', name: "Big Orbit", max: 3, cost: [80, 1.8],
    desc: "Lil moons fly in a bigger circle.", fx: l => '+' + 30 * l + '% moon circle'},
  {id: 'mo2', x: -2.8, y: -3.6, from: ['o_moon'], cat: 'rare', icon: 'motes', name: "Moon Dust", max: 3, cost: [80, 1.8],
    desc: "Motes grabbed by a lil moon are worth more.", fx: l => '+' + l + ' dust per moon grab'},
  {id: 'mo4', x: -5.0, y: -3.3, from: ['mo1'], cat: 'rare', icon: 'rock', name: "Smash Moon", max: 1, cost: [380, 1], core: 1,
    desc: "Lil moons smash space rocks they touch.", fx: l => l ? 'smash rocks' : 'no smashing'},
  {id: 'mo3', x: -4.2, y: -4.2, from: ['mo1', 'mo2'], cat: 'rare', icon: 'moon', name: "Moon Squad", max: 2, cost: [320, 2.4], core: 1,
    desc: "More lil moons. The squad grows.", fx: l => (1 + l) + ' lil moons'},
  {id: 'o_wish', x: -5.5, y: -5.5, from: ['mo3'], shape: 'oct', cat: 'rare', icon: 'star', name: "Shooting Star", max: 1, cost: [2500, 1], core: 6,
    desc: "NEW ABILITY. Every 12 hops a shooting star flies by. Catch it for dust n a comet core.", fx: l => l ? 'unlocked' : 'locked'},
  {id: 'ws1', x: -6.8, y: -5.9, from: ['o_wish'], cat: 'rare', icon: 'star', name: "Star Shower", max: 3, cost: [3000, 1.9],
    desc: "Shooting stars come more often.", fx: l => 'every ' + (12 - 2 * l) + ' hops'},
  {id: 'ws2', x: -5.9, y: -6.8, from: ['o_wish'], cat: 'rare', icon: 'coins', name: "Big Wishes", max: 3, cost: [3000, 1.9],
    desc: "Shooting stars give more dust.", fx: l => (25 + 25 * l) + ' dust per star'},
  {id: 'ws3', x: -7.1, y: -7.1, from: ['ws1', 'ws2'], cat: 'rare', icon: 'clock', name: "Slow Stars", max: 2, cost: [11000, 2], core: 3,
    desc: "Shooting stars fly slower n are easier to catch.", fx: l => '-' + 25 * l + '% star speed'}
];
const NODE = {};
const addNode = n => { n.shape = n.shape || 'sq'; n.from = n.from || []; n.also = n.also || []; NODE[n.id] = n };
NODES.forEach(addNode);

function dustCost(n, l = lvOf(n.id)) { return n2(n.cost[0] * Math.pow(n.cost[1], l)) }
function coreCost(n, l = lvOf(n.id)) { return Array.isArray(n.core) ? n.core[l] || 0 : n.core || 0 }
// `from` = the normal way in (drawn as lines), `also` = it opens from the other side too (DLC rings can be walked both ways)
const isOpen = n => !n.from.length || n.from.some(id => lvOf(id) > 0) || n.also.some(id => lvOf(id) > 0);
function canBuy(n) { const l = lvOf(n.id); return l < n.max && isOpen(n) && SV.dust >= dustCost(n) && SV.cores >= coreCost(n) }
function buy(n) {
  if (!canBuy(n)) return false;
  SV.dust -= dustCost(n); SV.cores -= coreCost(n);
  SV.lv[n.id] = lvOf(n.id) + 1;
  saveGame();
  return true;
}
const affordable = () => NODES.filter(canBuy).length;

// everything a run needs to know, worked out from the levels. Add-ons (the DLC) push a function (o, L) here.
const STAT_HOOKS = [];
function stats() {
  const L = lvOf;
  const o = {
    dustHop: 1 + L('core') + L('n1') + 2 * L('n6'),
    moteMul: 1 + .4 * L('n2'),
    moteVal: 1 + L('w2'),
    bull: 3 * L('n3'), bullZone: .3 * (1 + .2 * L('n3a')),
    streakPct: .05 * L('n4'), streakShow: L('n4') > 0 || L('o_over') > 0,
    sectorPrize: 30 * L('n4a'),
    endBonus: .1 * L('n5'),
    dmul: L('Ln') ? 2 : 1,
    ringMul: 1 + .07 * L('e1') + .07 * L('e6'),
    guideHops: L('e2') >= 5 ? 1e9 : 3 + 3 * L('e2'),
    guideLen: 260 * (1 + .35 * L('e4')),
    orbitMul: 1 - .07 * L('e3'),
    zoom: 1 - .08 * L('e3a'),
    swing: 1 - .2 * L('e4a'),
    speedUp: 1 - .2 * L('e5'),
    gravity: L('Le'),
    head: 4 * L('s1') + 5 * L('s6'),
    shells: L('s2'),
    rockBounty: 4 * L('s2a'),
    rockFrom: 10 + 5 * L('s3'),
    rockSpeed: 1 - .15 * L('s4'),
    rockFew: 1 - .15 * L('s4a'),
    shellRegrow: L('s5') ? 18 - 3 * L('s5') : 0,
    iron: L('Ls') > 0,
    magR: (20 + 10 * L('w1')) * (1 + .3 * L('w5')), magPull: 5 * (1 + .3 * L('w5')),
    lanes: [0, .4, .7, 1][L('w2a')],
    gold: .02 + .02 * L('w3'), goldDust: 5 + 15 * L('w4a'), goldCores: 1 + L('w6'),
    crystal: .015 + .02 * L('w4'),
    vacuum: L('Lw') > 0,
    nudges: L('o_nudge') ? 1 + L('nu1') : 0, nudgeAng: .4 * (1 + .4 * L('nu2')), nudgeCash: 6 * L('nu4'), nudgeRefill: L('nu3') ? 12 - 2 * L('nu3') : 0,
    over: L('o_over') > 0, odDur: 6 + 2 * L('ov1'), odNeed: 8 - L('ov2'), odMul: 2 + .5 * L('ov3'),
    bounces: L('o_bounce') ? 1 + L('bo1') : 0, bounceCash: 3 * L('bo2'), trick: 10 * L('bo4'), bounceRefill: L('bo3') ? 12 - 2 * L('bo3') : 0,
    gates: L('o_warp') ? .12 * (1 + .5 * L('wa1')) : 0, warpK: 3 + L('wa2'), warpDust: 20 * L('wa3'), warpCore: .25 * L('wa3'),
    lives: L('o_phoenix') ? 1 + L('ph1') : 0, burst: 15 * L('ph2'), emberShell: L('ph4') > 0, keepStreak: L('ph3') > 0,
    miner: L('o_miner') > 0, mineDust: 3 + 3 * L('mi1'), mineLoops: 2 + L('mi2'), mineCore: .06 * L('mi3'),
    moons: L('o_moon') ? 1 + L('mo3') : 0, moonR: 16 * (1 + .3 * L('mo1')), moonDust: L('mo2'), moonBreak: L('mo4') > 0,
    wish: L('o_wish') > 0, wishEvery: 12 - 2 * L('ws1'), wishDust: 25 + 25 * L('ws2'), wishSlow: 1 - .25 * L('ws3')
  };
  for (const f of STAT_HOOKS) f(o, L);
  // secret cheat codes (from the crack in the universe on planet 12)
  const C = SV.cheats || {};
  if (C.x10) o.dmul *= 10;
  if (C.chonk) o.ringMul *= 1.5;
  if (C.midas) o.gold = 1;
  if (C.moons) { o.moons = 8; o.moonR = Math.max(o.moonR, 30); o.moonBreak = true }
  if (C.zoom) o.zoom *= .72;
  if (C.norocks) o.rockFrom = 1e9;
  if (C.magnet) { o.magR = 420; o.magPull = Math.max(o.magPull, 7) }
  if (C.aim) { o.guideHops = 1e9; o.guideLen = Math.max(o.guideLen, 700) }
  return o;
}
