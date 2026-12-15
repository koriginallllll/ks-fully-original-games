// Squiggle Squad drawing board: keeps the list of drawing steps ("ops") and paints them.
// Every player paints the same ops on a 1600x1200 sheet, so all screens show the same picture.
'use strict';
const PALETTE = {
  w: '#ffffff', l: '#c8c8c8', a: '#7d7d7d', k: '#222226', n: '#8b5a2b', j: '#5c3a1a', s: '#f6c99b', m: '#ff86bd', r: '#e8392d',
  o: '#ff8b1f', y: '#ffd42e', i: '#9fda4f', g: '#31a14a', d: '#1f6b3a', c: '#43c9f0', b: '#2e63e8', u: '#23307d', p: '#9146e6',
};
const PAL_ORDER = 'wlaknjsmroyigdcbup'.split('');
const SIZES = [6, 14, 28, 56];
const BW = 1600, BH = 1200;

class Board {
  constructor(view) {
    this.view = view; this.vctx = view.getContext('2d');
    this.paper = document.createElement('canvas'); this.paper.width = BW; this.paper.height = BH;
    this.ctx = this.paper.getContext('2d', { willReadFrequently: true });
    this.ops = []; this.top = -1; this.dirty = true; this.ink = 0; this.onChange = null;
    this.reset();
    const loop = () => { if (this.dirty) this.present(); requestAnimationFrame(loop) };
    requestAnimationFrame(loop);
  }
  reset() {
    this.ops = []; this.top = -1; this.ink = 0;
    this.ctx.fillStyle = '#fff'; this.ctx.fillRect(0, 0, BW, BH);
    this.dirty = true;
  }
  // ---- ops ----
  // s = stroke {n, c, w, p:[x,y,...]}, f = fill {n, c, x, y}, c = clear {n}; undo marks one as gone
  apply(m) {
    const n = m.n | 0;
    if (n < 0 || n > 5000) return;
    if (m.t === 'ds') {
      if (this.ops[n]) return;
      this.ops[n] = { k: 's', c: PALETTE[m.c] ? m.c : 'k', w: Math.max(2, Math.min(140, m.w | 0)) || 14, p: (m.p || []).slice(0, 4000) };
      this.after(n, 0);
    } else if (m.t === 'dp') {
      const op = this.ops[n]; if (!op || op.k !== 's' || !Array.isArray(m.p)) return;
      const from = m.a | 0, have = op.p.length;
      if (from > have) { op.p.push(...m.p); this.redraw(); return } // a piece went missing: just carry on
      const add = m.p.slice(have - from);
      if (!add.length || op.p.length > 8000) return;
      const start = op.p.length; op.p.push(...add);
      if (n === this.top && !op.gone) { this.inkOf(op, start - 2); this.strokeSeg(op, Math.max(0, start - 2)); this.dirty = true; this.changed() }
      else this.redraw();
    } else if (m.t === 'df') {
      if (this.ops[n]) return;
      this.ops[n] = { k: 'f', c: PALETTE[m.c] ? m.c : 'k', x: +m.x, y: +m.y };
      this.after(n, 0);
    } else if (m.t === 'dc') {
      if (this.ops[n]) return;
      this.ops[n] = { k: 'c' };
      this.after(n, 0);
    } else if (m.t === 'du') {
      const op = this.ops[n]; if (!op || op.gone) return;
      op.gone = true; this.redraw();
    }
  }
  after(n) {
    if (n > this.top) { this.top = n; this.paint(this.ops[n]); this.dirty = true; this.changed() }
    else this.redraw();
  }
  changed() { if (this.onChange) this.onChange() }
  load(list) { this.reset(); (list || []).forEach((op, n) => { if (op) this.ops[n] = op }); this.top = this.ops.length - 1; this.redraw() }
  snapshot() { return this.ops.map(o => o || null) }
  nextN() { return this.top + 1 }
  lastLive() { for (let n = this.top; n >= 0; n--) if (this.ops[n] && !this.ops[n].gone) return n; return -1 }
  redraw() {
    this.ctx.fillStyle = '#fff'; this.ctx.fillRect(0, 0, BW, BH); this.ink = 0;
    let from = 0; // start after the last clear
    for (let n = 0; n <= this.top; n++) { const o = this.ops[n]; if (o && !o.gone && o.k === 'c') from = n }
    for (let n = from; n <= this.top; n++) { const o = this.ops[n]; if (o && !o.gone) this.paint(o) }
    this.dirty = true; this.changed();
  }
  paint(o) {
    if (!o || o.gone) return;
    if (o.k === 's') { this.inkOf(o, 0); this.strokeSeg(o, 0) }
    else if (o.k === 'f') { this.fill(o.x, o.y, PALETTE[o.c]); this.ink += 400 }
    else if (o.k === 'c') { this.ctx.fillStyle = '#fff'; this.ctx.fillRect(0, 0, BW, BH); this.ink = 0 }
  }
  inkOf(o, from) {
    if (o.c === 'w') return; const p = o.p;
    for (let i = Math.max(2, from + 2); i + 1 < p.length; i += 2) this.ink += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  }
  strokeSeg(o, from) {
    const c = this.ctx, p = o.p; if (p.length < 2) return;
    c.strokeStyle = c.fillStyle = PALETTE[o.c]; c.lineWidth = o.w; c.lineCap = c.lineJoin = 'round';
    if (p.length === 2) { c.beginPath(); c.arc(p[0], p[1], o.w / 2, 0, 7); c.fill(); return }
    c.beginPath(); c.moveTo(p[from], p[from + 1]);
    for (let i = from + 2; i + 1 < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    if (from + 2 >= p.length) c.lineTo(p[from] + 0.01, p[from + 1]);
    c.stroke();
  }
  // flood fill: fills every touching pixel close to the color you tapped, then 1px more so no white seams stay
  fill(x, y, hex) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= BW || y >= BH) return;
    const img = this.ctx.getImageData(0, 0, BW, BH), d = img.data, W = BW, H = BH;
    const fr = parseInt(hex.slice(1, 3), 16), fg = parseInt(hex.slice(3, 5), 16), fb = parseInt(hex.slice(5, 7), 16);
    const s = (y * W + x) * 4, sr = d[s], sg = d[s + 1], sb = d[s + 2];
    if (Math.abs(sr - fr) < 6 && Math.abs(sg - fg) < 6 && Math.abs(sb - fb) < 6) return;
    const tol = 70, mark = new Uint8Array(W * H);
    const like = i => { const j = i * 4; return Math.abs(d[j] - sr) + Math.abs(d[j + 1] - sg) + Math.abs(d[j + 2] - sb) <= tol };
    const stack = [x, y];
    while (stack.length) {
      const py = stack.pop(), px0 = stack.pop();
      let px = px0, i = py * W + px;
      while (px >= 0 && !mark[i] && like(i)) { px--; i-- }
      px++; i++;
      let up = false, dn = false;
      while (px < W && !mark[i] && like(i)) {
        mark[i] = 1;
        if (py > 0) { const u = i - W; if (!mark[u] && like(u)) { if (!up) { stack.push(px, py - 1); up = true } } else up = false }
        if (py < H - 1) { const v = i + W; if (!mark[v] && like(v)) { if (!dn) { stack.push(px, py + 1); dn = true } } else dn = false }
        px++; i++;
      }
    }
    for (let yy = 0; yy < H; yy++) for (let xx = 0, i = yy * W; xx < W; xx++, i++) {
      let hit = mark[i] === 1;
      if (!hit) hit = (xx > 0 && mark[i - 1] === 1) || (xx < W - 1 && mark[i + 1] === 1) || (yy > 0 && mark[i - W] === 1) || (yy < H - 1 && mark[i + W] === 1);
      if (hit) { const j = i * 4; d[j] = fr; d[j + 1] = fg; d[j + 2] = fb; d[j + 3] = 255 }
    }
    this.ctx.putImageData(img, 0, 0);
  }
  present() {
    this.dirty = false;
    const v = this.view, r = v.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (v.width !== w || v.height !== h) { v.width = w; v.height = h }
    this.vctx.imageSmoothingEnabled = true; this.vctx.imageSmoothingQuality = 'high';
    this.vctx.drawImage(this.paper, 0, 0, w, h);
  }
  toPoint(e) {
    const r = this.view.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) / r.width * BW), Math.round((e.clientY - r.top) / r.height * BH)];
  }
}

// turns your finger/mouse moves into ops, sends them in small batches
class Pen {
  constructor(board, send) {
    this.b = board; this.send = send; this.on = false; this.tool = 'brush'; this.color = 'k'; this.size = 14;
    this.cur = null; this.buf = []; this.sent = 0; this.pid = null; this.timer = null; this.mine = [];
    const v = board.view;
    v.addEventListener('pointerdown', e => this.down(e));
    v.addEventListener('pointermove', e => this.move(e));
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => v.addEventListener(n, e => this.up(e)));
  }
  reset() { this.cur = null; this.buf = []; this.mine = []; this.pid = null }
  down(e) {
    if (!this.on || this.pid !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const [x, y] = this.b.toPoint(e), n = this.b.nextN();
    if (this.tool === 'fill') { const m = { t: 'df', n, c: this.color, x, y }; this.b.apply(m); this.send(m); this.mine.push(n); return }
    this.pid = e.pointerId; try { this.b.view.setPointerCapture(e.pointerId) } catch (er) {}
    const m = { t: 'ds', n, c: this.tool === 'eraser' ? 'w' : this.color, w: this.size, p: [x, y] };
    this.b.apply(m); this.send(m); this.mine.push(n);
    this.cur = this.b.ops[n]; this.sent = 2; this.buf = [];
    this.timer = setInterval(() => this.flush(), 70);
  }
  move(e) {
    if (e.pointerId !== this.pid || !this.cur) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = this.b.toPoint(ev), p = this.cur.p, lx = p[p.length - 2], ly = p[p.length - 1];
      if (Math.hypot(x - lx, y - ly) < 3) continue;
      this.b.apply({ t: 'dp', n: this.mine[this.mine.length - 1], a: p.length, p: [x, y] });
    }
  }
  flush() {
    if (!this.cur) return;
    const p = this.cur.p;
    if (p.length > this.sent) { this.send({ t: 'dp', n: this.mine[this.mine.length - 1], a: this.sent, p: p.slice(this.sent) }); this.sent = p.length }
  }
  up(e) {
    if (e.pointerId !== this.pid) return;
    this.flush(); clearInterval(this.timer); this.cur = null; this.pid = null;
  }
  undo() {
    if (!this.on) return;
    const n = this.b.lastLive(); if (n < 0) return;
    const m = { t: 'du', n }; this.b.apply(m); this.send(m);
  }
  clear() {
    if (!this.on) return;
    const m = { t: 'dc', n: this.b.nextN() }; this.b.apply(m); this.send(m);
  }
}
