'use strict';
{
const $ = id => document.getElementById(id);
const store = {get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }};
const KEY = 'kgames.mote-mixer', BEST_KEY = KEY + '.best', MUTE_KEY = 'kgames.mute';
const COVER = location.search.includes('cover');

// ---------- tiny pixel icons (12x12, drawn from text) ----------
const ICONS = {
  back: ['......##....', '.....##.....', '....##......', '...##.......', '..##........', '..##........', '...##.......', '....##......', '.....##.....', '......##....'],
  pause: ['...##..##...', '...##..##...', '...##..##...', '...##..##...', '...##..##...', '...##..##...', '...##..##...', '...##..##...'],
  play: ['...#........', '...##.......', '...###......', '...####.....', '...#####....', '...#####....', '...####.....', '...###......', '...##.......', '...#........'],
  undo: ['...#........', '..##........', '.#######....', '..##....#...', '...#.....#..', '.........#..', '........#...', '.....###....'],
  trash: ['....####....', '.##########.', '............', '..########..', '..#.#..#.#..', '..#.#..#.#..', '..#.#..#.#..', '..#.#..#.#..', '..########..'],
  on: ['.....#......', '....##...#..', '.####.#...#.', '.####..#..#.', '.####..#..#.', '.####.#...#.', '....##...#..', '.....#......'],
  off: ['.....#......', '....##......', '.####..#..#.', '.####...##..', '.####...##..', '.####..#..#.', '....##......', '.....#......'],
  draw: ['.........##.', '........#..#', '.......#..#.', '......#..#..', '.....#..#...', '....#..#....', '...#..#.....', '..##.#......', '..###.......', '.###........'],
  erase: ['......####..', '.....#...##.', '....#...#.#.', '...#...#.#..', '..#...#.#...', '.#####.#....', '.#...##.....', '.#####......'],
  heat: ['.....#......', '.....##.....', '....###.....', '....####.#..', '...######...', '..########..', '..###..###..', '..##....##..', '...##..##...', '....####....'],
  cool: ['.....##.....', '..#..##..#..', '...#.##.#...', '....####....', '.##########.', '.##########.', '....####....', '...#.##.#...', '..#..##..#..', '.....##.....'],
  zap: ['......###...', '.....###....', '....###.....', '...###......', '..#######...', '.....###....', '....###.....', '...###......', '..##........', '.#..........'],
  pick: ['.........##.', '........####', '.......####.', '......#.##..', '.....#..#...', '....#..#....', '...#..#.....', '..#..#......', '..###.......', '.#..........'],
  x: ['.##......##.', '..##....##..', '...##..##...', '....####....', '.....##.....', '....####....', '...##..##...', '..##....##..', '.##......##.'],
  star: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '..###..###..', '.###....###.', '.##......##.'],
  minus: ['............', '............', '............', '............', '.##########.', '.##########.'],
  plus: ['.....##.....', '.....##.....', '.....##.....', '.##########.', '.##########.', '.....##.....', '.....##.....', '.....##.....'],
  info: ['.....##.....', '.....##.....', '............', '....###.....', '.....##.....', '.....##.....', '.....##.....', '.....##.....', '....####....'],
};
function icon(name) {
  const rows = ICONS[name], top = Math.floor((12 - rows.length) / 2);
  let d = '';
  rows.forEach((r, y) => { let x = 0; while (x < 12) { if (r[x] === '#') { let w = 1; while (r[x + w] === '#') w++; d += `M${x} ${y + top}h${w}v1h-${w}z`; x += w } else x++ } });
  return `<svg class="px" viewBox="0 0 12 12"><path d="${d}" fill="currentColor"/></svg>`;
}
for (const [id, ic] of [['back', 'back'], ['undo', 'undo'], ['trash', 'trash'], ['closePick', 'x'], ['closeBook', 'x'], ['tip1', 'draw'], ['tip2', 'plus'], ['tip3', 'info'], ['tip4', 'star']]) $(id).innerHTML = icon(ic);
$('foundIcon').innerHTML = icon('star');

// ---------- engine setup ----------
Sim.setup();
const NM = Sim.NM;
const DE = !!window.DE, tr = (en, de) => DE ? de : en;
const KINDS = DE ? ['', 'Feststoff', 'Pulver', 'Flüssigkeit', 'Gas'] : ['', 'solid', 'powder', 'liquid', 'gas'];
const CATS = ['Starter', 'Powders', 'Liquids', 'Gases', 'Solids', 'Fire & Boom', 'Metals', 'Rocks & Gems', 'Plants', 'Critters', 'Food', 'Lab', 'Power', 'Weather', 'Weird', 'Colors', 'All'];
const CAT_DE = {Starter: 'Start', Powders: 'Pulver', Liquids: 'Flüssigkeiten', Gases: 'Gase', Solids: 'Feststoffe', 'Fire & Boom': 'Feuer & Bumm', Metals: 'Metalle', 'Rocks & Gems': 'Steine & Edelsteine',
  Plants: 'Pflanzen', Critters: 'Tierchen', Food: 'Essen', Lab: 'Labor', Power: 'Strom', Weather: 'Wetter', Weird: 'Verrücktes', Colors: 'Farben', All: 'Alle'};
const catName = c => DE ? CAT_DE[c] || c : c;
const pretty = n => n.replace(/(^|\s)\S/g, c => c.toUpperCase()).replace(/\bLed\b/, 'LED').replace(/\bTnt\b/, 'TNT');
const label = k => DE ? Sim.dname(k) : pretty(Sim.name(k)); // the name shown to the player
const all = []; for (let k = 1; k < NM; k++) all.push(k);
const kindName = k => (Sim.tags(k) & Sim.TG.creature) ? tr('critter', 'Tierchen') : (Sim.def(k).beh === 'seed' || Sim.def(k).beh === 'spore') ? tr('seed', 'Samen') : KINDS[Sim.kind(k)];
let makeableCount = 0; for (let k = 1; k < NM; k++) if (Sim.MAKEABLE[k]) makeableCount++;

// ---------- material icons: one sprite sheet, every icon drawn pixel by pixel ----------
const IS = 16, COLS = 32;
const sheet = document.createElement('canvas');
sheet.width = COLS * IS; sheet.height = Math.ceil(NM / COLS) * IS;
const MASKS = {
  pile: ['', '', '', '', '', '', '.......##.......', '.....######.....', '....########....', '...##########...', '..############..', '..############..', '.##############.', '.##############.'],
  drop: ['', '.......##.......', '.......##.......', '......####......', '......####......', '.....######.....', '....########....', '....########....', '...##########...', '...##########...', '...##########...', '....########....', '.....######.....'],
  block: ['', '', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..', '..############..'],
  bug: ['', '', '', '', '', '......####......', '.....######.....', '...##########...', '..############..', '..############..', '...##########...', '....#.#..#.#....', '....#.#..#.#....'],
  seed: ['', '', '', '', '', '........##......', '.......####.....', '......######....', '.....######.....', '.....#####......', '......###.......', '', '', ''],
  flame: ['', '.......#........', '.......##.......', '......###.......', '......####.#....', '.....######.....', '....########....', '....########....', '...##########...', '...##########...', '...##########...', '....########....', '.....######.....'],
  bulb: ['', '', '.....######.....', '....########....', '...##########...', '...##########...', '...##########...', '....########....', '.....######.....', '......####......', '......####......', '......####......'],
  leaf: ['', '', '..........###...', '........#####...', '......#######...', '.....#######....', '....#######.....', '....######......', '...#####........', '...###..........', '..##............'],
  stick: ['', '', '', '', '...##########...', '..############..', '..############..', '..############..', '..############..', '...##########...', '', ''],
  rocket: ['', '.......##.......', '......####......', '......####......', '......####......', '......####......', '......####......', '.....######.....', '....###..###....', '....#......#....'],
};
function hash(a, b) { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) & 255 }
function maskFor(k) {
  const d = Sim.def(k), kd = Sim.kind(k), tg = Sim.tags(k);
  if (tg & Sim.TG.creature) return 'bug';
  if (d.beh === 'seed' || d.beh === 'spore') return 'seed';
  if (d.rs === 'fire') return 'flame';
  if (d.rs === 'lit') return 'bulb';
  if (d.beh === 'rocket') return 'rocket';
  if (d.boom && kd === 1) return 'stick';
  if (tg & Sim.TG.leaf && kd === 1 && !d.tex) return 'leaf';
  if (kd === 2) return 'pile';
  if (kd === 3) return 'drop';
  if (kd === 4) return 'gas';
  return 'block';
}
function drawIcons() {
  const g = sheet.getContext('2d'), img = g.createImageData(sheet.width, sheet.height), px = new Uint32Array(img.data.buffer);
  const INK = 0xff120c0a;
  for (let k = 1; k < NM; k++) {
    const ox = (k % COLS) * IS, oy = ((k / COLS) | 0) * IS, pal = Sim.pal(k), d = Sim.def(k), mk = maskFor(k);
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < IS && y < IS) px[(oy + y) * sheet.width + ox + x] = c };
    if (mk === 'gas') {
      const blobs = [[5, 9, 3.6], [10, 7, 3.8], [8, 11, 3.2]];
      const inb = (x, y) => blobs.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
      for (let y = 0; y < IS; y++) for (let x = 0; x < IS; x++) {
        if (inb(x + .5, y + .5)) { const s = hash(x + k * 7, y); put(x, y, pal[y < 7 ? 0 : s < 128 ? 1 : 2]) }
        else if (inb(x - .5, y + .5) || inb(x + 1.5, y + .5) || inb(x + .5, y - .5) || inb(x + .5, y + 1.5)) put(x, y, INK);
      }
      continue;
    }
    const M = MASKS[mk], inm = (x, y) => y >= 0 && y < M.length && M[y] && M[y][x] === '#';
    for (let y = 0; y < IS; y++) for (let x = 0; x < IS; x++) {
      if (inm(x, y)) {
        const s = hash(x + k * 13, y + k);
        let idx = s < 40 ? 0 : s < 150 ? 1 : s < 230 ? 2 : 3;
        if (mk === 'block') {
          const t = Sim.tex(k);
          if (t === 2) idx = (x - 2) % 6 === 0 || (y - 2) % 6 === 0 ? 3 : 1;
          else if (t === 3) { const row = ((y - 2) / 3) | 0; idx = (y - 2) % 3 === 0 || (x + (row & 1) * 3) % 6 === 0 ? 3 : 1 }
          else if (t === 4) idx = (x * 3 + (y >> 2)) % 5 === 0 ? 2 : 1;
          else if (t === 8) idx = ((x + y) >> 1) & 1 ? 1 : 2;
          else if (t === 7) idx = x % 4 === 1 && y % 4 === 1 ? 3 : 1;
          else if (t === 12) idx = (y % 4 === 0 || (x + ((y >> 2) & 1) * 2) % 4 === 0) ? 3 : 1;
          if (!inm(x, y - 1)) idx = 0; else if (!inm(x, y + 1) || !inm(x + 1, y)) idx = 3; else if (!inm(x - 1, y)) idx = Math.min(idx, 1);
        } else if (mk === 'drop') { idx = (x === 6 && y > 4 && y < 9) || (x === 5 && y > 6 && y < 9) ? 0 : y > 9 ? 2 : 1 }
        else if (mk === 'flame') { idx = y < 5 ? 0 : y < 8 ? 1 : y < 11 ? 2 : 3; if (x > 5 && x < 10 && y > 8) idx = 0 }
        else if (mk === 'bulb') { idx = y < 9 ? (x === 5 && y < 6 ? 3 : 0) : 3 }
        else if (mk === 'bug') { idx = y < 7 ? 3 : (x + y) % 3 === 0 ? 2 : 0; if (y > 10) idx = 3 }
        else if (mk === 'pile' && !inm(x, y - 1)) idx = 0;
        let c = pal[idx];
        if (d.rs === 'rainbow' || d.rs === 'irid') c = [0xff5a5aff, 0xff4ad8ff, 0xff8aff5a, 0xffff8a5a][(x + y + k) & 3];
        if ((d.rs === 'sparkle' || d.rs === 'irid') && s > 246) c = 0xffffffff;
        if (d.rs === 'glass' && mk === 'block' && (x - y + 16) % 7 === 0) c = 0xfffff8f0;
        put(x, y, c);
      } else if (inm(x - 1, y) || inm(x + 1, y) || inm(x, y - 1) || inm(x, y + 1)) put(x, y, INK);
    }
    if (mk === 'bug') { put(12, 7, INK); put(12, 8, 0xffffffff) }
  }
  g.putImageData(img, 0, 0);
  return sheet.toDataURL();
}
const sheetURL = drawIcons();
const swStyle = (k, size) => { const s = size / IS; return `background-image:url(${sheetURL});background-size:${sheet.width * s}px ${sheet.height * s}px;background-position:-${(k % COLS) * IS * s}px -${((k / COLS) | 0) * IS * s}px` };
const setSw = (el, k, size) => el.setAttribute('style', swStyle(k, size));

// ---------- sound: tiny chiptune ----------
let ac = null, muted = store.get(MUTE_KEY) === '1', noiseBuf = null;
function audioOn() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { ac = null } } if (ac && ac.state === 'suspended') ac.resume() }
function tone(f0, f1, dur, vol, at = 0, type = 'square') {
  if (!ac || muted) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur + .03);
}
function noise(dur, vol, freq) {
  if (!ac || muted) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime;
  n.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur);
  n.connect(f); f.connect(v); v.connect(ac.destination); n.start(t); n.stop(t + dur);
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175];
const lastSfx = {};
function sfx(name, v) {
  const now = performance.now();
  const gap = {boom: 90, pop: 60, zap: 80, thunder: 400, note: 0, grind: 120, whoosh: 120, found: 0}[name] || 60;
  if (lastSfx[name] && now - lastSfx[name] < gap) return;
  lastSfx[name] = now;
  if (name === 'boom') { noise(.35 + v * .5, .1 + v * .1, 900); tone(140, 40, .4, .05) }
  else if (name === 'pop') tone(500 + Math.random() * 400, 1400, .05, .03);
  else if (name === 'zap') noise(.08, .05, 4000);
  else if (name === 'thunder') { noise(1.2, .16, 600); tone(90, 40, .8, .05) }
  else if (name === 'note') { const f = SCALE[Math.max(0, Math.min(11, Math.round((1 - v) * 11)))]; tone(f, f, .18, .05) }
  else if (name === 'grind') noise(.06, .03, 1500);
  else if (name === 'whoosh') noise(.3, .04, 2500);
  else if (name === 'found') { tone(784, 784, .07, .05); tone(1175, 1175, .12, .05, .07) }
}
const setMuteIcon = () => $('mute').innerHTML = icon(muted ? 'off' : 'on');
setMuteIcon();

// ---------- layout: grid size from the screen ----------
const cv = $('c'), g = cv.getContext('2d');
let img = null, buf = null, cs = 3, offX = 0, offY = 0;
function layout(first) {
  const dockH = COVER ? 0 : $('dock').getBoundingClientRect().height;
  const sw = innerWidth, sh = Math.max(100, innerHeight - dockH);
  $('stage').style.height = sh + 'px';
  if (COVER) { cs = 1 } else cs = Math.max(2, Math.round(Math.sqrt(sw * sh / 40000)));
  const w = COVER ? 200 : Math.floor(sw / cs), h = COVER ? 125 : Math.floor(sh / cs);
  if (w !== Sim.W || h !== Sim.H) {
    Sim.init(w, h, !first);
    Sim.setLightSize(Math.ceil(w / 4), Math.ceil(h / 4));
    cv.width = w; cv.height = h; img = g.createImageData(w, h); buf = new Uint32Array(img.data.buffer);
  }
  offX = Math.floor((sw - w * cs) / 2); offY = sh - h * cs;
  cv.style.width = w * cs + 'px'; cv.style.height = h * cs + 'px'; cv.style.left = offX + 'px'; cv.style.top = offY + 'px';
}

// ---------- state ----------
let cur = Sim.id('sand'), tool = 'draw', paused = false, sizeI = 2;
const SIZES = [0, 1, 2, 4, 7, 11];
let recent = (store.get(KEY + '.recent') || '').split('|').map(n => Sim.id(n)).filter(k => k);
if (!recent.length) recent = ['sand', 'water', 'fire', 'wood', 'lava', 'acorn', 'tnt', 'salt', 'ice', 'ant'].map(Sim.id);
{ const saved = Sim.id(store.get(KEY + '.cur') || ''); if (saved) cur = saved }
const TOOLS = [['draw', 'draw'], ['erase', 'erase'], ['heat', 'heat'], ['cool', 'cool'], ['zap', 'zap'], ['pick', 'pick']];
const TOOL_DE = {draw: 'malen', erase: 'radieren', heat: 'heizen', cool: 'kühlen', zap: 'Strom', pick: 'Material aufnehmen'};
$('tools').innerHTML = TOOLS.map(([t, ic]) => `<button class="btn" data-t="${t}" aria-label="${DE ? TOOL_DE[t] : t}">${icon(ic)}</button>`).join('');
function setTool(t) { tool = t; for (const b of $('tools').children) b.classList.toggle('on', b.dataset.t === t) }
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.t) });
setTool('draw');
function setSize(k) { store.set(KEY + '.size', String(Math.max(0, Math.min(SIZES.length - 1, k)))); sizeI = Math.max(0, Math.min(SIZES.length - 1, k)); const r = SIZES[sizeI], d = Math.min(30, 4 + r * 2.4); $('dot').style.width = $('dot').style.height = d + 'px' }
$('sizeBtn').onclick = () => setSize((sizeI + 1) % SIZES.length); setSize(+(store.get(KEY + '.size') || 2));
function choose(k) {
  cur = k; if (tool !== 'draw') setTool('draw');
  recent = [k].concat(recent.filter(r => r !== k)).slice(0, 14);
  store.set(KEY + '.recent', recent.map(Sim.name).join('|')); store.set(KEY + '.cur', Sim.name(k));
  showCur();
}
function showCur() {
  setSw($('curSw'), cur, 42); $('curName').textContent = label(cur); { const kn = kindName(cur), cn = DE ? catName(Sim.def(cur).cat) : Sim.def(cur).cat.toLowerCase(); $('curKind').textContent = kn === cn ? kn : kn + ' · ' + cn }
  $('recent').innerHTML = recent.map(k => `<button data-k="${k}" class="${k === cur ? 'sel' : ''}" aria-label="${label(k)}"><i class="sw" style="${swStyle(k, 36)}"></i></button>`).join('');
}
$('recent').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !held) { cur = +b.dataset.k; if (tool !== 'draw') setTool('draw'); showCur() } });
holdToInfo($('recent'), b => +b.dataset.k);
showCur();

// ---------- discoveries ----------
const SEEN = new Uint8Array(NM);
for (const n of (store.get(KEY + '.found') || '').split('|')) { const k = Sim.id(n); if (k) SEEN[k] = 1 }
Sim.SEEN = SEEN.slice();
let foundN = 0; for (let k = 1; k < NM; k++) if (SEEN[k] && Sim.MAKEABLE[k]) foundN++;
const HOW = {}; try { Object.assign(HOW, JSON.parse(store.get(KEY + '.how') || '{}')) } catch (e) {}
function showFound() { $('foundN').textContent = foundN; $('foundOf').textContent = '/' + makeableCount }
showFound();
let toastQ = [], toastBusy = false, newSinceBook = new Set();
function discover(f) {
  if (SEEN[f.id]) return;
  SEEN[f.id] = 1; foundN++; newSinceBook.add(f.id);
  HOW[Sim.name(f.id)] = Sim.causeText(f.why, f.from);
  store.set(KEY + '.found', Array.from(SEEN.keys()).filter(k => SEEN[k]).map(Sim.name).join('|'));
  store.set(KEY + '.how', JSON.stringify(HOW));
  const best = parseInt(store.get(BEST_KEY) || '0', 10) || 0;
  if (foundN > best) store.set(BEST_KEY, String(foundN));
  showFound();
  toastQ.push(f); if (!toastBusy) nextToast();
}
function nextToast() {
  const f = toastQ.shift(); if (!f) { toastBusy = false; return }
  toastBusy = true;
  setSw($('toastSw'), f.id, 40); $('toastName').textContent = label(f.id); $('toastHow').textContent = HOW[Sim.name(f.id)] || '';
  $('toast').classList.add('show'); sfx('found');
  setTimeout(() => { $('toast').classList.remove('show'); setTimeout(nextToast, 300) }, toastQ.length > 2 ? 1100 : 2000);
}

// ---------- picker ----------
let tab = 'Starter', query = '';
const catCount = {}; for (const k of all) { const c = Sim.def(k).cat; catCount[c] = (catCount[c] || 0) + 1 } catCount.All = all.length; catCount.Starter = all.filter(k => Sim.def(k).fav).length;
$('tabs').innerHTML = CATS.map(c => `<button data-c="${c}">${catName(c)}<small>${catCount[c] || 0}</small></button>`).join('');
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.c; query = ''; $('search').value = ''; fillGrid(); $('grid').scrollTop = 0 } });
function listFor() {
  const q = query.trim().toLowerCase();
  const nm = k => DE ? Sim.dname(k).toLowerCase() : Sim.name(k);
  if (q) return all.filter(k => nm(k).includes(q) || Sim.name(k).includes(q) || (Sim.def(k).desc || '').toLowerCase().includes(q)).sort((a, b) => (nm(b).startsWith(q) - nm(a).startsWith(q)) || (nm(b).includes(q) - nm(a).includes(q)));
  if (tab === 'All') return all;
  if (tab === 'Starter') return all.filter(k => Sim.def(k).fav);
  return all.filter(k => Sim.def(k).cat === tab);
}
function tileHTML(k, extra) { return `<button class="tile ${k === cur ? 'sel' : ''} ${extra || ''}" data-k="${k}"><i class="sw" style="${swStyle(k, 48)}"></i><b>${label(k)}</b></button>` }
function fillGrid() {
  for (const b of $('tabs').children) b.classList.toggle('on', !query && b.dataset.c === tab);
  const list = listFor();
  $('grid').innerHTML = list.length ? list.map(k => tileHTML(k)).join('') : '<div class="empty">' + tr('nothing called that', 'nichts mit dem Namen') + '</div>';
}
$('search').addEventListener('input', () => { query = $('search').value; fillGrid(); $('grid').scrollTop = 0 });
function openPicker() { $('picker').hidden = false; fillGrid(); const s = $('grid').querySelector('.sel'); if (s) s.scrollIntoView({block: 'center'}); paintStop() }
$('cur').onclick = () => { audioOn(); openPicker() };
$('closePick').onclick = () => { $('picker').hidden = true; $('search').blur() };
$('grid').addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b || held) return; choose(+b.dataset.k); $('picker').hidden = true; $('search').blur() });
let held = false;
function holdToInfo(el, getK) {
  let tm = 0, sx = 0, sy = 0;
  el.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; held = false; sx = e.clientX; sy = e.clientY; clearTimeout(tm); tm = setTimeout(() => { held = true; showInfo(getK(b)) }, 450) });
  el.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) clearTimeout(tm) });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, () => { clearTimeout(tm); setTimeout(() => held = false, 50) });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
holdToInfo($('grid'), b => +b.dataset.k);

// ---------- info card ----------
function showInfo(k) {
  const d = Sim.def(k), facts = Sim.facts(k), rx = Sim.reactionsOf(k), made = Sim.madeFrom(k);
  const link = (txt, id) => id ? `<button data-k="${id}">${txt}</button>` : txt;
  $('info').innerHTML = `<div class="head"><h2>${catName(d.cat)}</h2><button class="btn" id="closeInfo" aria-label="${tr('close', 'schließen')}">${icon('x')}</button></div>
    <div class="top2"><i class="sw" style="${swStyle(k, 72)}"></i><div><h3>${label(k)}</h3><div class="kind">${kindName(k)}</div></div></div>
    <p>${d.desc || ''}</p>
    <div class="chips">${facts.slice(1).map(f => `<span>${f}</span>`).join('')}</div>
    ${rx.length ? `<h4>${tr('TOUCHING', 'BEI BERÜHRUNG')}</h4><ul class="list">${rx.slice(0, 10).map(r => `<li>${r.text.replace('+ ' + Sim.dname(r.with), '+ ' + link(Sim.dname(r.with), r.with))}</li>`).join('')}</ul>` : ''}
    ${made.length ? `<h4>${tr('HOW TO MAKE IT', 'SO MACHST DU ES')}</h4><ul class="list">${made.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}
    <button class="go" id="useIt">${tr('USE IT', 'NEHMEN')}</button>`;
  $('infoSheet').hidden = false;
  $('closeInfo').onclick = () => $('infoSheet').hidden = true;
  $('useIt').onclick = () => { choose(k); $('infoSheet').hidden = true; $('picker').hidden = true; $('book').hidden = true };
  $('info').querySelectorAll('.list button').forEach(b => b.onclick = () => showInfo(+b.dataset.k));
}
$('infoSheet').addEventListener('click', e => { if (e.target === $('infoSheet')) $('infoSheet').hidden = true });

// ---------- discovery book ----------
function openBook() {
  const got = all.filter(k => Sim.MAKEABLE[k] && SEEN[k]), left = makeableCount - got.length;
  $('bookTitle').textContent = `${tr('Discoveries', 'Entdeckungen')} ${got.length} / ${makeableCount}`;
  $('bookGrid').innerHTML = (got.length ? got.map(k => tileHTML(k, newSinceBook.has(k) ? 'new' : '')).join('') : '<div class="empty">' + tr('Nothing yet! Try melting sand with lava, or dropping salt on ice.', 'Noch nichts! Schmilz mal Sand mit Lava oder streu Salz auf Eis.') + '</div>')
    + (left > 0 ? `<div class="empty">${tr(left + ' more to find...', 'noch ' + left + ' zu finden...')}</div>` : '');
  $('book').hidden = false; newSinceBook.clear(); paintStop();
}
$('foundBtn').onclick = openBook;
$('closeBook').onclick = () => $('book').hidden = true;
$('bookGrid').addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b || held) return; showInfo(+b.dataset.k) });
holdToInfo($('bookGrid'), b => +b.dataset.k);

// ---------- top buttons ----------
const leave = () => { saveWorld(); if (window.parent !== window) parent.postMessage('kgames:close', '*'); else location.href = '../' };
$('back').onclick = leave;
const setPauseIcon = () => { $('pause').innerHTML = icon(paused ? 'play' : 'pause'); $('pause').classList.toggle('on', paused) };
$('pause').onclick = () => { paused = !paused; setPauseIcon() }; setPauseIcon();
$('undo').onclick = () => { Sim.undo() };
$('trash').onclick = () => $('confirm').hidden = false;
$('noClear').onclick = () => $('confirm').hidden = true;
$('yesClear').onclick = () => { Sim.snapshot(); Sim.clearAll(); $('confirm').hidden = true };
$('mute').onclick = () => { muted = !muted; store.set(MUTE_KEY, muted ? '1' : '0'); setMuteIcon(); audioOn() };

// ---------- painting with fingers ----------
let painting = false, pid = -1, px = 0, py = 0, lx = 0, ly = 0, hover = false;
const cellAt = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / cs), Math.floor((e.clientY - r.top) / cs)] };
function stroke(x0, y0, x1, y1) {
  const r = SIZES[sizeI], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), stepN = Math.max(1, Math.floor(r / 2));
  for (let s = 0; s <= n; s += stepN) { const t = n ? s / n : 0; Sim.brush(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), r, tool, cur) }
  Sim.brush(x1, y1, r, tool, cur);
}
cv.addEventListener('pointerdown', e => {
  audioOn();
  if (painting) return;
  e.preventDefault();
  [px, py] = cellAt(e); lx = px; ly = py;
  if (tool === 'pick') { const k = Sim.pick(px, py); if (k) choose(k); return }
  painting = true; pid = e.pointerId; try { cv.setPointerCapture(pid) } catch (er) {}
  Sim.snapshot();
  stroke(px, py, px, py);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { hover = true; if (!painting) [px, py] = cellAt(e) }
  if (!painting || e.pointerId !== pid) return;
  [px, py] = cellAt(e);
  stroke(lx, ly, px, py); lx = px; ly = py;
});
function paintStop() { painting = false; pid = -1 }
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === pid) paintStop() });
cv.addEventListener('pointerleave', () => { hover = false });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { paused = !paused; setPauseIcon(); e.preventDefault() }
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') Sim.undo();
  if (e.key === '[') setSize(sizeI - 1); if (e.key === ']') setSize(sizeI + 1);
});
cv.addEventListener('wheel', e => { setSize(sizeI + (e.deltaY > 0 ? -1 : 1)); e.preventDefault() }, {passive: false});

function drawCursor() {
  if (!(painting || hover) || COVER) return;
  const r = SIZES[sizeI] + .5, W = Sim.W, H = Sim.H, n = Math.max(8, Math.round(r * 7));
  for (let k = 0; k < n; k++) {
    if ((k + (Sim.tick >> 2)) % 3 === 0) continue;
    const a = k / n * 6.283, x = Math.round(px + Math.cos(a) * r), y = Math.round(py + Math.sin(a) * r);
    if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = tool === 'erase' ? 0xff6a6aff : tool === 'heat' ? 0xff3a8aff : tool === 'cool' ? 0xffffc88a : tool === 'zap' ? 0xff5af0ff : 0xffe6f0f4;
  }
}

// ---------- saving ----------
function saveWorld() { if (COVER) return; try { store.set(KEY + '.world', Sim.save()) } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) saveWorld(); last = performance.now() });
addEventListener('pagehide', saveWorld);
setInterval(saveWorld, 30000);

// ---------- the starter world ----------
function starterWorld() {
  const W = Sim.W, H = Sim.H, R = Sim.rnd, id = Sim.id;
  const put = (x, y, n) => { if (x >= 0 && y >= 0 && x < W && y < H && !Sim.T[y * W + x]) Sim.createAt(x, y, typeof n === 'number' ? n : id(n)) };
  const ground = [];
  const gl = H > W * 1.2 ? .66 : .74;
  for (let x = 0; x < W; x++) ground[x] = Math.round(H * gl + Math.sin(x / W * 6.3 + 1) * H * .035 + Math.sin(x / W * 17) * 1.2);
  const pond = [Math.round(W * .38), Math.round(W * .56)], beach = Math.round(W * .7);
  for (let x = 0; x < W; x++) {
    let gy = ground[x];
    if (x > pond[0] && x < pond[1]) gy += Math.round(Math.sin((x - pond[0]) / (pond[1] - pond[0]) * Math.PI) * H * .1);
    const rock = gy + (H - gy) * .45 + Math.sin(x / 6) * 2 + Math.sin(x / 2.3);
    for (let y = H - 1; y >= gy; y--) put(x, y, y > rock ? (y > H - 3 ? 'basalt' : 'stone') : x > beach + Math.sin(y) * 1.5 ? (y < gy + 6 ? 'sand' : 'wet sand') : y > rock - 3 && (x + y) % 3 ? 'gravel' : 'dirt');
    if (x > pond[0] && x < pond[1]) for (let y = ground[x] + 1; y < gy; y++) put(x, y, 'water');
  }
  const surf = x => { for (let y = 0; y < H; y++) if (Sim.T[y * W + x]) return y; return H };
  // plants
  const grow = (x, sp) => { const y = surf(x) - 1; if (y > 4) Sim.sproutAt(x, y, sp) };
  for (let x = 2; x < pond[0] - 2; x += 2) if (R() < .7) grow(x, 'grass');
  for (let x = pond[1] + 2; x < beach; x += 2) if (R() < .7) grow(x, 'grass');
  grow(Math.round(W * .12), 'oak'); grow(Math.round(W * .27), 'cherry tree');
  for (const f of [.06, .19, .22, .33, .61, .65]) grow(Math.round(W * f), 'flower');
  grow(Math.round(W * .86), 'palm');
  grow(Math.round(W * .94), 'cactus');
  for (const kx of [Math.round((pond[0] + pond[1]) / 2), pond[0] + 7, pond[1] - 6]) { let y = surf(kx); while (y < H - 1 && Sim.T[(y + 1) * W + kx] === id('water')) y++; if (Sim.T[y * W + kx] === id('water')) Sim.sproutAt(kx, y, 'kelp') }
  // life
  for (let k = 0; k < 6; k++) { const x = pond[0] + 4 + Math.round(R() * (pond[1] - pond[0] - 8)), y = surf(x) + 3; Sim.createAt(x, Math.min(H - 6, y), id('fish')) }
  for (let k = 0; k < 4; k++) { const x = Math.round(W * (.05 + R() * .25)); put(x, surf(x) - 1, 'ant') }
  for (let k = 0; k < 3; k++) put(Math.round(W * (.15 + R() * .3)), Math.round(H * .45 + R() * H * .1), 'butterfly');
  put(Math.round(W * .9), surf(Math.round(W * .9)) - 1, 'crab');
  // a rain cloud on the left
  const cx = Math.round(W * .2), cy = Math.round(H * .14);
  for (const [ox, oy, r] of [[0, 0, 5], [-6, 2, 3.6], [6, 1, 4.2], [11, 3, 2.6], [-10, 3, 2.4]]) for (let y = -6; y <= 4; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= r * r && oy + y <= 4) put(cx + ox + x, cy + oy + y, 'cloud');
}

// ---------- the loop ----------
let last = performance.now(), acc = 0, fpsT = 0;
const stage = $('stage');
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  if (!paused) { acc += dt; let n = 0; while (acc >= 16.6 && n < 2) { Sim.step(); acc -= 16.6; n++ } if (n >= 2) acc = 0 }
  if (painting && (tool !== 'draw' || Sim.kind(cur) !== 1)) Sim.brush(px, py, SIZES[sizeI], tool, cur);
  Sim.render(buf); drawCursor();
  g.putImageData(img, 0, 0);
  const sh = Sim.shake;
  cv.style.transform = sh > .5 ? `translate(${Math.round((Math.random() - .5) * sh) * cs}px,${Math.round((Math.random() - .5) * sh) * cs}px)` : '';
  for (const f of Sim.takeFound()) discover(f);
  for (const [n, v] of Sim.takeSfx()) sfx(n, v);
  requestAnimationFrame(frame);
}

// ---------- go ----------
layout(true);
addEventListener('resize', () => layout(false));
let loaded = false;
if (!COVER) { const s = store.get(KEY + '.world'); if (s) { try { loaded = Sim.load(s); if (loaded && (Sim.W !== cv.width || Sim.H !== cv.height)) { const w = Sim.W, h = Sim.H; cv.width = w; cv.height = h; img = g.createImageData(w, h); buf = new Uint32Array(img.data.buffer); layout(false) } } catch (e) { loaded = false } } }
Sim.SEEN = SEEN.slice(); // the engine's copy, for "is this new?" checks
if (!loaded) {
  // the starter world's own plants growing should not count as YOUR discoveries
  for (const sp of ['grass', 'oak', 'cherry tree', 'flower', 'palm', 'cactus', 'kelp']) { const S = Sim.spec().find(q => q.name === sp); for (const k of [S.stemId, S.leafId, S.fruitId].concat(S.headIds)) if (k) Sim.SEEN[k] = 1 }
  for (const n of ['marigold', 'sunflower seed', 'petals', 'pollen', 'hay', 'dry leaves', 'remains', 'mud', 'wet sand', 'rot', 'fly', 'methane']) Sim.SEEN[Sim.id(n)] = 1;
  Sim.init(Sim.W, Sim.H); Sim.setLightSize(Math.ceil(Sim.W / 4), Math.ceil(Sim.H / 4)); starterWorld(); Sim.takeFound();
}
if (!COVER && !store.get(KEY + '.started')) {
  $('startN').textContent = NM - 1; $('start').hidden = false;
  $('play').onclick = () => { audioOn(); store.set(KEY + '.started', '1'); $('start').hidden = true };
}
if (location.search.includes('debug')) window.mm = {Sim, choose, setTool, discover, starterWorld, step: n => { for (let k = 0; k < n; k++) Sim.step() }, render: () => { Sim.render(buf); g.putImageData(img, 0, 0) }, openPicker, openBook, showInfo, layout};
if (COVER) window.mmCover = {Sim, buf, g, img, cv};
else requestAnimationFrame(frame);
}
