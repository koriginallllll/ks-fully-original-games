'use strict';
// =====================================================================
//  Mote Mixer engine: one typed-array grid, stepped 60 times a second.
//  Heat flows between cells, things melt/freeze/boil/burn at real-ish
//  temperatures, electricity runs through metal, plants grow, critters
//  wander, and everything is drawn as chunky pixels with dithered light.
// =====================================================================
const Sim = (() => {
const AIR = 0, KW = 1, KP = 2, KL = 3, KG = 4;
const F_BURN = 1, F_TIP = 2, F_LEAF = 4, F_BUB = 8, F_INIT = 16, F_ROOT = 32, F_HANG = 64, F_FAST = 128;
const RS = {norm: 0, liquid: 1, gas: 2, fire: 3, sparkle: 4, glass: 5, rainbow: 6, glow: 7, bug: 8, irid: 9, metal: 10, cloud: 11, lit: 12};
const TX = {none: 0, rock: 1, block: 2, brick: 3, grain: 4, plank: 5, bands: 6, dots: 7, stripes: 8, speck: 9, crystal: 10, cells: 11, hex: 12, spots: 13, seedy: 14, birch: 15, rings: 16, spines: 17};
const TAGNAMES = ['water', 'soil', 'organic', 'plant', 'creature', 'metal', 'acidproof', 'sandy', 'food', 'toxic', 'wood', 'leaf', 'seed', 'sweet', 'flower', 'bug', 'fishfood',
  'magnetic', 'glass', 'stone', 'noble', 'cold', 'acid', 'smother', 'sticky', 'paint', 'rot', 'worm', 'weakacid', 'base', 'oily'];
const TG = {}; TAGNAMES.forEach((n, k) => TG[n] = 1 << k);

// ---------------- material tables ----------------
let NM = 0, NAME = [], DEF = [], ID = {};
let KIND, DENS, HCS, CAP, T0, TF, HOT_T, HOT_TO, HOT_ALT, HOT_ALTP, COLD_T, COLD_TO, IGN, BTIME, BTO, BTOP, BTO2, BTOP2, FTYPE, BHEAT, NOEXT,
  BOOM_R, BOOM_P, BOOM_D, HARD, ELC, ELX, ELXP, ELX2, LIFE0, LIFE1, LIFE_TO, GLR, GLG, GLB, VISC, SPREAD, SLIDE, BEH, PR, RSTY, TEX, RUB, GRAV, GALPHA, TAGS, PAL, JUMP, HASGLOW;
let PLANTSP, RXT, RX_A2, RX_B2, RX_P, RX_HEAT, RX_BR, RX_BP, RX_MINT, HASRX, MAKEABLE, SPEC = [], SPID = {};
const HOOKS = []; const HOOKID = {};
const id = n => { if (n === '' || n == null) return 0; if (!(n in ID)) throw new Error('unknown material ' + n); return ID[n] };
function rgbOf(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] }
const abgr = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;

function compile() {
  const list = [{name: 'air', kind: 'A', cols: ['#000000'], cat: '', hc: .1}].concat(MAT);
  NM = list.length; DEF = list; NAME = list.map(d => d.name); DN = list.map(d => d.de || d.name);
  list.forEach((d, k) => ID[d.name] = k);
  const F32 = () => new Float32Array(NM), I16 = () => new Int16Array(NM), U8 = () => new Uint8Array(NM);
  KIND = U8(); DENS = F32(); HCS = F32(); CAP = F32(); T0 = F32(); TF = U8(); HOT_T = F32(); HOT_TO = I16(); HOT_ALT = I16(); HOT_ALTP = F32(); COLD_T = F32(); COLD_TO = I16();
  IGN = F32(); BTIME = I16(); BTO = I16(); BTOP = F32(); BTO2 = I16(); BTOP2 = F32(); FTYPE = I16(); BHEAT = F32(); NOEXT = U8(); BOOM_R = U8(); BOOM_P = F32(); BOOM_D = I16();
  HARD = F32(); ELC = U8(); ELX = I16(); ELXP = F32(); ELX2 = I16(); LIFE0 = I16(); LIFE1 = I16(); LIFE_TO = I16(); GLR = F32(); GLG = F32(); GLB = F32(); VISC = F32(); SPREAD = U8(); SLIDE = F32();
  BEH = U8(); PR = new Array(NM).fill(null); RSTY = U8(); TEX = U8(); RUB = I16(); GRAV = new Int8Array(NM); GALPHA = F32(); TAGS = new Int32Array(NM); PAL = new Uint32Array(NM * 4); JUMP = U8(); HASGLOW = U8();
  for (let k = 0; k < NM; k++) {
    const d = list[k], kind = {A: AIR, W: KW, P: KP, L: KL, G: KG}[d.kind];
    KIND[k] = kind;
    DENS[k] = d.d != null ? d.d : [1, 1000, 15, 10, .5][kind];
    const hc = d.hc != null ? d.hc : [.15, .35, .25, .4, .1][kind];
    HCS[k] = Math.sqrt(.2 * hc);
    CAP[k] = d.cap || [1, 1.5, 1.2, 2.2, 1][kind];
    T0[k] = d.t0 != null ? d.t0 : 20; TF[k] = d.tf ? 1 : 0;
    HOT_T[k] = d.hot ? d.hot[0] : 1e9; HOT_TO[k] = d.hot ? id(d.hot[1]) : 0; HOT_ALT[k] = d.hot && d.hot[2] ? id(d.hot[2]) : -1; HOT_ALTP[k] = d.hot ? d.hot[3] || 0 : 0;
    COLD_T[k] = d.cold ? d.cold[0] : -1e9; COLD_TO[k] = d.cold ? id(d.cold[1]) : 0;
    IGN[k] = d.ig != null ? d.ig : 1e9; BTIME[k] = d.bt || (d.boom ? 1 : 0);
    const bto = d.bto || [];
    BTO[k] = bto[0] ? id(bto[0]) : 0; BTOP[k] = bto[1] || 0; BTO2[k] = bto[2] ? id(bto[2]) : 0; BTOP2[k] = bto[3] || 0;
    FTYPE[k] = d.ft ? id(d.ft) : -1; BHEAT[k] = d.bh || 900; NOEXT[k] = d.noext ? 1 : 0;
    if (d.boom) { BOOM_R[k] = d.boom[0]; BOOM_P[k] = d.boom[1]; BOOM_D[k] = d.boom[2] || 0; if (d.ig == null && !d.beh) IGN[k] = 1e9 }
    HARD[k] = d.hard != null ? d.hard : [0, .5, .15, 0, 0][kind];
    ELC[k] = d.el ? 1 : 0;
    ELX[k] = d.elx ? id(d.elx[0]) : -1; ELXP[k] = d.elx ? d.elx[1] : 0; ELX2[k] = d.elx && d.elx[2] ? id(d.elx[2]) : -1;
    if (d.life) { LIFE0[k] = d.life[0]; LIFE1[k] = d.life[1]; LIFE_TO[k] = id(d.life[2]) }
    if (d.glow) { const c = rgbOf(d.glow), s = d.gstr != null ? d.gstr : 1; GLR[k] = c[0] / 255 * s; GLG[k] = c[1] / 255 * s; GLB[k] = c[2] / 255 * s }
    VISC[k] = d.visc != null ? d.visc : 1; SPREAD[k] = d.sp != null ? d.sp : 3; SLIDE[k] = d.sl != null ? d.sl : .5;
    RSTY[k] = d.rs ? RS[d.rs] : kind === KL ? RS.liquid : kind === KG ? RS.gas : RS.norm;
    TEX[k] = d.tex ? TX[d.tex] : (kind === KW && (d.tags || '').includes('stone')) ? TX.rock : TX.none;
    GRAV[k] = d.grav || 1; GALPHA[k] = d.ga != null ? d.ga : .5;
    let tg = 0; for (const t of (d.tags || '').split(' ')) if (t && TG[t]) tg |= TG[t];
    TAGS[k] = tg; JUMP[k] = d.jumpHot ? 1 : 0; HASGLOW[k] = d.glow ? 1 : 0;
    const cols = Array.isArray(d.cols) ? d.cols : [d.cols];
    for (let s = 0; s < 4; s++) { const c = rgbOf(cols[Math.min(s, cols.length - 1)]); PAL[k * 4 + s] = abgr(c[0], c[1], c[2]) }
  }
  for (let k = 0; k < NM; k++) RUB[k] = DEF[k].rub ? id(DEF[k].rub) : -1;
  // plant species
  for (const [n, s] of Object.entries(SPECIES)) {
    const o = Object.assign({}, s, {name: n});
    o.stemId = id(s.stem); o.leafId = id(s.leaf); o.fruitId = s.fruit ? id(s.fruit) : 0; o.rootId = s.root ? id(s.root) : 0;
    o.headIds = s.head === 'random' ? RANDOM_FLOWERS.map(id) : s.head ? [id(s.head)] : [];
    o.rate = s.rate || 1; o.cr = s.cr || [3, 5];
    SPID[n] = SPEC.length; SPEC.push(o);
  }
  PLANTSP = new Uint16Array(NM);
  for (const s of SPEC) for (const k of [s.stemId, s.leafId]) if (!PLANTSP[k]) PLANTSP[k] = SPID[s.name] + 1;
  PLANTSP[ID.grass] = SPID.grass + 1; PLANTSP[ID.wheat] = SPID.wheat + 1;
  // behaviours + their settings
  HOOKS.length = 1;
  for (const [n, f] of Object.entries(HOOK)) { HOOKID[n] = HOOKS.length; HOOKS.push(f) }
  for (let k = 0; k < NM; k++) {
    const d = DEF[k]; if (!d.beh) continue;
    if (!HOOKID[d.beh]) throw new Error('no hook ' + d.beh);
    BEH[k] = HOOKID[d.beh];
    const p = Object.assign({}, d.p || {});
    for (const f of ['m', 'gas', 'trail', 'cooked', 'spawn', 'grow', 'into']) if (typeof p[f] === 'string') p[f] = id(p[f]);
    if (p.only) { const set = new Uint8Array(NM); for (const n of p.only.split(' ').reduce((a, w, i, arr) => a, [])) set[0] = 0; p.onlySet = set;
      // names can contain spaces, so match against every material name
      for (let q = 1; q < NM; q++) if ((' ' + p.only + ' ').includes(' ' + NAME[q] + ' ')) set[q] = 1 }
    if (p.sp != null) p.spi = SPID[p.sp];
    for (const f of ['eat', 'dig', 'seek']) if (typeof p[f] === 'string') { let mk = 0; for (const t of p[f].split(' ')) if (TG[t]) mk |= TG[t]; p[f + 'M'] = mk }
    PR[k] = p;
  }
  // reactions (both orders)
  RXT = new Int32Array(NM * NM); HASRX = new Uint8Array(NM);
  const A2 = [], B2 = [], P = [], HT = [], BR = [], BP = [], MT = [];
  const add = (a, b, a2, b2, r) => { if (RXT[a * NM + b]) return; A2.push(a2); B2.push(b2); P.push(r.p); HT.push(r.heat || 0); BR.push(r.boom ? r.boom[0] : 0); BP.push(r.boom ? r.boom[1] : 0); MT.push(r.minT != null ? r.minT : -1e9); RXT[a * NM + b] = A2.length; HASRX[a] = 1 };
  const out = n => n === '=' ? -1 : id(n);
  for (const r of RXL) { const a = id(r.a), b = id(r.b); add(a, b, out(r.a2), out(r.b2), r); add(b, a, out(r.b2), out(r.a2), r) }
  RX_A2 = Int16Array.from(A2); RX_B2 = Int16Array.from(B2); RX_P = Float32Array.from(P); RX_HEAT = Float32Array.from(HT); RX_BR = Uint8Array.from(BR); RX_BP = Float32Array.from(BP); RX_MINT = Float32Array.from(MT);
  // what can be MADE (for the discovery book)
  MAKEABLE = new Uint8Array(NM);
  const mk = v => { if (v > 0) MAKEABLE[v] = 1 };
  for (let k = 1; k < NM; k++) {
    if (HOT_T[k] < 1e8) { mk(HOT_TO[k]); mk(HOT_ALT[k]) } if (COLD_T[k] > -1e8) mk(COLD_TO[k]); if (LIFE1[k]) mk(LIFE_TO[k]);
    if (BTIME[k] && IGN[k] < 1e8) { mk(BTO[k]); mk(BTO2[k]); mk(FTYPE[k] < 0 ? id('fire') : FTYPE[k]) } mk(RUB[k]); mk(ELX[k]); mk(ELX2[k]);
    const p = PR[k]; if (p) { mk(p.m); mk(p.gas); mk(p.trail); mk(p.cooked); mk(p.spawn); mk(p.grow) }
  }
  for (let k = 0; k < A2.length; k++) { mk(A2[k]); mk(B2[k]) }
  for (const s of SPEC) { mk(s.stemId); mk(s.leafId); mk(s.fruitId); mk(s.rootId); s.headIds.forEach(mk) }
  for (const n of ['remains', 'bones', 'smoke', 'ash', 'fire', 'charcoal', 'lightning', 'ozone', 'bird', 'butterfly', 'frog', 'honey', 'honeycomb', 'petals', 'web', 'frogspawn', 'cocoon', 'snail slime', 'sawdust', 'rich soil', 'feather', 'egg', 'steam', 'hay', 'dry leaves', 'tarnish', 'cold fire']) mk(id(n));
  MAKEABLE[0] = 0;
}

// ---------------- the world ----------------
let W = 0, H = 0, N = 0;
let T, TMP, LF, BT, AUX, SD, FL, EL, ST, DR, NZ, BG;
let tick = 0, stamp = 1;
const AMB = 20;
let SEEN, foundQ = [], sfxQ = [], flashes = [], rings = [];
let shake = 0, flashT = 0;
let rs = 0x9e3779b9 | 0;
const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296 };
const rint = n => (rnd() * n) | 0;

function init(w, h, keep) {
  const old = keep && T ? {W, H, T, TMP, LF, AUX, SD, FL, DR} : null;
  W = w; H = h; N = W * H;
  T = new Uint16Array(N); TMP = new Float32Array(N).fill(AMB); LF = new Int16Array(N); BT = new Int16Array(N); AUX = new Uint16Array(N);
  SD = new Uint8Array(N); FL = new Uint8Array(N); EL = new Uint8Array(N); ST = new Uint8Array(N); DR = new Int8Array(N);
  for (let i = 0; i < N; i++) { SD[i] = rint(256); DR[i] = rnd() < .5 ? 1 : -1 }
  if (old) { // keep the bottom-left part when the screen size changes
    const cw = Math.min(W, old.W), chh = Math.min(H, old.H);
    for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) {
      const a = (H - 1 - y) * W + x, b = (old.H - 1 - y) * old.W + x;
      T[a] = old.T[b]; TMP[a] = old.TMP[b]; LF[a] = old.LF[b]; AUX[a] = old.AUX[b]; SD[a] = old.SD[b]; FL[a] = old.FL[b]; DR[a] = old.DR[b];
    }
  }
  buildStatic();
  P_N = 0; flashes = []; rings = [];
}

// value noise for textures + the dark lab wall behind everything
function vnoise(x, y, s) {
  const h = (a, b) => { let n = (a * 374761393 + b * 668265263 + s * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
let BGR = [[9, 12, 24], [13, 18, 34], [18, 25, 44], [24, 31, 52]];
function buildStatic() {
  NZ = new Uint8Array(N); BG = new Uint32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    NZ[i] = Math.min(255, (vnoise(x / 3.2, y / 3.2, 7) * .65 + vnoise(x / 9, y / 9, 3) * .35) * 255) | 0;
    const t = y / Math.max(1, H - 1) * 3, k = Math.min(2, t | 0), f = t - k;
    const c = BGR[f > bay(x, y) ? k + 1 : k];
    let r = c[0], g = c[1], b = c[2];
    // a few faint stars, more near the top
    const h = (Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0) / 4294967296;
    if (h < .006 * (1 - y / H)) { const v = h < .0015 ? 70 : 34; r += v; g += v; b += v + 10 }
    BG[i] = abgr(r, g, b);
  }
}

// ---------------- cell helpers ----------------
function create(i, m) {
  T[i] = m; TMP[i] = T0[m]; SD[i] = rint(256); FL[i] = 0; EL[i] = 0; AUX[i] = 0; BT[i] = 0; ST[i] = stamp;
  LF[i] = LIFE1[m] ? LIFE0[m] + rint(LIFE1[m] - LIFE0[m] + 1) : 0;
}
function clear(i) { T[i] = 0; FL[i] = 0; EL[i] = 0; AUX[i] = 0; LF[i] = 0; BT[i] = 0 }
// cause codes for the discovery book
const C_HEAT = -1, C_COLD = -2, C_FIRE = -3, C_TIME = -4, C_ZAP = -5, C_CRUSH = -6, C_GROW = -7, C_LIFE = -8;
function convert(i, to, from, why) {
  if (to < 0) return;
  T[i] = to; FL[i] = 0; BT[i] = 0; AUX[i] = 0;
  if (!ELC[to]) EL[i] = 0;
  LF[i] = LIFE1[to] ? LIFE0[to] + rint(LIFE1[to] - LIFE0[to] + 1) : 0;
  if (TF[to]) TMP[i] = T0[to];
  ST[i] = stamp;
  if (to && !SEEN[to]) found(to, from, why);
}
function found(to, from, why) { SEEN[to] = 1; if (MAKEABLE[to]) foundQ.push({id: to, from, why}) }
function swap(i, j) {
  let a = T[i]; T[i] = T[j]; T[j] = a;
  const f = TMP[i]; TMP[i] = TMP[j]; TMP[j] = f;
  a = LF[i]; LF[i] = LF[j]; LF[j] = a;
  a = BT[i]; BT[i] = BT[j]; BT[j] = a;
  a = AUX[i]; AUX[i] = AUX[j]; AUX[j] = a;
  a = SD[i]; SD[i] = SD[j]; SD[j] = a;
  a = FL[i]; FL[i] = FL[j]; FL[j] = a;
  a = EL[i]; EL[i] = EL[j]; EL[j] = a;
  a = DR[i]; DR[i] = DR[j]; DR[j] = a;
  ST[j] = stamp; ST[i] = stamp;
}
const NB = [-1, 0, 1, 0, 0, -1, 0, 1, -1, -1, 1, -1, -1, 1, 1, 1];
function nb8(i, x, y) { const k = rint(8) * 2, xx = x + NB[k], yy = y + NB[k + 1]; return xx < 0 || yy < 0 || xx >= W || yy >= H ? -1 : i + NB[k] + NB[k + 1] * W }
function nb4(i, x, y) { const k = rint(4) * 2, xx = x + NB[k], yy = y + NB[k + 1]; return xx < 0 || yy < 0 || xx >= W || yy >= H ? -1 : i + NB[k] + NB[k + 1] * W }
const free = u => u === 0 || KIND[u] === KG;
const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
let FIRE, SMOKE, STEAM, ASH, CHARCOAL, LIGHTNING, REMAINS, BONES, VIRUS, GOLD, STONE, HAY, DRYLEAVES, WALL, SPARKM, HONEY, HONEYCOMB, PETALS, BIRD, FROG, BUTTERFLY, FEATHER, WEB, FROGSPAWN, COCOON, EGG, METEORITE, WATER, SNOW, COLDFIRE, NEVERICE, WHITEP, BLOSSOM, SPOREID;
let SMOKES = [], SEEDLIST = [], CHAOS = [], WHITEHOLE = [], FIRETYPES = new Uint8Array(1);

// ---------------- fire, heat, electricity ----------------
function ignite(i, t) {
  if (FL[i] & F_BURN) return;
  if (BOOM_R[t] && !BOOM_D[t]) { explode(i % W, (i / W) | 0, BOOM_R[t], BOOM_P[t], i); return }
  if (!BTIME[t]) { if (BEH[t] === HOOKID.rocket || BEH[t] === HOOKID.bomb) EL[i] = EL[i] || 5; return }
  FL[i] |= F_BURN; BT[i] = BOOM_D[t] || ((BTIME[t] * (.6 + .8 * rnd())) | 0) || 1;
}
function burnStep(i, x, y, t) {
  if (TMP[i] < BHEAT[t]) TMP[i] += (BHEAT[t] - TMP[i]) * .25;
  const j = nb8(i, x, y);
  if (j >= 0) {
    const u = T[j];
    if (!NOEXT[t] && (TAGS[u] & (TG.water | TG.smother))) {
      FL[i] &= ~F_BURN; TMP[i] = Math.min(TMP[i], 60);
      if (TAGS[u] & TG.water && rnd() < .4) convert(j, STEAM, u, C_HEAT);
      return false;
    }
    if (u === 0) { if (rnd() < .4 && (j < i - 1 || rnd() < .25)) { create(j, FTYPE[t] >= 0 ? FTYPE[t] : FIRE); if (TMP[j] < BHEAT[t]) TMP[j] = Math.max(T0[T[j]], BHEAT[t] * .9) } }
    else if (IGN[u] < 1e8 && !(FL[j] & F_BURN) && rnd() < .05) ignite(j, u);
  }
  const b = BEH[t];
  if (b === HOOKID.sparkly && rnd() < .8) { const a = rnd() * 6.283, v = .6 + rnd() * 1.4; addP(x + .5, y + .5, Math.cos(a) * v, Math.sin(a) * v - .3, -1, rnd() < .5 ? 0xff5ae0ff : 0xffc0f8ff, 10 + rint(18), 0, 1) }
  if (b === HOOKID.smokebomb && rnd() < .5) { const k = at(x, y - 1); if (k >= 0 && T[k] === 0) create(k, SMOKES[((tick >> 4) + rint(2)) % SMOKES.length]) }
  if (--BT[i] <= 0) {
    if (BOOM_R[t]) { explode(x, y, BOOM_R[t], BOOM_P[t], i); return true }
    const r = rnd(), to = r < BTOP[t] ? BTO[t] : r < BTOP[t] + BTOP2[t] ? BTO2[t] : 0;
    convert(i, to, t, C_FIRE);
    if (!to && rnd() < .3) create(i, SMOKE);
    return true;
  }
  return false;
}
function heatPass() {
  for (let y = 0; y < H; y++) {
    let i = y * W;
    const lastRow = y === H - 1;
    for (let x = 0; x < W; x++, i++) {
      const a = T[i], ha = HCS[a];
      let ta = TMP[i];
      if (a === 0) ta += (AMB - ta) * .015;
      if (ha > 0) {
        if (x < W - 1) {
          const k = ha * HCS[T[i + 1]];
          if (k > 0) { const tb = TMP[i + 1], d = (tb - ta) * k; if (d > .02 || d < -.02) { ta += d / CAP[a]; TMP[i + 1] = tb - d / CAP[T[i + 1]] } }
        }
        if (!lastRow) {
          const j = i + W, k = ha * HCS[T[j]];
          if (k > 0) { const tb = TMP[j], d = (tb - ta) * k; if (d > .02 || d < -.02) { ta += d / CAP[a]; TMP[j] = tb - d / CAP[T[j]] } }
        }
      }
      TMP[i] = ta;
    }
  }
}
function energize(j) { if (j >= 0 && EL[j] === 0 && ELC[T[j]]) EL[j] = 5 }
function elecStep(i, x, y, t) {
  const s = EL[i];
  if (s === 5) { EL[i] = 4; return false }
  if (s === 4) {
    if (x > 0) shockN(i - 1); if (x < W - 1) shockN(i + 1); if (y > 0) shockN(i - W); if (y < H - 1) shockN(i + W);
    EL[i] = 3;
    if (ELX[t] >= 0 && rnd() < ELXP[t]) { convert(i, ELX2[t] >= 0 && rnd() < .5 ? ELX2[t] : ELX[t], t, C_ZAP); return true }
    if (IGN[t] < 700 && rnd() < .05) ignite(i, t);
    return false;
  }
  EL[i] = s - 1;
  return false;
}
function shockN(j) {
  const u = T[j];
  if (EL[j] === 0 && ELC[u]) { EL[j] = 5; return }
  if (TAGS[u] & TG.creature && rnd() < .3) killCritter(j, u, 0);
  else if (IGN[u] < 400 && !(FL[j] & F_BURN) && rnd() < .2) ignite(j, u);
}

// ---------------- explosions, lightning, particles ----------------
const MAXP = 7000;
const PX = new Float32Array(MAXP), PY = new Float32Array(MAXP), PVX = new Float32Array(MAXP), PVY = new Float32Array(MAXP), PL = new Float32Array(MAXP), PTM = new Float32Array(MAXP);
const PT = new Int16Array(MAXP), PK = new Uint8Array(MAXP), PC = new Uint32Array(MAXP);
let P_N = 0;
function addP(x, y, vx, vy, t, col, life, temp, kind) {
  if (P_N >= MAXP) return;
  const k = P_N++;
  PX[k] = x; PY[k] = y; PVX[k] = vx; PVY[k] = vy; PT[k] = t; PC[k] = col; PL[k] = life; PTM[k] = temp; PK[k] = kind || 0;
}
function fling(i, vx, vy) { // pick a cell up and throw it
  const t = T[i]; if (!t) return;
  if (P_N < MAXP - 10) addP(i % W + .5, ((i / W) | 0) + .5, vx, vy, t, 0, 0, TMP[i], 0);
  clear(i);
}
function addFlash(f) { // many booms in one spot make one big flash, not a white-out
  for (const g of flashes) if (g.t < 4 && Math.abs(g.x - f.x) + Math.abs(g.y - f.y) < f.r * .6) { if (f.r > g.r) g.r = Math.min(f.r * 1.3, g.r + f.r * .3); return }
  if (flashes.length < 24) flashes.push(f);
}
function explode(cx, cy, r, pow, src) {
  if (src >= 0 && T[src]) clear(src);
  const heat = 300 + pow * 250;
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const y = cy + dy; if (y < 0 || y >= H) continue;
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx; if (x < 0 || x >= W) continue;
      const d2 = dx * dx + dy * dy; if (d2 > r2) continue;
      const i = y * W + x, t = T[i], d = Math.sqrt(d2), f = 1 - d / (r + .5);
      if (HCS[t] > 0) TMP[i] = Math.min(TMP[i] + heat * f, 4000);
      if (!t) { if (f > .45 && rnd() < .5) create(i, FIRE); continue }
      if (HARD[t] >= 1) continue;
      if (BOOM_R[t]) { if (!(FL[i] & F_BURN)) { FL[i] |= F_BURN; BT[i] = 1 + rint(4) } continue }
      if (HARD[t] > pow * f * .9 && KIND[t] === KW) { if (RUB[t] > 0 && rnd() < f) convert(i, RUB[t], t, C_CRUSH); continue }
      const n = d || 1, sp = (1.2 + pow * .8) * (.4 + f) * (.6 + rnd() * .6);
      if (f > .7 && rnd() < .6) { clear(i); if (rnd() < .5) create(i, FIRE); continue }
      if (KIND[t] === KW) { if (RUB[t] > 0) { convert(i, RUB[t], t, C_CRUSH); fling(i, dx / n * sp, dy / n * sp - 1) } else if (rnd() < .5) clear(i) }
      else if (KIND[t] === KG) { if (rnd() < .5) clear(i) }
      else fling(i, dx / n * sp, dy / n * sp - 1.2);
    }
  }
  addFlash({x: cx, y: cy, r: r * 2.2, t: 0, max: 10, c: [1, .7, .35]});
  rings.push({x: cx, y: cy, r: 0, max: r * 1.8, t: 0});
  shake = Math.min(14, shake + r * .5);
  sfxQ.push(['boom', Math.min(1, r / 12)]);
}
function lightning(x, y) {
  let dx = 0;
  for (let s = 0; s < H; s++) {
    y++; if (rnd() < .45) dx = rint(3) - 1; x += dx;
    if (x < 0 || x >= W || y >= H) return;
    const i = y * W + x, u = T[i];
    if (u === 0) { create(i, LIGHTNING); continue }
    if (KIND[u] === KG || u === LIGHTNING || DEF[u].rs === 'cloud') continue;
    // hit!
    for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
      const j = at(x + ox, y + oy); if (j < 0) continue;
      if (HCS[T[j]] > 0) TMP[j] = Math.min(TMP[j] + 2600 - (ox * ox + oy * oy) * 350, 5000); energize(j);
      if (TAGS[T[j]] & TG.creature) killCritter(j, T[j], 1);
    }
    const k = at(x, y - 1); if (k >= 0 && T[k] === 0 && rnd() < .5) create(k, rnd() < .5 ? FIRE : id('ozone'));
    break;
  }
  flashT = 5; flashes.push({x, y, r: 26, t: 0, max: 8, c: [.8, .85, 1]});
  sfxQ.push(['thunder', 1]);
}
function boltTo(x0, y0, x1, y1) { // tesla arc
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let s = 1; s <= n; s++) {
    const x = Math.round(x0 + (x1 - x0) * s / n + (rnd() - .5) * 2), y = Math.round(y0 + (y1 - y0) * s / n + (rnd() - .5) * 2);
    const j = at(x, y); if (j < 0) return;
    if (T[j] === 0) create(j, LIGHTNING); else { TMP[j] += 900; energize(j); if (TAGS[T[j]] & TG.creature) killCritter(j, T[j], 1); return }
  }
}
function burst(x, y, col, shape) {
  const n = shape === 'willow' ? 70 : 90, base = [col & 255, (col >> 8) & 255, (col >> 16) & 255];
  for (let k = 0; k < n; k++) {
    let a = k / n * 6.283 + rnd() * .1, v = 1.4 + rnd() * .5;
    if (shape === 'ball') v = .4 + rnd() * 1.6;
    if (shape === 'heart') { const t = a, hx = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); addP(x, y, hx * .09, hy * .09, -1, col, 40 + rint(15), 0, 3); continue }
    let c = col;
    if (shape === 'rainbow') { const h = HUE[(k * 64 / n) | 0]; c = h }
    if (shape === 'crackle') v = .5 + rnd() * 1.5;
    addP(x, y, Math.cos(a) * v, Math.sin(a) * v, -1, c, (shape === 'willow' ? 70 : 34) + rint(20), 0, shape === 'willow' ? 2 : shape === 'crackle' ? 4 : 3);
  }
  addFlash({x, y, r: 22, t: 0, max: 12, c: base.map(v => v / 255)});
  sfxQ.push(['pop', 1]);
}
function stepParticles() {
  for (let k = 0; k < P_N; k++) {
    if (PT[k] < 0) { // spark
      const kind = PK[k];
      PVY[k] += kind === 2 ? .035 : kind === 3 ? .02 : .05;
      PVX[k] *= kind === 2 ? .96 : .975; PVY[k] *= kind === 2 ? .96 : .975;
      PX[k] += PVX[k]; PY[k] += PVY[k];
      let hit = false;
      if (PX[k] >= 0 && PY[k] >= 0 && PX[k] < W && PY[k] < H) { const u = T[(PY[k] | 0) * W + (PX[k] | 0)]; hit = u !== 0 && KIND[u] !== KG && kind !== 5 }
      if (--PL[k] <= 0 || hit || PX[k] < 0 || PY[k] < 0 || PX[k] >= W || PY[k] >= H) {
        if (kind === 4 && PL[k] <= 0) for (let q = 0; q < 3; q++) addP(PX[k], PY[k], (rnd() - .5) * 1.2, (rnd() - .5) * 1.2, -1, 0xffffffff, 6 + rint(6), 0, 1);
        killP(k--); continue;
      }
      if (kind === 2 && (tick & 1) && P_N < MAXP - 50 && rnd() < .5) addP(PX[k], PY[k], 0, 0, -1, PC[k], 8, 0, 5);
      continue;
    }
    // a real material flying through the air
    PVY[k] += .22; if (PVY[k] > 5) PVY[k] = 5;
    const steps = Math.ceil(Math.max(Math.abs(PVX[k]), Math.abs(PVY[k]), .01));
    const sx = PVX[k] / steps, sy = PVY[k] / steps;
    let done = false;
    for (let s = 0; s < steps; s++) {
      const nx = PX[k] + sx, ny = PY[k] + sy;
      const xi = nx | 0, yi = ny | 0;
      if (nx < 0 || ny < 0 || xi >= W || yi >= H) { if (ny < 0 && yi >= -40 && nx >= 0 && xi < W) { PX[k] = nx; PY[k] = ny; continue } killP(k--); done = true; break }
      const j = yi * W + xi;
      if (T[j] !== 0 && KIND[T[j]] !== KG) {
        const li = (PY[k] | 0) * W + (PX[k] | 0);
        if (PY[k] >= 0 && li >= 0 && li < N && (T[li] === 0 || KIND[T[li]] === KG)) { create(li, PT[k]); TMP[li] = PTM[k]; if (BEH[PT[k]] === HOOKID.expand) FL[li] |= F_INIT }
        killP(k--); done = true; break;
      }
      PX[k] = nx; PY[k] = ny;
    }
    if (done) continue;
  }
}
function killP(k) {
  const l = --P_N;
  PX[k] = PX[l]; PY[k] = PY[l]; PVX[k] = PVX[l]; PVY[k] = PVY[l]; PT[k] = PT[l]; PC[k] = PC[l]; PL[k] = PL[l]; PTM[k] = PTM[l]; PK[k] = PK[l];
}

// ---------------- critters ----------------
function killCritter(i, t, burnt) {
  const p = PR[t] || {};
  convert(i, burnt && p.cooked ? p.cooked : p.bones ? BONES : REMAINS, t, burnt ? C_HEAT : C_LIFE);
}
function supported(j, self) {
  const x = j % W, y = (j / W) | 0;
  for (let k = 0; k < 8; k += 2) {
    const xx = x + NB[k], yy = y + NB[k + 1];
    if (xx < 0 || yy < 0 || xx >= W || yy >= H) return true;
    const q = j + NB[k] + NB[k + 1] * W;
    if (q === self) continue;
    const u = T[q];
    if (u && (KIND[u] === KW || KIND[u] === KP) && !(TAGS[u] & TG.creature)) return true;
  }
  return false;
}
function critter(i, x, y, t) {
  const p = PR[t], tmp = TMP[i];
  if (tmp > 55) { killCritter(i, t, 1); return true }
  if (tmp < -8) { killCritter(i, t, 0); return true }
  const j0 = nb8(i, x, y), u0 = j0 >= 0 ? T[j0] : 0;
  if (TAGS[u0] & TG.toxic) { killCritter(i, t, 0); return true }
  const inWater = (y > 0 && TAGS[T[i - W]] & TG.water) || (y < H - 1 && TAGS[T[i + W]] & TG.water) || (TAGS[u0] & TG.water);
  if (p.air && !inWater && rnd() < .004) { killCritter(i, t, 0); return true }
  if (!p.air && !p.swim && p.hab !== 'fly' && inWater && KIND[u0] === KL && rnd() < .002) { killCritter(i, t, 0); return true }
  // eat
  if (p.eatM && u0 && (TAGS[u0] & p.eatM) && u0 !== t && rnd() < .12) {
    convert(j0, p.trail && rnd() < (p.tp || 0) ? p.trail : 0, u0, C_LIFE);
    LF[i] = Math.min(30000, LF[i] + 60);
    if (p.cocoon && ++AUX[i] >= p.cocoon) { convert(i, COCOON, t, C_GROW); return true }
  }
  if (p.sting && u0 && (TAGS[u0] & TG.creature) && u0 !== t && rnd() < .05) killCritter(j0, u0, 0);
  if (p.bee && (TAGS[u0] & TG.flower)) { AUX[i]++ }
  if (p.bee && AUX[i] > 50 && rnd() < .04) {
    const k = at(x, y + 1); if (k >= 0 && T[k] === 0) { create(k, rnd() < .35 ? HONEYCOMB : HONEY); AUX[i] = 0; if (rnd() < .25) { const q = nb8(i, x, y); if (q >= 0 && T[q] === 0) create(q, t) } }
  }
  if (p.grow && ++AUX[i] > 1400) { convert(i, p.grow, t, C_GROW); return true }
  if (p.drop && rnd() < .0006) { const k = at(x, y + 1); if (k >= 0 && T[k] === 0) create(k, rnd() < .15 ? FEATHER : SEEDLIST[rint(SEEDLIST.length)]) }
  if (p.breed && LF[i] > p.breed * 8 && rnd() < .01) {
    const k = nb8(i, x, y);
    if (k >= 0 && T[k] === 0) { create(k, t === BIRD ? EGG : t); LF[i] -= p.breed * 5 }
  }
  if (p.spawn && inWater && LF[i] > 300 && rnd() < .002) { const k = nb8(i, x, y); if (k >= 0 && TAGS[T[k]] & TG.water) { convert(k, p.spawn, t, C_LIFE); LF[i] -= 250 } }
  if (u0 && TAGS[u0] & TG.sticky && p.hab === 'fly' && rnd() < .97) return true;
  // move
  if (rnd() > p.spd) return true;
  const hab = (p.swim && inWater) ? 'swim' : p.hab;
  const below = y < H - 1 ? T[i + W] : -1;
  if (hab === 'walk' || hab === 'dig' || hab === 'climb') {
    if (hab === 'climb' && supported(i, -1)) {
      // crawl along any surface, also up walls and on ceilings
      let best = -1;
      for (let tries = 0; tries < 4 && best < 0; tries++) {
        const k = tries === 0 && DR[i] ? (DR[i] > 0 ? 2 : 0) * 2 : rint(8) * 2;
        const xx = x + NB[k], yy = y + NB[k + 1], q = at(xx, yy);
        if (q >= 0 && T[q] === 0 && supported(q, i)) best = q;
      }
      if (best >= 0) { const old = i; swap(i, best); DR[best] = (best % W) > x ? 1 : (best % W) < x ? -1 : DR[best]; trail(old, p); }
      else if (rnd() < .1) DR[i] = -DR[i];
      return true;
    }
    if (below === 0 || (below > 0 && KIND[below] === KG)) { swap(i, i + W); return true }
    if (below > 0 && KIND[below] === KL && !(TAGS[below] & TG.water && p.swim)) { if (DENS[below] < 12 && rnd() < .4) swap(i, i + W); }
    if (p.hop && AUX[i] === 0 && rnd() < .03) AUX[i] = 3 + rint(3);
    if (p.hop && AUX[i] > 0) { AUX[i]--; const q = at(x + DR[i], y - 1); if (q >= 0 && T[q] === 0) { swap(i, q); return true } AUX[i] = 0 }
    if (hab === 'dig') {
      const k = rnd() < .6 ? (DR[i] > 0 ? 2 : 0) : rint(8) * 2, q = at(x + NB[k], y + NB[k + 1]);
      if (q >= 0) { const u = T[q]; if (u === 0 && NB[k + 1] >= 0) { swap(i, q); trail(i, p) } else if (u && (TAGS[u] & p.digM) && KIND[u] !== KW) { swap(i, q); if (p.trail && rnd() < p.tp) convert(i, p.trail, u, C_LIFE) } else DR[i] = -DR[i] }
      if (rnd() < .05) DR[i] = -DR[i];
      return true;
    }
    if (rnd() < .01) DR[i] = -DR[i];
    const d = DR[i] || 1, q = at(x + d, y);
    if (q < 0) { DR[i] = -d; return true }
    const u = T[q];
    if (free(u) || (p.swim && TAGS[u] & TG.water)) { swap(i, q); trail(i, p); return true }
    if (p.digM && (TAGS[u] & p.digM) && KIND[u] !== KW && rnd() < .3) { swap(i, q); return true }
    if (p.digM && (TAGS[u] & p.digM) && KIND[u] === KW && TAGS[u] & TG.wood && rnd() < .05) { convert(q, rnd() < .5 ? id('sawdust') : 0, u, C_LIFE); return true }
    const up = at(x + d, y - 1), above = at(x, y - 1);
    if (up >= 0 && above >= 0 && T[up] === 0 && T[above] === 0) { swap(i, up); return true }
    DR[i] = -d; return true;
  }
  if (hab === 'fly') {
    let k;
    if (p.seek && (tick + SD[i]) % 24 === 0) AUX[i] = seekTarget(x, y, p) ;
    if (AUX[i] && rnd() < .45) { const tx = (AUX[i] & 63) - 32, ty = (AUX[i] >> 6) - 32; k = dirIdx(Math.sign(tx), Math.sign(ty)) }
    else k = rint(8) * 2;
    const q = at(x + NB[k], y + NB[k + 1]);
    if (q >= 0 && free(T[q])) { swap(i, q); if (AUX[q]) { let tx = (AUX[q] & 63) - 32 - NB[k], ty = (AUX[q] >> 6) - 32 - NB[k + 1]; AUX[q] = (tx === 0 && ty === 0) ? 0 : ((tx + 32) & 63) | (((ty + 32) & 63) << 6) } }
    return true;
  }
  if (hab === 'swim') {
    const k = rnd() < .5 ? (DR[i] > 0 ? 2 : 0) : rint(8) * 2, q = at(x + NB[k], y + NB[k + 1]);
    if (q >= 0 && TAGS[T[q]] & TG.water && KIND[T[q]] === KL) { swap(i, q) } else DR[i] = -DR[i];
    if (!inWater && below >= 0 && free(below)) swap(i, i + W);
    return true;
  }
  return true;
}
function trail(old, p) { if (p.trail && T[old] === 0 && rnd() < (p.tp || 0) && p.hab !== 'dig') create(old, p.trail) }
function dirIdx(dx, dy) { for (let k = 0; k < 16; k += 2) if (NB[k] === dx && NB[k + 1] === dy) return k; return rint(8) * 2 }
function seekTarget(x, y, p) {
  for (let s = 0; s < 6; s++) {
    const dx = rint(25) - 12, dy = rint(25) - 12, j = at(x + dx, y + dy);
    if (j < 0) continue;
    const u = T[j];
    const ok = p.seek === 'light' ? (GLR[u] + GLG[u] > .3 && RSTY[u] !== RS.lit) || FL[j] & F_BURN || (RSTY[u] === RS.lit && EL[j]) : (TAGS[u] & p.seekM);
    if (ok) return ((dx + 32) & 63) | (((dy + 32) & 63) << 6);
  }
  return 0;
}

// ---------------- plants ----------------
function sprout(i, spi, from) {
  const S = SPEC[spi], x = i % W, y = (i / W) | 0;
  if (S.crown === 'lily') {
    convert(i, S.stemId, from, C_GROW);
    for (const dx of [-1, 1, -2, 2]) { const q = at(x + dx, y); if (q >= 0 && T[q] === 0 && y < H - 1 && TAGS[T[q + W]] & TG.water) create(q, S.stemId) }
    if (rnd() < .6) { const q = at(x, y - 1); if (q >= 0 && T[q] === 0) { create(q, S.headIds[0]); FL[q] |= F_HANG } }
    return;
  }
  convert(i, S.stemId, from, C_GROW);
  FL[i] |= F_TIP; LF[i] = S.h[0] + rint(S.h[1] - S.h[0] + 1); AUX[i] = spi + 1; DR[i] = 0;
  if (y < H - 1 && T[i + W] === ID['rich soil']) FL[i] |= F_FAST;
  if (S.rootId && y < H - 1) { const q = i + W; if (TAGS[T[q]] & TG.soil) { convert(q, S.rootId, T[q], C_GROW); FL[q] |= F_TIP | F_ROOT | F_HANG; LF[q] = S.rl[0] + rint(S.rl[1] - S.rl[0] + 1); AUX[q] = spi + 1 } }
  if (S.crown === 'none' && LF[i] <= 0) FL[i] &= ~F_TIP;
}
function placePlant(x, y, m, flags, lf, spi) {
  const q = at(x, y); if (q < 0 || T[q] !== 0) return -1;
  create(q, m); FL[q] = flags | F_HANG; LF[q] = lf; AUX[q] = spi + 1; if (!SEEN[m]) found(m, 0, C_GROW);
  return q;
}
const FLOWER_SHAPES = {
  cross: [[0, -1, 0], [-1, -1, 1], [1, -1, 1], [0, -2, 1], [0, 0, 1]], cup: [[-1, -1, 1], [1, -1, 1], [0, -1, 1], [-1, -2, 1], [1, -2, 1]],
  ring: [[0, -2, 0], [-1, -2, 1], [1, -2, 1], [0, -3, 1], [0, -1, 1], [-1, -1, 1], [1, -1, 1], [-1, -3, 1], [1, -3, 1]],
  bell: [[0, -1, 1], [-1, 0, 1], [1, 0, 1], [-1, 1, 1], [1, 1, 1]], ball: [[0, -1, 1], [-1, -1, 1], [1, -1, 1], [0, -2, 1], [-1, -2, 1], [1, -2, 1], [0, -3, 1]],
  spike: [[0, -1, 1], [0, -2, 1], [0, -3, 1], [-1, -2, 1], [1, -3, 1], [0, -4, 1]], dot: [[0, -1, 1]],
  sun: [[0, -2, 0], [-1, -2, 0], [1, -2, 0], [0, -1, 0], [0, -3, 0], [-1, -1, 1], [1, -1, 1], [-1, -3, 1], [1, -3, 1], [-2, -2, 1], [2, -2, 1], [0, 0, 1], [0, -4, 1]],
};
function crown(S, i, x, y, spi) {
  const c = S.crown, fl = F_FAST & FL[i];
  if (c === 'blob' || c === 'bush') {
    // a lumpy canopy made of a few overlapping circles, with fruit tucked in
    let r = S.cr[0] + rnd() * (S.cr[1] - S.cr[0]);
    if (DR[i]) r *= .6;
    if (c === 'bush') r *= .8;
    const C = c === 'bush' ? [[0, -r * .5, r]] : [[0, -r * .55, r], [-r * .8, -r * .05, r * .66], [r * .8, -r * .05, r * .66], [r * .2, -r * 1.15, r * .62], [-r * .45, -r * 1.0, r * .5]];
    const R = Math.ceil(r * 1.9);
    for (let dy = -R; dy <= Math.ceil(r * .6); dy++) for (let dx = -R; dx <= R; dx++) {
      let inside = false;
      for (const [cx, cy, cr] of C) { const d = (dx - cx) * (dx - cx) + (dy - cy) * (dy - cy); if (d <= cr * cr - (d > (cr - 1.2) * (cr - 1.2) ? rnd() * cr * 1.6 : 0)) { inside = true; break } }
      if (!inside) continue;
      placePlant(x + dx, y + dy, S.fruitId && rnd() < S.fp ? S.fruitId : S.leafId, 0, 0, spi);
    }
  } else if (c === 'fan') {
    const len = S.cr[0] + rint(S.cr[1] - S.cr[0] + 1);
    for (const d of [-1, 1]) for (let arm = 0; arm < 2; arm++) for (let k = 1; k <= len - arm * 2; k++) placePlant(x + d * k, y - 1 + Math.floor(k * k / (len * (arm ? .7 : 1.4))) - (arm ? 0 : 1), S.leafId, 0, 0, spi);
    placePlant(x, y - 1, S.leafId, 0, 0, spi);
    if (S.fruitId) for (const d of [-1, 1]) if (rnd() < S.fp * 2) placePlant(x + d, y + 1, S.fruitId, 0, 0, spi);
  } else if (c === 'cap') {
    const r = S.cr[0] + rint(S.cr[1] - S.cr[0] + 1), h = Math.max(1, Math.ceil(r * .7)), head = S.headIds[0];
    for (let dy = -h; dy <= 0; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx / ((r + .5) * (r + .5)) + dy * dy / ((h + .5) * (h + .5)) <= 1) placePlant(x + dx, y - 1 + dy, head, 0, 0, spi);
  } else if (c === 'head') {
    const head = S.headIds[rint(S.headIds.length)], shape = FLOWER_SHAPES[(PR[head] && PR[head].shape) || 'cross'] || FLOWER_SHAPES.cross;
    const center = head === ID.sunflower ? ID['sunflower seed'] : head === ID.daisy ? ID.marigold : head;
    for (const [dx, dy, petal] of shape) placePlant(x + dx, y + dy, petal ? head : center, 0, 0, spi);
  } else if (c === 'cactus') {
    placePlant(x, y - 1, S.headIds[0], 0, 0, spi);
  } else if (c === 'spiky') {
    placePlant(x, y - 1, S.fruitId, 0, 0, spi); placePlant(x, y - 2, S.fruitId, 0, 0, spi);
    for (const [dx, dy] of [[-1, -3], [1, -3], [0, -3], [-2, -4], [2, -4], [0, -4], [-1, 0], [1, 0], [-2, 0], [2, 0]]) placePlant(x + dx, y + dy, S.leafId, 0, 0, spi);
  }
}
function growTip(i, x, y, t, boost) {
  const spi = (AUX[i] || PLANTSP[t]) - 1, S = SPEC[spi]; if (!S) { FL[i] &= ~F_TIP; return }
  const fl = FL[i];
  if (!boost && rnd() > .07 * S.rate * (fl & F_FAST ? 2.2 : 1)) return;
  if (fl & F_ROOT) { // grow down into the dirt
    if (LF[i] <= 0) { FL[i] &= ~F_TIP; return }
    const dx = S.rblob ? rint(3) - 1 : 0, q = at(x + dx, y + 1);
    if (q >= 0 && TAGS[T[q]] & TG.soil) { convert(q, S.rootId, T[q], C_GROW); FL[q] = F_TIP | F_ROOT | F_HANG; LF[q] = LF[i] - 1; AUX[q] = spi + 1 }
    FL[i] &= ~F_TIP; return;
  }
  if (fl & F_LEAF) { // crown buds spreading out
    if (LF[i] <= 0) { FL[i] &= ~F_TIP; return }
    const k = S.crown === 'bush' ? [0, 2, 4, 8, 10][rint(5)] : rint(8) * 2, q = at(x + NB[k], y + NB[k + 1]);
    if (q >= 0 && T[q] === 0) {
      const fruit = S.fruitId && LF[i] <= 2 && rnd() < S.fp * 3;
      create(q, fruit ? S.fruitId : S.leafId); FL[q] = (fruit ? 0 : F_TIP | F_LEAF) | F_HANG | (fl & F_FAST); LF[q] = LF[i] - 1 - rint(2); AUX[q] = spi + 1;
      if (!SEEN[T[q]]) found(T[q], t, C_GROW);
    }
    if (rnd() < .3) FL[i] &= ~F_TIP;
    return;
  }
  if (LF[i] <= 0) { FL[i] &= ~F_TIP; crown(S, i, x, y, spi); return }
  let q = -1;
  if (S.climb) {
    for (let tries = 0; tries < 5 && q < 0; tries++) {
      const k = [4, 4, 0, 2, 6][rint(5)], c = at(x + NB[k], y + NB[k + 1]);
      if (c >= 0 && T[c] === 0 && (supported(c, i) || tries > 3)) q = c;
    }
  } else if (S.crawl) {
    const d = DR[i] || (DR[i] = rnd() < .5 ? -1 : 1);
    for (const [dx, dy] of [[d, 0], [d, -1], [d, 1]]) { const c = at(x + dx, y + dy); if (c >= 0 && T[c] === 0 && y + dy < H - 1 && !free(T[c + W])) { q = c; break } }
  } else {
    let dx = DR[i] ? (rnd() < .6 ? DR[i] : 0) : (rnd() < .08 ? rint(3) - 1 : 0);
    if (S.wavy) dx = ((y >> 1) & 1) ? 1 : -1;
    const c = at(x + dx, y - 1);
    if (c >= 0) { const u = T[c]; if (u === 0 || (S.soil === 'underwater' && TAGS[u] & TG.water && KIND[u] === KL)) q = c }
    if (q < 0 && dx) { const c2 = at(x, y - 1); if (c2 >= 0 && T[c2] === 0) q = c2 }
  }
  if (q < 0) { FL[i] &= ~F_TIP; crown(S, i, x, y, spi); return }
  const qx = q % W, qy = (q / W) | 0;
  create(q, S.stemId); FL[q] = F_TIP | F_HANG | (fl & F_FAST); LF[q] = LF[i] - 1; AUX[q] = spi + 1; DR[q] = DR[i];
  FL[i] &= ~F_TIP;
  if (S.thick && !DR[i] && LF[i] > S.h[0] * .45) placePlant(x + 1, y, S.stemId, 0, 0, spi);
  if (S.branch && !DR[i] && LF[i] > 4 && rnd() < S.branch * 3) { const d = rnd() < .5 ? -1 : 1, b = placePlant(x + d, y - 1, S.stemId, F_TIP | (fl & F_FAST), (LF[i] * .45) | 0, spi); if (b >= 0) DR[b] = d }
  if (S.crown === 'cone' && LF[q] % 2 === 0) { const w = Math.min(S.cr[1], 1 + ((LF[q] * .55) | 0)); for (let k = 1; k <= w; k++) { placePlant(qx - k, qy + 1, S.leafId, 0, 0, spi); placePlant(qx + k, qy + 1, S.leafId, 0, 0, spi) } }
  if (S.crown === 'cactus' && LF[i] === ((S.h[0] / 2) | 0) + 1) { const d = rnd() < .5 ? -1 : 1, b = placePlant(x + d, y, S.stemId, 0, 0, spi); if (b >= 0) { placePlant(x + 2 * d, y, S.stemId, 0, 0, spi); const tip = placePlant(x + 2 * d, y - 1, S.stemId, F_TIP, 2 + rint(3), spi) } }
  if (S.side && rnd() < S.side) { const d = rnd() < .5 ? -1 : 1; placePlant(x + d, y, S.fruitId || S.leafId, 0, 0, spi) }
  if ((S.climb || S.crawl) && S.fruitId && rnd() < S.fp) { const d = rnd() < .5 ? -1 : 1; placePlant(x + d, y + (S.crawl ? 0 : 1), S.fruitId, 0, 0, spi); if (S.crawl) placePlant(x + d, y - 1, S.fruitId, 0, 0, spi) }
}
function canSprout(S, i, x, y) {
  if (y >= H - 1) return false;
  const b = T[i + W], soil = S.soil;
  if (soil === 'sand') return !!(TAGS[b] & TG.sandy);
  if (soil === 'underwater') return y > 0 && (TAGS[T[i - W]] & TG.water) && !free(b) && !(TAGS[b] & TG.water);
  if (soil === 'surface') return (TAGS[b] & TG.water) && y > 0 && T[i - W] === 0;
  if (soil === 'damp') return !!(TAGS[b] & (TG.wood | TG.soil | TG.rot));
  return !!(TAGS[b] & TG.soil);
}

// ---------------- behaviours ----------------
const HOOK = {
  fire(i, x, y, t) {
    const cold = PR[t] && PR[t].cold;
    if (cold) { if (TMP[i] > T0[t]) TMP[i] = T0[t] } else if (TMP[i] < T0[t]) TMP[i] = T0[t];
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (!u) return false;
    if (!cold && (TAGS[u] & (TG.water | TG.smother))) { clear(i); if (TAGS[u] & TG.water && rnd() < .15) convert(j, STEAM, u, C_HEAT); return true }
    if (cold) { TMP[j] -= 30; return false }
    if (IGN[u] < 1e8 && !(FL[j] & F_BURN) && rnd() < .5) ignite(j, u);
    const k = nb8(i, x, y); // flames lick around: try a second neighbour
    if (k >= 0 && IGN[T[k]] < 1e8 && !(FL[k] & F_BURN) && rnd() < .5) ignite(k, T[k]);
    return false;
  },
  acid(i, x, y, t) {
    const p = PR[t], j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j]; if (!u || u === t) return false;
    const tg = TAGS[u];
    if (p.onlySet) { if (!p.onlySet[u]) return false }
    else if (tg & (TG.acid | TG.acidproof | TG.water) || HARD[u] >= 1 || KIND[u] === KG || (tg & TG.noble && !p.noble) || (tg & TG.glass && !p.glass)) return false;
    if (rnd() < p.s * (1 - HARD[u] * .8)) {
      convert(j, p.dry && tg & (TG.organic | TG.sweet) ? CHARCOAL : 0, u, C_CRUSH);
      TMP[j] += 12;
      if (rnd() < .3) { if (KIND[t] === KG) clear(i); else { convert(i, rnd() < .4 && ID['acid fumes'] ? ID['acid fumes'] : 0, t, C_TIME) } return true }
    }
    return false;
  },
  bleach(i, x, y, t) {
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (TAGS[u] & TG.creature && rnd() < .2) killCritter(j, u, 0);
    else if (TAGS[u] & TG.plant && rnd() < PR[t].s * 3) convert(j, HAY, u, C_LIFE);
    else if (TAGS[u] & TG.paint && u !== WHITEP && rnd() < PR[t].s * 4) convert(j, WHITEP, u, C_LIFE);
    return false;
  },
  clone(i, x, y, t) {
    const a = AUX[i];
    if (!a) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (u && BEH[u] !== BEH[t] && HARD[u] < 1 && u !== WALL) AUX[i] = u } return false }
    if (rnd() < .3) { const j = nb8(i, x, y); if (j >= 0 && T[j] === 0) create(j, a) }
    return false;
  },
  void(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (u && u !== t && u !== WALL && BEH[u] !== BEH[t]) clear(j) } return false },
  drain(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (KIND[u] === KL || KIND[u] === KG) clear(j) } return false },
  source(i, x, y, t) { if (rnd() < .35) { const j = nb8(i, x, y); if (j >= 0 && T[j] === 0) create(j, PR[t].m) } return false },
  emit(i, x, y, t) {
    const p = PR[t];
    if (rnd() < p.pr) { const j = nb8(i, x, y); if (j >= 0 && T[j] === 0) create(j, p.m) }
    if (p.gas && rnd() < p.gp) { const j = nb8(i, x, y); if (j >= 0 && T[j] === 0) create(j, p.gas) }
    if (t === BLOSSOM && rnd() < .0008) { const j = at(x, y + 1); if (j >= 0 && T[j] === 0) create(j, PETALS) }
    return false;
  },
  seed(i, x, y, t) {
    const p = PR[t];
    if (!canSprout(SPEC[p.spi], i, x, y)) return false;
    if (rnd() < .012) { sprout(i, p.spi, t); return true }
    return false;
  },
  spore(i, x, y, t) {
    const p = PR[t];
    if (y < H - 1 && rnd() < .01 && canSprout(SPEC[p.spi], i, x, y)) { sprout(i, p.spi, t); return true }
    return false;
  },
  plant(i, x, y, t) {
    const fl = FL[i];
    if (fl & F_TIP) { growTip(i, x, y, t, false); return false }
    if (TAGS[t] & TG.leaf && rnd() < .02) { const j = nb8(i, x, y); if (j >= 0 && TAGS[T[j]] & TG.toxic) { convert(i, t === ID.grass ? HAY : DRYLEAVES, t, C_LIFE); return true } }
    const S = SPEC[(AUX[i] || PLANTSP[t]) - 1];
    if (S && S.spread && y < H - 1 && TAGS[T[i + W]] & TG.soil && rnd() < S.spread * .1) {
      const dx = rint(5) - 2, q = at(x + dx, y);
      for (let dy = -1; dy <= 1; dy++) { const c = at(x + dx, y + dy); if (c >= 0 && T[c] === 0 && c + W < N && TAGS[T[c + W]] & TG.soil) { create(c, S.stemId); FL[c] = F_TIP; LF[c] = S.h[0] + rint(S.h[1] - S.h[0] + 1); AUX[c] = AUX[i] || PLANTSP[t]; break } }
    }
    if (t === BLOSSOM && rnd() < .0008) { const j = at(x, y + 1); if (j >= 0 && T[j] === 0) create(j, PETALS) }
    return false;
  },
  creep(i, x, y, t) {
    const p = PR[t];
    if (rnd() > p.pr * 4) return false;
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (p.on === 'water') { if (TAGS[u] & TG.water && KIND[u] === KL && y > 3 && !(TAGS[T[j - 3 * W]] & TG.water) && rnd() < .25) convert(j, t, u, C_GROW); return false }
    if (TAGS[u] & TG.stone && KIND[u] === KW) {
      const jy = (j / W) | 0; if (jy === 0 || T[j - W] !== 0) return false;
      const w = nb8(i, x, y); if ((w >= 0 && TAGS[T[w]] & TG.water) || rnd() < .15) convert(j, t, u, C_GROW);
    }
    return false;
  },
  critter(i, x, y, t) { return critter(i, x, y, t) },
  virus(i, x, y, t) {
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (u && u !== t && HARD[u] < 1 && BEH[u] !== HOOKID.cure && rnd() < .025) { const keep = u; T[j] = t; AUX[j] = keep; FL[j] = 0; ST[j] = stamp }
    return false;
  },
  cure(i, x, y, t) {
    const j = nb8(i, x, y); if (j >= 0 && T[j] === VIRUS) { const o = AUX[j]; if (o) { T[j] = o; AUX[j] = 0; LF[j] = 0; FL[j] = 0 } else clear(j) }
    return false;
  },
  battery(i, x, y, t) {
    if ((tick + x + y) % 6) return false;
    if (x > 0) energize(i - 1); if (x < W - 1) energize(i + 1); if (y > 0) energize(i - W); if (y < H - 1) energize(i + W);
    return false;
  },
  spark(i, x, y, t) {
    if (x > 0) shockN(i - 1); if (x < W - 1) shockN(i + 1); if (y > 0) shockN(i - W); if (y < H - 1) shockN(i + W);
    return false;
  },
  coil(i, x, y, t) { if (EL[i]) { const h = PR[t].heat; TMP[i] = h > 0 ? Math.min(1300, TMP[i] + h) : Math.max(-120, TMP[i] + h) } return false },
  thermo(i, x, y, t) { TMP[i] = PR[t].t; return false },
  shockboom(i, x, y, t) { if (EL[i] || (FL[i] & F_BURN && IGN[t] < 1e8)) { explode(x, y, BOOM_R[t], BOOM_P[t], i); return true } return false },
  cloud(i, x, y, t) {
    const p = PR[t];
    if (p.m && y < H - 1 && T[i + W] === 0 && rnd() < p.pr) create(i + W, p.m);
    if (p.bolt && y < H - 1 && free(T[i + W]) && rnd() < p.bolt) lightning(x, y);
    return false;
  },
  bolt(i, x, y, t) {
    const j = nb8(i, x, y); if (j >= 0) { TMP[j] += 500; energize(j); const u = T[j]; if (IGN[u] < 1e8 && rnd() < .3) ignite(j, u) }
    return false;
  },
  rocket(i, x, y, t) {
    if (AUX[i] === 0) {
      if (FL[i] & F_BURN || EL[i] || TMP[i] > 180) { AUX[i] = 1; LF[i] = 26 + rint(22); FL[i] &= ~F_BURN; sfxQ.push(['whoosh', .5]) }
      return false;
    }
    for (let s = 0; s < 2; s++) {
      const q = y - 1 >= 0 ? i - W : -1;
      addP(x + .5, y + 1, (rnd() - .5) * .3, .3 + rnd() * .5, -1, 0xff3ab0ff, 8 + rint(8), 0, 1);
      if (q >= 0 && BEH[T[q]] === HOOKID.rocket) { if (!AUX[q]) { AUX[q] = 1; LF[q] = 26 + rint(22) } return true } // let the one on top go first
      if (q < 0 || !free(T[q]) || --LF[i] <= 0) { const col = PAL[t * 4 + 1]; clear(i); burst(x + .5, y + .5, col, PR[t].shape); return true }
      if (T[q]) clear(q);
      swap(i, q); i = q; y--;
    }
    return true;
  },
  bomb(i, x, y, t) {
    if (y < H - 1 && free(T[i + W])) { AUX[i] = 1; return false }
    if (AUX[i] === 1 || FL[i] & F_BURN || EL[i]) {
      const p = PR[t], r = p.r; clear(i);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const q = at(x + dx, y + dy); if (q < 0) continue;
        if (!p.m) { if (T[q] !== WALL) clear(q); continue }
        if (p.cold) TMP[q] -= 180;
        if (T[q] === 0 && rnd() < .55) { create(q, p.m); if (KIND[p.m] !== KG && rnd() < .35) fling(q, dx * .25 + (rnd() - .5), dy * .25 - 1.2 - rnd()) ; if (BOOM_R[p.m] || IGN[p.m] < 1e8 && p.m === ID.gunpowder) { FL[q] |= F_BURN; BT[q] = 2 + rint(30) } }
      }
      addFlash({x, y, r: r * 2, t: 0, max: 8, c: [.9, .9, .9]}); sfxQ.push(['pop', .7]); shake = Math.min(10, shake + 3);
      return true;
    }
    return false;
  },
  fizz(i, x, y, t) {
    if (FL[i] & F_BUB) { FL[i] &= ~F_BUB; if (y > 0 && T[i - W] === t && ST[i - W] !== stamp) { FL[i - W] |= F_BUB; ST[i - W] = stamp } }
    else if (rnd() < .006 && y < H - 1 && T[i + W] !== 0) FL[i] |= F_BUB;
    return false;
  },
  bubbler(i, x, y, t) { if (y > 0 && T[i - W] === 0 && rnd() < .0015) create(i - W, id('bubbles')); return false },
  stain(i, x, y, t) { const p = PR[t], j = nb8(i, x, y); if (j >= 0 && T[j] === p.into && rnd() < (p.s || .03)) convert(j, p.m, T[j], C_LIFE); return false },
  expand(i, x, y, t) {
    const p = PR[t];
    if (!(FL[i] & F_INIT)) { FL[i] |= F_INIT; if (!AUX[i]) AUX[i] = p.n }
    if (AUX[i] <= 1 || rnd() > .6) return false;
    for (let tries = 0; tries < 3; tries++) {
      const k = p.up && rnd() < .65 ? 4 : rint(8) * 2, q = at(x + NB[k], y + NB[k + 1]);
      if (q >= 0 && T[q] === 0) { const a = AUX[i] - 1, c = (a * (.35 + rnd() * .3)) | 0; create(q, p.m); FL[q] |= F_INIT; AUX[q] = c + 1; AUX[i] = a - c; if (p.jet && KIND[p.m] === KP) fling(q, (rnd() - .5) * 1.5, -2.5 - rnd() * 2); break }
    }
    return false;
  },
  blackhole(i, x, y, t) {
    for (let s = 0; s < 30; s++) {
      const dx = rint(29) - 14, dy = rint(29) - 14, d2 = dx * dx + dy * dy; if (d2 > 196 || d2 === 0) continue;
      const j = at(x + dx, y + dy); if (j < 0) continue;
      const u = T[j]; if (!u || HARD[u] >= 1) continue;
      if (d2 <= 2) { clear(j); continue }
      const q = at(x + dx - Math.sign(dx), y + dy - Math.sign(dy));
      if (q >= 0 && (T[q] === 0 || KIND[T[q]] === KG)) swap(j, q);
    }
    if (rnd() < .4) { const a = rnd() * 6.283, r = 6 + rnd() * 6; addP(x + .5 + Math.cos(a) * r, y + .5 + Math.sin(a) * r, -Math.sin(a) * .7 - Math.cos(a) * .3, Math.cos(a) * .7 - Math.sin(a) * .3, -1, 0xffff5ab4, 14, 0, 3) }
    return false;
  },
  whitehole(i, x, y, t) {
    if (rnd() < .12) { const m = WHITEHOLE[rint(WHITEHOLE.length)], a = rnd() * 6.283; addP(x + .5 + Math.cos(a) * 1.5, y + .5 + Math.sin(a) * 1.5, Math.cos(a) * 2, Math.sin(a) * 2 - 1, m, 0, 0, T0[m], 0) }
    return false;
  },
  magnet(i, x, y, t) {
    if (PR[t].pow && !EL[i]) return false;
    for (let s = 0; s < 24; s++) {
      const dx = rint(25) - 12, dy = rint(25) - 12, j = at(x + dx, y + dy); if (j < 0) continue;
      const u = T[j]; if (!(TAGS[u] & TG.magnetic) || KIND[u] !== KP) continue;
      const q = at(x + dx - Math.sign(dx), y + dy - Math.sign(dy));
      if (q >= 0 && free(T[q])) swap(j, q);
    }
    return false;
  },
  grinder(i, x, y, t) {
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (u && RUB[u] > 0 && RUB[u] !== u && rnd() < .15) { convert(j, RUB[u], u, C_CRUSH); sfxQ.push(['grind', .2]) }
    return false;
  },
  fan(i, x, y, t) {
    if (!EL[i]) return false;
    for (let s = 0; s < 3; s++) {
      const q = at(x + rint(3) - 1, y - 1 - rint(14)); if (q < 0) continue;
      const u = T[q]; if (!u) continue;
      if (KIND[u] === KG || (KIND[u] === KP && DENS[u] < 8) || TAGS[u] & TG.creature) { const a = q - W; if (a >= 0 && T[a] === 0) swap(q, a) }
    }
    return false;
  },
  tesla(i, x, y, t) {
    if (EL[i] === 4 && rnd() < .2) { const a = rnd() * 6.283, r = 6 + rnd() * 8; boltTo(x, y, Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r)); sfxQ.push(['zap', .4]) }
    return false;
  },
  speaker(i, x, y, t) {
    if (LF[i] > 0) LF[i]--;
    else if (EL[i] === 4) { sfxQ.push(['note', y / H]); LF[i] = 10 }
    return false;
  },
  solar(i, x, y, t) {
    if ((tick + x) % 6) return false;
    const L = lightAt(x, y);
    if (L > .25) { if (x > 0) energize(i - 1); if (x < W - 1) energize(i + 1); if (y > 0) energize(i - W); if (y < H - 1) energize(i + W) }
    return false;
  },
  sensor(i, x, y, t) {
    const j = nb8(i, x, y); if (j >= 0 && TMP[j] > PR[t].t) AUX[i] = 30;
    if (AUX[i] > 0) { AUX[i]--; if ((tick + x) % 6 === 0) { if (x > 0) energize(i - 1); if (x < W - 1) energize(i + 1); if (y > 0) energize(i - W); if (y < H - 1) energize(i + W) } }
    return false;
  },
  gloop(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (u && u !== t && HARD[u] < .9 && KIND[u] !== KG && rnd() < .012) convert(j, t, u, C_LIFE) } return false },
  nil(i, x, y, t) {
    const j = nb8(i, x, y); if (j < 0) return false;
    const u = T[j];
    if (u && u !== t && HARD[u] < 1) {
      clear(i); clear(j); TMP[i] += 400;
      for (let k = 0; k < 6; k++) addP(x + .5, y + .5, (rnd() - .5) * 2.5, (rnd() - .5) * 2.5, -1, 0xffffffff, 8 + rint(10), 0, 1);
      flashes.push({x, y, r: 5, t: 0, max: 5, c: [1, 1, 1]});
      if (rnd() < .2) sfxQ.push(['zap', .25]);
      return true;
    }
    return false;
  },
  midas(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (u && u !== t && u !== GOLD && HARD[u] < 1 && KIND[u] !== KG && rnd() < .06) { convert(j, GOLD, u, C_LIFE); if (rnd() < .3) { clear(i); return true } } } return false },
  petrify(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (TAGS[u] & (TG.organic | TG.plant | TG.creature | TG.wood) && rnd() < .1) convert(j, STONE, u, C_LIFE) } return false },
  chaos(i, x, y, t) { const j = nb8(i, x, y); if (j >= 0) { const u = T[j]; if (u && u !== t && HARD[u] < 1 && rnd() < .02) { convert(j, CHAOS[rint(CHAOS.length)], u, C_LIFE); if (rnd() < .2) { clear(i); return true } } } return false },
  lifecrystal(i, x, y, t) {
    for (let s = 0; s < 6; s++) { const j = at(x + rint(17) - 8, y + rint(17) - 8); if (j >= 0 && FL[j] & F_TIP && BEH[T[j]] === HOOKID.plant) { FL[j] |= F_FAST; growTip(j, j % W, (j / W) | 0, T[j], true) } }
    if (rnd() < .01) { const j = at(x + rint(9) - 4, y + rint(9) - 4); if (j >= 0 && T[j] === ID.dirt) convert(j, ID['rich soil'], ID.dirt, C_LIFE) }
    return false;
  },
  egg(i, x, y, t) { if (TMP[i] >= 30 && TMP[i] <= 45) { if (++AUX[i] > 700) { convert(i, BIRD, t, C_LIFE); return true } } return false },
  frost(i, x, y, t) { if (TMP[i] < -4 && rnd() < .01) { const j = nb8(i, x, y); if (j >= 0 && T[j] === 0 && supported(j, -1)) { create(j, t); TMP[j] = TMP[i] } } return false },
  everice(i, x, y, t) { TMP[i] = -30; const j = nb8(i, x, y); if (j >= 0 && TAGS[T[j]] & TG.water && KIND[T[j]] === KL && rnd() < .05) convert(j, t, T[j], C_COLD); return false },
  spicy(i, x, y, t) { if (TMP[i] < 48) TMP[i] = 48; return false },
  phase(i, x, y, t) {
    if (y < H - 1 && rnd() < .25) { const u = T[i + W]; if (u && HARD[u] < 1 && KIND[u] !== KG && u !== t) { swap(i, i + W); return true } }
    return false;
  },
  bouncy(i, x, y, t) {
    if (y < H - 1 && !free(T[i + W]) && rnd() < .04) { fling(i, (rnd() - .5) * 1.6, -2.2 - rnd() * 2); return true }
    return false;
  },
  meteor(i, x, y, t) {
    TMP[i] = 1500;
    for (let s = 0; s < 3; s++) {
      if (y >= H - 1) { explode(x, y, 6, 2.2, i); return true }
      const q = i + W;
      if (free(T[q])) { addP(x + .5, y + .5, (rnd() - .5) * .4, -rnd() * .6, -1, 0xff3a8aff, 10 + rint(8), 0, 1); swap(i, q); i = q; y++ }
      else { explode(x, y, 6, 2.2, i); const k = at(x, y); if (k >= 0) { create(k, METEORITE); TMP[k] = 900 } return true }
    }
    return true;
  },
  sparkly() { return false },
  smokebomb() { return false },
  giggle(i, x, y, t) {
    const j = nb8(i, x, y);
    if (j >= 0 && TAGS[T[j]] & TG.creature) for (let s = 0; s < 3; s++) { const jx = j % W, jy = (j / W) | 0, q = nb8(j, jx, jy); if (q >= 0 && T[q] === 0) { swap(j, q); break } }
    return false;
  },
};

// ---------------- movement ----------------
function movePowder(i, x, y, t) {
  if (FL[i] & F_HANG) { if (rnd() < .00015 || (TAGS[t] & TG.food && y < H - 1 && rnd() < .00005)) FL[i] &= ~F_HANG; else return }
  if (VISC[t] < 1 && rnd() > VISC[t]) return;
  const g = GRAV[t], ny = y + g;
  if (ny < 0 || ny >= H) return;
  const j = i + g * W, u = T[j];
  if (u === 0 || (KIND[u] === KG) || (KIND[u] === KL && DENS[t] > DENS[u] && rnd() < .45)) { swap(i, j); return }
  if (KIND[u] === KP && TAGS[t] & TG.creature) return;
  if (rnd() < SLIDE[t]) {
    const d = rnd() < .5 ? -1 : 1;
    for (let s = 0; s < 2; s++) {
      const dx = s ? -d : d, xx = x + dx; if (xx < 0 || xx >= W) continue;
      const k = j + dx, v = T[k], side = T[i + dx];
      if ((v === 0 || KIND[v] === KG || (KIND[v] === KL && DENS[t] > DENS[v] && rnd() < .3)) && (side === 0 || KIND[side] >= KL)) { swap(i, k); return }
    }
  }
  // light powder floats up through heavier liquid
  if (y > 0 && g > 0) { const a = T[i - W]; if (KIND[a] === KL && DENS[a] > DENS[t] && rnd() < .25) swap(i, i - W) }
}
function moveLiquid(i, x, y, t) {
  const ny = y + 1;
  // thick liquids still fall freely through air; they just spread slowly
  if (ny < H && VISC[t] < 1) { const u = T[i + W]; if ((u === 0 || KIND[u] === KG) && rnd() < .85) { swap(i, i + W); return } }
  if (VISC[t] < 1 && rnd() > VISC[t]) return;
  if (ny < H) {
    const j = i + W, u = T[j];
    if (u === 0 || KIND[u] === KG || (KIND[u] === KL && DENS[u] < DENS[t] && rnd() < .4) || (KIND[u] === KP && DENS[u] < DENS[t] && rnd() < .1)) { swap(i, j); return }
    const d = DR[i] || 1;
    for (let s = 0; s < 2; s++) {
      const dx = s ? -d : d, xx = x + dx; if (xx < 0 || xx >= W) continue;
      const k = j + dx, v = T[k];
      if ((v === 0 || KIND[v] === KG) && free(T[i + dx])) { swap(i, k); return }
    }
  }
  let d = DR[i]; if (!d) d = DR[i] = 1;
  const n = SPREAD[t];
  let best = -1;
  for (let s = 1; s <= n; s++) {
    const xx = x + d * s; if (xx < 0 || xx >= W) break;
    const k = i + d * s, u = T[k];
    if (!(u === 0 || KIND[u] === KG)) { if (s === 1 && KIND[u] === KL && u !== t && DENS[u] > DENS[t] && rnd() < .05) best = k; break }
    best = k;
    if (ny < H && free(T[k + W])) break;
  }
  if (best >= 0) swap(i, best); else DR[i] = -d;
}
function moveGas(i, x, y, t) {
  if (VISC[t] < 1 && rnd() > VISC[t]) return;
  const dn = DENS[t], dir = dn < 1 ? -1 : 1, strong = Math.abs(dn - 1) > .15;
  const r = rint(8);
  let dx, dy;
  if (r < 3) { dy = strong ? dir : (rnd() < .5 ? -1 : 1); dx = r - 1 } else if (r < 6) { dy = 0; dx = r === 3 ? -1 : 1 } else if (r === 6 && !strong) { dy = -dir; dx = 0 } else return;
  const xx = x + dx, yy = y + dy;
  if (xx < 0 || yy < 0 || xx >= W || yy >= H) return;
  const j = yy * W + xx, u = T[j];
  if (u === 0) { swap(i, j); return }
  const ku = KIND[u];
  if (ku === KG) { if (u !== t && ((dy === dir && DENS[u] > dn === (dir < 0)) || (dy === dir && dir > 0 && DENS[u] < dn) || (dy === 0 && rnd() < .2))) swap(i, j); return }
  if (ku === KL && dy === -1 && dir < 0 && rnd() < .5) { swap(i, j); return }
  if (ku === KP && dy === -1 && dir < 0 && rnd() < .08) swap(i, j);
}

// ---------------- the main step ----------------
function updateCell(i, x, y, t) {
  const tmp = TMP[i];
  if (tmp >= HOT_T[t]) {
    if (rnd() < .04 + (tmp - HOT_T[t]) * .004) {
      const to = HOT_ALT[t] >= 0 && rnd() < HOT_ALTP[t] ? HOT_ALT[t] : HOT_TO[t];
      convert(i, to, t, C_HEAT);
      if (JUMP[t]) { fling(i, (rnd() - .5) * 2, -2 - rnd() * 2); sfxQ.push(['pop', .15]) }
      return;
    }
  } else if (tmp <= COLD_T[t]) {
    if (rnd() < .04 + (COLD_T[t] - tmp) * .004) { convert(i, COLD_TO[t], t, C_COLD); return }
  }
  if (FL[i] & F_BURN) { if (burnStep(i, x, y, t)) return }
  else if (tmp >= IGN[t]) { ignite(i, t); if (T[i] !== t) return }
  if (EL[i] && elecStep(i, x, y, t)) return;
  if (LIFE1[t] && --LF[i] <= 0) {
    const to = LIFE_TO[t];
    if (!to && BEH[t] === HOOKID.fire && !PR[t] && rnd() < .12) { create(i, SMOKE); return }
    convert(i, to, t, C_TIME); return;
  }
  if (HASRX[t]) {
    const j = nb8(i, x, y);
    if (j >= 0) {
      const u = T[j], r = RXT[t * NM + u];
      if (r) {
        const k = r - 1;
        if (rnd() < RX_P[k] && (RX_MINT[k] < -1e8 || Math.max(TMP[i], TMP[j]) >= RX_MINT[k])) {
          const a2 = RX_A2[k], b2 = RX_B2[k];
          if (b2 >= 0) convert(j, b2, u, t);
          if (RX_HEAT[k]) { TMP[i] += RX_HEAT[k]; TMP[j] += RX_HEAT[k] }
          if (RX_BR[k]) { explode(x, y, RX_BR[k], RX_BP[k], -1); return }
          if (a2 >= 0) { convert(i, a2, t, u); return }
        }
      }
    }
  }
  const b = BEH[t];
  if (b && HOOKS[b](i, x, y, t)) return;
  if (T[i] !== t) return;
  const k = KIND[t];
  if (k === KP) movePowder(i, x, y, t);
  else if (k === KL) moveLiquid(i, x, y, t);
  else if (k === KG) moveGas(i, x, y, t);
}
function step() {
  tick++; stamp = (stamp % 255) + 1;
  heatPass();
  for (let y = H - 1; y >= 0; y--) {
    const ltr = ((tick + y) & 1) === 0, row = y * W;
    for (let n = 0; n < W; n++) {
      const x = ltr ? n : W - 1 - n, i = row + x, t = T[i];
      if (t === 0 || ST[i] === stamp) continue;
      ST[i] = stamp;
      updateCell(i, x, y, t);
    }
  }
  stepParticles();
  if (shake > 0) shake = Math.max(0, shake - .8);
  if (flashT > 0) flashT--;
  for (const f of flashes) f.t++;
  flashes = flashes.filter(f => f.t < f.max);
  for (const r of rings) r.t++;
  rings = rings.filter(r => r.t < 14);
}

// ---------------- drawing ----------------
let LW = 0, LH = 0, LR, LG, LB, LT, LMAX, lightPrev, BTMP;
let CX0 = new Int32Array(0), CX1, CTX, CY0 = new Int32Array(0), CY1, CTY;
function prepSample() {
  CX0 = new Int32Array(W); CX1 = new Int32Array(W); CTX = new Float32Array(W); CY0 = new Int32Array(H); CY1 = new Int32Array(H); CTY = new Float32Array(H);
  for (let x = 0; x < W; x++) { const f = (x + .5) / 4 - .5, a = Math.max(0, Math.min(LW - 1, Math.floor(f))); CX0[x] = a; CX1[x] = Math.min(LW - 1, a + 1); CTX[x] = Math.max(0, Math.min(1, f - a)) }
  for (let y = 0; y < H; y++) { const f = (y + .5) / 4 - .5, a = Math.max(0, Math.min(LH - 1, Math.floor(f))); CY0[y] = a; CY1[y] = Math.min(LH - 1, a + 1); CTY[y] = Math.max(0, Math.min(1, f - a)) }
}
const HUE = new Uint32Array(64);
for (let k = 0; k < 64; k++) { const h = k / 64 * 6, c = 255, xx = Math.round(c * (1 - Math.abs(h % 2 - 1))); const [r, g, b] = h < 1 ? [c, xx, 0] : h < 2 ? [xx, c, 0] : h < 3 ? [0, c, xx] : h < 4 ? [0, xx, c] : h < 5 ? [xx, 0, c] : [c, 0, xx]; HUE[k] = abgr(Math.min(255, r * .7 + 70), Math.min(255, g * .7 + 70), Math.min(255, b * .7 + 70)) }
const BB = new Uint32Array(64); // black body glow from 500 to 3000 degrees
const BBR = new Float32Array(64), BBG = new Float32Array(64), BBB = new Float32Array(64);
for (let k = 0; k < 64; k++) { const f = k / 63; const r = 255, g = Math.min(255, 40 + f * 260), b = Math.min(255, f > .5 ? (f - .5) * 420 : 0); BB[k] = abgr(r, g, b); BBR[k] = r / 255; BBG[k] = g / 255; BBB[k] = b / 255 }
const EMB = [abgr(255, 236, 140), abgr(255, 170, 60), abgr(240, 100, 40), abgr(180, 50, 30), abgr(255, 200, 90), abgr(220, 80, 30), abgr(255, 140, 50), abgr(140, 40, 25)];
function mixc(a, b, f) { // blend two packed colours
  const ia = 1 - f;
  return abgr(((a & 255) * ia + (b & 255) * f) | 0, (((a >> 8) & 255) * ia + ((b >> 8) & 255) * f) | 0, (((a >> 16) & 255) * ia + ((b >> 16) & 255) * f) | 0);
}
function lightAt(x, y) { if (!lightPrev) return 0; const b = (y >> 2) * LW + (x >> 2); return lightPrev[b] || 0 }
function texIdx(tx, x, y, s, i) {
  const nz = NZ[i];
  switch (tx) {
    case 1: return nz > 190 ? 0 : nz > 120 ? 1 : nz > 70 ? 2 : (s & 1) ? 2 : 3;
    case 2: { const bx = x & 7, by = y & 7; return bx === 0 || by === 0 ? 3 : bx === 1 || by === 1 ? 0 : s < 128 ? 1 : 2 }
    case 3: { const row = (y / 3) | 0, by = y % 3, bx = (x + (row & 1) * 3) % 6; return by === 0 || bx === 0 ? 3 : (by === 1 && bx === 1) ? 0 : ((row * 7 + ((x + (row & 1) * 3) / 6 | 0) * 13) & 3) === 0 ? 2 : 1 }
    case 4: return ((x * 3 + (nz >> 5)) % 5) === 0 ? 2 : nz > 215 ? 3 : s < 40 ? 0 : 1;
    case 5: return y % 3 === 0 ? 2 : s < 40 ? 0 : 1;
    case 6: { const b = ((y + (nz >> 4)) >> 1) % 4; return b === 0 ? 0 : b === 2 ? 2 : 1 }
    case 7: return (x % 4 === 1 && y % 4 === 1) ? 3 : s < 30 ? 0 : 1;
    case 8: return ((x + y) >> 1) & 1 ? 1 : 2;
    case 9: return s < 25 ? 0 : s > 225 ? 3 : 1;
    case 10: return (x + y) % 5 === 0 ? 0 : (x - y + 999) % 7 === 0 ? 3 : s < 128 ? 1 : 2;
    case 11: return nz > 170 ? 0 : nz > 95 ? 1 : nz > 50 ? 2 : 3;
    case 12: { const r = y % 4, off = ((y >> 2) & 1) * 2; return r === 0 || (x + off) % 4 === 0 ? 3 : r === 1 ? 0 : 1 }
    case 13: return nz > 205 ? 4 : s < 128 ? 1 : 2;
    case 14: return ((x ^ y) & 1) ? 2 : 3;
    case 15: return ((y * 7 + x * 3 + (s >> 5)) % 9 === 0) ? 3 : s < 60 ? 0 : 1;
    case 16: return y % 4 === 0 ? 3 : (x & 1) ? 1 : 0;
    case 17: return (x + y) % 3 === 0 && s < 70 ? 0 : (x & 1) ? 1 : 2;
  }
  return s < 30 ? 0 : s < 150 ? 1 : s < 230 ? 2 : 3;
}
function render(out) {
  const nb = LW * LH;
  if (LR.length !== nb) { LR = new Float32Array(nb); LG = new Float32Array(nb); LB = new Float32Array(nb); LT = new Float32Array(nb); LMAX = new Float32Array(nb); BTMP = new Float32Array(nb); CX0 = new Int32Array(0) }
  LR.fill(0); LG.fill(0); LB.fill(0);
  const tk = tick;
  for (let y = 0, i = 0; y < H; y++) {
    const lrow = (y >> 2) * LW;
    for (let x = 0; x < W; x++, i++) {
      const t = T[i];
      if (t === 0) { out[i] = BG[i]; continue }
      const s = SD[i], st = RSTY[t], base = t * 4;
      let c, er = 0, eg = 0, eb = 0;
      switch (st) {
        case 1: { // liquid
          const up = y > 0 ? T[i - W] : 0;
          let k = (up === 0 || KIND[up] === KG) ? 0 : (up === t && y > 1 && T[i - 2 * W] === t) ? 2 : 1;
          if (k && ((x * 3 + y * 5 + (tk >> 3) + s) % 37) === 0) k = 0;
          c = PAL[base + k]; break;
        }
        case 2: case 11: { // gas / cloud (see-through)
          let a = GALPHA[t] * (.55 + s / 560);
          if (st === 11) { a = .88; const up = y > 0 ? T[i - W] : 0, dn = y < H - 1 ? T[i + W] : 0; c = PAL[base + (up !== t ? 0 : dn !== t ? 2 : s < 120 ? 0 : 1)] }
          else { c = PAL[base + (s & 3)]; if (LIFE1[t]) a *= Math.min(1, LF[i] / (LIFE0[t] * .5 + 1)) }
          c = mixc(BG[i], c, Math.min(1, a)); break;
        }
        case 3: { const f = LIFE1[t] ? LF[i] / LIFE1[t] : 1; let k = f > .66 ? 0 : f > .42 ? 1 : f > .2 ? 2 : 3; if (((tk + s) & 7) === 0 && k) k--; c = PAL[base + k]; break }
        case 5: { // glass
          const up = y > 0 ? T[i - W] : 0;
          c = mixc(BG[i], PAL[base + (s < 128 ? 1 : 2)], .55);
          if (up !== t || ((x + y + (s >> 6)) % 11) === 0) c = mixc(c, PAL[base], .8);
          break;
        }
        case 6: c = HUE[((x * 2 + y + (tk >> 1) + (s >> 2)) & 63)]; break;
        case 8: c = PAL[base + ((t * 4 === base && (((tk >> 3) + s) & 1)) ? 0 : 2) + ((s >> 7) & 1)]; if (!(TAGS[t] & TG.creature)) c = PAL[base + (s & 3)]; break;
        case 9: c = mixc(PAL[base + 1], HUE[((x * 3 + y * 2 + (s >> 3)) & 63)], .45); break;
        case 10: { const k = ((x + y * 2) % 9) < 2 ? 0 : (s < 90 ? 1 : 2); c = PAL[base + (texIdx(TEX[t], x, y, s, i) === 3 ? 3 : k)]; break }
        case 12: { const on = EL[i] || (x > 0 && EL[i - 1]) || (x < W - 1 && EL[i + 1]) || (y > 0 && EL[i - W]) || (y < H - 1 && EL[i + W]); c = on ? PAL[base + (s < 60 ? 1 : 0)] : PAL[base + 3]; if (on) { er = GLR[t]; eg = GLG[t]; eb = GLB[t] } break }
        default: {
          let k = TEX[t] ? texIdx(TEX[t], x, y, s, i) : (s < 30 ? 0 : s < 150 ? 1 : s < 230 ? 2 : 3);
          if (k === 4) { c = 0xfffffff4; break }
          const kd = KIND[t];
          if (kd !== KW || !TEX[t] || TEX[t] === 1 || TEX[t] === 9) {
            const up = y > 0 ? T[i - W] : 0;
            if (up === 0 || KIND[up] === KG) k = k > 1 ? 1 : 0;
            else if (kd === KW && y < H - 1 && T[i + W] === 0) k = 3;
          }
          c = PAL[base + k];
          if (st === 4 && ((s * 7 + (tk >> 1)) % 61) === 0) c = 0xffffffff;
          if (st === 7) { const p = .8 + .2 * Math.sin(tk * .2 + s); er = GLR[t] * p; eg = GLG[t] * p; eb = GLB[t] * p }
        }
      }
      if (HASGLOW[t] && st !== 12 && st !== 7) {
        let p = 1;
        if (st === 3) p = LIFE1[t] ? .5 + LF[i] / LIFE1[t] : 1;
        if (TAGS[t] & TG.creature) p = ((tk >> 4) + s) % 4 === 0 ? 0 : 1;
        er = GLR[t] * p; eg = GLG[t] * p; eb = GLB[t] * p;
      }
      const tmp = TMP[i];
      if (tmp > 470 && st !== 3 && st !== 2 && st !== 7) {
        const f = Math.min(1, (tmp - 470) / 1100), q = BB[Math.min(63, ((tmp - 470) / 40) | 0)];
        if (!(HASGLOW[t] && KIND[t] === KL)) c = mixc(c, q, f * .85); er += BBR[Math.min(63, ((tmp - 470) / 40) | 0)] * f * .9; eg += BBG[Math.min(63, ((tmp - 470) / 40) | 0)] * f * .6; eb += f * .1;
      }
      if (FL[i] & F_BURN) { c = mixc(c, EMB[(tk + s) & 7], .7); er += .8; eg += .4; eb += .1 }
      else if (EL[i] >= 3 && st !== 12) { c = 0xffa8f8ff; er += .5; eg += .5; eb += .35 }
      else if (FL[i] & F_BUB) c = mixc(c, 0xffffffff, .6);
      out[i] = c;
      if (er + eg + eb > 0) { const b = lrow + (x >> 2); LR[b] += er * .22; LG[b] += eg * .22; LB[b] += eb * .22 }
    }
  }
  // particles add light too
  for (let k = 0; k < P_N; k++) {
    const x = PX[k] | 0, y = PY[k] | 0; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    if (PT[k] < 0) { const c = PC[k], b = (y >> 2) * LW + (x >> 2), f = PK[k] === 5 ? .04 : .12; LR[b] += (c & 255) / 255 * f; LG[b] += ((c >> 8) & 255) / 255 * f; LB[b] += ((c >> 16) & 255) / 255 * f }
    else if (TMP[0] !== undefined && PTM[k] > 600) { const b = (y >> 2) * LW + (x >> 2); LR[b] += .1; LG[b] += .05 }
  }
  for (const f of flashes) {
    const k = 1 - f.t / f.max, r = f.r / 4, bx = f.x >> 2, by = f.y >> 2;
    for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) {
      const xx = bx + dx, yy = by + dy; if (xx < 0 || yy < 0 || xx >= LW || yy >= LH) continue;
      const d = Math.sqrt(dx * dx + dy * dy) / (r + .5); if (d > 1) continue;
      const v = (1 - d) * k * 2.2, b = yy * LW + xx; LR[b] += f.c[0] * v; LG[b] += f.c[1] * v; LB[b] += f.c[2] * v;
    }
  }
  blur(LR); blur(LG); blur(LB);
  for (let b = 0; b < nb; b++) { // soft tone curve: a big lava lake glows, it doesn't white out the screen
    const r = LR[b], g2 = LG[b], bl = LB[b], m = r > g2 ? (r > bl ? r : bl) : (g2 > bl ? g2 : bl), f = 1 / (1 + m * .9);
    LR[b] = r * f; LG[b] = g2 * f; LB[b] = bl * f;
    LT[b] = LR[b] + LG[b] + LB[b];
  }
  lightPrev = LT;
  const gflash = flashT > 0 ? flashT * 10 : 0;
  if (CX0.length !== W || CY0.length !== H) prepSample();
  // a block only needs work if it or a neighbour block has light in it
  for (let by = 0; by < LH; by++) for (let bx = 0; bx < LW; bx++) {
    let mx = 0;
    for (let dy = -1; dy <= 1; dy++) { const yy = by + dy; if (yy < 0 || yy >= LH) continue; for (let dx = -1; dx <= 1; dx++) { const xx = bx + dx; if (xx >= 0 && xx < LW && LT[yy * LW + xx] > mx) mx = LT[yy * LW + xx] } }
    LMAX[by * LW + bx] = mx;
  }
  for (let y = 0; y < H; y++) {
    const y0 = CY0[y], y1 = CY1[y], ty = CTY[y], ty1 = 1 - ty, lrow = (y >> 2) * LW;
    let i = y * W;
    for (let x = 0; x < W; x++, i++) {
      if (LMAX[lrow + (x >> 2)] < .015 && !gflash) continue;
      const x0 = CX0[x], x1 = CX1[x], tx = CTX[x], tx1 = 1 - tx;
      const a = y0 * LW + x0, b2 = y0 * LW + x1, c2 = y1 * LW + x0, d = y1 * LW + x1;
      const w00 = tx1 * ty1, w10 = tx * ty1, w01 = tx1 * ty, w11 = tx * ty;
      const dit = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 2.2;
      let lr = (LR[a] * w00 + LR[b2] * w10 + LR[c2] * w01 + LR[d] * w11) * 135 + dit;
      let lg = (LG[a] * w00 + LG[b2] * w10 + LG[c2] * w01 + LG[d] * w11) * 135 + dit;
      let lb = (LB[a] * w00 + LB[b2] * w10 + LB[c2] * w01 + LB[d] * w11) * 135 + dit;
      lr = lr > 0 ? ((lr | 0) & ~15) + gflash : gflash; lg = lg > 0 ? ((lg | 0) & ~15) + gflash : gflash; lb = lb > 0 ? ((lb | 0) & ~15) + gflash : gflash;
      if (lr + lg + lb === 0) continue;
      const c = out[i], cr = c & 255, cg = (c >> 8) & 255, cb = (c >> 16) & 255;
      const mxc = cr > cg ? (cr > cb ? cr : cb) : (cg > cb ? cg : cb), k = 1 - mxc * .0034; // bright pixels take less light, so they don't wash out
      let r = cr + lr * k, g = cg + lg * k, b = cb + lb * k; r |= 0; g |= 0; b |= 0;
      out[i] = (0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0;
    }
  }
  // particles on top
  for (let k = 0; k < P_N; k++) {
    const x = PX[k] | 0, y = PY[k] | 0; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = y * W + x;
    if (PT[k] < 0) out[i] = PK[k] === 5 ? mixc(out[i], PC[k], .45) : PC[k];
    else { const t = PT[k]; out[i] = RSTY[t] === 2 ? mixc(out[i], PAL[t * 4 + 1], .6) : PAL[t * 4 + 1] }
  }
  // shock rings from explosions
  for (const r of rings) {
    const rr = r.max * (r.t / 14), n = Math.max(12, (rr * 6) | 0), col = r.t < 7 ? 0xffe6f6ff : 0xff9ab4d8;
    for (let k = 0; k < n; k++) { const a = k / n * 6.283, x = Math.round(r.x + Math.cos(a) * rr), y = Math.round(r.y + Math.sin(a) * rr); if (x >= 0 && y >= 0 && x < W && y < H && (k + r.t) % 3) out[y * W + x] = mixc(out[y * W + x], col, .7) }
  }
}
function blur(A) { // two box passes each way
  const tmp = BTMP;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const xx = x + k; if (xx >= 0 && xx < LW) { s += A[y * LW + xx]; n++ } } tmp[y * LW + x] = s / n * 1.6 }
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const yy = y + k; if (yy >= 0 && yy < LH) { s += tmp[yy * LW + x]; n++ } } A[y * LW + x] = s / n * 1.6 }
  }
}

// ---------------- painting ----------------
function density(m, r) {
  if (TAGS[m] & TG.creature) return .03;
  if (TAGS[m] & TG.seed || BEH[m] === HOOKID.rocket || BEH[m] === HOOKID.bomb || BEH[m] === HOOKID.meteor) return r < 1 ? 1 : .05;
  const k = KIND[m];
  if (k === KW) return 1;
  if (r < 1) return 1;
  return k === KP ? .45 : k === KL ? .55 : .3;
}
function brush(cx, cy, r, tool, m) {
  const r2 = (r + .5) * (r + .5), R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > r2) continue;
    const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = y * W + x, u = T[i];
    if (tool === 'draw') { if ((u === 0 || (KIND[u] === KG && KIND[m] !== KG)) && rnd() < density(m, r)) create(i, m) }
    else if (tool === 'erase') { if (u) clear(i); TMP[i] = AMB }
    else if (tool === 'heat') { if (HCS[u] > 0) TMP[i] = Math.min(4000, TMP[i] + 14 + TMP[i] * .01) }
    else if (tool === 'cool') { if (HCS[u] > 0) TMP[i] = Math.max(-273, TMP[i] - 14 - Math.abs(TMP[i]) * .01) }
    else if (tool === 'zap') {
      if (ELC[u]) EL[i] = EL[i] || 5;
      else if (TAGS[u] & TG.creature && rnd() < .2) killCritter(i, u, 1);
      else if (IGN[u] < 700 && rnd() < .2) ignite(i, u);
      else if (BEH[u] === HOOKID.rocket || BEH[u] === HOOKID.bomb) EL[i] = 5;
      if (rnd() < .05) addP(x + .5, y + .5, (rnd() - .5) * 2, (rnd() - .5) * 2, -1, 0xffa8f8ff, 6 + rint(6), 0, 1);
    }
  }
}
function pick(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return 0; return T[y * W + x] }

// ---------------- saving ----------------
function rle(arr) { const out = []; let k = 0; while (k < arr.length) { const v = arr[k]; let n = 1; while (k + n < arr.length && arr[k + n] === v && n < 65535) n++; out.push(v, n); k += n } return out }
function unrle(pairs, arr) { let k = 0; for (let p = 0; p < pairs.length; p += 2) { arr.fill(pairs[p], k, k + pairs[p + 1]); k += pairs[p + 1] } }
function save() {
  const tq = new Int16Array(N); for (let i = 0; i < N; i++) tq[i] = Math.round(Math.max(-30000, Math.min(30000, TMP[i])));
  const names = {}; for (let i = 0; i < N; i++) if (T[i]) names[T[i]] = NAME[T[i]];
  return JSON.stringify({v: 1, W, H, names, t: rle(T), tmp: rle(tq), lf: rle(LF), aux: rle(AUX), fl: rle(FL)});
}
function load(str) {
  const d = JSON.parse(str); if (d.v !== 1) return false;
  const w = W, h = H;
  W = d.W; H = d.H; N = W * H;
  const t = new Uint16Array(N), tq = new Int16Array(N), lf = new Int16Array(N), aux = new Uint16Array(N), fl = new Uint8Array(N);
  unrle(d.t, t); unrle(d.tmp, tq); unrle(d.lf, lf); unrle(d.aux, aux); unrle(d.fl, fl);
  const map = new Uint16Array(65536); for (const [k, n] of Object.entries(d.names)) map[k] = ID[n] || 0;
  T = new Uint16Array(N); for (let i = 0; i < N; i++) T[i] = map[t[i]];
  TMP = new Float32Array(N); for (let i = 0; i < N; i++) TMP[i] = tq[i];
  LF = lf; AUX = aux; FL = fl;
  for (let i = 0; i < N; i++) if (T[i] === VIRUS || BEH[T[i]] === HOOKID.clone) AUX[i] = map[AUX[i]];
  BT = new Int16Array(N); SD = new Uint8Array(N); EL = new Uint8Array(N); ST = new Uint8Array(N); DR = new Int8Array(N);
  for (let i = 0; i < N; i++) { SD[i] = rint(256); DR[i] = rnd() < .5 ? 1 : -1; if (FL[i] & F_BURN) BT[i] = 30 }
  buildStatic();
  if (w && h && (w !== W || h !== H)) init(w, h, true);
  return true;
}
let undoStack = [];
function snapshot() { undoStack.push({T: T.slice(), TMP: TMP.slice(), LF: LF.slice(), AUX: AUX.slice(), FL: FL.slice()}); if (undoStack.length > 8) undoStack.shift() }
function undo() { const s = undoStack.pop(); if (!s || s.T.length !== N) return false; T = s.T; TMP = s.TMP; LF = s.LF; AUX = s.AUX; FL = s.FL; EL.fill(0); BT.fill(0); for (let i = 0; i < N; i++) if (FL[i] & F_BURN) BT[i] = 20; P_N = 0; return true }

// ---------------- info for the picker ----------------
// DN = names to show (German ones when the games list is set to DE), NAME = the real ids
let DN = [];
const GER = typeof window !== 'undefined' && !!window.DE;
function deg(v) { return Math.round(v) + '°' }
function factsDe(m) {
  const f = [], k = KIND[m];
  f.push(['fest', 'Pulver', 'flüssig', 'Gas'][k - 1] || '');
  if (HOT_T[m] < 1e8) f.push((k === KL ? 'kocht' : k === KW || k === KP ? (KIND[HOT_TO[m]] === KG ? 'verdampft' : 'schmilzt') : 'wird') + ' bei ' + deg(HOT_T[m]) + ' zu ' + DN[HOT_TO[m]] + (HOT_ALT[m] >= 0 ? ' (+ ' + DN[HOT_ALT[m]] + ')' : ''));
  if (COLD_T[m] > -1e8) f.push((k === KG ? 'kondensiert' : 'gefriert') + ' bei ' + deg(COLD_T[m]) + ' zu ' + DN[COLD_TO[m]]);
  if (BOOM_R[m]) f.push(BOOM_R[m] > 15 ? 'RIESIGE Explosion' : BOOM_R[m] > 8 ? 'große Explosion' : 'kleine Explosion');
  else if (IGN[m] < 1e8 && BTIME[m]) f.push('brennt ab ' + deg(IGN[m]) + (BTO[m] ? ', hinterlässt ' + DN[BTO[m]] : ''));
  if (ELC[m] && RSTY[m] !== RS.lit) f.push('leitet Strom');
  if (RSTY[m] === RS.lit) f.push('leuchtet mit Strom');
  if (TAGS[m] & TG.acidproof || TAGS[m] & TG.noble) f.push('säurefest');
  if (HARD[m] >= 1) f.push('unzerstörbar');
  if (TAGS[m] & TG.magnetic) f.push('magnetisch');
  if (k === KP || k === KL) { const w = DENS[m]; if (w < 10) f.push('schwimmt auf Wasser'); else if (w > 60) f.push('superschwer') }
  if (k === KG) f.push(DENS[m] < .9 ? 'steigt auf' : DENS[m] > 1.1 ? 'sinkt (schwerer als Luft)' : 'schwebt herum');
  if (T0[m] > 200 || T0[m] < -20) f.push('startet mit ' + deg(T0[m]));
  if (LIFE1[m] && LIFE_TO[m]) f.push('wird nach einer Weile zu ' + DN[LIFE_TO[m]]);
  if (RUB[m] > 0 && RUB[m] !== m) f.push('zerbröselt zu ' + DN[RUB[m]]);
  return f.filter(Boolean);
}
function facts(m) {
  if (GER) return factsDe(m);
  const d = DEF[m], f = [], k = KIND[m];
  f.push(['solid', 'powder', 'liquid', 'gas'][k - 1] || '');
  if (HOT_T[m] < 1e8) f.push((k === KL ? 'boils' : k === KW || k === KP ? (KIND[HOT_TO[m]] === KG ? 'turns to gas' : 'melts') : 'changes') + ' at ' + deg(HOT_T[m]) + ' into ' + NAME[HOT_TO[m]] + (HOT_ALT[m] >= 0 ? ' (+ ' + NAME[HOT_ALT[m]] + ')' : ''));
  if (COLD_T[m] > -1e8) f.push((k === KG ? 'turns liquid' : 'freezes') + ' at ' + deg(COLD_T[m]) + ' into ' + NAME[COLD_TO[m]]);
  if (BOOM_R[m]) f.push(BOOM_R[m] > 15 ? 'HUGE explosion' : BOOM_R[m] > 8 ? 'big explosion' : 'small explosion');
  else if (IGN[m] < 1e8 && BTIME[m]) f.push('burns at ' + deg(IGN[m]) + (BTO[m] ? ', leaves ' + NAME[BTO[m]] : ''));
  if (ELC[m] && RSTY[m] !== RS.lit) f.push('carries electricity');
  if (RSTY[m] === RS.lit) f.push('glows when powered');
  if (TAGS[m] & TG.acidproof || TAGS[m] & TG.noble) f.push('acid proof');
  if (HARD[m] >= 1) f.push('unbreakable');
  if (TAGS[m] & TG.magnetic) f.push('magnetic');
  if (k === KP || k === KL) { const w = DENS[m]; if (w < 10) f.push('floats on water'); else if (w > 60) f.push('super heavy') }
  if (k === KG) f.push(DENS[m] < .9 ? 'rises' : DENS[m] > 1.1 ? 'sinks (heavier than air)' : 'drifts');
  if (T0[m] > 200 || T0[m] < -20) f.push('starts at ' + deg(T0[m]));
  if (LIFE1[m] && LIFE_TO[m]) f.push('turns into ' + NAME[LIFE_TO[m]] + ' after a while');
  if (RUB[m] > 0 && RUB[m] !== m) f.push('crushes into ' + NAME[RUB[m]]);
  return f.filter(Boolean);
}
function reactionsOf(m) {
  const out = [];
  for (let u = 0; u < NM; u++) {
    const r = RXT[m * NM + u]; if (!r) continue;
    const k = r - 1, a2 = RX_A2[k], b2 = RX_B2[k];
    const res = [a2 === -1 ? DN[m] : a2 ? DN[a2] : '', b2 === -1 ? DN[u] : b2 ? DN[b2] : ''].filter(Boolean);
    out.push({with: u, text: '+ ' + DN[u] + (RX_MINT[k] > -1e8 ? (GER ? ' (heiß)' : ' (hot)') : '') + ' → ' + ([...new Set(res)].join(' + ') || (GER ? 'nichts' : 'nothing'))});
  }
  return out;
}
const HOWT = GER ? {heat: n => n + ' erhitzen', freeze: n => n + ' einfrieren', wait: n => n + ' (warten)', burn: n => n + ' verbrennen', crush: n => n + ' zerkleinern', grow: n => n + ' pflanzen'}
  : {heat: n => 'heat ' + n, freeze: n => 'freeze ' + n, wait: n => n + ' (wait)', burn: n => 'burn ' + n, crush: n => 'crush ' + n, grow: n => 'grow ' + n};
function madeFrom(m) {
  const out = [];
  for (let k = 1; k < NM; k++) {
    if (HOT_TO[k] === m && HOT_T[k] < 1e8 || HOT_ALT[k] === m) out.push(HOWT.heat(DN[k]));
    if (COLD_TO[k] === m && COLD_T[k] > -1e8) out.push(HOWT.freeze(DN[k]));
    if (LIFE1[k] && LIFE_TO[k] === m) out.push(HOWT.wait(DN[k]));
    if (BTIME[k] && IGN[k] < 1e8 && (BTO[k] === m || BTO2[k] === m)) out.push(HOWT.burn(DN[k]));
    if (RUB[k] === m && k !== m) out.push(HOWT.crush(DN[k]));
  }
  for (let a = 1; a < NM; a++) for (let b = a; b < NM; b++) { const r = RXT[a * NM + b]; if (r && (RX_A2[r - 1] === m || RX_B2[r - 1] === m)) out.push(DN[a] + ' + ' + DN[b]) }
  for (const s of SPEC) if (s.stemId === m || s.leafId === m || s.fruitId === m || s.rootId === m || s.headIds.includes(m)) { const seed = MAT.find(d => d.beh === 'seed' && d.p && d.p.sp === s.name); if (seed) out.push(HOWT.grow(seed.de || seed.name)) }
  return [...new Set(out)].slice(0, 6);
}

function setup() {
  compile();
  FIRE = id('fire'); SMOKE = id('smoke'); STEAM = id('steam'); ASH = id('ash'); CHARCOAL = id('charcoal'); LIGHTNING = id('lightning'); REMAINS = id('remains'); BONES = id('bones');
  VIRUS = id('virus'); GOLD = id('gold'); STONE = id('stone'); HAY = id('hay'); DRYLEAVES = id('dry leaves'); WALL = id('wall'); HONEY = id('honey'); HONEYCOMB = id('honeycomb');
  PETALS = id('petals'); BIRD = id('bird'); FROG = id('frog'); BUTTERFLY = id('butterfly'); FEATHER = id('feather'); WEB = id('web'); FROGSPAWN = id('frogspawn'); COCOON = id('cocoon');
  EGG = id('egg'); METEORITE = id('meteorite'); WATER = id('water'); SNOW = id('snow'); COLDFIRE = id('cold fire'); NEVERICE = id('neverthaw ice'); WHITEP = id('white paint'); BLOSSOM = id('blossom');
  SMOKES = ['red smoke', 'orange smoke', 'yellow smoke', 'green smoke', 'blue smoke', 'purple smoke'].map(id);
  SEEDLIST = MAT.filter(d => d.beh === 'seed' && d.cat === 'Plants').map(d => id(d.name));
  CHAOS = []; for (let k = 1; k < NM; k++) if (HARD[k] < 1 && !BOOM_R[k] && BEH[k] !== HOOKID.blackhole && BEH[k] !== HOOKID.void && BEH[k] !== HOOKID.gloop && BEH[k] !== HOOKID.virus && BEH[k] !== HOOKID.chaos && BEH[k] !== HOOKID.nil) CHAOS.push(k);
  WHITEHOLE = ['sand', 'water', 'stardust', 'gold dust', 'snow', 'popcorn', 'bouncy balls', 'rainbow sand', 'gummy bears', 'pink glitter', 'blue glitter', 'lava', 'slime', 'honey', 'diamond dust'].map(id);
  SEEN = new Uint8Array(NM);
}

return {
  setup, init, step, render, brush, pick, save, load, snapshot, undo, facts, reactionsOf, madeFrom, lightning, explode, burst,
  get W() { return W }, get H() { return H }, get NM() { return NM }, get tick() { return tick }, get shake() { return shake }, get particles() { return P_N },
  get T() { return T }, get TMP() { return TMP }, get EL() { return EL }, get SEEN() { return SEEN }, set SEEN(v) { SEEN = v }, get MAKEABLE() { return MAKEABLE },
  name: k => NAME[k], dname: k => DN[k], def: k => DEF[k], id: n => ID[n], kind: k => KIND[k], pal: k => PAL.subarray(k * 4, k * 4 + 4), tex: k => TEX[k], rsty: k => RSTY[k], tags: k => TAGS[k], TG,
  setLightSize(w, h) { LW = w; LH = h; LR = new Float32Array(0) },
  takeFound() { const q = foundQ; foundQ = []; return q }, takeSfx() { const q = sfxQ; sfxQ = []; return q },
  causeText(why, from) {
    if (why >= 0) return DN[from] + ' + ' + DN[why];
    if (GER) { const n = from ? DN[from] : 'es'; return ({[-1]: n + ' erhitzen', [-2]: n + ' einfrieren', [-3]: n + ' verbrennen', [-4]: 'auf ' + n + ' warten', [-5]: n + ' unter Strom setzen', [-6]: n + ' zerkleinern', [-7]: n + ' wachsen lassen', [-8]: n})[why] }
    return ({[-1]: 'heat ', [-2]: 'freeze ', [-3]: 'burn ', [-4]: 'wait for ', [-5]: 'zap ', [-6]: 'crush ', [-7]: 'grow ', [-8]: ''})[why] + (from ? NAME[from] : 'it');
  },
  createAt(x, y, m) { const i = at(x, y); if (i >= 0) create(i, m); return i }, at, clearAll() { T.fill(0); TMP.fill(AMB); LF.fill(0); AUX.fill(0); FL.fill(0); EL.fill(0); BT.fill(0); P_N = 0 },
  sproutAt(x, y, spName) { const i = at(x, y); if (i >= 0) sprout(i, SPID[spName], 0); return i },
  setTemp(i, v) { TMP[i] = v }, rnd, spec: () => SPEC,
};
})();
