'use strict';
// older iPads (before iPadOS 16) have no roundRect on canvas
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(Array.isArray(r) ? r[0] || 0 : r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); return this;
  };
}
// ===== Worldspark world: random numbers, noise, map making and terrain painting =====

class RNG {
  constructor(seed) { this.s = seed >>> 0 }
  f() { let t = this.s = (this.s + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  int(a, b) { return a + Math.floor(this.f() * (b - a + 1)) }
  range(a, b) { return a + this.f() * (b - a) }
  pick(a) { return a[Math.floor(this.f() * a.length)] }
  chance(p) { return this.f() < p }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  gauss() { return (this.f() + this.f() + this.f() - 1.5) / 1.5 }
}
const hash2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };

class Perlin {
  constructor(rng) {
    const p = rng.shuffle([...Array(256).keys()]);
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }
  n(x, y) {
    const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, p = this.p, xi = X & 255, yi = Y & 255;
    const g = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y; case 4: return x; case 5: return -x; case 6: return y; default: return -y } };
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const aa = p[p[xi] + yi], ab = p[p[xi] + yi + 1], ba = p[p[xi + 1] + yi], bb = p[p[xi + 1] + yi + 1];
    const x1 = g(aa, xf, yf) + u * (g(ba, xf - 1, yf) - g(aa, xf, yf));
    const x2 = g(ab, xf, yf - 1) + u * (g(bb, xf - 1, yf - 1) - g(ab, xf, yf - 1));
    return (x1 + v * (x2 - x1)) * .7;
  }
  fbm(x, y, oct, lac = 2, gain = .5) {
    let a = 1, f = 1, s = 0, n = 0;
    for (let o = 0; o < oct; o++) { s += a * this.n(x * f, y * f); n += a; a *= gain; f *= lac }
    return s / n;
  }
}

const SEA = .42;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

// ---------------- the map ----------------
const World = {
  make(W, H, seed, type) {
    const rng = new RNG(seed), N = W * H;
    const M = {W, H, N, seed, type,
      h: new Float32Array(N), b: new Uint8Array(N), b0: new Uint8Array(N), tr: new Uint8Array(N), moist: new Float32Array(N), temp: new Float32Array(N),
      riv: new Uint8Array(N), field: new Uint8Array(N), pave: new Uint8Array(N), own: new Int32Array(N).fill(-1), bld: new Int32Array(N).fill(-1),
      fire: new Uint8Array(N), ash: new Uint16Array(N), land: new Int32Array(N), road: new Uint8Array(N), wear: new Uint8Array(N), rivers: []};
    const n1 = new Perlin(rng), n2 = new Perlin(rng), n3 = new Perlin(rng);
    // continent blobs
    const blobs = [];
    const nb = type === 'pangaea' ? 1 : type === 'archipelago' ? rng.int(9, 14) : type === 'twin' ? 2 : rng.int(3, 5);
    for (let k = 0; k < nb; k++) {
      let cx, cy;
      if (type === 'twin') { cx = k ? .73 : .27; cy = rng.range(.42, .58) }
      else if (type === 'pangaea') { cx = .5; cy = .5 }
      else { cx = rng.range(.16, .84); cy = rng.range(.18, .82) }
      const r = type === 'pangaea' ? .46 : type === 'archipelago' ? rng.range(.07, .15) : type === 'twin' ? .3 : rng.range(.17, .28);
      blobs.push([cx, cy, r]);
    }
    const sc = type === 'archipelago' ? 5.5 : 3.6;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, i = y * W + x;
      let m = 0;
      for (const [cx, cy, r] of blobs) {
        const dx = (u - cx) * W / H * .78, dy = v - cy;
        m = Math.max(m, 1 - Math.sqrt(dx * dx + dy * dy) / r);
      }
      const warp = n3.fbm(u * 3, v * 3, 2) * .35;
      const big = n1.fbm(u * sc + warp, v * sc * H / W * 1.4 + warp, 5);
      const ridge = 1 - Math.abs(n2.fbm(u * 6, v * 6, 4)) * 2;
      let e = big * .62 + clamp(m, -.4, 1) * .58 + ridge * .1;
      const edge = Math.min(u, 1 - u, v, 1 - v);
      e -= (1 - smooth(0, .09, edge)) * .7;
      M.h[i] = e;
    }
    // sea level so a set share of the world is land
    const target = type === 'archipelago' ? .33 : type === 'pangaea' ? .5 : type === 'twin' ? .42 : .43;
    const sorted = Float32Array.from(M.h).sort();
    const t = sorted[Math.floor(N * (1 - target))], lo = sorted[0], hi = sorted[N - 1];
    for (let i = 0; i < N; i++) {
      const e = M.h[i];
      M.h[i] = e < t ? SEA * (e - lo) / (t - lo) : SEA + (1 - SEA) * Math.pow((e - t) / (hi - t), 1.15);
    }
    // climate
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, u = x / W, v = y / H;
      const lat = Math.abs(v - .5) * 2;
      M.temp[i] = clamp(1.08 - lat * 1.05 + n2.fbm(u * 4 + 9, v * 4, 3) * .5 - Math.max(0, M.h[i] - SEA) * 1.05, 0, 1);
      M.moist[i] = clamp(.52 + n3.fbm(u * 4.5 + 3, v * 4.5 + 7, 4) * 1.15, 0, 1);
    }
    // wetter near the sea
    const dist = this.seaDistance(M);
    for (let i = 0; i < N; i++) if (M.h[i] >= SEA) M.moist[i] = clamp(M.moist[i] + .22 * (1 - Math.min(dist[i], 10) / 10) - .05, 0, 1);
    for (let i = 0; i < N; i++) M.b[i] = this.classify(M, i, dist[i]);
    this.makeRivers(M, rng);
    for (let i = 0; i < N; i++) {
      const b = M.b[i];
      if (M.riv[i] && (b === B.DESERT)) M.b[i] = B.SAVANNA;
      M.b0[i] = M.b[i];
      M.tr[i] = this.treesFor(M, i, n1);
    }
    this.labelLand(M);
    return M;
  },
  seaDistance(M) {
    const {W, H, N} = M, d = new Float32Array(N).fill(99), q = [];
    for (let i = 0; i < N; i++) if (M.h[i] < SEA) { d[i] = 0; q.push(i) }
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j) }
      }
    }
    return d;
  },
  classify(M, i, sd) {
    const h = M.h[i], t = M.temp[i], m = M.moist[i];
    if (h < SEA - .13) return B.DEEP;
    if (h < SEA - .035) return B.OCEAN;
    if (h < SEA) return B.SHALLOW;
    if (h > .9) return B.PEAK;
    if (h > .77) return t < .12 ? B.PEAK : B.MOUNTAIN;
    if (h > .655) return t < .16 ? B.SNOW : B.HILLS;
    if (sd <= 1 && h < SEA + .028 && t > .3) return B.BEACH;
    if (t < .16) return B.SNOW;
    if (t < .3) return m > .52 ? B.TAIGA : B.TUNDRA;
    if (t < .64) {
      if (m > .78 && h < SEA + .08) return B.SWAMP;
      if (m > .56) return B.FOREST;
      if (m < .2 && t > .5) return B.SAVANNA;
      return B.GRASS;
    }
    if (m < .3) return B.DESERT;
    if (m < .48) return B.SAVANNA;
    if (m > .8 && h < SEA + .07) return B.SWAMP;
    return m > .6 ? B.JUNGLE : B.SAVANNA;
  },
  treesFor(M, i, noise) {
    const b = M.b[i], bi = BIOMES[b];
    if (!bi.tree) return 0;
    const x = i % M.W, y = (i / M.W) | 0;
    const n = noise.fbm(x * .11 + 31, y * .11 + 17, 3) * .5 + .5 + (hash2(x, y, 5) - .5) * .35;
    switch (b) {
      case B.FOREST: case B.JUNGLE: case B.TAIGA: return n > .38 ? (n > .55 ? 3 : 2) : n > .26 ? 1 : 0;
      case B.GRASS: return n > .72 ? 2 : n > .6 ? 1 : 0;
      case B.SWAMP: return n > .45 ? 2 : n > .3 ? 1 : 0;
      case B.SAVANNA: return n > .7 ? 1 : 0;
      case B.DESERT: return hash2(x, y, 9) > .93 ? 1 : 0;
      case B.BEACH: return hash2(x, y, 9) > .82 ? 1 : 0;
      case B.TUNDRA: case B.HILLS: return n > .62 ? 1 : 0;
      case B.SNOW: return n > .7 ? 1 : 0;
      case B.MOUNTAIN: return hash2(x, y, 9) > .85 ? 1 : 0;
    }
    return 0;
  },
  makeRivers(M, rng) {
    const {W, H} = M, starts = [];
    for (let i = 0; i < M.N; i++) if ((M.b[i] === B.HILLS || M.b[i] === B.MOUNTAIN) && M.moist[i] > .45 && M.temp[i] > .15) starts.push(i);
    rng.shuffle(starts);
    const want = Math.round(W * H / 2600), used = new Uint8Array(M.N);
    for (const s of starts) {
      if (M.rivers.length >= want) break;
      if (used[s]) continue;
      const path = [s]; let i = s, ok = false;
      const seen = new Set([s]);
      for (let step = 0; step < 220; step++) {
        const x = i % W, y = (i / W) | 0;
        let best = -1, bh = 9;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
          const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
          const j = ny * W + nx; if (seen.has(j)) continue;
          const hh = M.h[j] + hash2(nx, ny, step + s) * .012 + (dx && dy ? .004 : 0);
          if (hh < bh) { bh = hh; best = j }
        }
        if (best < 0) break;
        if (M.h[best] > M.h[i] + .02) break; // stuck in a hollow
        i = best; seen.add(i); path.push(i);
        if (M.h[i] < SEA || used[i]) { ok = true; break }
      }
      if (!ok || path.length < 10) continue;
      for (const j of path) { if (M.h[j] >= SEA) { M.riv[j] = 1; used[j] = 1; const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) used[(y + dy) * W + x + dx] = 1 } }
      M.rivers.push(path);
    }
  },
  labelLand(M) {
    const {W, H, N} = M; M.land.fill(-1); let id = 0;
    M.landSize = [];
    for (let s = 0; s < N; s++) {
      if (M.land[s] >= 0 || !this.walk(M, s)) continue;
      const q = [s]; M.land[s] = id;
      for (let k = 0; k < q.length; k++) {
        const i = q[k], x = i % W, y = (i / W) | 0;
        if (x > 0 && M.land[i - 1] < 0 && this.walk(M, i - 1)) { M.land[i - 1] = id; q.push(i - 1) }
        if (x < W - 1 && M.land[i + 1] < 0 && this.walk(M, i + 1)) { M.land[i + 1] = id; q.push(i + 1) }
        if (y > 0 && M.land[i - W] < 0 && this.walk(M, i - W)) { M.land[i - W] = id; q.push(i - W) }
        if (y < H - 1 && M.land[i + W] < 0 && this.walk(M, i + W)) { M.land[i + W] = id; q.push(i + W) }
      }
      M.landSize[id] = q.length; id++;
    }
  },
  walk: (M, i) => BIOMES[M.b[i]].cost > 0,
  isWater: (M, i) => M.b[i] <= 2,
  // change a tile's ground (god powers, fire, farming)
  setBiome(M, i, b) { M.b[i] = b; M.b0[i] = b },
};

// ---------------- trees (shared by the baked layer and live sprites) ----------------
const TREE_COL = {
  round:[[70,128,58],[96,156,70]], pine:[[46,96,72],[66,122,88]], snowpine:[[56,98,84],[232,240,244]], jungle:[[38,106,56],[62,140,66]],
  acacia:[[120,140,60],[150,166,78]], cactus:[[86,150,84],[120,180,100]], palm:[[70,150,72],[110,178,84]], willow:[[76,124,84],[104,150,100]],
};
function treeSpots(x, y, n) {
  const out = [];
  const pat = n === 1 ? [[.5, .62]] : n === 2 ? [[.3, .48], [.7, .78]] : [[.28, .4], [.72, .52], [.45, .86]];
  for (let k = 0; k < n; k++) {
    const h = hash2(x, y, k + 1), h2 = hash2(x, y, k + 11);
    out.push([pat[k][0] + (h - .5) * .22, pat[k][1] + (h2 - .5) * .14, .82 + hash2(x, y, k + 21) * .36, h]);
  }
  return out;
}
function rgb(c, m) { return `rgb(${Math.round(c[0] * m)},${Math.round(c[1] * m)},${Math.round(c[2] * m)})` }
function drawTree(g, kind, x, y, s, v, noShadow) {
  const [c1, c2] = TREE_COL[kind], m = .9 + v * .2;
  if (!noShadow) { g.fillStyle = 'rgba(20,30,20,.26)'; g.beginPath(); g.ellipse(x + s * .06, y, s * (kind === 'acacia' ? .3 : .22), s * .085, 0, 0, 7); g.fill() }
  switch (kind) {
    case 'round': case 'willow': case 'jungle': {
      const r = kind === 'jungle' ? .27 : .23;
      g.fillStyle = '#6b4a2e'; g.fillRect(x - s * .03, y - s * .16, s * .06, s * .16);
      g.fillStyle = rgb(c1, m); g.beginPath();
      if (kind === 'willow') g.ellipse(x, y - s * .25, s * .21, s * .25, 0, 0, 7);
      else g.arc(x, y - s * (r + .1), s * r, 0, 7);
      g.fill();
      g.fillStyle = rgb(c2, m); g.beginPath(); g.arc(x - s * .07, y - s * (r + .16), s * r * .55, 0, 7); g.fill();
      if (kind === 'jungle') { g.fillStyle = rgb(c1, m * .8); g.beginPath(); g.arc(x + s * .12, y - s * .2, s * .12, 0, 7); g.fill() }
      break;
    }
    case 'pine': case 'snowpine': {
      g.fillStyle = '#5a3e28'; g.fillRect(x - s * .025, y - s * .1, s * .05, s * .1);
      g.fillStyle = rgb(c1, m);
      g.beginPath(); g.moveTo(x, y - s * .7); g.lineTo(x - s * .19, y - s * .08); g.lineTo(x + s * .19, y - s * .08); g.fill();
      g.fillStyle = rgb(kind === 'snowpine' ? c2 : c2, kind === 'snowpine' ? 1 : m);
      g.beginPath(); g.moveTo(x, y - s * .7); g.lineTo(x - s * .1, y - s * .4); g.lineTo(x + s * .02, y - s * .43); g.fill();
      if (kind === 'snowpine') { g.beginPath(); g.moveTo(x - s * .13, y - s * .25); g.lineTo(x - s * .02, y - s * .3); g.lineTo(x + s * .12, y - s * .24); g.lineTo(x, y - s * .22); g.fill() }
      break;
    }
    case 'acacia':
      g.strokeStyle = '#6b4a2e'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * .03, y - s * .3); g.stroke();
      g.fillStyle = rgb(c1, m); g.beginPath(); g.ellipse(x + s * .03, y - s * .36, s * .3, s * .1, 0, 0, 7); g.fill();
      g.fillStyle = rgb(c2, m); g.beginPath(); g.ellipse(x - s * .03, y - s * .4, s * .18, s * .05, 0, 0, 7); g.fill();
      break;
    case 'cactus':
      g.fillStyle = rgb(c1, m); g.beginPath(); g.roundRect(x - s * .055, y - s * .42, s * .11, s * .42, s * .05); g.fill();
      g.beginPath(); g.roundRect(x - s * .17, y - s * .3, s * .07, s * .16, s * .035); g.fill();
      g.beginPath(); g.roundRect(x + s * .1, y - s * .34, s * .07, s * .14, s * .035); g.fill();
      g.fillRect(x - s * .12, y - s * .17, s * .08, s * .04); g.fillRect(x + s * .04, y - s * .23, s * .08, s * .04);
      g.fillStyle = rgb(c2, m); g.fillRect(x - s * .03, y - s * .38, s * .025, s * .34);
      break;
    case 'palm': {
      g.strokeStyle = '#8a6a42'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * .08, y - s * .25, x + s * .04, y - s * .5); g.stroke();
      g.fillStyle = rgb(c1, m);
      for (let a = 0; a < 5; a++) { const an = a / 5 * Math.PI * 2 + v; g.beginPath(); g.ellipse(x + s * .04 + Math.cos(an) * s * .12, y - s * .5 + Math.sin(an) * s * .06, s * .14, s * .045, an, 0, 7); g.fill() }
      break;
    }
  }
}

// ---------------- terrain painter ----------------
const Terrain = {
  PX: 10,
  init(M, px) {
    this.PX = px; this.M = M;
    const W = M.W * px, H = M.H * px;
    if (this.ground) { this.ground.width = 0; this.trees.width = 0 } // free the old world's canvases now (iOS counts canvas memory)
    this.ground = mkCanvas(W, H); this.trees = mkCanvas(W, H);
    this.gctx = this.ground.getContext('2d'); this.tctx = this.trees.getContext('2d');
    // fine detail noise (tileable)
    const r = new RNG(M.seed ^ 0x55aa), dn = new Float32Array(256 * 256);
    const p = new Perlin(r);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const a = x / 256 * Math.PI * 2, b = y / 256 * Math.PI * 2;
      dn[y * 256 + x] = p.fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + Math.cos(b) * 3, 3) + p.n(Math.sin(b) * 9, x * .3) * .25;
    }
    this.dn = dn;
    this.tcol = new Float32Array(M.N * 3); this.tsh = new Float32Array(M.N);
    this.paintAll();
  },
  tileColour(i) {
    const M = this.M, b = M.b[i], x = i % M.W, y = (i / M.W) | 0;
    let c = BIOMES[b].col;
    if (b <= 2) c = M.temp[i] < .2 ? [200, 206, 200] : [214, 196, 146]; // what water fades into on the shore
    const j = (hash2(x, y, 77) - .5) * 14, mo = M.moist[i];
    let r = c[0] + j, g = c[1] + j, bb = c[2] + j * .6;
    if (b === B.GRASS || b === B.FOREST || b === B.SAVANNA) { g += (mo - .5) * 22; r -= (mo - .5) * 18 }
    if (M.ash[i] && b === B.ASH) { r = 74; g = 68; bb = 66 }
    const t = this.tcol; t[i * 3] = r; t[i * 3 + 1] = g; t[i * 3 + 2] = bb;
    // light from the top-left, worked out per tile so it blends smoothly
    const W = M.W, H = M.H, h = M.h, hx = (x < W - 1 ? h[i + 1] : h[i]) - (x > 0 ? h[i - 1] : h[i]), hy = (y < H - 1 ? h[i + W] : h[i]) - (y > 0 ? h[i - W] : h[i]);
    this.tsh[i] = 1 + (hx + hy) * 3.2;
  },
  paintAll() { const M = this.M; for (let i = 0; i < M.N; i++) this.tileColour(i); this.paint(0, 0, M.W - 1, M.H - 1); this.paintTrees(0, 0, M.W - 1, M.H - 1) },
  // repaint a box of tiles (inclusive)
  update(x0, y0, x1, y1) {
    const M = this.M;
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(M.W - 1, x1 + 1); y1 = Math.min(M.H - 1, y1 + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.tileColour(y * M.W + x);
    this.paint(x0, y0, x1, y1); this.paintTrees(x0, y0, x1, y1);
  },
  paint(x0, y0, x1, y1) { this.paintInto(this.gctx, this.PX, x0, y0, x1, y1, 0, 0) },
  // paint tiles x0..x1, y0..y1 at PX pixels per tile into ctx (offX/offY shift the output)
  paintInto(ctx, PX, x0, y0, x1, y1, offX, offY) {
    const M = this.M, W = M.W, H = M.H, h = M.h, tc = this.tcol, dn = this.dn, q = 10 / PX;
    const px0 = x0 * PX, py0 = y0 * PX, pw = (x1 - x0 + 1) * PX, ph = (y1 - y0 + 1) * PX;
    const img = ctx.createImageData(pw, ph), d = img.data;
    const field = M.field, pave = M.pave;
    let o = 0;
    for (let py = py0; py < py0 + ph; py++) {
      const fy = (py + .5) / PX - .5; let j0 = Math.floor(fy); const ty = fy - j0; let j1 = j0 + 1;
      if (j0 < 0) j0 = 0; if (j1 > H - 1) j1 = H - 1; if (j0 > H - 1) j0 = H - 1;
      for (let px = px0; px < px0 + pw; px++, o += 4) {
        const fx = (px + .5) / PX - .5; let i0 = Math.floor(fx); const tx = fx - i0; let i1 = i0 + 1;
        if (i0 < 0) i0 = 0; if (i1 > W - 1) i1 = W - 1; if (i0 > W - 1) i0 = W - 1;
        const a = j0 * W + i0, b = j0 * W + i1, c = j1 * W + i0, e = j1 * W + i1;
        const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        let det;
        if (q > .99) det = dn[(((py * q) | 0) & 255) * 256 + (((px * q) | 0) & 255)];
        else { // close-up chunks: blend the detail noise so it doesn't go blocky
          const nx = px * q, ny = py * q, ax = nx | 0, ay = ny | 0, fx2 = nx - ax, fy2 = ny - ay;
          const r0 = (ay & 255) * 256, r1 = ((ay + 1) & 255) * 256, c0 = ax & 255, c1 = (ax + 1) & 255;
          det = (dn[r0 + c0] * (1 - fx2) + dn[r0 + c1] * fx2) * (1 - fy2) + (dn[r1 + c0] * (1 - fx2) + dn[r1 + c1] * fx2) * fy2;
        }
        let H0 = h[a] * w00 + h[b] * w10 + h[c] * w01 + h[e] * w11;
        const Hd = H0 + det * .018;
        let r, g, bl;
        if (Hd < SEA) {
          const dep = SEA - Hd;
          const t1 = smooth(0, .05, dep), t2 = smooth(.05, .2, dep);
          r = lerp(lerp(70, 34, t1), 20, t2); g = lerp(lerp(150, 92, t1), 50, t2); bl = lerp(lerp(170, 140, t1), 96, t2);
          const ice = (M.temp[a] * w00 + M.temp[b] * w10 + M.temp[c] * w01 + M.temp[e] * w11);
          if (ice < .1 && dep < .06) { const k = smooth(.1, .02, ice) * .8; r = lerp(r, 214, k); g = lerp(g, 230, k); bl = lerp(bl, 240, k) }
          const wave = det * 10; r += wave; g += wave; bl += wave * 1.2;
          if (dep < .007) { const f = 1 - dep / .007; r = lerp(r, 226, f * .55); g = lerp(g, 240, f * .55); bl = lerp(bl, 236, f * .55) }
        } else {
          r = tc[a * 3] * w00 + tc[b * 3] * w10 + tc[c * 3] * w01 + tc[e * 3] * w11;
          g = tc[a * 3 + 1] * w00 + tc[b * 3 + 1] * w10 + tc[c * 3 + 1] * w01 + tc[e * 3 + 1] * w11;
          bl = tc[a * 3 + 2] * w00 + tc[b * 3 + 2] * w10 + tc[c * 3 + 2] * w01 + tc[e * 3 + 2] * w11;
          // farm fields: crisp plots with crop rows
          const tfx = (px + .5) / PX, tfy = (py + .5) / PX, fti = (tfy | 0) * W + (tfx | 0), ft = field[fti];
          if (ft) {
            const ux = tfx % 1, uy = tfy % 1;
            if (ux > .06 && ux < .94 && uy > .06 && uy < .94) {
              const row = (((fti & 1 ? ux : uy) * 7) | 0) & 1, gold = ft >= 2;
              r = gold ? (row ? 222 : 192) : (row ? 136 : 104); g = gold ? (row ? 186 : 152) : (row ? 176 : 146); bl = gold ? (row ? 96 : 70) : (row ? 76 : 62);
            } else { r = r * .82 + 20; g = g * .82 + 14; bl = bl * .82 + 6 }
          }
          // town ground: packed dirt, later cobbles, later tarmac
          const sx2 = tx * tx * (3 - 2 * tx), sy2 = ty * ty * (3 - 2 * ty);
          const pv = (pave[a] * (1 - sx2) + pave[b] * sx2) * (1 - sy2) + (pave[c] * (1 - sx2) + pave[e] * sx2) * sy2;
          if (pv > .4) {
            const k = smooth(.4, .75, pv), lvl = Math.max(pave[a], pave[b], pave[c], pave[e]);
            let pr = 172, pg = 148, pb = 112;
            if (lvl >= 2) { const st = hash2((tfx * 4) | 0, (tfy * 5) | 0, 9) * 16; pr = 160 + st; pg = 152 + st; pb = 140 + st }
            if (lvl >= 3) { // modern paving: smooth light slabs with thin seams
              const ux = (tfx * 2) % 1, uy = (tfy * 2) % 1, seam = (ux < .05 || uy < .05) ? -14 : 0, st = hash2((tfx * 2) | 0, (tfy * 2) | 0, 5) * 8;
              pr = 146 + st + seam; pg = 148 + st + seam; pb = 154 + st + seam;
            }
            r = lerp(r, pr + det * 20, k); g = lerp(g, pg + det * 20, k); bl = lerp(bl, pb + det * 20, k);
          }
          // light from the top-left
          const ts = this.tsh, hl = Hd - SEA;
          let sh = ts[a] * w00 + ts[b] * w10 + ts[c] * w01 + ts[e] * w11 + det * .09;
          // rock and snow on the heights
          const rock = smooth(.62, .8, Hd);
          if (rock > 0) { r = lerp(r, 128, rock); g = lerp(g, 120, rock); bl = lerp(bl, 112, rock) }
          const tmp = M.temp[a] * w00 + M.temp[b] * w10 + M.temp[c] * w01 + M.temp[e] * w11;
          const snow = Math.max(smooth(.82, .88, Hd + det * .05), smooth(.17, .1, tmp) * smooth(SEA, SEA + .02, Hd) * .9);
          if (snow > 0) { r = lerp(r, 238, snow); g = lerp(g, 242, snow); bl = lerp(bl, 248, snow) }
          // contour lines on hills
          if (hl > .08) { const cl = (Hd * 38) % 1; if (cl < .09) sh -= .07 * smooth(.08, .2, hl) }
          // wet sand at the waterline
          if (hl < .012) { const f = 1 - hl / .012; r = lerp(r, 196, f * .35); g = lerp(g, 178, f * .35); bl = lerp(bl, 136, f * .35) }
          r *= sh; g *= sh; bl *= sh;
          if (M.b[a] === B.LAVA || M.b[e] === B.LAVA || M.b[b] === B.LAVA || M.b[c] === B.LAVA) {
            const lv = (M.b[a] === B.LAVA ? w00 : 0) + (M.b[b] === B.LAVA ? w10 : 0) + (M.b[c] === B.LAVA ? w01 : 0) + (M.b[e] === B.LAVA ? w11 : 0);
            if (lv > .3) { const k = smooth(.3, .55, lv), crust = det > .15 ? .4 : 0; r = lerp(r, 250 - crust * 200, k); g = lerp(g, 110 + det * 160 - crust * 80, k); bl = lerp(bl, 30, k) }
          }
        }
        d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, px0 - offX, py0 - offY);
    // rivers on top
    const g = ctx;
    g.save(); g.translate(-offX, -offY); g.beginPath(); g.rect(px0, py0, pw, ph); g.clip();
    for (const path of M.rivers) {
      if (!path.some(i => { const x = i % W, y = (i / W) | 0; return x >= x0 - 2 && x <= x1 + 2 && y >= y0 - 2 && y <= y1 + 2 })) continue;
      this.strokeRiver(g, path, PX);
    }
    if (M.road) this.strokeRoads(g, PX, x0, y0, x1, y1);
    g.restore();
  },
  // roads worn in by traders, soldiers and priests: dirt tracks, then stone, then tarmac
  strokeRoads(g, PX, x0, y0, x1, y1) {
    const M = this.M, W = M.W, H = M.H, rd = M.road;
    const cx = i => (i % W + .5 + (hash2(i, 7, 1) - .5) * .3) * PX, cy = i => (((i / W) | 0) + .5 + (hash2(i, 8, 1) - .5) * .3) * PX;
    const segs = [[], [], [], []], dots = [];
    for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
      const i = y * W + x, a = rd[i]; if (!a) continue;
      const has = (dx, dy) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < W && Y < H && rd[Y * W + X] > 0 };
      let n = 0;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        if (!has(dx, dy)) continue;
        if (dx && dy && (has(dx, 0) || has(0, dy))) continue; // no little triangles
        const j = (y + dy) * W + x + dx; segs[Math.min(a, rd[j])].push([i, j]); n++;
      }
      if (!n && !has(-1, 0) && !has(0, -1) && !has(-1, -1) && !has(1, -1)) dots.push(i);
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    const look = [null, ['rgba(110,84,52,.35)', 'rgba(184,154,108,.9)', .34], ['rgba(70,64,58,.45)', '#b4aa98', .38], ['rgba(40,42,48,.55)', '#6a6e76', .42]];
    for (let pass = 0; pass < 2; pass++) for (let l = 1; l <= 3; l++) {
      if (!segs[l].length) continue;
      const [edge, fill, w] = look[l];
      g.strokeStyle = pass ? fill : edge; g.lineWidth = PX * (pass ? w : w + .14);
      g.beginPath();
      for (const [i, j] of segs[l]) { g.moveTo(cx(i), cy(i)); g.lineTo(cx(j), cy(j)) }
      g.stroke();
      if (pass && l === 3 && PX > 14) { // lane marks on tarmac when zoomed in
        g.strokeStyle = 'rgba(240,236,220,.7)'; g.lineWidth = PX * .04; g.setLineDash([PX * .16, PX * .2]); g.beginPath();
        for (const [i, j] of segs[l]) { g.moveTo(cx(i), cy(i)); g.lineTo(cx(j), cy(j)) }
        g.stroke(); g.setLineDash([]);
      }
    }
    for (const i of dots) { g.fillStyle = look[rd[i]][1]; g.beginPath(); g.arc(cx(i), cy(i), PX * .2, 0, 7); g.fill() }
  },
  strokeRiver(g, path, PX) {
    const W = this.M.W, pts = path.map(i => [(i % W + .5 + (hash2(i, 3, 3) - .5) * .4) * PX, (((i / W) | 0) + .5 + (hash2(i, 4, 3) - .5) * .4) * PX]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, col] of [[.62, 'rgba(206,190,140,.55)'], [.42, '#3a88b0'], [.18, 'rgba(140,200,226,.6)']]) {
      // draw in pieces that get wider downstream
      for (let k = 1; k < pts.length; k++) {
        const t = k / pts.length;
        g.lineWidth = PX * w * (.5 + t * .9);
        g.strokeStyle = col;
        g.beginPath();
        const p0 = pts[k - 1], p1 = pts[k], pm = k > 1 ? pts[k - 2] : p0;
        g.moveTo((pm[0] + p0[0]) / 2, (pm[1] + p0[1]) / 2);
        g.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
        g.stroke();
      }
    }
  },
  paintTrees(x0, y0, x1, y1) {
    const M = this.M, PX = this.PX, g = this.tctx;
    g.save();
    g.clearRect(x0 * PX, y0 * PX, (x1 - x0 + 1) * PX, (y1 - y0 + 1) * PX);
    g.beginPath(); g.rect(x0 * PX, y0 * PX, (x1 - x0 + 1) * PX, (y1 - y0 + 1) * PX); g.clip();
    for (let y = Math.max(0, y0 - 1); y <= Math.min(M.H - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(M.W - 1, x1 + 1); x++) {
      const i = y * M.W + x, n = M.tr[i]; if (!n || M.bld[i] >= 0) continue;
      const kind = BIOMES[M.b[i]].tree; if (!kind) continue;
      for (const [ox, oy, sz, v] of treeSpots(x, y, n)) drawTree(g, kind, (x + ox) * PX, (y + oy) * PX, PX * sz, v);
    }
    g.restore();
  },
};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
