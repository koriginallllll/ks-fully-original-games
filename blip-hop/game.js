// ===== Blip Hop: the run =====
// Everything is drawn on a tiny canvas and blown up with hard pixels.
// All the numbers that upgrades change come from ST (= stats() from tree.js), worked out at the start of each run.

const BEST_KEY = 'kgames.blip-hop.best', MUTE_KEY = 'kgames.mute';
const store = {
  get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
  set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }
};
const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const COVER = QS.has('cover'), DEBUG = QS.has('debug');
const SPEED = DEBUG ? Math.max(1, Math.min(40, +QS.get('speed') || 1)) : 1;
const cv = $('c');
let g = cv.getContext('2d');
const WORLD = 400;
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const R0 = Math.round;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angDiff = (to, from) => ((to - from + Math.PI * 3) % TAU) - Math.PI;
let ST = stats();

// ---------- palette (hand-picked, every color in the game comes from here) ----------
const INK = '#0a0a14';
const SKIES = [ // one per sector of space
  ['#100f24', '#17153a', '#211c4a', '#2c2257'],
  ['#0a1822', '#0e2632', '#133541', '#1b4650'],
  ['#1a0c1c', '#2a1028', '#3b1532', '#4f1f3d'],
  ['#0b1a12', '#10271b', '#163524', '#1f472f'],
  ['#1c120a', '#2a1a0e', '#3a2412', '#4c3018'],
  ['#0d0d1c', '#151a33', '#1c2648', '#25345c']
];
const STAR = ['#f4e9c8', '#a9a3d6', '#5d5891'];
const FIRE = ['#fff4d0', '#ffd34a', '#ff9a2e', '#e2563b', '#8c2f3c', '#3d1a35'];
const HOT = ['#ffffff', '#fff4d0', '#ffd34a', '#ff9a2e', '#e2563b', '#8c2f3c'];
const PLANETS = [ // light, base, dark + surface type
  {c: ['#f5a65b', '#e2763b', '#9c4320'], kind: 'craters'},
  {c: ['#b4e07a', '#6fae5a', '#35683a'], kind: 'spots'},
  {c: ['#a8ecd2', '#4fb59a', '#2a6b60'], kind: 'bands'},
  {c: ['#f39ab4', '#d9577a', '#8f2f55'], kind: 'craters'},
  {c: ['#cfe7fb', '#7fb4e8', '#3f66a8'], kind: 'bands'},
  {c: ['#e9c7f2', '#b07ac8', '#6a3f8c'], kind: 'spots'}
];
const GOLD_PAL = {c: ['#fff4d0', '#ffd34a', '#c27a1c'], kind: 'bands'};
const ROCK_C = ['#bcae9c', '#7f7166', '#473b36'];
const RARE = CAT.rare;
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => (BAYER[y & 3][x & 3] + .5) / 16;
function hash(x, y, sd) { let h = (x * 374761393 + y * 668265263 + sd * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const ih = (x, y, sd) => (hash(x, y, sd) * 1e6) | 0; // whole-number version
function noise(x, y, sd) { // smooth value noise
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- tiny 3x5 pixel font ----------
const GLYPH = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111',
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 'Ä': '101010101111101', 'Ö': '101000111101111', 'Ü': '101000101101111', ',': '000000000010100', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', '%': '101001010100101',
  'x': '000101010101000', '.': '000000000000010', ' ': '000000000000000', '/': '001001010100100', '?': '111001011000010',
  ':': '000010000010000', '(': '001010010010001', ')': '100010010010100'
};
const textW = (str, sz) => str.length * 4 * sz - sz;
function drawText(str, x, y, col, sz = 1, align = 'c') { // outlined bitmap text
  str = String(str);
  const w = textW(str, sz), left = align === 'c' ? R0(x - w / 2) : align === 'r' ? x - w : x;
  for (const pass of [0, 1]) for (let k = 0; k < str.length; k++) {
    const ch = str[k], f = GLYPH[ch] || GLYPH[ch.toUpperCase()] || GLYPH[' '];
    for (let i = 0; i < 15; i++) if (f[i] === '1') {
      const X = left + k * 4 * sz + (i % 3) * sz, Y = y + Math.floor(i / 3) * sz;
      if (pass === 0) rect(X - 1, Y - 1, sz + 2, sz + 2, INK); else rect(X, Y, sz, sz, col);
    }
  }
  return w;
}
// 5x5 icons for the HUD
const MINI = {
  dust: ['..#..', '.###.', '#####', '.###.', '..#..'],
  core: ['.###.', '#####', '#####', '.###.', '..#..'],
  nudge: ['..#..', '...#.', '#####', '...#.', '..#..'],
  bounce: ['#...#', '.#.#.', '..#..', '.....', '#####'],
  life: ['..#..', '.##..', '.###.', '#####', '.###.'],
  shell: ['#####', '#####', '#####', '.###.', '..#..'],
  bt: ['#####', '.#.#.', '..#..', '.#.#.', '#####']
};
function drawMini(name, x, y, col, sz = 1) {
  const m = MINI[name];
  for (const pass of [0, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (m[j][i] === '#') {
    if (pass === 0) rect(x + i * sz - 1, y + j * sz - 1, sz + 2, sz + 2, INK); else rect(x + i * sz, y + j * sz, sz, sz, col);
  }
}

// ---------- screen ----------
let W = 0, H = 0, P = 3, cw = 200, ch = 300, s = .5, viewW = WORLD, viewH = 600, x0 = 0, satTop = 0, satBot = 0;
let stars = [], skyCanvas = null, skyPal = SKIES[0];
const spriteCache = new Map();
{ const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d); const cs = getComputedStyle(d); satTop = parseFloat(cs.paddingTop) || 0; satBot = parseFloat(cs.paddingBottom) || 0; d.remove() }
function resize() {
  if (COVER) { cw = 200; ch = 125; s = .5 }
  else {
    W = innerWidth; H = innerHeight;
    P = Math.max(2, Math.round(Math.min(W, H) / 240));
    cw = Math.ceil(W / P); ch = Math.ceil(H / P);
    s = Math.min(W / WORLD, H / 560) / P * ST.zoom;
  }
  cv.width = cw; cv.height = ch;
  viewW = cw / s; viewH = ch / s; x0 = WORLD / 2 - viewW / 2;
  buildSky();
  stars = Array.from({length: Math.round(cw * ch / 90)}, () => ({u: Math.random(), v: Math.random(), d: [.06, .15, .3][Math.floor(Math.random() * 3)], big: Math.random() < .08, tw: rand(0, TAU)}));
  spriteCache.clear();
}
function makeSky(w, h, pal) { // dithered bands, drawn once
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const sc = c.getContext('2d'), img = sc.createImageData(w, h), d = img.data;
  const rgb = pal.map(hx => [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16)));
  for (let y = 0; y < h; y++) {
    const t = y / h * (rgb.length - 1), i = Math.min(rgb.length - 2, Math.floor(t)), f = t - i;
    for (let x = 0; x < w; x++) {
      const col = rgb[f > dith(x, y) ? i + 1 : i], o = (y * w + x) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
  }
  sc.putImageData(img, 0, 0);
  return c;
}
function buildSky() { skyCanvas = makeSky(cw, ch, skyPal) }
addEventListener('resize', () => { resize(); if (typeof treeResize === 'function' && treeOpen) treeResize() });

// ---------- sprites (pixel by pixel, cached) ----------
function planetSprite(p) {
  const r = Math.max(4, R0(p.r * s)), key = p.id + ':' + r;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const [light, base, dark] = p.pal.c, ringR = p.ring ? R0(r * 1.75) : 0;
  const half = Math.max(r + 2, ringR + 2), size = half * 2 + 1;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const q = c.getContext('2d'), dot = (x, y, col) => { q.fillStyle = col; q.fillRect(half + x, half + y, 1, 1) };
  const ring = (front) => {
    for (let i = 0; i < 200; i++) {
      const a = i / 200 * TAU, sy = Math.sin(a);
      if ((sy > 0) !== front) continue;
      const x = R0(Math.cos(a) * ringR), y = R0(sy * ringR * .28);
      if (front || x * x + y * y > (r + 1) * (r + 1)) { dot(x, y + 1, dark); dot(x, y, light) }
    }
  };
  if (p.ring) ring(false);
  const L = [-.55, -.6, .58];
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const d = Math.hypot(x, y);
    if (d > r + .5) { if (d <= r + 1.5) dot(x, y, INK); continue }
    const nx = x / r, ny = y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    let v = nx * L[0] + ny * L[1] + nz * L[2];
    const k = p.pal.kind;
    if (k === 'bands') v += Math.sin((ny + noise(nx * 2, ny * 2, p.id) * .3) * 9) > .3 ? -.2 : .05;
    if (k === 'spots') v += noise(nx * 3 + 9, ny * 3, p.id) > .6 ? .3 : 0;
    if (k === 'gem') v += (Math.floor((Math.atan2(ny, nx) / TAU + .5) * 7 + nz * 2.2) % 2) ? .3 : -.12; // diamond facets
    const t = v - (dith(x, y) - .5) * .3;
    let col = t > .62 ? light : t > .12 ? base : dark;
    if (k === 'craters') for (const [cx, cy, cr] of p.craters) {
      const dd = Math.hypot(nx - cx, ny - cy);
      if (dd < cr) col = (nx - cx) + (ny - cy) > cr * .45 ? light : dark;
    }
    dot(x, y, col);
  }
  if (p.ring) ring(true);
  const out = {c, half};
  spriteCache.set(key, out);
  return out;
}
function rockSprite(rk) {
  const r = Math.max(2, R0(rk.r * s)), key = 'rock:' + rk.seed + ':' + r;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const half = r + 2, size = half * 2 + 1;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const q = c.getContext('2d'), dot = (x, y, col) => { q.fillStyle = col; q.fillRect(half + x, half + y, 1, 1) };
  const edge = (x, y) => { const a = Math.atan2(y, x); return r * (.78 + .32 * noise(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, rk.seed)) };
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    const d = Math.hypot(x, y), e = edge(x, y);
    if (d > e + .5) { if (d <= e + 1.5) dot(x, y, INK); continue }
    const nx = x / r, ny = y / r;
    let v = -nx * .6 - ny * .7 + .25 - (dith(x, y) - .5) * .35;
    if (noise(nx * 2.5 + 3, ny * 2.5, rk.seed + 7) > .66) v -= .45;
    dot(x, y, v > .35 ? ROCK_C[0] : v > -.2 ? ROCK_C[1] : ROCK_C[2]);
  }
  const out = {c, half};
  spriteCache.set(key, out);
  return out;
}

// ---------- sound: tiny chiptune blips ----------
let ac = null, muted = store.get(MUTE_KEY) === '1', noiseBuf = null;
function audioOn() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { ac = null } }
  if (ac && ac.state === 'suspended') ac.resume();
}
function beep(f0, f1, dur, vol, at = 0, type = 'square') {
  if (!ac || muted || SPEED > 1) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur + .03);
}
function crunchAt(at) { if (!ac || muted || SPEED > 1) return; beep(160, 40, .12, .09, at, 'sine') } // kick drum
function crunch(vol = .12) {
  if (!ac || muted || SPEED > 1) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) }
  const n = ac.createBufferSource(), v = ac.createGain(); n.buffer = noiseBuf; v.gain.value = vol;
  n.connect(v); v.connect(ac.destination); n.start();
}
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319];
let moteTick = 0;
const sfx = {
  go: () => beep(330, 660, .07, .05),
  hop: n => { const f = NOTES[n % NOTES.length]; beep(f, f * 1.01, .06, .07); beep(f * 1.5, f * 1.5, .08, .06, .06) },
  boom: () => { crunch(); beep(300, 50, .5, .08) },
  mote: () => { if (time - moteTick < .04) return; moteTick = time; beep(1500 + Math.random() * 300, 2100, .035, .022) },
  core: () => { beep(880, 1760, .09, .05); beep(1320, 2640, .12, .045, .08) },
  bounce: () => beep(190, 420, .09, .06),
  nudge: () => { beep(520, 980, .07, .05); beep(780, 1300, .06, .035, .05) },
  crack: () => { crunch(.08); beep(180, 80, .14, .06) },
  shell: () => { beep(600, 300, .1, .05); crunch(.06) },
  gold: () => [784, 988, 1175, 1568].forEach((f, i) => beep(f, f, .09, .05, i * .07)),
  over: () => { beep(220, 880, .35, .05); beep(330, 1320, .35, .035, .05) },
  warp: () => { beep(120, 1800, .4, .05); beep(1800, 200, .3, .03, .35) },
  phoenix: () => { beep(300, 1200, .45, .06); [523, 659, 784].forEach((f, i) => beep(f, f, .08, .04, .3 + i * .07)) },
  mine: () => beep(760, 520, .05, .04),
  wish: () => [1319, 1568, 1760].forEach((f, i) => beep(f, f * 1.02, .07, .035, i * .06)),
  sector: () => [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, f, .1, .045, i * .08)),
  buy: () => [523, 784, 1047].forEach((f, i) => beep(f, f, .08, .05, i * .06)),
  big: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, f * 1.01, .1, .05, i * .07)),
  nope: () => beep(160, 110, .14, .05),
  tick: () => beep(900, 900, .02, .025),
  glitch: () => { crunch(.1); for (let i = 0; i < 7; i++) { const f = 200 + Math.random() * 1600; beep(f, f * (Math.random() < .5 ? .5 : 2), .05, .04, i * .05) } },
  six: () => [0, 1, 2, 3].forEach(i => beep(i % 2 ? 392 : 330, i % 2 ? 392 : 330, .12, .06, i * .18)),
  party: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => beep(f, f, .07, .05, i * .06)),
  perfect: () => { [1047, 1319, 1568, 2093].forEach((f, i) => beep(f, f, .09, .05, i * .05)); crunch(.04) },
  ping: () => beep(1400, 1400, .05, .06),
  snore: () => beep(110, 90, .35, .03, 0, 'triangle'),
  dj: () => { // a little chiptune beat
    const bass = [110, 110, 165, 147], lead = [880, 0, 988, 880, 0, 784, 659, 0, 880, 0, 1175, 988, 880, 0, 784, 880];
    for (let i = 0; i < 32; i++) {
      const t = i * .125;
      if (i % 4 === 0) { crunchAt(t); beep(bass[(i / 8 | 0) % 4], bass[(i / 8 | 0) % 4] * .98, .22, .07, t, 'triangle') }
      if (i % 4 === 2) beep(3000, 2000, .03, .02, t);
      const f = lead[i % 16]; if (f && i >= 8) beep(f, f, .1, .04, t);
    }
  },
  hiss: () => { if (time - moteTick < .25) return; moteTick = time; beep(2400 + Math.random() * 800, 1800, .03, .012) }
};

const svgIcon = d => `<svg viewBox="0 0 12 12"><path d="${d}" fill="currentColor"/></svg>`;
const muteIcon = () => muted
  ? svgIcon('M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM7 4h1v1H7zM8 5h1v2H8zM9 4h1v1H9zM7 7h1v1H7zM9 7h1v1H9z')
  : svgIcon('M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM7 5h1v2H7zM9 3h1v6H9zM8 4h1v1H8zM8 7h1v1H8z');

// ---------- game state ----------
let planets = [], blip, parts = [], rings = [], texts = [], motes = [], rocks = [], gates = [], wish = null, banner = null, run = null;
let score = 0, camY = 0, camT = 0, state = 'start', time = 0, shake = 0, deadAt = 0, nextId = 1, nextN = 0, shoot = null, flash = 0, hook = null;
let best = parseInt(store.get(BEST_KEY) || '0', 10) || 0;
// secret: on planet 12 fly off the RIGHT side, the screen follows, and there is a crack in the universe
let camX = 0, egg = null, eggN = 12, glitch = 0;
const GREEN = ['#d8ffe0', '#5dff8a', '#22b04c', '#0e5c2a'];
const RAINBOW = [['#ffd0d0', '#ff4d6d', '#8c1c3a'], ['#ffe3c4', '#ff9a2e', '#8c4a14'], ['#fff6c4', '#ffe14a', '#8c7414'], ['#d8ffd0', '#5ce65c', '#1e6b2a'], ['#d0f0ff', '#4db8ff', '#1c4a8c'], ['#ead0ff', '#a66bff', '#4a1c8c']];
const CH = () => SV.cheats || {};
const BLOP = ['#d0f0ff', '#4db8ff', '#1c4a8c'], BLOP_TRAIL = ['#ffffff', '#d0f0ff', '#7fd0ff', '#4db8ff', '#2a6fc0', '#1c3a6e'];
const PARTY = ['#ff4d6d', '#ffe14a', '#5ce65c', '#4db8ff', '#a66bff', '#ff9a2e'];
// Christmas (Dec 24-26): snow + a Santa hat. ?date=12-25 fakes the day for testing
const XMAS = (() => { const q = QS.get('date'), d = q ? new Date('2026-' + q + 'T12:00') : new Date(); return d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26 })();
let lastTouch = 0, flakes = [];
const trophy = id => typeof unlockTrophy === 'function' ? unlockTrophy(id) : false;
const cyc = (arr, v) => arr[((Math.floor(v) % arr.length) + arr.length) % arr.length];

function newPlanet(x, y, n) {
  const late = clamp(n - 40, 0, 80); // past planet 40 space keeps getting harder
  const base = Math.max(26, rand(42, 58) - Math.min(n, 30) * .4 - late * .12), R = base * ST.ringMul;
  const move = (n > 5 && Math.random() < Math.min(.65 + late * .004, (n - 5) * .07) ? rand(25, 65) + late * .35 : 0) * ST.swing;
  const lo = R + 24 + move, hi = WORLD - R - 24 - move;
  if (x == null) x = rand(lo, Math.max(lo, hi));
  const gold = n > 0 && (n % 10 === 0 || (ST.goldAge && n % ST.goldAge === 0) || Math.random() < ST.gold);
  const dia = !gold && n > 3 && Math.random() < ST.diamond; // DLC: diamond planets
  return {
    id: nextId++, n, x, bx: x, y, R, base, r: base * rand(.44, .54), pal: gold ? GOLD_PAL : dia ? DIAMOND_PAL : PLANETS[(n + 2) % PLANETS.length], gold, dia,
    move, ph: rand(0, TAU), sp: rand(.6, 1.1), ring: gold || dia || Math.random() < .3, visited: false,
    craters: Array.from({length: 4}, () => [rand(-.6, .5), rand(-.6, .5), rand(.14, .26)]),
    face: n === 50, e404: n === 404
  };
}
function addPlanet() {
  const last = planets[planets.length - 1], n = nextN++;
  const p = newPlanet(null, last.y - rand(150, 200) - Math.min(n, 30) * 1.2 - (ST.ringMul - 1) * 90, n);
  planets.push(p);
  fillGap(last, p, n);
}
// dust motes, crystals, rocks and gates in the space between two planets (A is below B)
function fillGap(A, B, n) {
  const top = B.y + B.R + 8, bot = A.y - A.R - 8;
  if (bot - top < 24) return;
  const k = 1.3 * ST.moteMul;
  let cnt = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0);
  const cx = rand(60, WORLD - 60), cy = rand(top + 10, bot - 10);
  for (let i = 0; i < cnt; i++) { // a loose little cloud, sometimes a stray one
    const far = Math.random() < .35;
    motes.push({x: clamp(far ? rand(30, WORLD - 30) : cx + rand(-38, 38), 20, WORLD - 20), y: clamp(far ? rand(top, bot) : cy + rand(-24, 24), top, bot), kind: 'dust', v: ST.moteVal, ph: rand(0, TAU)});
  }
  if (n > 1 && Math.random() < ST.lanes) for (let i = 1; i <= 5; i++) {
    const f = i / 6, x = A.bx + (B.bx - A.bx) * f, y = A.y + (B.y - A.y) * f;
    if (y > top && y < bot) motes.push({x, y, kind: 'dust', v: ST.moteVal, ph: i});
  }
  if (n > 2 && Math.random() < ST.crystal) motes.push({x: rand(40, WORLD - 40), y: rand(top, bot), kind: 'core', v: 1, ph: 0});
  if (n >= ST.rockFrom) {
    const chance = Math.min(.8, .3 + (n - ST.rockFrom) * .02) * ST.rockFew;
    let rn = Math.random() < chance ? 1 : 0;
    if (rn && n > ST.rockFrom + 25 && Math.random() < .4 * ST.rockFew) rn++;
    if (rn > 1 && n > ST.rockFrom + 50 && Math.random() < .5 * ST.rockFew) rn++;
    for (let i = 0; i < rn; i++) {
      const r = rand(6, 10), lo = top + r + 4, hi = bot - r - 4;
      if (hi > lo) rocks.push({x: rand(0, WORLD), y: rand(lo, hi), r, vx: (Math.random() < .5 ? -1 : 1) * rand(25, 50) * (1 + Math.min(n, 80) * .008) * ST.rockSpeed, seed: (Math.random() * 1000) | 0});
    }
  }
  if (ST.gates && n >= 6 && Math.random() < ST.gates) gates.push({x: rand(70, WORLD - 70), y: (top + bot) / 2, r: 11, ph: rand(0, TAU)});
}

function reset() {
  ST = stats();
  resize();
  nextId = 1; parts = []; rings = []; texts = []; motes = []; rocks = []; gates = []; wish = null; banner = null; flash = 0;
  const head = ST.head;
  nextN = head;
  planets = [newPlanet(WORLD / 2, 0, nextN++)];
  Object.assign(planets[0], {visited: true, gold: false, dia: false, pal: PLANETS[(head + 2) % PLANETS.length], ring: false});
  while (planets.length < 6) addPlanet();
  blip = {mode: 'orbit', p: planets[0], a: Math.PI * .75, dir: 1, rad: planets[0].R, x: 0, y: 0, vx: 0, vy: 0, t: 0, from: null, loop: 0, mined: 0, inv: 0, nudged: false, bounced: false};
  score = head; shake = 0; camX = 0; egg = null; glitch = 0;
  eggN = Math.max(12, Math.ceil(head / 12) * 12);
  lastTouch = time;
  run = {t0: time, beastN: 0, sixT: 0, dizzyT: 0, djT: 0, dust: 0, cores: 0, by: {}, hops: 0, streak: 0, odNext: ST.odNeed, odT: 0, nudges: ST.nudges, bounces: ST.bounces, lives: ST.lives, shells: ST.shells, sector: Math.floor(head / 20) + 1, head};
  dlcReset();
  if (head) earn(head * ST.dustHop, 'head');
  skyPal = SKIES[(run.sector - 1) % SKIES.length]; buildSky();
  camY = camT = planets[0].y - viewH * .62;
  if (XMAS && state !== 'cover') trophy('xmas');
}

const speed = () => Math.min(175 + score * 5 * ST.speedUp, 300) + Math.min(110, Math.max(0, score - 40) * 1.4 * ST.speedUp);

// money in the run: multipliers for fire / the legendary doubler, floating +numbers
function earn(n, cat, x, y, small) {
  n = Math.max(1, Math.round(n * (run.odT > 0 ? ST.odMul : 1) * ST.dmul));
  const crit = ST.crit && x != null && Math.random() < ST.crit; // DLC: Crit Happens
  if (crit) n *= ST.critMul;
  run.dust += n; run.by[cat] = (run.by[cat] || 0) + n;
  if (crit) {
    addText('CRIT +' + n, x, y, CAT.dlc[0], 1); DLC_SFX.crit();
    burst(x, y, CAT.dlc, 8, 70, .4);
    if (Math.random() < ST.critCore) gainCore(1, x, y - 8);
  } else if (x != null) addText('+' + n, x, y, small ? FIRE[1] : FIRE[0], small ? .5 : .8);
  return n;
}
function gainCore(n, x, y) {
  run.cores += n;
  if (x != null) addText('+' + n + (DE ? (n > 1 ? ' KERNE' : ' KERN') : ' CORE' + (n > 1 ? 'S' : '')), x, y - 8, CORE_C[0], 1.1);
  for (let i = 0; i < 10; i++) { const a = rand(0, TAU), v = rand(30, 90); parts.push({x: blip.x, y: blip.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(.3, .6), cols: CORE_C, big: true}) }
  sfx.core();
}
function addText(str, x, y, col, max = .8) {
  texts.push({str, x, y, col, t: 0, max});
  if (texts.length > 14) texts.shift();
}
function showBanner(str, sub, col = FIRE[1]) { banner = {str, sub, col, t: 0} }

function launch() {
  if (blip.mode !== 'orbit') return;
  const v = speed(), a = blip.a, b = blip;
  b.vx = -Math.sin(a) * b.dir * v;
  b.vy = Math.cos(a) * b.dir * v;
  b.mode = 'fly'; b.t = 0; b.from = b.p; b.nudged = false; b.bounced = false; b.wallL = b.wallR = b.ponged = 0; b.dizzy = 0;
  dlcLaunch();
  sfx.go();
}
function nudge() {
  const b = blip;
  if (b.mode !== 'fly' || run.nudges <= 0) return;
  let target = null, bd = 1e9;
  for (const p of planets) {
    if (p === b.from) continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y) + (p.visited ? 500 : 0) + (p.y > b.y + 40 ? 300 : 0);
    if (d < bd) { bd = d; target = p }
  }
  if (!target) return;
  run.nudges--;
  const va = Math.atan2(b.vy, b.vx), da = clamp(angDiff(Math.atan2(target.y - b.y, target.x - b.x), va), -ST.nudgeAng, ST.nudgeAng);
  const sp = Math.hypot(b.vx, b.vy), na = va + da;
  b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; b.nudged = true; b.t = Math.min(b.t, 2);
  rings.push({x: b.x, y: b.y, t: 0, col: RARE[0], max: 26});
  burst(b.x, b.y, RARE, 10, 90, .4);
  sfx.nudge();
}
function burst(x, y, cols, n, sp, life) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(sp * .3, sp);
    parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(life * .5, life), cols, big: Math.random() < .4});
  }
}

// a brand new planet reached
function newHop(p, bimp, quiet) {
  const b = blip;
  score++; run.hops++; run.streak++;
  p.mine = 0;
  const strMul = 1 + ST.streakPct * Math.min(run.streak, 10);
  earn(ST.dustHop * strMul, 'planets', quiet ? null : b.x, b.y - 10);
  if (ST.bull && bimp < p.R * ST.bullZone) { earn(ST.bull, 'bulls'); addText('HEADSHOT!', b.x, b.y - 20, FIRE[1], 1); run.bullN = (run.bullN || 0) + 1 }
  if (p.gold) { gainCore(ST.goldCores, b.x, b.y - 12); earn(ST.goldDust, 'gold'); if (!quiet) sfx.gold() }
  if (b.nudged && ST.nudgeCash) earn(ST.nudgeCash, 'skill', b.x + 10, b.y - 4, true);
  if (b.bounced && ST.trick) { earn(ST.trick, 'skill'); addText('TRICKSHOT!', b.x, b.y - 28, STAR[0], 1) }
  b.nudged = b.bounced = false;
  const h = run.hops;
  if (ST.nudgeRefill && h % ST.nudgeRefill === 0 && run.nudges < ST.nudges) run.nudges++;
  if (ST.bounceRefill && h % ST.bounceRefill === 0 && run.bounces < ST.bounces) run.bounces++;
  if (ST.shellRegrow && h % ST.shellRegrow === 0 && run.shells < ST.shells) run.shells++;
  if (ST.over && run.streak >= run.odNext) {
    run.odT = ST.odDur; run.odNext = run.streak + ST.odNeed;
    if (++run.beastN >= 3) trophy('beast3');
    showBanner(tr('BEAST MODE!', 'BEAST-MODUS!'), 'x' + tr(ST.odMul, String(ST.odMul).replace('.', ',')) + tr(' DUST', ' STAUB'), FIRE[2]); sfx.over();
  }
  if (ST.wish && h % ST.wishEvery === 0) spawnWish();
  if (ST.vacuum && h % 5 === 0) vacuum();
  if (score % 20 === 0) newSector();
  dlcHop(p, quiet);
  eggHop(p, bimp);
  if (!quiet) sfx.hop(score);
  SV.pend = {dust: run.dust, cores: run.cores}; saveGame(); // so a closed app still pays out
}
// ---------- Easter eggs + trophies on every new planet ----------
function eggHop(p, bimp) {
  const b = blip;
  if (state !== 'play') return;
  trophy('hop1');
  for (const n of [25, 50, 100, 150]) if (score >= n) trophy('p' + n);
  if ((run.bullN || 0) >= 10) trophy('head10');
  if (run.cores >= 10) trophy('core10');
  if (run.streak >= 30) trophy('streak30');
  if (score === 67) { run.sixT = 3.2; showBanner('6 7', 'SIX SEVEN', FIRE[1]); sfx.six(); trophy('six') }
  if (p.face) { addText('HI BLIP :)', b.x, b.y - 26, STAR[0], 1.6); trophy('face') }
  if (score === 100) {
    run.hat = 1; showBanner(tr('PLANET 100!', 'PLANET 100!'), 'PARTY TIME', FIRE[1]); sfx.party(); trophy('party');
    for (let i = 0; i < 80; i++) { const a = rand(0, TAU), v = rand(60, 260); parts.push({x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0, max: rand(.8, 1.6), cols: [PARTY[i % 6], PARTY[(i + 2) % 6]], big: true}) }
  }
  if (p.e404) { addText(tr('404 PLANET NOT FOUND', '404 PLANET NICHT GEFUNDEN'), b.x, b.y - 26, '#ff3bd4', 1.8); trophy('e404') }
  if (isFinite(bimp) && bimp < p.R * .03) { showBanner(tr('PERFECT!', 'PERFEKT!'), '+25' + tr(' DUST', ' STAUB'), STAR[0]); earn(25, 'skill'); flash = .15; sfx.perfect(); trophy('perfect') }
  if (!run.sped && run.hops >= 25 && time - run.t0 <= 30) { run.sped = 1; showBanner('SPEEDRUN!', (time - run.t0).toFixed(1).replace('.', DE ? ',' : '.') + ' SEC', CORE_C[0]); trophy('speed') }
}
function newSector() {
  run.sector = Math.floor(score / 20) + 1;
  skyPal = SKIES[(run.sector - 1) % SKIES.length]; buildSky();
  showBanner('ZONE ' + run.sector, ST.sectorPrize ? '+' + earn(ST.sectorPrize, 'skill') + tr(' DUST', ' STAUB') : tr('NEW ZONE', 'NEUE ZONE'), STAR[0]);
  flash = .2; sfx.sector();
}
function spawnWish() {
  if (wish) return;
  const next = planets.filter(p => !p.visited).sort((a, c) => c.y - a.y)[0];
  const y = next ? (blip.p.y + next.y) / 2 : blip.y - 90, left = Math.random() < .5;
  wish = {x: left ? x0 - 12 : x0 + viewW + 12, y0: y, y, vx: (left ? 1 : -1) * 62 * ST.wishSlow, t: 0};
  addText(tr('SHOOTING STAR!', 'STERNSCHNUPPE!'), blip.x, blip.y - 30, FIRE[1], 1.2);
  sfx.wish();
}
function vacuum() {
  for (const m of motes) if (m.y > camY - 20 && m.y < camY + viewH + 20) m.vac = true;
  rings.push({x: blip.x, y: blip.y, t: 0, col: CAT.gold[0], max: 90});
}
function smash(rk) {
  rk.dead = true;
  burst(rk.x, rk.y, ROCK_C, 18, 140, .6);
  run.rocks = (run.rocks || 0) + 1;
  if (run.rocks >= 20) trophy('rock20');
  if (ST.rockBounty) earn(ST.rockBounty, 'skill', rk.x, rk.y - 6, true);
  sfx.crack();
}
function warp(gt) {
  gt.used = true;
  const b = blip, K = ST.warpK, ahead = () => planets.filter(p => !p.visited && p.y < gt.y + 40).sort((a, c) => c.y - a.y);
  while (ahead().length < K + 1) addPlanet();
  const list = ahead().slice(0, K);
  b.nudged = b.bounced = false;
  burst(b.x, b.y, RARE, 24, 160, .6);
  for (let i = 0; i < K; i++) { list[i].visited = true; newHop(list[i], Infinity, i < K - 1) }
  const t = list[K - 1];
  Object.assign(b, {mode: 'orbit', p: t, a: Math.PI / 2, dir: 1, rad: t.R, loop: 0, mined: 0, from: null});
  b.x = t.x; b.y = t.y + t.R;
  camY = camT = t.y - viewH * .62;
  flash = .35; sfx.warp();
  addText('PORTAL +' + K, b.x, b.y - 22, RARE[0], 1.2);
  if (ST.warpDust) earn(ST.warpDust, 'skill', b.x, b.y - 12);
  if (Math.random() < ST.warpCore) gainCore(1, b.x, b.y - 20);
}
function die() {
  if (CH().god && state === 'play') { godSave(); return }
  if (run.lives > 0) { revive(); return }
  blip.mode = 'dead'; state = 'dying'; deadAt = time; shake = 4; run.died = 1;
  burst(blip.x, blip.y, FIRE, 46, 260, 1.1);
  rings.push({x: blip.x, y: blip.y, t: 0, col: FIRE[0], max: 60});
  sfx.boom();
}
function revive() {
  run.lives--;
  const b = blip, p = b.from && planets.includes(b.from) ? b.from : b.p;
  burst(b.x, b.y, FIRE, 20, 160, .6);
  Object.assign(b, {mode: 'orbit', p, a: -Math.PI / 2, dir: 1, rad: p.R, loop: 0, mined: 0, inv: 1.2, from: null});
  b.x = p.x; b.y = p.y - p.R;
  camT = p.y - viewH * .62;
  if (!ST.keepStreak) { run.streak = 0; run.odNext = ST.odNeed }
  if (ST.burst) {
    earn(ST.burst, 'skill', b.x, b.y - 14);
    for (const rk of rocks) if (!rk.dead && Math.hypot(rk.x - p.x, rk.y - p.y) < 170) smash(rk);
  }
  if (ST.emberShell) run.shells++;
  rings.push({t: 0, col: FIRE[1], max: p.R * 2.2, p});
  burst(b.x, b.y, FIRE, 30, 200, .8);
  showBanner('RESPAWN!', run.lives ? tr(run.lives + ' LEFT', 'NOCH ' + run.lives) : tr('LAST LIFE', 'LETZTES LEBEN'), FIRE[2]);
  shake = 2; sfx.phoenix();
}
function godSave() { // god mode: you just pop back on the last planet
  const b = blip, p = b.from && planets.includes(b.from) ? b.from : b.p;
  Object.assign(b, {mode: 'orbit', p, a: -Math.PI / 2, dir: 1, rad: p.R, loop: 0, mined: 0, inv: .8, from: null});
  b.x = p.x; b.y = p.y - p.R;
  camT = p.y - viewH * .62;
  rings.push({t: 0, col: GREEN[1], max: p.R * 2, p});
  burst(b.x, b.y, GREEN, 20, 150, .6);
  addText(tr('GOD MODE', 'GOD-MODUS'), b.x, b.y - 16, GREEN[1], 1);
  sfx.bounce();
}
function startEgg() {
  const b = blip;
  egg = {t: 0, p: b.from, cx: x0 + viewW + 300, cy: b.y, hit: 0};
  b.mode = 'egg'; shake = 1.5; sfx.glitch();
}
function updEgg(dt) {
  const b = blip, e = egg;
  e.t += dt;
  if (e.hit) {
    e.hit += dt; glitch = Math.max(glitch, .5);
    if (Math.random() < dt * 60) { const a = rand(0, TAU), v = rand(40, 200); parts.push({x: e.cx, y: b.y + rand(-30, 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(.3, .8), cols: GREEN, big: true}) }
    if (e.hit > .9 && typeof openCheats === 'function') { e.hit = -1; openCheats('game') }
    return;
  }
  // bend toward flying straight to the right, keep the speed
  const sp = Math.max(170, Math.hypot(b.vx, b.vy)), va = Math.atan2(b.vy, b.vx), na = va + clamp(angDiff(0, va), -dt * 2.4, dt * 2.4);
  b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
  b.x += b.vx * dt; b.y += b.vy * dt;
  // first Blip hits the edge, then the screen starts moving with it (and catches up so you see the crack coming)
  const f = clamp(e.t / 1.4, 0, 1), hold = (viewW - 8) + (viewW * .38 - (viewW - 8)) * f * f * (3 - 2 * f);
  camX = Math.max(camX, b.x - x0 - hold);
  camT = b.y - viewH * .5;
  e.cy += (b.y - e.cy) * Math.min(1, dt * .8);
  const near = 1 - clamp((e.cx - b.x) / 300, 0, 1);
  glitch = Math.max(glitch, near * near * .35);
  if (Math.random() < dt * (8 + near * 30)) parts.push({x: e.cx + rand(-6, 6), y: e.cy + rand(-viewH * .6, viewH * .6), vx: rand(-50, -10), vy: rand(-15, 15), life: 0, max: rand(.4, 1), cols: GREEN, big: false});
  if (near > .3) sfx.hiss();
  if (b.x >= e.cx - 3) { // into the crack!
    e.hit = .001; b.vx = b.vy = 0; b.x = e.cx;
    flash = .25; shake = 3; glitch = 1; sfx.glitch();
    burst(b.x, b.y, GREEN, 40, 240, .9);
    if (!SV.crack) { SV.crack = 1; saveGame() }
  }
}
// back from the cheat menu: Blip lands on the planet it left from, cheats switched on
// cheats switched in the middle of a run: re-read the stats and fix up the run
function cheatsChanged() {
  const old = ST; ST = stats();
  if (ST.zoom !== old.zoom) { resize(); const q = blip.mode === 'orbit' ? blip.p : blip.from || blip.p; camY = camT = q.y - viewH * .62 }
  for (const q of planets) if (q.base) q.R = q.base * ST.ringMul;
  if (ST.gold >= 1) for (const q of planets) if (!q.visited && !q.gold) { q.gold = true; q.pal = GOLD_PAL; q.ring = true }
  if (ST.rockFrom > 1e8) rocks = [];
  if (ST.nudges > old.nudges) run.nudges += ST.nudges - old.nudges;
  if (ST.bounces > old.bounces) run.bounces += ST.bounces - old.bounces;
  if (ST.lives > old.lives) run.lives += ST.lives - old.lives;
  if (ST.shells > old.shells) run.shells += ST.shells - old.shells;
  if (ST.bounces < old.bounces) run.bounces = Math.min(run.bounces, ST.bounces);
  if (ST.ufos !== old.ufos) makeUfos();
  spriteCache.clear();
}
function eggBack() {
  const b = blip, p = egg && planets.includes(egg.p) ? egg.p : b.from && planets.includes(b.from) ? b.from : b.p;
  egg = null; camX = 0; glitch = 0;
  cheatsChanged();
  Object.assign(b, {mode: 'orbit', p, a: -Math.PI / 2, dir: 1, rad: p.R, loop: 0, mined: 0, inv: 1, from: null, vx: 0, vy: 0});
  b.x = p.x; b.y = p.y - p.R;
  camY = camT = p.y - viewH * .62;
  rings.push({t: 0, col: GREEN[1], max: p.R * 2.2, p});
  flash = .3;
}
function endRun() {
  if (state === 'over' || !run) return;
  state = 'over';
  const piggy = Math.round(run.dust * ST.endBonus);
  if (piggy) run.by.piggy = piggy;
  const paid = ST.stonks && run.hops >= 10, interest = paid ? Math.min(ST.stonksCap, Math.round(SV.dust * ST.stonks)) : 0; // DLC: Stonks Account
  if (interest) run.by.interest = interest;
  if (paid && ST.stonksCore) run.cores += ST.stonksCore;
  run.total = run.dust + piggy + interest;
  SV.dust += run.total; SV.cores += run.cores; SV.runs++; SV.total += run.total; SV.pend = null;
  run.isNew = score > best;
  if (run.died) { if (run.hops === 0) { SV.fails = (SV.fails || 0) + 1; if (SV.fails >= 3) { run.skill = 1; trophy('skill') } } else SV.fails = 0 }
  if (SV.runs >= 50) trophy('runs50');
  if (SV.total >= 100000) trophy('dust100k');
  if (run.isNew) { best = score; store.set(BEST_KEY, String(best)) }
  saveGame();
  if (typeof showEnd === 'function') showEnd();
}

function update(dt) {
  if (CH().slowmo) dt *= .5;
  if (run && run.btOn && blip.mode === 'fly') dt *= .4; // DLC: bullet time
  time += dt;
  const b = blip, play = state === 'play';
  for (const p of planets) if (p.move) p.x = p.bx + Math.sin(time * p.sp + p.ph) * p.move;
  if (b.inv > 0) b.inv -= dt;
  if (run.odT > 0) {
    run.odT = Math.max(0, run.odT - dt);
    if (b.mode !== 'dead') parts.push({x: b.x + rand(-4, 4), y: b.y + rand(-4, 4), vx: rand(-30, 30), vy: rand(-30, 30), life: 0, max: rand(.3, .6), cols: HOT, big: true});
  }
  if (b.mode === 'orbit') {
    b.rad += (b.p.R - b.rad) * Math.min(1, dt * 6);
    const da = speed() * ST.orbitMul / b.rad * dt;
    b.a += b.dir * da; b.loop += da;
    b.x = b.p.x + Math.cos(b.a) * b.rad;
    b.y = b.p.y + Math.sin(b.a) * b.rad;
    camT = b.p.y - viewH * .62;
    if (play && typeof autoTick === 'function') autoTick();
    if (play && b.loop > TAU * 10 && !b.dizzy) { b.dizzy = 1; run.dizzyT = 5; addText(tr('DIZZY...', 'SCHWINDELIG...'), b.x, b.y - 16, STAR[0], 1.4); trophy('dizzy') }
    if (play && !run.sleep && time - lastTouch > 45 && !(typeof autoOn === 'function' && autoOn())) { run.sleep = 1; run.zzz = 0; trophy('afk') }
    if (run.sleep && (run.zzz -= dt) <= 0) { run.zzz = 1.3; addText('Z', b.x + 7, b.y - 10, STAR[0], 1.4); sfx.snore() }
    if (play) {
      if (run.streak > 0 && b.loop > TAU * 1.5) {
        if (ST.streakShow && run.streak > 1) addText(tr('STREAK GONE', 'SERIE WEG'), b.x, b.y - 12, STAR[1], 1);
        run.streak = 0; run.odNext = ST.odNeed;
      }
      const p = b.p;
      if (ST.miner && p.mine != null && p.mine < ST.mineLoops && b.loop >= (b.mined + 1) * TAU) {
        p.mine++; b.mined++;
        earn(ST.mineDust, 'skill', b.x, b.y - 10);
        for (let i = 0; i < 8; i++) { const a = rand(0, TAU); parts.push({x: p.x + Math.cos(a) * p.r * s, y: p.y + Math.sin(a) * p.r * s, vx: (b.x - p.x) * 2, vy: (b.y - p.y) * 2, life: 0, max: .45, cols: [p.pal.c[0], FIRE[1], FIRE[0]], big: true}) }
        if (Math.random() < ST.mineCore) gainCore(1, b.x, b.y - 20);
        sfx.mine();
      }
    }
  } else if (b.mode === 'fly') {
    if (ST.gravity) for (const p of planets) {
      if (p.visited) continue;
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy), range = p.R * (1.9 + .5 * ST.gravity);
      if (d > range || d < 1) continue;
      const va = Math.atan2(b.vy, b.vx), da = angDiff(Math.atan2(dy, dx), va);
      if (Math.abs(da) > Math.PI * .55) continue;
      const turn = (1.3 + 1.1 * ST.gravity) * dt * (1.3 - d / range), na = va + clamp(da, -turn, turn), sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt;
    if (play && !egg && b.from && b.from.n === eggN && b.vx > 0 && b.x > x0 + viewW - 3) startEgg();
    if (b.mode === 'fly' && run.bounces > 0) {
      const L = x0 + 3, Rr = x0 + viewW - 3;
      if ((b.x < L && b.vx < 0) || (b.x > Rr && b.vx > 0)) {
        b.vx = -b.vx; b.x = clamp(b.x, L, Rr); run.bounces--; b.bounced = true; b.t = Math.min(b.t, 3);
        if (b.x < WORLD / 2) b.wallL = 1; else b.wallR = 1;
        if (b.wallL && b.wallR && !b.ponged) { b.ponged = 1; addText('PING PONG!', b.x, b.y - 20, STAR[0], 1.3); sfx.ping(); trophy('pong') }
        if (ST.bounceCash) earn(ST.bounceCash, 'skill', b.x, b.y - 8, true);
        burst(b.x, b.y, [STAR[0], RARE[0], RARE[1]], 12, 120, .4);
        for (let i = -6; i <= 6; i++) parts.push({x: b.x < WORLD / 2 ? L - 2 : Rr + 2, y: b.y + i * 3, vx: 0, vy: 0, life: 0, max: .35, cols: [STAR[0], RARE[0], RARE[1]], big: false});
        shake = 1.5; sfx.bounce();
      }
    }
    if (b.mode === 'fly') for (const rk of rocks) {
      if (rk.dead || Math.hypot(b.x - rk.x, b.y - rk.y) > rk.r + 4) continue;
      if (ST.iron || run.odT > 0 || CH().god) smash(rk);
      else if (b.inv > 0) continue;
      else if (run.shells > 0) { run.shells--; smash(rk); b.inv = .4; addText(tr('ARMOR!', 'RÜSTUNG!'), b.x, b.y - 14, CAT.tough[0], 1); sfx.shell() }
      else { die(); break }
    }
    if (b.mode === 'fly') for (const gt of gates) if (!gt.used && Math.hypot(b.x - gt.x, b.y - gt.y) < gt.r + 4) { warp(gt); break }
    if (b.mode === 'fly') for (const p of planets) {
      if (p === b.from && b.t < .5) continue;
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
      if (d < p.R) {
        const bimp = Math.abs(dx * b.vy - dy * b.vx) / (Math.hypot(b.vx, b.vy) || 1);
        b.dir = dx * b.vy - dy * b.vx > 0 ? 1 : -1;
        Object.assign(b, {mode: 'orbit', p, a: Math.atan2(dy, dx), rad: d, loop: 0, mined: 0});
        rings.push({t: 0, col: p.pal.c[0], max: p.R * 1.6, p});
        burst(b.x, b.y, [p.pal.c[0], p.pal.c[1], FIRE[0]], 14, 110, .6);
        if (!p.visited) { p.visited = true; if (play) newHop(p, bimp) } else sfx.hop(0);
        break;
      }
    }
    if (b.mode === 'fly' && (b.x < x0 - 30 || b.x > x0 + viewW + 30 || b.y < camY - 40 || b.y > camY + viewH + 40 || b.t > 6)) die();
  } else if (b.mode === 'egg') updEgg(dt);
  if (run.sixT > 0) run.sixT -= dt;
  if (run.dizzyT > 0) run.dizzyT -= dt;
  if (run.djT > 0) run.djT -= dt;
  if (state === 'dying' && time - deadAt > .9) endRun();
  // fire trail
  if (b.mode !== 'dead') {
    const n = b.mode === 'orbit' ? 1 : 3, rb = CH().rainbow;
    for (let i = 0; i < n; i++) {
      const sp = rand(10, 40), a = rand(0, TAU);
      parts.push({x: b.x + rand(-2, 2), y: b.y + rand(-2, 2), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: rand(.25, .55), cols: rb ? cyc(RAINBOW, time * 12 + i) : SV.blop ? BLOP_TRAIL : FIRE, big: i === 0});
    }
  }
  // moonlets, motes, rocks, the wishing star
  const moonPos = [];
  if (play && b.mode !== 'dead') for (let i = 0; i < ST.moons; i++) { const a = time * 4.2 + i * TAU / ST.moons; moonPos.push([b.x + Math.cos(a) * ST.moonR, b.y + Math.sin(a) * ST.moonR]) }
  if (play) for (const m of motes) {
    if (m.got) continue;
    const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy);
    if (b.mode !== 'dead' && (d < ST.magR || m.vac)) { const k = Math.min(1, dt * (m.vac ? 8 : ST.magPull) * (1.4 - d / Math.max(d, ST.magR))); m.x += dx * k; m.y += dy * k }
    if (b.mode !== 'dead' && d < 8) { collect(m, false); continue }
    for (const [mx, my] of moonPos) if (Math.hypot(mx - m.x, my - m.y) < 7) { collect(m, true); break }
  }
  for (const rk of rocks) {
    rk.x += rk.vx * dt;
    if (rk.x < x0 - 30) rk.x = x0 + viewW + 30; else if (rk.x > x0 + viewW + 30) rk.x = x0 - 30;
    if (ST.moonBreak && !rk.dead) for (const [mx, my] of moonPos) if (Math.hypot(mx - rk.x, my - rk.y) < rk.r + 3) { smash(rk); break }
  }
  if (wish) {
    wish.t += dt; wish.x += wish.vx * dt; wish.y = wish.y0 + Math.sin(wish.t * 2.6) * 9;
    if (Math.random() < dt * 30) parts.push({x: wish.x + rand(-2, 2), y: wish.y + rand(-2, 2), vx: -wish.vx * .3 + rand(-10, 10), vy: rand(-10, 10), life: 0, max: rand(.3, .7), cols: FIRE, big: false});
    const catchR = 12 + (1 - ST.wishSlow) * 24;
    let got = b.mode !== 'dead' && Math.hypot(b.x - wish.x, b.y - wish.y) < catchR;
    for (const [mx, my] of moonPos) if (Math.hypot(mx - wish.x, my - wish.y) < 9) got = true;
    if (got && play) {
      earn(ST.wishDust, 'skill', wish.x, wish.y - 10); gainCore(1, wish.x, wish.y - 18);
      burst(wish.x, wish.y, FIRE, 30, 180, .7); rings.push({x: wish.x, y: wish.y, t: 0, col: FIRE[1], max: 40});
      wish = null;
    } else if (wish.x < x0 - 30 || wish.x > x0 + viewW + 30) wish = null;
  }
  dlcUpdate(dt, play);
  camY += (camT - camY) * Math.min(1, dt * 3.5);
  while (planets[planets.length - 1].y > camY - viewH) addPlanet();
  const keep = camY + viewH + 300;
  planets = planets.filter(p => p === b.p || p === b.from || (egg && p === egg.p) || p.y < keep);
  motes = motes.filter(m => !m.got && m.y < keep);
  rocks = rocks.filter(r => !r.dead && r.y < keep);
  gates = gates.filter(gt => !gt.used && gt.y < keep);
  for (const q of parts) { q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .96; q.vy *= .96 }
  parts = parts.filter(q => q.life < q.max);
  if (parts.length > 600) parts.splice(0, parts.length - 600);
  for (const r of rings) r.t += dt;
  rings = rings.filter(r => r.t < .45);
  for (const t of texts) { t.t += dt; t.y -= 22 * dt }
  texts = texts.filter(t => t.t < t.max);
  if (banner) { banner.t += dt; if (banner.t > 1.8) banner = null }
  flash = Math.max(0, flash - dt);
  if (!egg) glitch = Math.max(0, glitch - dt * 2);
  shake = Math.max(0, shake - dt * 12);
  if (!shoot && Math.random() < dt / 7) shoot = {x: rand(0, cw), y: rand(0, ch * .5), t: 0};
  if (shoot) { shoot.t += dt; if (shoot.t > .5) shoot = null }
}
function collect(m, byMoon) {
  m.got = true;
  if (m.kind === 'core') { gainCore(1, m.x, m.y) }
  else { earn(m.v + (byMoon ? ST.moonDust : 0), 'motes', m.x, m.y - 6, true); sfx.mote() }
  for (let i = 0; i < 5; i++) { const a = rand(0, TAU); parts.push({x: m.x, y: m.y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, life: 0, max: .3, cols: m.kind === 'core' ? CORE_C : FIRE, big: false}) }
}

// ---------- drawing ----------
let ox = 0, oy = 0;
const px = x => R0((x - x0 - camX) * s) + ox, py = y => R0((y - camY) * s) + oy;
function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h) }

function drawOrbit(p) {
  const target = !p.visited, rr = p.R * s, n = Math.max(10, R0(rr * TAU / (target ? 5 : 7)));
  const cx = (p.x - x0 - camX) * s + ox, cy = (p.y - camY) * s + oy, spin = time * (target ? .5 : .2);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + spin, x = R0(cx + Math.cos(a) * rr), y = R0(cy + Math.sin(a) * rr);
    if (target) rect(x, y, 2, 2, (i + Math.floor(time * 10)) % 6 < 2 ? STAR[0] : p.pal.c[1]);
    else rect(x, y, 1, 1, STAR[2]);
  }
}
function drawPlanet(p) {
  const x = px(p.x), y = py(p.y);
  if (p.e404) { // planet 404: a missing-texture box
    const r = Math.max(4, R0(p.r * s)), t = Math.max(2, R0(r / 3));
    rect(x - r - 1, y - r - 1, 2 * r + 2, 2 * r + 2, INK);
    for (let yy = -r; yy < r; yy += t) for (let xx = -r; xx < r; xx += t) rect(x + xx, y + yy, Math.min(t, r - xx), Math.min(t, r - yy), ((xx / t | 0) + (yy / t | 0)) & 1 ? '#000' : '#ff3bd4');
    drawText('404', x, y - 2, STAR[0], r > 14 ? 2 : 1);
    if (Math.random() < .08) g.drawImage(cv, x - r, y + R0(rand(-r, r)), 2 * r, 2, x - r + R0(rand(-4, 4)), y + R0(rand(-r, r)), 2 * r, 2);
    return;
  }
  const sp = planetSprite(p);
  g.drawImage(sp.c, x - sp.half, y - sp.half);
  if (p.face) { // planet 50 watches Blip
    const r = p.r * s, ax = blip ? blip.x - p.x : 0, ay = blip ? blip.y - p.y : 0, l = Math.hypot(ax, ay) || 1, lx = R0(ax / l), ly = R0(ay / l);
    for (const q of [-1, 1]) {
      const ex = R0(x + q * r * .38), ey = R0(y - r * .2), shut = Math.sin(time * 1.3 + 1) > .985;
      rect(ex - 2, ey - 2, 5, shut ? 2 : 5, INK); if (!shut) { rect(ex - 1, ey - 1, 3, 3, '#ffffff'); rect(ex + lx, ey + ly, 1, 1, INK) }
    }
    const my = R0(y + r * .35);
    if (p.visited) { rect(x - 3, my, 7, 1, INK); rect(x - 4, my - 1, 1, 1, INK); rect(x + 4, my - 1, 1, 1, INK) } // smile
    else { rect(x - 1, my - 1, 3, 3, INK) } // "o"
  }
  if (p.dia && !p.visited) for (let i = 0; i < 4; i++) { // diamond sparkles (DLC)
    const a = -time * 1.6 + i * TAU / 4, rr = p.r * s + 3 + 3 * Math.sin(time * 4 + i), on = Math.sin(time * 7 + i * 1.7) > -.2;
    const sx = R0(x + Math.cos(a) * rr), sy = R0(y + Math.sin(a) * rr);
    rect(sx, sy, 1, 1, '#ffffff');
    if (on) { rect(sx - 1, sy, 1, 1, DIAMOND_PAL.c[1]); rect(sx + 1, sy, 1, 1, DIAMOND_PAL.c[1]); rect(sx, sy - 1, 1, 1, DIAMOND_PAL.c[1]); rect(sx, sy + 1, 1, 1, DIAMOND_PAL.c[1]); rect(sx, sy - 2, 1, 1, DIAMOND_PAL.c[0]); rect(sx, sy + 2, 1, 1, DIAMOND_PAL.c[0]) }
  }
  if (p.gold && !p.visited) for (let i = 0; i < 3; i++) { // golden twinkles
    const a = time * 1.3 + i * 2.1, rr = p.r * s + 4 + 2 * Math.sin(time * 3 + i), on = Math.sin(time * 6 + i * 2) > 0;
    const sx = R0(x + Math.cos(a) * rr), sy = R0(y + Math.sin(a) * rr);
    rect(sx, sy, 1, 1, FIRE[0]);
    if (on) { rect(sx - 1, sy, 1, 1, FIRE[1]); rect(sx + 1, sy, 1, 1, FIRE[1]); rect(sx, sy - 1, 1, 1, FIRE[1]); rect(sx, sy + 1, 1, 1, FIRE[1]) }
  }
}
function drawMote(m) {
  const x = px(m.x), y = py(m.y);
  if (m.kind === 'core') {
    rect(x - 2, y - 3, 5, 7, INK); rect(x - 3, y - 2, 7, 5, INK);
    rect(x - 1, y - 2, 3, 5, CORE_C[1]); rect(x - 2, y - 1, 5, 3, CORE_C[1]); rect(x - 1, y - 2, 1, 2, CORE_C[0]); rect(x + 1, y + 1, 1, 1, CORE_C[2]);
    if (Math.sin(time * 5) > .6) { rect(x + 3, y - 4, 1, 1, CORE_C[0]) }
    return;
  }
  const on = Math.sin(time * 4 + m.ph) > .2;
  rect(x, y, 1, 1, FIRE[0]);
  rect(x - 1, y, 1, 1, on ? FIRE[1] : FIRE[2]); rect(x + 1, y, 1, 1, on ? FIRE[1] : FIRE[2]);
  rect(x, y - 1, 1, 1, on ? FIRE[1] : FIRE[2]); rect(x, y + 1, 1, 1, on ? FIRE[1] : FIRE[2]);
  if (on && m.v > 1) { rect(x - 2, y, 1, 1, FIRE[3]); rect(x + 2, y, 1, 1, FIRE[3]) }
}
function drawGate(gt) {
  const cx = px(gt.x), cy = py(gt.y), rx = gt.r * s, ry = gt.r * s * 1.3, n = Math.max(12, R0((rx + ry) * 3));
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + time * 2 + gt.ph, x = R0(cx + Math.cos(a) * rx), y = R0(cy + Math.sin(a) * ry);
    rect(x, y, 1, 1, i % 3 === 0 ? RARE[0] : RARE[1]);
  }
  for (let k = 0; k < 3; k++) { const a = -time * 4 + k * 2.1, rr = rx * .5; rect(R0(cx + Math.cos(a) * rr), R0(cy + Math.sin(a) * rr * 1.3), 1, 1, STAR[0]) }
  rect(cx, cy, 1, 1, RARE[2]);
}
function drawRock(rk) {
  const sp = rockSprite(rk);
  g.drawImage(sp.c, px(rk.x) - sp.half, py(rk.y) - sp.half);
}
function drawWish() {
  const x = px(wish.x), y = py(wish.y), on = Math.sin(time * 10) > 0;
  const pts = [[0, -3], [-1, -2], [0, -2], [1, -2], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [1, 2], [2, 2], [-2, 3], [2, 3]];
  for (const [dx, dy] of pts) rect(x + dx - 1, y + dy - 1, 3, 3, INK);
  for (const [dx, dy] of pts) rect(x + dx, y + dy, 1, 1, dx === 0 && dy < 1 ? FIRE[0] : on ? FIRE[1] : FIRE[2]);
}
function drawBlip() {
  const b = blip, rn = run || {}, C0 = COVER ? {} : CH();
  if (b.mode === 'dead') return;
  if (b.inv > 0 && Math.floor(time * 12) % 2) return;
  let x = px(b.x), y = py(b.y);
  if (rn.sixT > 0) y += Math.sin(time * 16) > 0 ? -2 : 2; // the 6 7 bob
  const hot = rn.odT > 0;
  const C = C0.rainbow ? cyc(RAINBOW, time * 8) : hot ? HOT : SV.blop && !COVER ? BLOP : FIRE;
  if (C0.tiny) { rect(x - 2, y - 2, 5, 5, INK); rect(x - 1, y - 1, 3, 3, C[1]); rect(x - 1, y - 1, 1, 1, C[0]); return }
  const k = C0.big ? 2 : 1, R = (dx, dy, w, h, col) => rect(x + dx * k, y + dy * k, w * k, h * k, col);
  // round 7x7 body with a dark outline
  R(-2, -4, 5, 1, INK); R(-2, 4, 5, 1, INK); R(-4, -2, 1, 5, INK); R(4, -2, 1, 5, INK);
  R(-3, -3, 1, 1, INK); R(3, -3, 1, 1, INK); R(-3, 3, 1, 1, INK); R(3, 3, 1, 1, INK);
  R(-2, -3, 5, 7, C[1]); R(-3, -2, 7, 5, C[1]);
  R(-2, -3, 3, 1, C[0]); R(-3, -2, 2, 2, C[0]);
  R(2, 1, 1, 2, C[2]); R(0, 3, 2, 1, C[2]);
  if (rn.shells > 0 && state === 'play') { // armor: a little green rim
    R(-2, -5, 5, 1, CAT.tough[1]); R(-2, 5, 5, 1, CAT.tough[1]); R(-5, -2, 1, 5, CAT.tough[1]); R(5, -2, 1, 5, CAT.tough[1]);
  }
  // eyes look where Blip is going (closed when asleep, rolling when dizzy)
  let vx, vy;
  if (b.mode === 'orbit') { vx = -Math.sin(b.a) * b.dir; vy = Math.cos(b.a) * b.dir } else { const l = Math.hypot(b.vx, b.vy) || 1; vx = b.vx / l; vy = b.vy / l }
  const ex = R0(vx * 1.2), ey = R0(vy * 1.2), blink = Math.sin(time * 1.7) > .97;
  const side = [R0(-vy * 1.6), R0(vx * 1.6)];
  for (const q of [1, -1]) {
    const cx = ex + side[0] * q, cy = ey + side[1] * q;
    if (rn.sleep) R(cx - (q > 0 ? 0 : 1), cy + 1, 2, 1, INK);
    else if (rn.dizzyT > 0) R(cx + R0(Math.cos(time * 14 + q * 2)), cy + R0(Math.sin(time * 14 + q * 2)), 1, 1, INK);
    else R(cx, cy, 1, blink ? 1 : 2, INK);
  }
  if (rn.dizzyT > 0) for (let i = 0; i < 3; i++) { const a = time * 6 + i * TAU / 3; rect(R0(x + Math.cos(a) * 8 * k), R0(y - 6 * k + Math.sin(a) * 2.5 * k), 1, 1, i ? FIRE[1] : FIRE[0]) }
  // hats: party hat from planet 100, Santa hat at Christmas
  if (rn.hat && state !== 'start') {
    for (let r = 0; r < 4; r++) for (let c = -r; c <= r; c++) R(c, -5 - 3 + r, 1, 1, (c + r) % 2 ? PARTY[1] : PARTY[0]);
    R(0, -9, 1, 1, '#ffffff');
  } else if (XMAS && !COVER) {
    R(-3, -5, 7, 1, '#ffffff'); R(-2, -6, 5, 1, '#e2363b'); R(-1, -7, 4, 1, '#e2363b'); R(1, -8, 3, 1, '#e2363b'); R(3, -9, 2, 2, '#ffffff');
  }
  if (rn.sixT > 0) { // 6 and 7 bobbing next to Blip
    const up = Math.sin(time * 16) > 0 ? -3 : 3;
    drawText('6', x - 11 * k, y - 3 + up, FIRE[1], 1); drawText('7', x + 11 * k, y - 3 - up, FIRE[1], 1);
  }
}
function drawMoons() {
  if (state !== 'play' || blip.mode === 'dead') return;
  for (let i = 0; i < ST.moons; i++) {
    const a = time * 4.2 + i * TAU / ST.moons, x = px(blip.x + Math.cos(a) * ST.moonR), y = py(blip.y + Math.sin(a) * ST.moonR);
    rect(x - 1, y - 2, 3, 5, INK); rect(x - 2, y - 1, 5, 3, INK);
    rect(x - 1, y - 1, 3, 3, STAR[1]); rect(x - 1, y - 1, 2, 1, STAR[0]); rect(x + 1, y + 1, 1, 1, STAR[2]);
  }
}
function drawGuide() { // dotted "you'd fly here" line
  if (state !== 'play' || blip.mode !== 'orbit' || run.hops >= ST.guideHops) return;
  const vx = -Math.sin(blip.a) * blip.dir, vy = Math.cos(blip.a) * blip.dir;
  for (let d = 24; d < ST.guideLen; d += 12) rect(px(blip.x + vx * d), py(blip.y + vy * d), 1, 1, STAR[0]);
}
function drawDigits(n, cx, y, sz) { drawText(String(n), cx, y, FIRE[0], sz) }
function drawHUD() {
  const top = R0(satTop / P) + 7, hs = P >= 3 ? 1 : 2;
  if (SV.bin) { const bs = score.toString(2); drawText(bs, cw / 2, top, GREEN[1], textW(bs, 3) > cw - 70 ? 2 : 3) } // binary brain
  else drawDigits(score, cw / 2, top, 3);
  let y = top + 21;
  // dust (and cores) picked up this run
  const dstr = String(run.dust), cstr = run.cores ? String(run.cores) : '';
  let w = 5 * hs + 3 + textW(dstr, hs) + (cstr ? 8 + 5 * hs + 3 + textW(cstr, hs) : 0), x = R0(cw / 2 - w / 2);
  drawMini('dust', x, y, FIRE[1], hs); x += 5 * hs + 3; x += drawText(dstr, x, y, FIRE[0], hs, 'l');
  if (cstr) { x += 8; drawMini('core', x, y, CORE_C[1], hs); x += 5 * hs + 3; drawText(cstr, x, y, CORE_C[0], hs, 'l') }
  y += 5 * hs + 5;
  if (ST.streakShow && run.streak >= 2) { drawText(tr('STREAK ', 'SERIE ') + run.streak, cw / 2, y, run.streak >= 10 ? FIRE[1] : FIRE[2], hs); y += 5 * hs + 5 }
  if (run.odT > 0) { // fire bar
    const bw = 40, f = run.odT / ST.odDur;
    rect(R0(cw / 2 - bw / 2) - 1, y - 1, bw + 2, 5, INK); rect(R0(cw / 2 - bw / 2), y, R0(bw * f), 3, Math.floor(time * 8) % 2 ? FIRE[1] : FIRE[2]);
  }
  // ability charges along the bottom
  const items = [];
  if (ST.nudges) items.push(['nudge', run.nudges, RARE[0]]);
  if (ST.bounces) items.push(['bounce', run.bounces, RARE[0]]);
  if (ST.lives) items.push(['life', run.lives, FIRE[2]]);
  if (ST.shells || run.shells) items.push(['shell', run.shells, CAT.tough[0]]);
  if (run.btLeft > 0 || run.btOn) items.push(['bt', run.btLeft + run.btOn, CAT.dlc[0]]);
  if (items.length) {
    for (const it of items) { it[3] = it[1] > 99 ? 'MAX' : String(it[1]); it[4] = 5 * hs + 3 + textW(it[3], hs) }
    const gap = (items.length > 4 ? 5 : 7) * hs, total = items.reduce((a, it) => a + it[4], 0) + (items.length - 1) * gap;
    let ix = R0(cw / 2 - total / 2);
    const iy = ch - R0(satBot / P) - 5 * hs - 8;
    for (const [name, n, col, str, w] of items) {
      drawMini(name, ix, iy, n ? col : STAR[2], hs);
      drawText(str, ix + 5 * hs + 3, iy, n ? STAR[0] : STAR[2], hs, 'l');
      ix += w + gap;
    }
    if (ST.nudges && run.nudges && blip.mode === 'fly' && run.hops < 6) drawText(tr('TAP TO STEER', 'TIPP ZUM LENKEN'), cw / 2, iy - 5 * hs - 6, RARE[0], hs);
  }
}

function draw() {
  ox = shake ? R0(rand(-shake, shake)) : 0; oy = shake ? R0(rand(-shake, shake)) : 0;
  if (run && run.dizzyT > 0) { ox += R0(Math.sin(time * 5) * 3 * Math.min(1, run.dizzyT)); oy += R0(Math.cos(time * 4) * 2 * Math.min(1, run.dizzyT)) }
  if (run && run.sixT > 0) oy += Math.sin(time * 16) > 0 ? -2 : 2;
  g.drawImage(skyCanvas, 0, 0);
  if (CH().disco && !COVER) { g.globalAlpha = .2; rect(0, 0, cw, ch, cyc(RAINBOW, time * 2.5)[1]); g.globalAlpha = 1 }
  const camPx = camY * s;
  for (const st of stars) {
    const x = R0(((st.u * cw - camX * s * st.d) % cw + cw) % cw), y = R0(((st.v * ch - camPx * st.d) % ch + ch) % ch);
    if (st.big) {
      const on = Math.sin(time * 2 + st.tw) > -.4;
      rect(x, y, 1, 1, on ? STAR[0] : STAR[1]);
      if (on) { rect(x - 1, y, 1, 1, STAR[2]); rect(x + 1, y, 1, 1, STAR[2]); rect(x, y - 1, 1, 1, STAR[2]); rect(x, y + 1, 1, 1, STAR[2]) }
    } else rect(x, y, 1, 1, st.d > .2 ? STAR[1] : STAR[2]);
  }
  if (run && run.djT > 0 && Math.floor(time * 8) % 2 === 0) { g.globalAlpha = .12; rect(0, 0, cw, ch, cyc(PARTY, time * 2)); g.globalAlpha = 1 } // DJ Blip
  if (XMAS && !COVER) { // snow
    if (!flakes.length) flakes = Array.from({length: 130}, () => ({u: Math.random(), v: Math.random(), sp: rand(14, 34), w: rand(0, TAU), big: Math.random() < .45}));
    for (const f of flakes) { const fx = R0(((f.u * cw + Math.sin(time + f.w) * 3) % cw + cw) % cw), fy = R0((f.v * ch + time * f.sp) % ch); rect(fx, fy, f.big ? 2 : 1, f.big ? 2 : 1, '#ffffff') }
  }
  if (shoot) for (let i = 0; i < 8; i++) rect(R0(shoot.x + shoot.t * 160 - i * 2), R0(shoot.y + shoot.t * 80 - i), 1, 1, i < 2 ? STAR[0] : STAR[2]);
  for (const gt of gates) drawGate(gt);
  for (const p of planets) drawOrbit(p);
  for (const p of planets) drawPlanet(p);
  if (egg) drawCrack();
  else if (state === 'play' && blip.mode !== 'dead' && ((blip.mode === 'orbit' && blip.p.n === eggN) || (blip.mode === 'fly' && blip.from && blip.from.n === eggN))) drawEdgeHint();
  if (state === 'play' || state === 'dying') for (const m of motes) drawMote(m);
  for (const rk of rocks) drawRock(rk);
  for (const r of rings) { // pop ring when Blip lands or blows up
    const rr = r.max * s * (r.t / .45), cx = r.p ? px(r.p.x) : px(r.x), cy = r.p ? py(r.p.y) : py(r.y), n = Math.max(12, R0(rr * 1.2));
    for (let i = 0; i < n; i++) { const a = i / n * TAU; rect(R0(cx + Math.cos(a) * rr), R0(cy + Math.sin(a) * rr), 1, 1, r.col) }
  }
  drawGuide();
  for (const q of parts) {
    const k = q.life / q.max, col = q.cols[Math.min(q.cols.length - 1, Math.floor(k * q.cols.length))];
    const sz = q.big && k < .5 ? 2 : 1;
    rect(px(q.x), py(q.y), sz, sz, col);
  }
  if (wish) drawWish();
  drawMoons();
  drawBlip();
  dlcDraw();
  for (const t of texts) drawText(t.str, px(t.x), py(t.y), t.col, 1);
  if (!COVER && (state === 'play' || state === 'dying')) drawHUD();
  if (banner) {
    const on = banner.t > .4 || Math.floor(banner.t * 10) % 2 === 0, y = R0(ch * .3);
    if (on) { drawText(banner.str, cw / 2, y, banner.col, 3); if (banner.sub) drawText(banner.sub, cw / 2, y + 21, STAR[0], 2) }
  }
  if (flash > 0) { g.globalAlpha = Math.min(1, flash * 2.5); rect(0, 0, cw, ch, egg ? GREEN[0] : STAR[0]); g.globalAlpha = 1 }
  if (glitch > .02) drawGlitch(glitch);
}
// the crack in the universe: a jagged black tear full of green ones and zeros
function crackEdge(sy, e) { // left/right edge (screen px) of the crack at screen row sy
  const wy = (sy - oy) / s + camY, k = Math.floor(wy / 14), f = wy / 14 - k;
  const zz = q => ((ih(q, 1, 9) % 1000) / 1000 - .5) * 30; // sharp lightning zig-zag
  const cxs = (e.cx - x0 - camX) * s + ox + (zz(k) + (zz(k + 1) - zz(k)) * f) * s;
  const w = (9 + noise(wy / 40, 4.2, 3) * 15 + (ih(Math.floor(wy / 5), 7, 5) % 3)) * Math.max(1, s * 2);
  return [R0(cxs - w / 2), R0(cxs + w / 2)];
}
function drawCrack() {
  const e = egg, top = py(e.cy - viewH * .9), bot = py(e.cy + viewH * .9);
  const y0 = Math.max(0, top), y1 = Math.min(ch, bot);
  if (y1 <= y0) return;
  const rows = [];
  for (let y = y0; y < y1; y++) {
    const fade = Math.min(1, (y - top) / 40, (bot - y) / 40);
    let [l, r] = crackEdge(y, e);
    const sh = (r - l) * (1 - fade) * .5; l = R0(l + sh); r = R0(r - sh);
    rows.push([l, r]);
    if (r <= l) continue;
    for (let d = 1; d <= 5; d++) { // dithered green haze around the tear
      if (dith(l - d, y) < 1 - d / 5.5) rect(l - d - 1, y, 1, 1, GREEN[3]);
      if (dith(r + d, y) < 1 - d / 5.5) rect(r + d, y, 1, 1, GREEN[3]);
    }
    rect(l, y, r - l, 1, '#000');
    rect(l - 1, y, 1, 1, Math.floor(time * 9 + y * .3) % 5 ? GREEN[1] : GREEN[0]);
    rect(r, y, 1, 1, Math.floor(time * 7 + y * .2) % 4 ? GREEN[1] : GREEN[0]);
    if (ih(y, Math.floor(time * 12), 2) % 37 === 0) rect(r + 1, y, R0(rand(4, 22)), 1, GREEN[2]); // glitchy splinters
    else if (ih(y, Math.floor(time * 12), 3) % 53 === 0) rect(l - R0(rand(4, 22)), y, R0(rand(3, 10)), 1, GREEN[2]);
  }
  // falling 0s and 1s, green on black
  const L = Math.min(...rows.map(r => r[0])), Rr = Math.max(...rows.map(r => r[1]));
  for (let cx = L - (L % 5 + 5) % 5 + 1; cx < Rr; cx += 5) {
    const col = Math.floor(cx / 5), spd = 14 + (ih(col, 3, 1) % 26), off = (time * spd + ih(col, 5, 2) % 60) % 7;
    for (let sy = Math.floor(y0 / 7) * 7 - 7 + off; sy < y1; sy += 7) {
      const iy = Math.floor(sy), slot = Math.round((sy - off) / 7), run2 = (slot + Math.floor(time * spd / 7)) % 11;
      if (ih(col, slot, 6) % 10 > 6) continue; // gaps so the black shows
      const bits = GLYPH[(ih(col, slot, Math.floor(time * 3 + col)) & 1) ? '1' : '0'];
      const colr = run2 === 0 ? GREEN[0] : run2 < 3 ? GREEN[1] : ih(col, slot, 4) % 3 ? GREEN[3] : GREEN[2];
      for (let i = 0; i < 15; i++) {
        if (bits[i] !== '1') continue;
        const x = cx + i % 3, y = iy + Math.floor(i / 3), r = rows[y - y0];
        if (r && x >= r[0] && x < r[1]) rect(x, y, 1, 1, colr);
      }
    }
  }
}
function drawEdgeHint() { // a tiny green flicker on the right edge of planet 12
  const k = Math.floor(time * 6);
  if (ih(k, 1, 77) % 3) return;
  const cnt = 1 + ih(k, 2, 77) % 3;
  for (let j = 0; j < cnt; j++) {
    const y = 20 + ih(k, j + 3, 77) % Math.max(1, ch - 40), bits = GLYPH[ih(k, j, 78) & 1 ? '1' : '0'];
    for (let i = 0; i < 15; i++) if (bits[i] === '1' && i % 3 > 0) rect(cw - 3 + (i % 3) - 1, y + Math.floor(i / 3), 1, 1, j ? GREEN[3] : GREEN[2]);
  }
}
function drawGlitch(k) { // shift random slices of the picture sideways
  const n = Math.round(2 + k * 14);
  for (let i = 0; i < n; i++) {
    const y = R0(rand(0, ch)), h = R0(rand(1, 3 + k * 8)), dx = R0(rand(-1, 1) * (2 + k * 14));
    g.drawImage(cv, 0, y, cw, h, dx, y, cw, h);
    if (Math.random() < k * .5) { g.globalAlpha = .35; rect(0, y, cw, 1, Math.random() < .7 ? GREEN[1] : '#ff3bd4'); g.globalAlpha = 1 }
  }
}

// small demo picture in the "how to play" box
function drawHow() {
  const save = [g, s, x0, camY, ox, oy, blip];
  g = $('howc').getContext('2d'); s = .5; x0 = 0; camY = 0; ox = 0; oy = 0;
  rect(0, 0, 36, 36, SKIES[0][1]);
  const p = {id: 999, x: 26, y: 48, r: 15, R: 27, pal: PLANETS[0], ring: false, visited: false, craters: [[-.2, .1, .22], [.35, -.3, .16]]};
  drawOrbit(p); drawPlanet(p);
  for (let d = 0; d < 6; d++) rect(20 + d * 2, 9 - d, 1, 1, STAR[0]);
  blip = {mode: 'fly', x: 30, y: 26, vx: 1, vy: -.5};
  drawBlip();
  rect(4, 6, 1, 1, FIRE[0]); rect(3, 6, 1, 1, FIRE[1]); rect(5, 6, 1, 1, FIRE[1]); rect(4, 5, 1, 1, FIRE[1]); rect(4, 7, 1, 1, FIRE[1]);
  [g, s, x0, camY, ox, oy, blip] = save;
}
