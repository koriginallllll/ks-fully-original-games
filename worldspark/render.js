'use strict';
// ===== Worldspark renderer: camera, map layers, people, effects, labels =====
const Ren = {
  cv: null, g: null, dpr: 1, w: 0, h: 0,
  cam: {x: 0, y: 0, z: 6}, mode: 'realm', parts: [], clouds: [], time: 0,
  showLabels: true, sel: null, brush: null, shake: 0,

  init(cv) {
    this.cv = cv; this.g = cv.getContext('2d');
    this.ov = mkCanvas(8, 8); this.ovg = this.ov.getContext('2d');
    this.rows = [];
    this.resize();
  },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr; this.w = innerWidth; this.h = innerHeight;
    this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.h * dpr);
    this.cv.style.width = this.w + 'px'; this.cv.style.height = this.h + 'px';
  },
  newWorld() {
    const M = Sim.S.M;
    this.ov.width = M.W; this.ov.height = M.H;
    this.ovImg = this.ovg.createImageData(M.W, M.H);
    this.borders = new Map(); Sim.overlayDirty = true; for (const e of this.hi.values()) e.c.width = 0; this.hi.clear(); this.planes = [];
    this.parts.length = 0;
    this.fit();
    const rng = new RNG(M.seed ^ 77);
    this.clouds = Array.from({length: Math.round(M.W * M.H / 2200)}, () => ({x: rng.range(0, M.W), y: rng.range(0, M.H), s: rng.range(5, 11), v: rng.range(.15, .35), k: rng.int(0, 5)}));
    if (!this.cloudSprites) this.cloudSprites = this.makeClouds();
  },
  padT: 56, padB: 0, // screen space taken by the top bar and the dock
  fitZ() { const M = Sim.S.M; return Math.min(this.w / M.W, (this.h - this.padT - this.padB) / M.H) },
  fit() {
    const M = Sim.S.M;
    this.minZ = this.fitZ() * .96;
    this.cam.z = this.minZ * 1.04;
    // tall phone screens: fill the height instead of showing a tiny strip of world
    if (this.h > this.w * 1.15) this.cam.z = Math.max(this.cam.z, (this.h - this.padT - this.padB) * .8 / M.H);
    this.cam.x = M.W / 2; this.cam.y = M.H / 2 + (this.padB - this.padT) / 2 / this.cam.z;
    this.clampCam();
  },
  clampCam() {
    const M = Sim.S.M, c = this.cam;
    c.z = clamp(c.z, this.minZ * .8, 64);
    const hw = this.w / 2 / c.z, hh = this.h / 2 / c.z;
    c.x = hw * 2 >= M.W ? M.W / 2 : clamp(c.x, hw - 2, M.W - hw + 2);
    const pt = this.padT / c.z, pb = this.padB / c.z;
    c.y = hh * 2 - pt - pb >= M.H ? M.H / 2 + (pb - pt) / 2 : clamp(c.y, hh - 2 - pt, M.H - hh + 2 + pb);
  },
  toWorld(sx, sy) { const c = this.cam; return [(sx - this.w / 2) / c.z + c.x, (sy - this.h / 2) / c.z + c.y] },
  toScreen(wx, wy) { const c = this.cam; return [(wx - c.x) * c.z + this.w / 2, (wy - c.y) * c.z + this.h / 2] },

  // ---------------- overlay (territory colours) ----------------
  colourFor(s) {
    if (!s) return null;
    switch (this.mode) {
      case 'realm': { const k = Sim.K(s.k); return k ? rgbOf(k.col) : null }
      case 'faith': { const r = Sim.RL(s.rel); return r ? rgbOf(r.col) : [90, 90, 90] }
      case 'tongue': { const L = Sim.LG(s.lang); return L ? this.langCol(L) : null }
      case 'people': return rgbOf(RACES[s.race].col);
      case 'era': { const k = Sim.K(s.k); return k ? rgbOf(ERAS[k.era].col) : null }
    }
    return null;
  },
  langCol(L) {
    if (L._c) return L._c;
    const base = {hearth: 28, moss: 105, ember: 6, tide: 186, stone: 40, sky: 220, glim: 270, tusk: 24}[L.race] || 0;
    const h = (base + ((L.id * 47) % 50) - 25 + 360) % 360, l = .5 + ((L.depth || 0) % 3) * .08;
    return L._c = hsl2rgb(h, .62, l);
  },
  rebuildOverlay() {
    const S = Sim.S, M = S.M, d = this.ovImg.data, own = M.own, alpha = this.mode === 'realm' ? 74 : 120;
    const cols = new Map();
    for (const s of S.setts) cols.set(s.id, this.colourFor(s));
    for (let i = 0, o = 0; i < M.N; i++, o += 4) {
      const c = own[i] >= 0 ? cols.get(own[i]) : null;
      if (c && this.mode !== 'none') { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = alpha } else d[o + 3] = 0;
    }
    this.ovg.putImageData(this.ovImg, 0, 0);
    // borders between kingdoms (marching squares with tile centres as corners)
    const W = M.W, H = M.H, kOf = new Int32Array(M.N).fill(-1);
    const setK = new Map(); for (const s of S.setts) setK.set(s.id, s.k);
    for (let i = 0; i < M.N; i++) if (own[i] >= 0) kOf[i] = setK.get(own[i]) ?? -1;
    const paths = new Map(), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : kOf[y * W + x];
    for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
      const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), e = at(x, y + 1);
      if (a === b && b === c && c === e) continue;
      for (const k of new Set([a, b, c, e])) {
        if (k < 0) continue;
        const m = (a === k ? 8 : 0) | (b === k ? 4 : 0) | (c === k ? 2 : 0) | (e === k ? 1 : 0);
        let p = paths.get(k); if (!p) paths.set(k, p = new Path2D());
        const T = [x + 1, y + .5], Rr = [x + 1.5, y + 1], Bm = [x + 1, y + 1.5], L = [x + .5, y + 1];
        const seg = (p1, p2) => { p.moveTo(p1[0], p1[1]); p.lineTo(p2[0], p2[1]) };
        switch (m) {
          case 1: case 14: seg(L, Bm); break; case 2: case 13: seg(Bm, Rr); break; case 3: case 12: seg(L, Rr); break;
          case 4: case 11: seg(T, Rr); break; case 6: case 9: seg(T, Bm); break; case 7: case 8: seg(L, T); break;
          case 5: seg(L, T); seg(Bm, Rr); break; case 10: seg(T, Rr); seg(L, Bm); break;
        }
      }
    }
    this.borders = paths;
    // kingdom label spots
    for (const k of S.kings) {
      let sx = 0, sy = 0, n = 0;
      for (const s of S.setts) if (s.k === k.id) { const w = 1 + s.pop; sx += s.x * w; sy += s.y * w; n += w }
      k._lx = n ? sx / n + .5 : -1; k._ly = n ? sy / n : -1;
    }
    Sim.overlayDirty = false;
  },

  // ---------------- terrain repaint of changed chunks ----------------
  flushTerrain(max) {
    const d = Sim.dirty; if (!d) return;
    let n = 0;
    for (let c = 0; c < d.length && n < max; c++) {
      if (!d[c]) continue;
      d[c] = 0; n++;
      const cx = (c % Sim.chunkW) * 16, cy = ((c / Sim.chunkW) | 0) * 16;
      Terrain.update(cx, cy, cx + 15, cy + 15);
      // neighbouring hi-res chunks share edge pixels, so refresh those too
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const e = this.hi.get(c + dy * Sim.chunkW + dx); if (e) e.stale = 1 }
    }
  },
  // sharp ground for close zoom: 16x16 tile chunks painted at a high resolution
  hi: new Map(), HPX: 28,
  hiReady(x0, y0, x1, y1) {
    const cw = Sim.chunkW;
    for (let cy = y0 >> 4; cy <= y1 >> 4; cy++) for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) { const e = this.hi.get(cy * cw + cx); if (!e || !e.ok) return false }
    return true;
  },
  drawHi(g, x0, y0, x1, y1, z, ox, oy, dpr) {
    const cw = Sim.chunkW, HPX = this.HPX, M = Sim.S.M;
    const c0 = x0 >> 4, c1 = x1 >> 4, r0 = y0 >> 4, r1 = y1 >> 4;
    const t0 = performance.now(); let work = 0;
    g.setTransform(dpr * z / HPX, 0, 0, dpr * z / HPX, dpr * ox, dpr * oy);
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const key = cy * cw + cx;
      let e = this.hi.get(key);
      if ((!e || e.stale) && (work < 1 || performance.now() - t0 < 7)) {
        work++;
        if (!e) { e = {c: mkCanvas(16 * HPX, 16 * HPX)}; e.g = e.c.getContext('2d'); this.hi.set(key, e) }
        const tx1 = Math.min(M.W - 1, cx * 16 + 15), ty1 = Math.min(M.H - 1, cy * 16 + 15);
        Terrain.paintInto(e.g, HPX, cx * 16, cy * 16, tx1, ty1, cx * 16 * HPX, cy * 16 * HPX);
        e.stale = 0; e.ok = 1;
      }
      if (e && e.ok) { e.t = this.time; g.drawImage(e.c, cx * 16 * HPX, cy * 16 * HPX) }
    }
    const keep = Math.max(40, (c1 - c0 + 1) * (r1 - r0 + 1) + 12);
    if (this.hi.size > keep) { // forget the ones we haven't looked at for a while
      const old = [...this.hi.entries()].sort((a, b) => a[1].t - b[1].t);
      for (let k = 0; k < old.length - keep + 8; k++) if (old[k][1].t < this.time) { old[k][1].c.width = 0; this.hi.delete(old[k][0]) } // width 0 frees it right away on iOS
    }
  },

  // ---------------- frame ----------------
  frame(dt) {
    const S = Sim.S; if (!S) return;
    this.time += dt;
    const g = this.g, dpr = this.dpr, c = this.cam, M = S.M, PX = Terrain.PX;
    if (Sim.overlayDirty && (!this._ovT || this.time - this._ovT > .5)) { this._ovT = this.time; this.rebuildOverlay() }
    this.flushTerrain(3);
    let shx = 0, shy = 0;
    if (this.shake > 0) { this.shake -= dt; shx = (Math.random() - .5) * 10 * this.shake; shy = (Math.random() - .5) * 10 * this.shake }
    const z = c.z, ox = this.w / 2 - c.x * z + shx, oy = this.h / 2 - c.y * z + shy;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#163458'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = z * dpr > PX * 1.2 ? 'low' : 'high'; // 'high' only helps when shrinking; blowing up big images with it is very slow (iPad)
    // visible tiles
    const x0 = Math.max(0, Math.floor(-ox / z) - 1), y0 = Math.max(0, Math.floor(-oy / z) - 1);
    const x1 = Math.min(M.W - 1, Math.ceil((this.w - ox) / z) + 1), y1 = Math.min(M.H - 1, Math.ceil((this.h - oy) / z) + 2);
    this.vis = [x0, y0, x1, y1];
    // ground
    g.setTransform(dpr * z / PX, 0, 0, dpr * z / PX, dpr * ox, dpr * oy);
    const sx = x0 * PX, sy = y0 * PX, sw = (x1 - x0 + 1) * PX, sh = (y1 - y0 + 1) * PX;
    const hiOn = z * dpr >= 20;
    if (!hiOn || !this.hiReady(x0, y0, x1, y1)) g.drawImage(Terrain.ground, sx, sy, sw, sh, sx, sy, sw, sh); // the sharp chunks cover it when they're all there
    if (hiOn) this.drawHi(g, x0, y0, x1, y1, z, ox, oy, dpr);
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy);
    this.drawWater(g, x0, y0, x1, y1, z);
    // territory
    // (realm colours fade out up close, where the border lines are enough; saves a full-screen layer)
    const ova = this.mode === 'none' ? 0 : this.mode === 'realm' ? clamp(1.3 - z / 22, .28, 1) * clamp((30 - z) / 10, 0, 1) : clamp(1.4 - z / 30, .5, 1);
    if (ova > .01) { g.globalAlpha = ova; g.drawImage(this.ov, 0, 0, M.W, M.H); g.globalAlpha = 1 }
    // trees
    const liveTrees = z * dpr >= 15;
    if (!liveTrees) { g.setTransform(dpr * z / PX, 0, 0, dpr * z / PX, dpr * ox, dpr * oy); g.drawImage(Terrain.trees, sx, sy, sw, sh, sx, sy, sw, sh); g.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy) }
    // borders
    if (this.borders.size) {
      const lw = Math.max(1.2, Math.min(3.2, z * .16)) / z;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = lw * 2.2; g.strokeStyle = 'rgba(10,14,24,.35)';
      for (const [, p] of this.borders) g.stroke(p);
      g.lineWidth = lw;
      for (const [k, p] of this.borders) { const K = Sim.K(k); if (!K) continue; g.strokeStyle = K.col; g.stroke(p) }
    }
    // things, sorted by row
    const sb = Spr.setScale(z * dpr);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const rows = this.rows;
    for (let y = y0; y <= y1 + 3; y++) (rows[y] || (rows[y] = [])).length = 0;
    for (const b of S.blds) if (b.x >= x0 - 1 && b.x <= x1 + 1 && b.y >= y0 && b.y <= y1 + 2) rows[b.y] && rows[b.y].push(b);
    const dots = z < 6.5;
    if (!dots) for (const u of S.units) { if (u.a === DRAKE && u.r < 0) continue; const ry = u.y | 0; if (u.x >= x0 - 2 && u.x <= x1 + 2 && ry >= y0 && ry <= y1 + 3) (rows[ry] || (rows[ry] = [])).push(u) }
    for (let y = y0; y <= y1 + 3; y++) {
      if (liveTrees && y <= y1) this.drawTreeRow(g, y, x0, x1, ox, oy, z, dpr);
      const r = rows[y]; if (!r || !r.length) continue;
      for (const o of r) { if (o.type) this.drawBuilding(g, o, ox, oy, z, dpr); else this.drawUnit(g, o, ox, oy, z, dpr) }
    }
    if (dots) this.drawDots(g, ox, oy, z, dpr, x0, y0, x1, y1);
    // fire, weather, effects
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawFires(g, ox, oy, z, x0, y0, x1, y1);
    this.drawWeather(g, ox, oy, z);
    this.drawParts(g, ox, oy, z, dt);
    this.drawPlanes(g, ox, oy, z, dt);
    if (!dots) this.drawBosses(g, ox, oy, z, dpr, x0, y0, x1, y1, true);
    this.drawEpoch(g, ox, oy, z, x0, y0, x1, y1);
    if (z < 9) this.drawClouds(g, ox, oy, z, dt);
    if (this.showLabels) this.drawLabels(g, ox, oy, z);
    if (dots) this.drawBosses(g, ox, oy, z, dpr, x0, y0, x1, y1, false); // above the labels when zoomed out, so they're easy to find
    if (z >= 11) this.drawBubbles(g, ox, oy, z);
    this.drawSel(g, ox, oy, z);
  },
  // the mood of the current world epoch: tint, night with lamps, red moon, snow or ash
  drawEpoch(g, ox, oy, z, x0, y0, x1, y1) {
    if (typeof Ages === 'undefined') return;
    const E = Ages.cur(), t = this.time, W = this.w, H = this.h;
    if (E.tint) { g.fillStyle = E.tint; g.fillRect(0, 0, W, H) }
    if (E.dark) {
      if (E.red) { g.fillStyle = 'rgba(150,30,20,.16)'; g.fillRect(0, 0, W, H) }
      g.fillStyle = E.red ? `rgba(40,6,14,${E.dark})` : `rgba(12,16,42,${E.dark})`; g.fillRect(0, 0, W, H);
      if (z >= 2.5) { // lamps in the towns
        g.globalCompositeOperation = 'lighter';
        for (const b of Sim.S.blds) {
          if (b.prog < 1 || b.x < x0 - 1 || b.x > x1 + 1 || b.y < y0 - 1 || b.y > y1 + 2) continue;
          const x = (b.x + .5) * z + ox, y = (b.y + .55) * z + oy, f = .85 + .15 * Math.sin(t * 3 + b.id);
          g.fillStyle = `rgba(255,160,60,${.13 * E.dark / .46})`; g.beginPath(); g.arc(x, y, z * .75 * f, 0, 7); g.fill();
          if (z >= 7) { g.fillStyle = `rgba(255,205,120,${.7 * E.dark / .46})`; g.beginPath(); g.arc(x - z * .08, y - z * .15, Math.max(1, z * .045), 0, 7); g.fill() }
        }
        g.globalCompositeOperation = 'source-over';
      }
    }
    if (E.red) { // the red moon
      const mx = W - 80, my = 150, r = 24;
      g.fillStyle = 'rgba(200,69,46,.14)'; g.beginPath(); g.arc(mx, my, r * 2, 0, 7); g.fill();
      g.fillStyle = '#c8452e'; g.strokeStyle = '#2b2018'; g.lineWidth = 2.5; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#9a2e22'; for (const [dx, dy, rr] of [[-8, -6, 6], [7, 5, 4], [-2, 10, 3.5], [9, -9, 3]]) { g.beginPath(); g.arc(mx + dx, my + dy, rr, 0, 7); g.fill() }
    }
    if (E.snow || E.ashy) { // falling flakes, in screen space
      g.fillStyle = E.snow ? 'rgba(255,255,255,.8)' : 'rgba(70,64,60,.55)';
      g.beginPath();
      for (let k = 0; k < 110; k++) {
        const h1 = hash2(k, 1, 5), h2 = hash2(k, 2, 5), h3 = hash2(k, 3, 5), sp = 18 + h3 * 26;
        const x = ((h1 * W + t * (8 + h2 * 14) + Math.sin(t + k) * 6) % W + W) % W, y = (h2 * H + t * sp) % H, r = 1 + h3 * 1.8;
        g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
      }
      g.fill();
    }
  },
  // planes over realms that learned to fly (just for show)
  planes: [],
  drawPlanes(g, ox, oy, z, dt) {
    const S = Sim.S, P = this.planes, sp = typeof UI !== 'undefined' ? Math.min(UI.speed, 2) : 1;
    if ((this._plT = (this._plT || 0) - dt) <= 0) {
      this._plT = 2;
      for (let n = P.length - 1; n >= 0; n--) { const k = Sim.K(P[n].k); if (!k || !k.flags.flight) P.splice(n, 1) }
      for (const k of S.kings) {
        if (!k.flags.flight) continue;
        const have = P.filter(p => p.k === k.id).length, want = Math.min(4, 1 + Math.floor(k.nset / 3));
        if (have < want) { const ss = S.setts.filter(s => s.k === k.id); if (ss.length) { const s = ss[(Math.random() * ss.length) | 0]; P.push({k: k.id, x: s.x + .5, y: s.y + .5, tx: s.x + .5, ty: s.y + .5, trail: []}) } }
      }
    }
    if (!P.length) return;
    for (const p of P) {
      const k = Sim.K(p.k); if (!k) continue;
      let dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d < .5) { // pick the next town to fly to
        const ss = S.setts.filter(s => s.k === k.id && Math.hypot(s.x - p.x, s.y - p.y) > 8);
        if (ss.length && Math.random() < .8) { const s = ss[(Math.random() * ss.length) | 0]; p.tx = s.x + .5; p.ty = s.y + .5 }
        else { p.tx = clamp(p.x + (Math.random() - .5) * 60, 2, S.M.W - 2); p.ty = clamp(p.y + (Math.random() - .5) * 40, 2, S.M.H - 2) }
        dx = p.tx - p.x; dy = p.ty - p.y; d = Math.hypot(dx, dy) || 1;
      }
      const v = (vtOf(k.era) >= 7 ? 9 : 5.5) * sp * dt;
      p.a = Math.atan2(dy, dx); p.x += dx / d * Math.min(v, d); p.y += dy / d * Math.min(v, d);
      const tl = p.trail.length;
      if (!tl || Math.hypot(p.x - p.trail[tl - 2], p.y - p.trail[tl - 1]) > .35) { p.trail.push(p.x, p.y); if (p.trail.length > 20) p.trail.splice(0, 2) }
      const X = p.x * z + ox, Y = p.y * z + oy, sz = Math.max(z * 1.7, 36);
      if (X < -60 || Y < -60 || X > this.w + 60 || Y > this.h + 60) continue;
      // trail
      if (p.trail.length > 4) {
        g.lineCap = 'round'; g.lineWidth = Math.max(1.5, sz * .07);
        const tr = p.trail, n2 = tr.length / 2;
        for (let n = 1; n < n2; n++) { // fading contrail
          g.strokeStyle = `rgba(255,255,255,${(n / n2) * (vtOf(k.era) >= 7 ? .6 : .35)})`; g.beginPath();
          g.moveTo(tr[n * 2 - 2] * z + ox - Math.cos(p.a) * sz * .4, tr[n * 2 - 1] * z + oy - Math.sin(p.a) * sz * .4);
          g.lineTo(tr[n * 2] * z + ox - Math.cos(p.a) * sz * .4, tr[n * 2 + 1] * z + oy - Math.sin(p.a) * sz * .4); g.stroke();
        }
      }
      // shadow on the ground, then the plane
      g.save(); g.translate(X + sz * .5, Y + sz * 1.1); g.rotate(p.a); g.scale(sz, sz * .9); g.globalAlpha = .22; g.fillStyle = '#0a1020';
      g.beginPath(); g.ellipse(0, 0, .42, .07, 0, 0, 7); g.fill(); g.fillRect(-.06, -.34, .14, .68); g.restore();
      g.save(); g.translate(X, Y); g.rotate(p.a); g.scale(sz, sz); drawPlane(g, k.col, vtOf(k.era), false); g.restore();
    }
  },
  drawWater(g, x0, y0, x1, y1, z) {
    if (z < 7) return;
    const M = Sim.S.M, t = this.time;
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2 / z;
    g.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * M.W + x; if (M.b[i] > 2) continue;
      const h = hash2(x, y, 31); if (h > .16) continue;
      const a = Math.sin(t * 1.3 + h * 60);
      if (a < .3) continue;
      const px = x + hash2(x, y, 32), py = y + hash2(x, y, 33), l = .25 * a;
      g.moveTo(px - l, py); g.quadraticCurveTo(px, py - .08, px + l, py);
    }
    g.stroke();
  },
  drawTreeRow(g, y, x0, x1, ox, oy, z, dpr) {
    const M = Sim.S.M;
    for (let x = x0; x <= x1; x++) {
      const i = y * M.W + x, n = M.tr[i]; if (!n || M.bld[i] >= 0) continue;
      const kind = BIOMES[M.b[i]].tree; if (!kind) continue;
      for (const [tx, ty, s, v] of treeSpots(x, y, n)) {
        const vb = (v * 4) | 0, sz = Math.round(s * 4) / 4;
        const e = Spr.get('t' + kind + vb + sz, [-.45 * sz, -.9 * sz, .9 * sz, 1], gg => drawTree(gg, kind, 0, 0, sz, vb / 4 + .1, 1), [sz * .06, 0, sz * (kind === 'acacia' ? .3 : .22), sz * .085, 'rgba(30,40,20,.26)']);
        Spr.draw(g, e, ((x + tx) * z + ox) * dpr, ((y + ty) * z + oy) * dpr);
      }
    }
  },
  drawBuilding(g, b, ox, oy, z, dpr) {
    const s = Sim.ST(b.s); if (!s) return;
    const k = Sim.K(s.k), col = k ? k.col : '#999', race = RACES[s.race].id;
    let extra = null, key = 'b' + b.type + b.tier + race + col;
    if (b.type === 'temple') { const r = Sim.RL(s.rel); extra = {c: r ? r.col : '#ffd34a', s: r ? r.sym : 'sun'}; key += extra.c + extra.s }
    if (b.type === 'wonder') { extra = {w: b.wonder || 0}; key += extra.w }
    const box = BUILD_BOX[b.type];
    const e = Spr.get(key, box, gg => drawBuilding(gg, b.type, b.tier, race, col, extra), [.05, -.03, .5, .12]); if (!e) return;
    const f = Spr.sb / e.s, ax = e.ax * f, ay = e.ay * f, cw = e.c.width * f, ch = e.c.height * f;
    const X = Math.round(((b.x + .5) * z + ox) * dpr - ax), Y = Math.round(((b.y + .95) * z + oy) * dpr - ay);
    if (b.prog < 1) {
      const p = Math.max(.08, b.prog), h = e.c.height, cut = Math.round(h * (1 - p));
      g.globalAlpha = .35; g.drawImage(e.c, X, Y, cw, ch); g.globalAlpha = 1;
      if (h - cut > 0) g.drawImage(e.c, 0, cut, e.c.width, h - cut, X, Y + cut * f, cw, (h - cut) * f);
      // scaffold
      g.strokeStyle = '#8a6a42'; g.lineWidth = Math.max(1, z * dpr * .03);
      const x0 = X + ax - z * dpr * .35, x1 = X + ax + z * dpr * .35, yb = Y + ay, yt = Y + cut * f;
      g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, yt); g.moveTo(x1, yb); g.lineTo(x1, yt); g.moveTo(x0, (yb + yt) / 2); g.lineTo(x1, (yb + yt) / 2); g.stroke();
    } else if (f === 1) g.drawImage(e.c, X, Y); else g.drawImage(e.c, X, Y, cw, ch);
    if (b.hp < b.mhp * .5 && (this.time * 3 + b.id) % 1 < .5) { g.fillStyle = 'rgba(60,60,60,.35)'; g.beginPath(); g.arc(X + ax, Y + ay - z * dpr * .6, z * dpr * .2, 0, 7); g.fill() }
    if ((b.type === 'factory' || (b.type === 'house' && vtOf(b.tier) === 5) || b.type === 'forge') && b.prog >= 1 && Math.random() < .03) this.parts.push({t: 'smoke', x: b.x + .5 + (b.type === 'factory' ? .39 : .18), y: b.y + .95 - (b.type === 'factory' ? 1.15 : .9), life: 2.4, max: 2.4, vy: -.35});
  },
  // what a person holds right now: [art, material colour, legendary]
  unitItem(u) {
    if (u.carry && u.st !== 'work') return [u.ct === 'food' ? 'food' : u.ct === 'wood' ? 'wood' : u.ct === 'stone' ? 'stone' : 'gold', '', 0];
    const it = Gear.hand(u); if (!it) return [null, '', 0];
    const K = Gear.K(it); if (!K) return [null, '', 0];
    return [K.art, K.fixed ? '' : MATS[Gear.mat(it)].col, Gear.q(it) === 4 ? 1 : 0];
  },
  drawUnit(g, u, ox, oy, z, dpr) {
    const flip = u.dir < 0;
    let bob = 0, frame = 0;
    if (u.mv || u.fly) { const ph = (this.time * 6 + u.id) % 2; frame = ph < 1 ? 0 : 1; bob = frame ? .03 : 0 }
    if (u.st === 'work' && (u.wk === 'chop' || u.wk === 'mine' || u.wk === 'build')) { frame = ((this.time * 4 + u.id) % 2) < 1 ? 0 : 1 }
    let e, X = (u.x * z + ox) * dpr, Y = ((u.y - bob - (u.fly ? Math.sin(u.fly * 3.4) * .8 : 0)) * z + oy) * dpr;
    if (u.r < 0) {
      if (u.a === TITAN) return this.drawTitan(g, u, X, Y, z, dpr, frame, flip);
      if (u.a === DRAKE) return this.drawDrake(g, u, (u.x * z + ox) * dpr, (u.y * z + oy) * dpr, z, dpr);
      e = Spr.get('a' + u.a + frame + flip, [-.35, -.65, .7, .75], gg => drawAnimal(gg, u.a, frame, flip), [0, 0, .2, .06]);
    } else {
      const k = u.k && Sim.K(u.k), child = u.age < u.adult;
      const cloth = u.band ? '#5e4a40' : k ? k.col : RACES[u.r].cloth;
      const [item, mc, leg] = child ? [null, '', 0] : this.unitItem(u);
      const hK = !child && u.hm ? Gear.K(u.hm) : null, aK = !child && u.ar ? Gear.K(u.ar) : null;
      const helm = hK ? hK.art : null, arm = aK ? aK.art : null;
      const boat = Sim.onWater(u) && !RACES[u.r].swim && Sim.walkMode(u) >= 1; // only peoples who learned Sailing have boats; the rest swim
      const crown = u.job === 'leader';
      if (!boat && u.job === 'warrior' && k && k.flags.tanks && u.id % 3 === 0) {
        const vt = vtOf(k.era), et = Spr.get('tank' + k.col + vt + flip + frame, [-.5, -.5, 1, .6], gg => drawTank(gg, k.col, vt, flip, frame), [0, .01, .42, .08]);
        if (u.hurt > 0) g.globalAlpha = .6;
        Spr.draw(g, et, X, Y); g.globalAlpha = 1;
        return;
      }
      const key = 'p' + u.r + cloth + item + mc + leg + (child ? 1 : 0) + frame + flip + helm + arm + (boat ? 1 : 0) + (crown ? 1 : 0) + (u.hero ? 1 : 0) + (u.band ? 1 : 0);
      e = Spr.get(key, [-.4, -.98, .8, 1.08], gg => drawPerson(gg, u.r, {cloth, item, mc, leg, child, frame, flip, helm, arm, boat, crown, hero: u.hero, bandit: u.band}), boat ? null : [0, 0, .2, .065]);
      if (!e) return;
      if (boat) {
        const era = k ? vtOf(k.era) : 0, eb = Spr.get('boat' + era + cloth + flip, [-.5, -.85, 1, .95], gg => drawBoat(gg, era, cloth, flip), [0, .02, .42, .08, 'rgba(255,255,255,.35)']);
        Spr.draw(g, e, X, Y + z * dpr * .1);
        Spr.draw(g, eb, X, Y + z * dpr * .06);
        return;
      }
      if (Sim.onWater(u)) { // swimming
        const f = Spr.sb / e.s;
        g.save(); g.beginPath(); g.rect(X - e.ax * f, Y - e.ay * f, e.c.width * f, e.ay * f - z * dpr * .22); g.clip();
        Spr.draw(g, e, X, Y + z * dpr * .2); g.restore();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = dpr; g.beginPath(); g.ellipse(X, Y - z * dpr * .03, z * dpr * .2, z * dpr * .06, 0, 0, 7); g.stroke();
        return;
      }
    }
    if (u.hurt > 0) { g.globalAlpha = .55 }
    Spr.draw(g, e, X, Y);
    g.globalAlpha = 1;
    if (u.hurt > 0) { g.fillStyle = 'rgba(255,80,60,.35)'; g.beginPath(); g.arc(X, Y - z * dpr * .35, z * dpr * .22, 0, 7); g.fill() }
    if (u.tr.includes('blessed') || u.hero) { g.fillStyle = 'rgba(255,220,110,.22)'; g.beginPath(); g.arc(X, Y - z * dpr * .35, z * dpr * .38, 0, 7); g.fill() }
    if (u.tr.includes('cursed') || u.mad) { g.fillStyle = 'rgba(150,60,200,.25)'; g.beginPath(); g.arc(X, Y - z * dpr * .35, z * dpr * .36, 0, 7); g.fill() }
    if (u.sick) { g.fillStyle = 'rgba(120,200,60,.6)'; g.beginPath(); g.arc(X + z * dpr * .15, Y - z * dpr * (.7 + ((this.time + u.id) % 1) * .3), z * dpr * .05, 0, 7); g.fill() }
    if (u.hp < u.mhp && u.st === 'fight' && z >= 10) {
      const w = z * dpr * .5, h = Math.max(2, z * dpr * .06), yy = Y - z * dpr * 1.0;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X - w / 2, yy, w, h); g.fillStyle = u.hp / u.mhp > .5 ? '#6fe08a' : '#ff6a4a'; g.fillRect(X - w / 2, yy, w * Math.max(0, u.hp / u.mhp), h);
    }
  },
  drawBosses(g, ox, oy, z, dpr, x0, y0, x1, y1, fliersOnly) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const u of Sim.S.units) if (u.r < 0 && !u.dead && ANIMALS[u.a].boss && (!fliersOnly || ANIMALS[u.a].flier) && u.x >= x0 - 3 && u.x <= x1 + 3 && u.y >= y0 && u.y <= y1 + 4) this.drawUnit(g, u, ox, oy, z, dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  },
  drawDrake(g, u, X, Y, z, dpr) {
    const s = Math.max(z, 9) * dpr, fl = (this.time * 4 + u.id * .37) % 2 < 1 ? 0 : 1, flip = u.dir < 0, H = (2.1 + Math.sin(this.time * 2.2 + u.id) * .12) * s;
    g.fillStyle = 'rgba(20,16,12,.22)'; g.beginPath(); g.ellipse(X, Y, s * .8, s * .18, 0, 0, 7); g.fill();
    if (z >= 9) { const e = Spr.get('dr' + fl + flip, [-1.75, -1.5, 3.5, 2.45], gg => drawAnimal(gg, u.a, fl, flip)); Spr.draw(g, e, X, Y - H) }
    else { g.save(); g.translate(X, Y - H); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; drawAnimal(g, u.a, fl, flip); g.restore() }
    if (u.hurt > 0) { g.fillStyle = 'rgba(255,80,60,.18)'; g.beginPath(); g.ellipse(X, Y - H, s * 1.1, s * .7, 0, 0, 7); g.fill() }
    if (u.hp < u.mhp) {
      const w = Math.max(40 * dpr, s * 1.6), h = Math.max(4 * dpr, s * .12), yy = Y - H - s * 1.5 - h;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(X - w / 2 - dpr, yy - dpr, w + 2 * dpr, h + 2 * dpr);
      g.fillStyle = '#ff6a4a'; g.fillRect(X - w / 2, yy, w * Math.max(0, u.hp / u.mhp), h);
    }
  },
  drawTitan(g, u, X, Y, z, dpr, frame, flip) {
    const s = Math.max(z, 9) * dpr; // stays big enough to spot when zoomed out
    g.fillStyle = 'rgba(30,22,14,.3)'; g.beginPath(); g.ellipse(X, Y, s * .95, s * .22, 0, 0, 7); g.fill();
    if (z >= 9) { const e = Spr.get('ti' + frame + flip, [-1.3, -2.35, 2.6, 2.6], gg => drawAnimal(gg, u.a, frame, flip)); Spr.draw(g, e, X, Y) }
    else { g.save(); g.translate(X, Y); g.scale(s, s); g.lineJoin = g.lineCap = 'round'; drawAnimal(g, u.a, frame, flip); g.restore() }
    if (u.hurt > 0) { g.fillStyle = 'rgba(255,80,60,.3)'; g.beginPath(); g.ellipse(X, Y - s * 1.2, s * .9, s * 1.1, 0, 0, 7); g.fill() }
    if (u.hp < u.mhp) {
      const w = Math.max(40 * dpr, s * 1.6), h = Math.max(4 * dpr, s * .12), yy = Y - s * 2.38 - h;
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(X - w / 2 - dpr, yy - dpr, w + 2 * dpr, h + 2 * dpr);
      g.fillStyle = '#ff6a4a'; g.fillRect(X - w / 2, yy, w * Math.max(0, u.hp / u.mhp), h);
    }
  },
  drawDots(g, ox, oy, z, dpr, x0, y0, x1, y1) {
    const r = Math.max(1.2, z * .32) * dpr, groups = new Map(); // one fill per colour
    for (const u of Sim.S.units) {
      if (u.dead || u.x < x0 || u.x > x1 + 1 || u.y < y0 || u.y > y1 + 1 || (u.r < 0 && ANIMALS[u.a].boss)) continue;
      const k = u.k && Sim.K(u.k);
      const col = u.r < 0 ? (ANIMALS[u.a].prey ? '#f4f0e6' : '#6c7680') : k ? k.col : RACES[u.r].col;
      let p = groups.get(col); if (!p) { p = new Path2D(); groups.set(col, p) }
      p.rect((u.x * z + ox) * dpr - r / 2, ((u.y - .2) * z + oy) * dpr - r / 2, r, r);
    }
    for (const [col, p] of groups) { g.fillStyle = col; g.fill(p) }
  },
  drawFires(g, ox, oy, z, x0, y0, x1, y1) {
    const M = Sim.S.M, t = this.time;
    for (const i of Sim.fires) {
      if (!M.fire[i]) continue;
      const x = i % M.W, y = (i / M.W) | 0; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const cx = (x + .5) * z + ox, cy = (y + .7) * z + oy;
      const gr = g.createRadialGradient(cx, cy - z * .2, 0, cx, cy - z * .2, z * .9);
      gr.addColorStop(0, 'rgba(255,170,60,.45)'); gr.addColorStop(1, 'rgba(255,90,30,0)');
      g.fillStyle = gr; g.fillRect(cx - z, cy - z * 1.2, z * 2, z * 2);
      for (let k = 0; k < 3; k++) {
        const fx = cx + (k - 1) * z * .22, f = .5 + .5 * Math.sin(t * 9 + k * 2 + i), hgt = z * (.35 + .25 * f);
        g.fillStyle = k === 1 ? '#ffd24a' : '#ff7a2a';
        g.beginPath(); g.moveTo(fx - z * .1, cy); g.quadraticCurveTo(fx - z * .12, cy - hgt * .6, fx, cy - hgt); g.quadraticCurveTo(fx + z * .12, cy - hgt * .6, fx + z * .1, cy); g.fill();
      }
      if (Math.random() < .05) this.parts.push({t: 'smoke', x: x + .5, y: y + .2, life: 2, max: 2, vy: -.5});
    }
  },
  drawWeather(g, ox, oy, z) {
    const S = Sim.S, t = this.time;
    for (const r of S.rains || []) {
      const cx = (r.x + .5) * z + ox, cy = (r.y + .5) * z + oy, R = r.r * z;
      g.strokeStyle = 'rgba(190,215,255,.5)'; g.lineWidth = 1;
      g.beginPath();
      for (let k = 0; k < 40; k++) { const a = hash2(k, 1, 7) * 6.28, d = Math.sqrt(hash2(k, 2, 7)) * R, ph = (t * 2.2 + hash2(k, 3, 7)) % 1; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .6 - R * .6 + ph * R * .8; g.moveTo(x, y); g.lineTo(x - 2, y + 8) }
      g.stroke();
      g.fillStyle = 'rgba(70,80,100,.55)';
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + (k - 2.5) * R * .28, cy - R * .75 + Math.sin(k * 2) * R * .08, R * .3, 0, 7); g.fill() }
    }
    for (const v of S.volcs || []) {
      const cx = (v.x + .5) * z + ox, cy = (v.y + .2) * z + oy;
      if (Math.random() < .4) this.parts.push({t: 'smoke', x: v.x + .5 + (Math.random() - .5) * .5, y: v.y - .2, life: 3, max: 3, vy: -.8, big: 1});
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, z * 2); gr.addColorStop(0, 'rgba(255,120,40,.5)'); gr.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = gr; g.fillRect(cx - z * 2, cy - z * 2, z * 4, z * 4);
    }
    for (const tn of S.torns || []) {
      const cx = tn.x * z + ox, cy = tn.y * z + oy;
      for (let k = 0; k < 9; k++) {
        const h = k / 9, w = z * (.4 + h * 1.6), yy = cy - h * z * 4, a = t * 9 + k;
        g.strokeStyle = `rgba(200,205,215,${.55 - h * .3})`; g.lineWidth = Math.max(1, z * .12);
        g.beginPath(); g.ellipse(cx + Math.sin(a) * z * .2 * h, yy, w, w * .28, 0, 0, 7); g.stroke();
      }
    }
  },
  drawClouds(g, ox, oy, z, dt) {
    const M = Sim.S.M, a = clamp((9 - z) / 4, 0, 1) * .5;
    if (a <= 0) return;
    for (const c of this.clouds) {
      c.x += c.v * dt; if (c.x > M.W + 12) c.x = -12;
      const cx = c.x * z + ox, cy = c.y * z + oy, R = c.s * z;
      if (cx < -R * 2 || cx > this.w + R * 2 || cy < -R * 2 || cy > this.h + R * 2) continue;
      const sp = this.cloudSprites[c.k % this.cloudSprites.length], w = R * 1.9, h = w * sp.h / sp.w;
      g.globalAlpha = a * .32; g.drawImage(sp.shadow, cx - w / 2 + R * .3, cy - h / 2 + R * .5, w, h);
      g.globalAlpha = Math.min(1, a * 1.7); g.drawImage(sp.c, cx - w / 2, cy - h / 2, w, h);
    }
    g.globalAlpha = 1;
  },
  // soft puffy clouds, drawn once and reused
  makeClouds() {
    const out = [], rng = new RNG(77);
    for (let v = 0; v < 6; v++) {
      const W = 220, H = 120, puffs = [];
      const n = 7 + rng.int(0, 4);
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1), x = 40 + t * 140 + rng.range(-8, 8), arch = Math.sin(t * Math.PI);
        puffs.push([x, 78 - arch * rng.range(18, 34), 16 + arch * rng.range(12, 22)]);
      }
      const shape = g => { g.beginPath(); for (const [x, y, r] of puffs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7) } g.rect(36, 64, 148, 22) };
      const c = mkCanvas(W, H), g = c.getContext('2d');
      g.save(); g.beginPath(); g.rect(0, 0, W, 92); g.clip();
      shape(g); const gr = g.createLinearGradient(0, 20, 0, 92); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, '#f4f7fb'); gr.addColorStop(1, '#cfd9e6'); g.fillStyle = gr; g.fill();
      // little highlights on the tops of the puffs
      g.globalCompositeOperation = 'source-atop';
      for (const [x, y, r] of puffs) { const hg = g.createRadialGradient(x - r * .3, y - r * .4, 0, x - r * .3, y - r * .4, r); hg.addColorStop(0, 'rgba(255,255,255,.9)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hg; g.fillRect(x - r, y - r, r * 2, r * 2) }
      g.restore();
      const sc = mkCanvas(W, H), sg = sc.getContext('2d');
      sg.save(); sg.beginPath(); sg.rect(0, 0, W, 92); sg.clip(); shape(sg); sg.fillStyle = 'rgb(16,26,44)'; sg.fill(); sg.restore();
      out.push({c, shadow: sc, w: W, h: H});
    }
    return out;
  },
  // ---------------- particles from sim events ----------------
  pullFx() {
    for (const f of Sim.fx) { f.max = f.life; this.parts.push(f) }
    Sim.fx.length = 0;
    if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
  },
  drawParts(g, ox, oy, z, dt) {
    const P = this.parts; let w = 0;
    const X = x => x * z + ox, Y = y => y * z + oy;
    for (let n = 0; n < P.length; n++) {
      const p = P[n]; p.life -= dt; if (p.life <= 0) continue; P[w++] = p;
      const t = 1 - p.life / p.max;
      switch (p.t) {
        case 'shot': {
          const x = p.x0 + (p.x1 - p.x0) * t, y = p.y0 + (p.y1 - p.y0) * t - Math.sin(t * Math.PI) * (p.w === 'arrow' || p.w === 'bolt' ? .6 : p.w === 'shell' ? 2 : 0);
          const dx = p.x1 - p.x0, dy = p.y1 - p.y0, d = Math.hypot(dx, dy) || 1;
          if (p.w === 'laser') { g.strokeStyle = `rgba(110,240,255,${1 - t})`; g.lineWidth = Math.max(1.5, z * .08); g.beginPath(); g.moveTo(X(p.x0), Y(p.y0)); g.lineTo(X(p.x1), Y(p.y1)); g.stroke(); break }
          if (p.w === 'bullet') { g.strokeStyle = '#ffe9a0'; g.lineWidth = Math.max(1, z * .04); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x - dx / d * .5), Y(y - dy / d * .5)); g.stroke(); break }
          if (p.w === 'ball' || p.w === 'shell') { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(X(x), Y(y), Math.max(1.5, z * (p.w === 'shell' ? .1 : .05)), 0, 7); g.fill(); if (p.w === 'shell' && t > .95) this.parts.push({t: 'boom', x: p.x1, y: p.y1, life: .7, max: .7, r: .7}); break }
          g.strokeStyle = '#5a3e28'; g.lineWidth = Math.max(1, z * .035); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x - dx / d * .35), Y(y - dy / d * .35)); g.stroke();
          break;
        }
        case 'breath': { // a drake's fire, from its mouth down to the ground
          const k = Math.min(1, t * 3), a = 1 - t;
          for (let j = 0; j < 10; j++) {
            const f = j / 9 * k, x = p.x0 + (p.x1 - p.x0) * f, y = p.y0 + (p.y1 - p.y0) * f, r = z * (.07 + .32 * f) * (1 + t * .6);
            g.fillStyle = j % 3 === 1 ? `rgba(255,226,110,${.85 * a})` : `rgba(255,${100 + j * 9},40,${.6 * a})`; g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fill();
          }
          break;
        }
        case 'hit': g.fillStyle = `rgba(255,240,200,${1 - t})`; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = (k % 2 ? .08 : .2) * (1 + t) * z; g.lineTo(X(p.x) + Math.cos(a) * r, Y(p.y) + Math.sin(a) * r) } g.fill(); break;
        case 'smoke': { const r = (p.big ? .5 : .22) * z * (1 + t * 1.6); p.y += (p.vy || -.4) * dt; p.x += .15 * dt; g.fillStyle = `rgba(${p.big ? 70 : 150},${p.big ? 66 : 150},${p.big ? 66 : 155},${.4 * (1 - t)})`; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 7); g.fill(); break }
        case 'dust': g.fillStyle = `rgba(170,140,100,${.6 * (1 - t)})`; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(X(p.x + (k - 1) * .15 * (1 + t)), Y(p.y - t * .2), z * .06, 0, 7); g.fill() } break;
        case 'die': { g.fillStyle = `rgba(235,235,245,${.7 * (1 - t)})`; for (let k = 0; k < 4; k++) { const a = k * 1.57 + .7; g.beginPath(); g.arc(X(p.x + Math.cos(a) * t * .35), Y(p.y - .3 + Math.sin(a) * t * .25 - t * .3), z * .12 * (1 - t * .5), 0, 7); g.fill() } break }
        case 'born': g.fillStyle = `rgba(255,120,150,${1 - t})`; this.heart(g, X(p.x), Y(p.y - t * .6), z * .12); break;
        case 'lvl': g.fillStyle = `rgba(255,214,90,${1 - t})`; g.font = `700 ${Math.max(9, z * .45)}px system-ui`; g.textAlign = 'center'; g.fillText('★', X(p.x), Y(p.y - t * .8)); break;
        case 'coin': g.fillStyle = `rgba(255,210,70,${1 - t})`; g.beginPath(); g.arc(X(p.x), Y(p.y - t * .8), z * .1, 0, 7); g.fill(); break;
        case 'build': g.strokeStyle = `rgba(240,225,190,${.8 * (1 - t)})`; g.lineWidth = Math.max(1, z * .06); g.beginPath(); g.ellipse(X(p.x), Y(p.y + .3), z * (.3 + t * .6), z * (.12 + t * .25), 0, 0, 7); g.stroke(); break;
        case 'convert': case 'era': case 'capture': {
          const c = p.c || '#ffd34a';
          g.strokeStyle = c; g.globalAlpha = 1 - t; g.lineWidth = Math.max(1.5, z * .12);
          for (let k = 0; k < (p.t === 'era' ? 3 : 1); k++) { const tt = (t + k * .2) % 1; g.beginPath(); g.ellipse(X(p.x), Y(p.y), z * (1 + tt * (p.t === 'era' ? 9 : 4)), z * (.5 + tt * (p.t === 'era' ? 4.5 : 2)), 0, 0, 7); g.stroke() }
          g.globalAlpha = 1; break;
        }
        case 'boom': { const r = (p.r || 1) * z * (.4 + t); g.fillStyle = `rgba(255,${170 - t * 120},60,${.85 * (1 - t)})`; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, 7); g.fill(); g.fillStyle = `rgba(80,70,70,${.5 * (1 - t)})`; g.beginPath(); g.arc(X(p.x), Y(p.y - t * .8), r * .8, 0, 7); g.fill(); break }
        case 'lava': { const x = p.x0 + (p.x1 - p.x0) * t, y = p.y0 + (p.y1 - p.y0) * t - Math.sin(t * Math.PI) * 3; g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(X(x), Y(y), z * .14, 0, 7); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(X(x), Y(y), z * .07, 0, 7); g.fill(); break }
        case 'bolt': {
          if (t < .5) { g.fillStyle = `rgba(255,255,255,${.25 * (1 - t * 2)})`; g.fillRect(0, 0, this.w, this.h) }
          g.strokeStyle = `rgba(230,240,255,${1 - t})`; g.lineWidth = Math.max(2, z * .12); g.beginPath();
          let x = p.x, y = p.y - 14; g.moveTo(X(x), Y(y)); for (let k = 0; k < 9; k++) { x = p.x + (hash2(k, p.seed, 1) - .5) * 1.6 * (1 - k / 9); y += 14 / 9; g.lineTo(X(x), Y(y)) } g.stroke(); break;
        }
        case 'meteor': {
          const k = Math.min(1, t * 1.25), x = p.x + (1 - k) * 14, y = p.y - (1 - k) * 22;
          if (k < 1) { g.strokeStyle = 'rgba(255,170,80,.7)'; g.lineWidth = z * .5; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + 3), Y(y - 4.5)); g.stroke(); g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(X(x), Y(y), z * .45, 0, 7); g.fill() }
          else { const tt = (t - .8) / .2; g.fillStyle = `rgba(255,200,120,${.8 * (1 - tt)})`; g.beginPath(); g.arc(X(p.x), Y(p.y), z * (1 + tt * 4), 0, 7); g.fill() }
          break;
        }
        case 'rocket': {
          const h = t * t * 60, x = p.x, y = p.y - 1 - h;
          g.fillStyle = 'rgba(255,190,90,.8)'; g.beginPath(); g.moveTo(X(x - .15), Y(y + .5)); g.lineTo(X(x), Y(y + 1.6 + Math.random())); g.lineTo(X(x + .15), Y(y + .5)); g.fill();
          g.fillStyle = '#f2f6fa'; g.beginPath(); g.moveTo(X(x - .2), Y(y + .5)); g.lineTo(X(x - .2), Y(y - .6)); g.quadraticCurveTo(X(x), Y(y - 1.3), X(x + .2), Y(y - .6)); g.lineTo(X(x + .2), Y(y + .5)); g.fill();
          if (Math.random() < .6) this.parts.push({t: 'smoke', x: x + (Math.random() - .5) * .4, y: y + 1, life: 2.5, max: 2.5, vy: .2, big: 1});
          break;
        }
        case 'text': g.font = `800 ${p.size || 16}px system-ui`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = `rgba(10,14,24,${.8 * (1 - t)})`; g.strokeText(p.txt, X(p.x), Y(p.y) - t * 30); g.fillStyle = p.c || '#fff'; g.globalAlpha = 1 - t * t; g.fillText(p.txt, X(p.x), Y(p.y) - t * 30); g.globalAlpha = 1; break;
        case 'miss': g.font = `italic 600 ${Math.max(9, z * .32)}px Alegreya Sans, system-ui`; g.textAlign = 'center'; g.globalAlpha = 1 - t; g.lineWidth = 3; g.strokeStyle = '#2b2018'; g.strokeText(GER ? 'daneben' : 'miss', X(p.x), Y(p.y - t * .5)); g.fillStyle = '#e8e0cc'; g.fillText(GER ? 'daneben' : 'miss', X(p.x), Y(p.y - t * .5)); g.globalAlpha = 1; break;
        case 'crit': { const r = z * (.18 + t * .3); g.fillStyle = `rgba(255,190,70,${1 - t})`; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + .3, rr = k % 2 ? r * .4 : r; g.lineTo(X(p.x) + Math.cos(a) * rr, Y(p.y) + Math.sin(a) * rr) } g.closePath(); g.fill(); g.strokeStyle = `rgba(43,32,24,${1 - t})`; g.lineWidth = 1.2; g.stroke(); break }
        case 'heal': { const x = X(p.x), y = Y(p.y - t * .6), r = z * .09; g.globalAlpha = 1 - t; g.fillStyle = '#2b2018'; g.fillRect(x - r * 1.25, y - r * .55, r * 2.5, r * 1.1); g.fillRect(x - r * .55, y - r * 1.25, r * 1.1, r * 2.5); g.fillStyle = '#7fd06a'; g.fillRect(x - r, y - r * .3, r * 2, r * .6); g.fillRect(x - r * .3, y - r, r * .6, r * 2); g.globalAlpha = 1; break }
        case 'spark': g.fillStyle = p.c || '#ffd34a'; g.globalAlpha = 1 - t; g.beginPath(); g.arc(X(p.x + (p.vx || 0) * t), Y(p.y + (p.vy || -1) * t), z * .08, 0, 7); g.fill(); g.globalAlpha = 1; break;
      }
    }
    P.length = w;
  },
  heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * .9); g.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.3, x, y - r * .4); g.bezierCurveTo(x + r * .6, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); g.fill() },
  // ---------------- labels ----------------
  drawLabels(g, ox, oy, z) {
    const S = Sim.S;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const placed = [];
    if (z < 8) {
      const a = clamp(8 - z, 0, 1);
      for (const k of S.kings.slice().sort((a, b) => b.pop - a.pop)) {
        if (!(k._lx >= 0)) continue;
        const x = k._lx * z + ox, y = k._ly * z + oy - 4;
        const fs = clamp(9 + Math.sqrt(k.pop) * .7, 11, 22);
        g.font = `700 ${fs}px Fraunces, Georgia, serif`;
        const hw = g.measureText(k.name).width / 2 + 4, r = [x - hw - (fs >= 13 ? fs * 1.1 : 0), y - fs * .7, x + hw, y + fs * 1.25];
        if (placed.some(q => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue;
        placed.push(r);
        g.globalAlpha = a; g.lineWidth = 4; g.strokeStyle = 'rgba(43,32,24,.9)'; g.strokeText(k.name, x, y); g.fillStyle = '#f6eedb'; g.fillText(k.name, x, y);
        if (typeof Port !== 'undefined' && fs >= 13) { const bh = fs * 1.35, bw = bh * .75; g.drawImage(Port.bannerCanvas(k), x - hw - bw - 2, y - bh * .62, bw, bh) }
        g.font = '700 11px Alegreya Sans, system-ui'; const sub = `${ERAS[k.era].short} · ${k.pop}`; g.strokeText(sub, x, y + fs * .8); g.fillStyle = k.col; g.fillText(sub, x, y + fs * .8);
        g.globalAlpha = 1;
      }
    }
    if (z >= 4.5) {
      const a = clamp((z - 4.5) / 1.5, 0, 1), all = z >= 7.5;
      g.globalAlpha = a;
      const list = S.setts.slice().sort((p, q) => (Sim.K(q.k) && Sim.K(q.k).cap === q.id ? 1e5 : 0) + q.pop - (Sim.K(p.k) && Sim.K(p.k).cap === p.id ? 1e5 : 0) - p.pop);
      for (const s of list) {
        if (!all && s.pop < 25 && !(Sim.K(s.k) && Sim.K(s.k).cap === s.id)) continue;
        const x = (s.x + .5) * z + ox, y = (s.y - (z > 12 ? 1.9 : 1.3)) * z + oy;
        if (x < -80 || y < -30 || x > this.w + 80 || y > this.h + 30) continue;
        const k = Sim.K(s.k); if (!k) continue;
        const cap = k.cap === s.id, txt = s.name, fs = cap ? 13 : 12;
        g.font = `800 ${fs}px Alegreya Sans, system-ui`;
        const tw = g.measureText(txt).width; g.font = '700 10px Alegreya Sans, system-ui'; const nw = g.measureText(String(s.pop)).width; g.font = `800 ${fs}px Alegreya Sans, system-ui`;
        const pw = tw + nw + 30 + (cap ? 13 : 0), ph = 20, r = [x - pw / 2 - 2, y - ph / 2 - 2, x + pw / 2 + 2, y + ph / 2 + 2];
        if (placed.some(q => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1])) continue;
        placed.push(r);
        g.fillStyle = 'rgba(43,32,24,.5)'; g.beginPath(); g.roundRect(x - pw / 2 + 2, y - ph / 2 + 2, pw, ph, 4); g.fill();
        g.fillStyle = '#f3e9d2'; g.strokeStyle = '#2b2018'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x - pw / 2, y - ph / 2, pw, ph, 4); g.fill(); g.stroke();
        g.fillStyle = k.col; g.beginPath(); g.arc(x - pw / 2 + 10, y, 4.5, 0, 7); g.fill(); g.lineWidth = 1.2; g.stroke();
        let tx = x - pw / 2 + 18;
        if (cap) { g.fillStyle = '#e8b83a'; g.beginPath(); g.moveTo(tx, y + 4); g.lineTo(tx, y - 3); g.lineTo(tx + 2.5, y); g.lineTo(tx + 5, y - 5); g.lineTo(tx + 7.5, y); g.lineTo(tx + 10, y - 3); g.lineTo(tx + 10, y + 4); g.closePath(); g.fill(); g.lineWidth = 1; g.stroke(); tx += 13 }
        g.textAlign = 'left'; g.fillStyle = '#2b2018'; g.fillText(txt, tx, y + .5);
        g.font = '700 10px Alegreya Sans, system-ui'; g.fillStyle = '#7a6448'; g.fillText(String(s.pop), tx + tw + 4, y + .5);
        g.textAlign = 'center';
      }
      g.globalAlpha = 1;
    }
  },
  drawBubbles(g, ox, oy, z) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const [x0, y0, x1, y1] = this.vis;
    for (const u of Sim.S.units) {
      if (!u.bub || u.x < x0 || u.x > x1 || u.y < y0 || u.y > y1) continue;
      const x = u.x * z + ox, y = (u.y - 1.15) * z + oy;
      g.font = '800 12px Alegreya Sans, system-ui'; const w1 = g.measureText(u.bub.t).width;
      g.font = 'italic 500 10px Alegreya Sans, system-ui'; const w2 = g.measureText(u.bub.en).width;
      const w = Math.max(w1, w2) + 16, h = 34;
      g.fillStyle = '#f6eedb'; g.strokeStyle = '#2b2018'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w / 2 + 6, y - h); g.lineTo(x + w / 2 - 6, y - h); g.quadraticCurveTo(x + w / 2, y - h, x + w / 2, y - h + 6); g.lineTo(x + w / 2, y - 6); g.quadraticCurveTo(x + w / 2, y, x + w / 2 - 6, y); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.lineTo(x - w / 2 + 6, y); g.quadraticCurveTo(x - w / 2, y, x - w / 2, y - 6); g.lineTo(x - w / 2, y - h + 6); g.quadraticCurveTo(x - w / 2, y - h, x - w / 2 + 6, y - h); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#2b2018'; g.font = '800 12px Alegreya Sans, system-ui'; g.fillText(u.bub.t, x, y - h + 12);
      g.fillStyle = '#7a6448'; g.font = 'italic 500 10px Alegreya Sans, system-ui'; g.fillText(u.bub.en, x, y - h + 25);
    }
  },
  drawSel(g, ox, oy, z) {
    const s = this.sel; if (!s) return;
    if (s.t === 'u') {
      const u = Sim.U(s.id); if (!u) { this.sel = null; return }
      const x = u.x * z + ox, y = (u.y - .02) * z + oy;
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([4, 3]); g.lineDashOffset = -this.time * 12;
      g.beginPath(); g.ellipse(x, y, Math.max(8, z * .35), Math.max(4, z * .14), 0, 0, 7); g.stroke(); g.setLineDash([]);
      if (s.follow) { this.cam.x += (u.x - this.cam.x) * .15; this.cam.y += (u.y - .4 - this.cam.y) * .15 }
    } else if (s.t === 's') {
      const st = Sim.ST(s.id); if (!st) { this.sel = null; return }
      const x = (st.x + .5) * z + ox, y = (st.y + .5) * z + oy, r = (st.rad || 4) * z;
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.setLineDash([6, 5]); g.lineDashOffset = -this.time * 12;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]);
    }
  },
  drawBrush(g) {},
};
