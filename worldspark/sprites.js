'use strict';
// ===== Worldspark art: everything is drawn with vector shapes, then cached at the current zoom =====
const STYLE = {
  hearth:{wall:'#ead8b2', wall2:'#cdb68c', roof:'#b9573e', roof2:'#8e3b2a', trim:'#5a3d2b', thatch:'#d9b866'},
  moss:  {wall:'#b5cf86', wall2:'#93b26a', roof:'#5f9a4a', roof2:'#3f7434', trim:'#6b4a2e', thatch:'#7fb45a'},
  ember: {wall:'#e0a06a', wall2:'#c07a48', roof:'#933a26', roof2:'#5e2018', trim:'#3a2420', thatch:'#c86a3a'},
  tide:  {wall:'#dce9e3', wall2:'#b6ccc4', roof:'#3f8fa8', roof2:'#2a6478', trim:'#7a5a3a', thatch:'#a8c8b8'},
  stone: {wall:'#a39d92', wall2:'#857f76', roof:'#5a5550', roof2:'#3e3a36', trim:'#2e2a26', thatch:'#8a847a'},
  sky:   {wall:'#f2f5fa', wall2:'#d2dbe8', roof:'#5a7ad0', roof2:'#3a56a8', trim:'#c9a04a', thatch:'#b8c8e8'},
  glim:  {wall:'#e2d8fc', wall2:'#c2b2f0', roof:'#9b7ae8', roof2:'#6a4ac0', trim:'#fff6ff', thatch:'#c8b0ff'},
  tusk:  {wall:'#cda884', wall2:'#a98760', roof:'#8a5a3a', roof2:'#5e3c24', trim:'#f3ead2', thatch:'#b08458'},
};
const _rgbCache = new Map();
function rgbOf(c) {
  let v = _rgbCache.get(c); if (v) return v;
  if (c[0] === '#') v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  else { const m = c.match(/hsl\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\)/); v = m ? hsl2rgb(+m[1], +m[2] / 100, +m[3] / 100) : [128, 128, 128] }
  _rgbCache.set(c, v); return v;
}
function hsl2rgb(h, s, l) {
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
function shade(c, m) { const [r, g, b] = rgbOf(c); return `rgb(${Math.min(255, r * m) | 0},${Math.min(255, g * m) | 0},${Math.min(255, b * m) | 0})` }
function mix(c1, c2, t) { const a = rgbOf(c1), b = rgbOf(c2); return `rgb(${a[0] + (b[0] - a[0]) * t | 0},${a[1] + (b[1] - a[1]) * t | 0},${a[2] + (b[2] - a[2]) * t | 0})` }

// ---------------- sprite cache ----------------
const Spr = {
  // sprites are drawn once per zoom step and cached. When the zoom changes, the new size is built a few per frame
  // (a small time budget) and the old ones are shown stretched until then, so zooming never stalls the game
  cache: new Map(), old: new Map(), sb: 0, t0: 0, budget: 5,
  setScale(px) { // px = screen pixels per tile
    const sb = Math.pow(2, Math.round(Math.log2(Math.max(2, px)) * 3) / 3);
    if (sb !== this.sb) {
      this.sb = sb;
      for (const [k, e] of this.cache) { const o = this.old.get(k); if (o) this.free(o); this.old.set(k, e) }
      this.cache = new Map();
      for (const [k, e] of this.old) if (e.s === sb) { this.cache.set(k, e); this.old.delete(k) } // zooming back: reuse
      if (this.old.size > 2600) { for (const e of this.old.values()) this.free(e); this.old.clear() }
    }
    this.t0 = performance.now();
    return sb;
  },
  free(e) { e.c.width = e.c.height = 0 }, // frees the memory right away (iPad keeps it otherwise)
  // box = [left, top, width, height] in tiles around the anchor
  // sh = ground shadow [x, y, rx, ry, colour] drawn under the sprite after the ink outline
  get(key, box, fn, sh) {
    let e = this.cache.get(key);
    if (e) return e;
    const o = this.old.get(key), late = performance.now() - this.t0;
    if (late > this.budget && o) return o; // out of time this frame: show the old size stretched
    if (late > this.budget * 3) return null; // way out of time (e.g. thousands of new faces at once): the rest pop in next frames
    const s = this.sb, w = Math.max(1, Math.ceil(box[2] * s)), h = Math.max(1, Math.ceil(box[3] * s));
    const c = mkCanvas(w, h), g = c.getContext('2d');
    g.save(); g.translate(-box[0] * s, -box[1] * s); g.scale(s, s);
    g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g); g.restore();
    if (s >= 9 && typeof document !== 'undefined') inkLine(c, Math.max(1, Math.round(s * .028)));
    if (sh) {
      g.save(); g.globalCompositeOperation = 'destination-over'; g.translate(-box[0] * s, -box[1] * s); g.scale(s, s);
      g.fillStyle = sh[4] || 'rgba(40,28,16,.26)'; g.beginPath(); g.ellipse(sh[0], sh[1], sh[2], sh[3], 0, 0, 7); g.fill(); g.restore();
    }
    e = {c, ax: -box[0] * s, ay: -box[1] * s, s};
    if (o) { this.old.delete(key); this.free(o) }
    if (this.cache.size > 3000) { for (const x of this.cache.values()) this.free(x); this.cache.clear() }
    this.cache.set(key, e);
    return e;
  },
  // draw a cached sprite with its anchor at x, y (device pixels); old-size sprites get stretched to the current size
  draw(g, e, x, y) {
    if (!e) return;
    if (e.s === this.sb) g.drawImage(e.c, Math.round(x - e.ax), Math.round(y - e.ay));
    else { const f = this.sb / e.s; g.drawImage(e.c, x - e.ax * f, y - e.ay * f, e.c.width * f, e.c.height * f) }
  },
};
// hand-inked look: a dark brown line around every sprite (drawn once, then cached)
const INK = '#2b2018';
let _inkC = null;
function inkLine(c, r) {
  if (!_inkC || _inkC.width < c.width || _inkC.height < c.height) _inkC = mkCanvas(Math.max(c.width, _inkC ? _inkC.width : 0), Math.max(c.height, _inkC ? _inkC.height : 0));
  const t = _inkC, tg = t.getContext('2d'), d = r * .71;
  tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, c.width, c.height);
  for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r], [-d, -d], [d, -d], [-d, d], [d, d]]) tg.drawImage(c, dx, dy);
  tg.globalCompositeOperation = 'source-in'; tg.fillStyle = INK; tg.fillRect(0, 0, c.width, c.height);
  tg.globalCompositeOperation = 'source-over'; tg.drawImage(c, 0, 0);
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(t, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
}

// ---------------- people ----------------
const RACE_SIZE = {hearth: 1, moss: 1, ember: 1.04, tide: 1, stone: 1.08, sky: .98, glim: .84, tusk: 1.12};
// o: cloth, item (art id), mc (material colour of the item), helm (helmet art 0..11), arm (armour art), child, frame, flip, boat, crown, hero, bandit, leg (legendary)
function drawPerson(g, ri, o) {
  const R = RACES[ri], id = R.id, sz = RACE_SIZE[id] * (o.child ? .64 : 1);
  g.save(); g.scale(sz, sz);
  if (o.flip) g.scale(-1, 1);
  const skin = R.skin, skin2 = R.skin2, cloth = o.cloth || R.cloth, dark = shade(cloth, .7);
  if (!o.boat) {
    // legs, one step apart when walking
    const sw = o.frame ? .05 : 0, trou = o.arm === 'uniform' || o.arm === 'vest' || o.arm === 'nano' ? shade(cloth, .45) : o.arm === 'star' ? '#d8e0ea' : '#3b3346';
    g.fillStyle = trou;
    g.beginPath(); g.roundRect(-.085 - sw, -.17, .065, .17, .03); g.fill();
    g.beginPath(); g.roundRect(.02 + sw, -.17, .065, .17, .03); g.fill();
    if (o.arm && o.arm !== 'hide' && o.arm !== 'leather') { g.fillStyle = '#2a2420'; g.fillRect(-.09 - sw, -.04, .075, .04); g.fillRect(.015 + sw, -.04, .075, .04) } // boots
  }
  // tails and shells go behind
  if (id === 'ember') { g.strokeStyle = skin2; g.lineWidth = .06; g.beginPath(); g.moveTo(-.08, -.2); g.quadraticCurveTo(-.25, -.18, -.27, -.05); g.stroke() }
  if (id === 'stone') {
    g.fillStyle = '#7c6a58'; g.beginPath(); g.ellipse(-.06, -.31, .17, .17, 0, 0, 7); g.fill();
    g.strokeStyle = '#5c4c3e'; g.lineWidth = .025; g.beginPath(); g.arc(-.06, -.31, .1, 0, 7); g.moveTo(-.06, -.48); g.lineTo(-.06, -.41); g.moveTo(-.23, -.31); g.lineTo(-.16, -.31); g.stroke();
  }
  if (id === 'sky') { g.fillStyle = shade(skin, .88); g.beginPath(); g.ellipse(-.1, -.3, .07, .14, .5, 0, 7); g.fill() }
  if (o.arm === 'hide' || o.arm === 'coat') { // cloak / long coat tails behind
    g.fillStyle = o.arm === 'hide' ? '#7a5a3a' : '#8a6a42'; g.beginPath(); g.moveTo(-.15, -.42); g.lineTo(-.19, -.12); g.lineTo(.02, -.1); g.lineTo(.04, -.42); g.closePath(); g.fill();
  }
  // body
  const bw = id === 'tusk' || id === 'stone' ? .28 : id === 'glim' ? .2 : .24, bx = -bw / 2;
  g.fillStyle = cloth; g.beginPath(); g.roundRect(bx, -.42, bw, .27, .08); g.fill();
  g.fillStyle = dark; g.beginPath(); g.roundRect(bx, -.22, bw, .07, [0, 0, .06, .06]); g.fill();
  if (o.arm) drawArmour(g, o.arm, bx, bw, cloth);
  if (o.hero) { g.fillStyle = '#e8b83a'; g.fillRect(bx, -.24, bw, .035) }
  // head
  const hy = id === 'glim' ? -.55 : -.53, hr = id === 'tusk' ? .135 : id === 'glim' ? .11 : .12;
  if (id === 'glim') {
    g.fillStyle = skin; g.beginPath(); g.moveTo(0, hy - .17); g.lineTo(.12, hy - .01); g.lineTo(0, hy + .12); g.lineTo(-.12, hy - .01); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(0, hy - .17); g.lineTo(.05, hy - .02); g.lineTo(-.03, hy); g.closePath(); g.fill();
  } else {
    g.fillStyle = skin; g.beginPath(); g.arc(0, hy, hr, 0, 7); g.fill();
    g.fillStyle = skin2; g.globalAlpha = .35; g.beginPath(); g.arc(0, hy, hr, Math.PI * .1, Math.PI * .9); g.arc(0, hy - .03, hr * .92, Math.PI * .9, Math.PI * .1, true); g.fill(); g.globalAlpha = 1;
  }
  // features (hair, leaves, horns, crests)
  const hat = o.helm != null && o.helm !== 6 && o.helm !== 7;
  switch (id) {
    case 'hearth': if (!hat) { g.fillStyle = o.hair || '#6b4a2e'; g.beginPath(); g.arc(0, hy - .015, .125, Math.PI * 1.02, Math.PI * 1.98); g.fill() } g.fillStyle = o.hair || '#6b4a2e'; g.beginPath(); g.ellipse(-.09, hy - .02, .04, .07, 0, 0, 7); g.fill(); break;
    case 'moss': if (!hat) { g.fillStyle = '#a9dc78'; g.beginPath(); g.ellipse(-.05, hy - .14, .05, .1, -.6, 0, 7); g.fill(); g.fillStyle = '#7cc05a'; g.beginPath(); g.ellipse(.05, hy - .15, .045, .09, .5, 0, 7); g.fill() } break;
    case 'ember': g.fillStyle = skin2; for (let k = 0; k < 3; k++) { const a = -2.4 + k * .45; g.beginPath(); g.moveTo(Math.cos(a) * .1, hy + Math.sin(a) * .1); g.lineTo(Math.cos(a) * .2, hy + Math.sin(a) * .2); g.lineTo(Math.cos(a + .3) * .11, hy + Math.sin(a + .3) * .11); g.fill() } break;
    case 'tide': if (!hat) { g.fillStyle = skin2; g.beginPath(); g.ellipse(-.02, hy - .11, .1, .05, 0, Math.PI, 0); g.fill() } break;
    case 'stone': g.fillStyle = skin2; g.beginPath(); g.arc(0, hy - .02, .12, Math.PI * 1.1, Math.PI * 1.9); g.fill(); break;
    case 'sky': g.fillStyle = R.beak; g.beginPath(); g.moveTo(.09, hy - .02); g.lineTo(.21, hy + .02); g.lineTo(.09, hy + .05); g.fill();
      if (!hat) { g.strokeStyle = '#7a8cff'; g.lineWidth = .03; g.beginPath(); g.moveTo(-.05, hy - .11); g.lineTo(-.12, hy - .22); g.moveTo(-.01, hy - .12); g.lineTo(-.04, hy - .24); g.stroke() } break;
    case 'tusk': g.fillStyle = skin2; g.beginPath(); g.ellipse(.1, hy + .03, .065, .05, 0, 0, 7); g.fill();
      g.fillStyle = '#2a160c'; g.beginPath(); g.arc(.13, hy + .02, .012, 0, 7); g.fill();
      g.strokeStyle = R.tusk; g.lineWidth = .028; g.beginPath(); g.moveTo(.07, hy + .07); g.quadraticCurveTo(.1, hy + .13, .15, hy + .05); g.stroke();
      g.fillStyle = skin2; g.beginPath(); g.ellipse(-.07, hy - .11, .04, .06, -.5, 0, 7); g.fill(); break;
  }
  // eye
  if (id !== 'glim') {
    if (id === 'tide' || id === 'ember') { g.fillStyle = id === 'tide' ? '#fff' : R.eye; g.beginPath(); g.arc(.055, hy - .01, .035, 0, 7); g.fill(); g.fillStyle = '#16202a'; g.beginPath(); g.arc(.065, hy - .01, .018, 0, 7); g.fill() }
    else { g.fillStyle = R.eye; g.beginPath(); g.arc(.055, hy - .015, .02, 0, 7); g.fill() }
    if (id === 'hearth' || id === 'moss') { g.fillStyle = 'rgba(230,110,90,.35)'; g.beginPath(); g.arc(.06, hy + .04, .03, 0, 7); g.fill() }
  } else { g.fillStyle = '#4a2a8a'; g.beginPath(); g.arc(.04, hy - .02, .018, 0, 7); g.fill() }
  if (o.bandit) { // hood and face cloth
    g.fillStyle = '#4a3a34'; g.beginPath(); g.arc(0, hy - .01, hr + .03, Math.PI * .95, Math.PI * 2.02); g.lineTo(-.02, hy + .02); g.closePath(); g.fill();
    g.fillStyle = '#8a2e2a'; g.beginPath(); g.roundRect(-.02, hy + .015, hr + .03, .07, .02); g.fill();
  }
  // headgear
  if (o.helm != null && !o.bandit) drawHelm(g, o.helm, hy, hr);
  if (o.crown) { g.fillStyle = '#e8b83a'; g.beginPath(); g.moveTo(-.09, hy - .1); g.lineTo(-.09, hy - .2); g.lineTo(-.045, hy - .14); g.lineTo(0, hy - .22); g.lineTo(.045, hy - .14); g.lineTo(.09, hy - .2); g.lineTo(.09, hy - .1); g.closePath(); g.fill(); g.fillStyle = '#c8452e'; g.beginPath(); g.arc(0, hy - .13, .018, 0, 7); g.fill() }
  // hand + item
  g.fillStyle = o.arm === 'plate' || o.arm === 'star' ? '#b8c2cc' : skin; g.beginPath(); g.arc(.13, -.3, .04, 0, 7); g.fill();
  if (o.item) drawItem(g, o.item, .13, -.3, o.mc, o.leg);
  g.restore();
}
// armour drawn over the shirt
function drawArmour(g, a, bx, bw, cloth) {
  const r = (x, y, w, h, c, rr) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, rr || .03); g.fill() };
  switch (a) {
    case 'hide': r(bx - .02, -.43, bw + .04, .12, '#8a6a48', .05); g.fillStyle = '#6a4a30'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(bx + k * bw / 4, -.32); g.lineTo(bx + k * bw / 4 + bw / 8, -.26); g.lineTo(bx + (k + 1) * bw / 4, -.32); g.fill() } break;
    case 'leather': r(bx + .02, -.41, bw - .04, .22, '#9a6a3e'); g.strokeStyle = '#5e3c22'; g.lineWidth = .02; g.beginPath(); g.moveTo(bx + .03, -.4); g.lineTo(bx + bw - .03, -.22); g.stroke(); break;
    case 'scale': r(bx + .01, -.41, bw - .02, .23, '#b8874a'); g.fillStyle = '#8e6232'; for (let y = -.37; y < -.2; y += .05) for (let x = bx + .04; x < bx + bw - .02; x += .05) { g.beginPath(); g.arc(x, y, .018, 0, Math.PI); g.fill() } break;
    case 'mail': r(bx + .005, -.415, bw - .01, .25, '#9aa4ae'); g.fillStyle = '#6e7884'; for (let y = -.39; y < -.18; y += .035) for (let x = bx + .03 + (y * 50 % 2 ? .015 : 0); x < bx + bw - .01; x += .035) g.fillRect(x, y, .014, .014); break;
    case 'plate': r(bx - .005, -.42, bw + .01, .24, '#c9d3de', .06); r(bx - .05, -.43, .09, .07, '#aeb8c4', .04); r(bx + bw - .04, -.43, .09, .07, '#aeb8c4', .04); g.fillStyle = '#eef3f8'; g.fillRect(bx + .04, -.39, .03, .16); break;
    case 'cuirass': r(bx + .015, -.41, bw - .03, .2, '#d6dde6', .07); g.fillStyle = '#9aa4ae'; g.fillRect(bx + .015, -.24, bw - .03, .025); g.fillStyle = '#c8452e'; g.fillRect(bx + bw / 2 - .02, -.41, .04, .05); break;
    case 'coat': r(bx, -.42, bw, .3, '#b08a5a', .05); g.fillStyle = '#e8c860'; for (let y = -.38; y < -.16; y += .06) { g.beginPath(); g.arc(bx + bw / 2 + .03, y, .012, 0, 7); g.fill() } g.fillStyle = cloth; g.fillRect(bx, -.42, bw, .04); break;
    case 'uniform': g.strokeStyle = '#ece3cf'; g.lineWidth = .025; g.beginPath(); g.moveTo(bx + .02, -.41); g.lineTo(bx + bw - .02, -.21); g.moveTo(bx + bw - .02, -.41); g.lineTo(bx + .02, -.21); g.stroke(); g.fillStyle = '#e8c860'; g.fillRect(bx - .01, -.42, .06, .025); g.fillRect(bx + bw - .05, -.42, .06, .025); break;
    case 'vest': r(bx + .005, -.41, bw - .01, .24, '#5e6a48', .05); g.fillStyle = '#4a5438'; g.fillRect(bx + .03, -.32, .06, .05); g.fillRect(bx + bw - .09, -.32, .06, .05); break;
    case 'nano': r(bx, -.42, bw, .27, '#2e343c', .07); g.strokeStyle = '#6ff0ff'; g.lineWidth = .014; g.beginPath(); g.moveTo(bx + .03, -.38); g.lineTo(bx + bw / 2, -.3); g.lineTo(bx + bw - .03, -.38); g.moveTo(bx + bw / 2, -.3); g.lineTo(bx + bw / 2, -.18); g.stroke(); break;
    case 'star': r(bx - .01, -.42, bw + .02, .27, '#eef3f8', .08); g.fillStyle = '#9aa8b8'; g.fillRect(bx - .01, -.24, bw + .02, .025); g.fillStyle = '#6ff0ff'; g.beginPath(); g.arc(0, -.34, .03, 0, 7); g.fill(); break;
  }
}
// helmets by art number (one per age)
function drawHelm(g, h, hy, hr) {
  const dome = (c, ext) => { g.fillStyle = c; g.beginPath(); g.arc(0, hy - .01, hr + (ext || .015), Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill() };
  switch (h) {
    case 0: dome('#e8e0c8'); g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(-.04, hy - .12); g.lineTo(-.12, hy - .27); g.lineTo(.01, hy - .13); g.fill(); g.fillStyle = '#6a5a48'; g.beginPath(); g.arc(.04, hy - .09, .018, 0, 7); g.fill(); break;
    case 1: dome('#c8794a'); g.fillStyle = '#a85c34'; g.fillRect(-hr - .01, hy - .04, hr * 2 + .02, .025); break;
    case 2: dome('#d8954a'); g.fillStyle = '#9a3a2a'; g.beginPath(); g.ellipse(-.02, hy - .16, .1, .04, -.15, 0, 7); g.fill(); g.fillStyle = '#d8954a'; g.fillRect(.05, hy - .04, .025, .09); break;
    case 3: dome('#8a96a3'); g.fillStyle = '#6e7884'; g.fillRect(.05, hy - .06, .025, .11); g.fillRect(-hr - .01, hy - .04, hr * 2 + .02, .022); break;
    case 4: g.fillStyle = '#9aa4ae'; g.beginPath(); g.roundRect(-hr - .015, hy - hr - .04, hr * 2 + .03, hr * 1.75, [.05, .05, .02, .02]); g.fill(); g.fillStyle = '#2b2018'; g.fillRect(.0, hy - .04, hr + .01, .025); g.fillStyle = '#c8452e'; g.beginPath(); g.moveTo(-.02, hy - hr - .04); g.quadraticCurveTo(-.12, hy - .3, -.18, hy - .2); g.lineTo(-.06, hy - hr - .03); g.fill(); break;
    case 5: dome('#c9d3de', .005); g.fillStyle = '#c9d3de'; g.beginPath(); g.moveTo(-hr - .07, hy - .02); g.quadraticCurveTo(0, hy - .07, hr + .07, hy - .02); g.lineTo(hr + .02, hy - .05); g.lineTo(-hr - .02, hy - .05); g.fill(); g.beginPath(); g.moveTo(-.07, hy - .12); g.quadraticCurveTo(0, hy - .26, .07, hy - .12); g.fill(); break;
    case 6: g.fillStyle = '#2e2a30'; g.beginPath(); g.moveTo(-hr - .07, hy - .06); g.lineTo(0, hy - .2); g.lineTo(hr + .07, hy - .06); g.quadraticCurveTo(0, hy - .1, -hr - .07, hy - .06); g.fill(); g.fillStyle = '#e8c860'; g.beginPath(); g.moveTo(-hr - .07, hy - .06); g.quadraticCurveTo(0, hy - .1, hr + .07, hy - .06); g.lineTo(hr + .05, hy - .08); g.quadraticCurveTo(0, hy - .12, -hr - .05, hy - .08); g.fill(); break;
    case 7: g.fillStyle = '#2e3040'; g.beginPath(); g.roundRect(-hr + .01, hy - .26, hr * 2 - .02, .2, .02); g.fill(); g.fillStyle = '#111'; g.fillRect(-hr - .01, hy - .07, hr * 2 + .05, .03); g.fillStyle = '#e8c860'; g.beginPath(); g.arc(0, hy - .15, .022, 0, 7); g.fill(); g.fillStyle = '#c8452e'; g.beginPath(); g.ellipse(0, hy - .29, .025, .045, 0, 0, 7); g.fill(); break;
    case 8: dome('#5a6a4a', .025); g.fillStyle = '#4a5a3c'; g.beginPath(); g.ellipse(0, hy - .03, hr + .06, .03, 0, 0, 7); g.fill(); break;
    case 9: dome('#4f5a44', .025); g.fillStyle = '#2b2018'; g.fillRect(-hr - .01, hy - .07, hr * 2 + .02, .03); g.fillStyle = '#8fd2e8'; g.beginPath(); g.arc(.06, hy - .07, .03, 0, 7); g.fill(); break;
    case 10: dome('#3a4048', .03); g.fillStyle = '#6ff0ff'; g.beginPath(); g.roundRect(-.01, hy - .06, hr + .05, .05, .02); g.fill(); break;
    case 11: g.fillStyle = 'rgba(220,240,255,.45)'; g.beginPath(); g.arc(0, hy, hr + .05, 0, 7); g.fill(); g.fillStyle = '#eef3f8'; g.beginPath(); g.arc(0, hy, hr + .05, Math.PI * .75, Math.PI * 2.25, true); g.arc(0, hy, hr + .02, Math.PI * 2.25, Math.PI * .75); g.fill(); g.fillStyle = '#6ff0ff'; g.fillRect(-.02, hy + hr + .02, .04, .03); break;
  }
}
// the thing a person holds, drawn at the hand (x, y). mc = material colour, leg = legendary sparkle
function drawItem(g, it, x, y, mc, leg) {
  g.save(); g.translate(x, y);
  const wood = '#7a5232', metal = mc || '#c9d3de';
  const stick = (len, col, w) => { g.strokeStyle = col; g.lineWidth = w || .035; g.beginPath(); g.moveTo(0, .06); g.lineTo(0, -len); g.stroke() };
  const blade = (y0, y1, w, tip) => { g.fillStyle = metal; g.beginPath(); g.moveTo(-w / 2, y0); g.lineTo(-w / 2, y1 + tip); g.lineTo(0, y1); g.lineTo(w / 2, y1 + tip); g.lineTo(w / 2, y0); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-w / 2 + .006, y1 + tip, w * .3, y0 - y1 - tip) };
  switch (it) {
    case 'club': g.rotate(.35); stick(.2, wood, .04); g.fillStyle = mc || '#8a6a48'; g.beginPath(); g.ellipse(0, -.22, .05, .08, 0, 0, 7); g.fill(); g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(.04, -.26, .015, 0, 7); g.arc(-.04, -.2, .015, 0, 7); g.fill(); break;
    case 'waxe': g.rotate(.4); stick(.3, wood); g.fillStyle = metal; g.beginPath(); g.moveTo(0, -.27); g.quadraticCurveTo(.15, -.33, .13, -.17); g.lineTo(0, -.21); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -.27); g.quadraticCurveTo(-.1, -.3, -.09, -.2); g.lineTo(0, -.22); g.fill(); break;
    case 'dagger': g.rotate(.5); stick(.04, '#4a3226', .035); g.fillStyle = '#6a4a2a'; g.fillRect(-.035, -.05, .07, .02); blade(-.05, -.19, .035, .03); break;
    case 'sword': g.rotate(.3); stick(.05, '#4a3226', .04); g.fillStyle = '#6a4a2a'; g.fillRect(-.06, -.065, .12, .025); blade(-.06, -.36, .045, .04); break;
    case 'mace': g.rotate(.35); stick(.22, wood, .035); g.fillStyle = metal; g.beginPath(); g.arc(0, -.25, .055, 0, 7); g.fill(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(Math.cos(a) * .05, -.25 + Math.sin(a) * .05); g.lineTo(Math.cos(a + .25) * .09, -.25 + Math.sin(a + .25) * .09); g.lineTo(Math.cos(a + .5) * .05, -.25 + Math.sin(a + .5) * .05); g.fill() } break;
    case 'halberd': g.rotate(.12); stick(.5, wood, .03); g.fillStyle = metal; g.beginPath(); g.moveTo(0, -.6); g.lineTo(.025, -.5); g.lineTo(-.025, -.5); g.fill(); g.beginPath(); g.moveTo(.01, -.5); g.quadraticCurveTo(.14, -.52, .12, -.38); g.lineTo(.01, -.42); g.fill(); g.beginPath(); g.moveTo(-.01, -.48); g.lineTo(-.07, -.44); g.lineTo(-.01, -.44); g.fill(); break;
    case 'saber': g.rotate(.35); stick(.05, '#3a2a2a', .04); g.strokeStyle = '#e8c860'; g.lineWidth = .02; g.beginPath(); g.arc(.02, -.03, .05, -1.6, 1.2); g.stroke(); g.strokeStyle = metal; g.lineWidth = .04; g.beginPath(); g.moveTo(0, -.05); g.quadraticCurveTo(.06, -.22, .02, -.36); g.stroke(); break;
    case 'blade': g.rotate(.3); stick(.06, '#2e343c', .045); g.fillStyle = '#2e343c'; g.fillRect(-.05, -.07, .1, .03); g.fillStyle = metal; g.beginPath(); g.moveTo(-.03, -.07); g.lineTo(-.02, -.38); g.lineTo(.04, -.3); g.lineTo(.03, -.07); g.fill(); g.fillStyle = '#6ff0ff'; g.fillRect(-.005, -.3, .015, .2); break;
    case 'spear': g.rotate(.15); stick(.42, wood, .03); g.fillStyle = metal; g.beginPath(); g.moveTo(0, -.53); g.lineTo(.04, -.43); g.lineTo(0, -.41); g.lineTo(-.04, -.43); g.fill(); break;
    case 'hunt': g.rotate(.15); stick(.4, wood, .03); g.fillStyle = '#9a8a72'; g.beginPath(); g.moveTo(0, -.49); g.lineTo(.03, -.4); g.lineTo(-.03, -.4); g.fill(); break;
    case 'sling': g.strokeStyle = '#8a6a48'; g.lineWidth = .018; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.08, -.12, .02, -.2); g.stroke(); g.fillStyle = '#9a948a'; g.beginPath(); g.arc(.02, -.21, .03, 0, 7); g.fill(); break;
    case 'bow': g.strokeStyle = wood; g.lineWidth = .035; g.beginPath(); g.arc(-.02, -.05, .17, -1.2, 1.2); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = .012; g.beginPath(); g.moveTo(.04, -.21); g.lineTo(.04, .11); g.stroke(); break;
    case 'lbow': g.strokeStyle = '#5e3c24'; g.lineWidth = .035; g.beginPath(); g.moveTo(.0, -.34); g.quadraticCurveTo(.2, -.05, .0, .24); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = .012; g.beginPath(); g.moveTo(.0, -.34); g.lineTo(.0, .24); g.stroke(); break;
    case 'xbow': g.fillStyle = wood; g.fillRect(-.02, -.06, .22, .05); g.strokeStyle = metal; g.lineWidth = .03; g.beginPath(); g.arc(.16, -.035, .1, -1.6, 1.6, true); g.stroke(); break;
    case 'musket': case 'rifle': case 'arifle': case 'brifle': {
      const L = it === 'musket' ? .38 : .33, dark = it === 'arifle' || it === 'brifle';
      g.rotate(-.25); g.fillStyle = dark ? '#3a3e44' : wood; g.beginPath(); g.roundRect(-.08, -.03, L, .06, .02); g.fill();
      g.fillStyle = it === 'brifle' ? '#5e6a48' : '#4a4e54'; g.fillRect(.05, -.05, L - .08, .03);
      if (dark) g.fillRect(.06, .02, .04, .08);
      if (it === 'brifle') { g.fillStyle = '#2b2018'; g.fillRect(.1, -.08, .07, .03) }
      if (it === 'rifle') { g.fillStyle = '#c9d3de'; g.fillRect(L - .04, -.055, .06, .02) }
      break;
    }
    case 'pulse': g.rotate(-.22); g.fillStyle = '#3a4048'; g.beginPath(); g.roundRect(-.07, -.04, .32, .07, .025); g.fill(); g.fillStyle = '#6ff0ff'; for (let k = 0; k < 3; k++) g.fillRect(.04 + k * .06, -.02, .03, .03); g.fillStyle = '#3a4048'; g.fillRect(.02, .02, .04, .07); break;
    case 'laser': g.rotate(-.2); g.fillStyle = '#e8eef8'; g.beginPath(); g.roundRect(-.06, -.035, .3, .07, .03); g.fill(); g.fillStyle = '#6ff0ff'; g.fillRect(.18, -.015, .08, .03); break;
    case 'axe': g.rotate(.4); stick(.24, wood); g.fillStyle = mc || '#8a96a3'; g.beginPath(); g.moveTo(0, -.24); g.lineTo(.1, -.28); g.lineTo(.1, -.16); g.lineTo(0, -.18); g.fill(); break;
    case 'pick': g.rotate(.4); stick(.24, wood); g.strokeStyle = mc || '#8a96a3'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.12, -.18); g.quadraticCurveTo(0, -.28, .12, -.18); g.stroke(); break;
    case 'hoe': g.rotate(.3); stick(.3, wood); g.fillStyle = mc || '#8a96a3'; g.fillRect(-.09, -.32, .09, .04); break;
    case 'hammer': g.rotate(.4); stick(.2, wood); g.fillStyle = mc || '#6a6e74'; g.fillRect(-.06, -.25, .12, .06); break;
    case 'basket': g.fillStyle = '#c9a060'; g.beginPath(); g.roundRect(-.07, -.04, .14, .1, .03); g.fill(); g.strokeStyle = '#8a6a3a'; g.lineWidth = .012; g.beginPath(); g.moveTo(-.07, 0); g.lineTo(.07, 0); g.moveTo(-.07, .03); g.lineTo(.07, .03); g.stroke(); g.fillStyle = '#d2504a'; g.beginPath(); g.arc(-.03, -.05, .025, 0, 7); g.arc(.03, -.05, .025, 0, 7); g.fill(); break;
    case 'rod': g.rotate(.6); stick(.4, wood, .02); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .01; g.beginPath(); g.moveTo(0, -.4); g.lineTo(.12, -.1); g.stroke(); break;
    case 'book': g.fillStyle = '#8a3a3a'; g.fillRect(-.06, -.08, .12, .1); g.fillStyle = '#f2ead8'; g.fillRect(-.05, -.07, .1, .02); break;
    case 'staff': stick(.42, '#a07a4a', .03); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(0, -.45, .05, 0, 7); g.fill(); break;
    case 'bag': g.fillStyle = '#b08a4a'; g.beginPath(); g.ellipse(0, .0, .07, .08, 0, 0, 7); g.fill(); g.fillStyle = '#e8b83a'; g.beginPath(); g.arc(0, .01, .025, 0, 7); g.fill(); break;
    case 'flag': stick(.4, wood, .025); g.fillStyle = '#e8e0c8'; g.fillRect(0, -.4, .16, .1); break;
    // tools that fit their age
    case 'harpoon': g.rotate(.2); stick(.42, wood, .026); g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(0, -.56); g.lineTo(.03, -.42); g.lineTo(-.03, -.42); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-.012, -.48); g.lineTo(-.06, -.44); g.lineTo(-.014, -.44); g.fill(); g.beginPath(); g.moveTo(-.012, -.43); g.lineTo(-.055, -.39); g.lineTo(-.014, -.39); g.fill(); g.strokeStyle = '#c9a070'; g.lineWidth = .012; g.beginPath(); g.moveTo(-.02, -.42); g.lineTo(.02, -.4); g.moveTo(-.02, -.4); g.lineTo(.02, -.38); g.stroke(); break;
    case 'net': g.rotate(.2); stick(.26, wood, .022); g.strokeStyle = '#e8dcc0'; g.lineWidth = .012; g.beginPath(); g.ellipse(.07, -.32, .09, .07, .3, 0, 7); g.stroke(); g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(.07 + k * .03, -.39); g.lineTo(.07 + k * .025, -.2); g.moveTo(-.01, -.33 + k * .025); g.lineTo(.15, -.31 + k * .02) } g.moveTo(.0, -.28); g.quadraticCurveTo(.06, -.12, .14, -.28); g.stroke(); break;
    case 'reel': g.rotate(.6); stick(.42, '#4a3a2a', .02); g.fillStyle = '#9aa6b2'; g.beginPath(); g.arc(.03, -.08, .035, 0, 7); g.fill(); g.fillStyle = '#4a4e54'; g.beginPath(); g.arc(.03, -.08, .012, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .01; g.beginPath(); g.moveTo(0, -.42); g.lineTo(.13, -.1); g.stroke(); g.fillStyle = '#e8463a'; g.beginPath(); g.arc(.13, -.1, .018, 0, 7); g.fill(); break;
    case 'drum': g.fillStyle = '#e8d6b0'; g.beginPath(); g.ellipse(0, -.1, .1, .11, 0, 0, 7); g.fill(); g.strokeStyle = '#8a5a32'; g.lineWidth = .02; g.stroke(); g.fillStyle = '#b0442e'; g.beginPath(); g.arc(-.02, -.12, .025, 0, 7); g.fill(); g.strokeStyle = '#7a5232'; g.lineWidth = .016; g.beginPath(); g.moveTo(.06, -.02); g.lineTo(.13, -.2); g.stroke(); g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(.13, -.21, .018, 0, 7); g.fill(); break;
    case 'hbook': g.fillStyle = '#2e3a5a'; g.fillRect(-.065, -.09, .13, .11); g.fillStyle = '#f2ead8'; g.fillRect(-.055, -.08, .11, .015); g.fillStyle = '#e8b83a'; g.beginPath(); g.arc(0, -.03, .022, 0, 7); g.fill(); g.strokeStyle = '#e8b83a'; g.lineWidth = .008; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(Math.cos(a) * .03, -.03 + Math.sin(a) * .03); g.lineTo(Math.cos(a) * .042, -.03 + Math.sin(a) * .042) } g.stroke(); break;
    case 'tablet': g.fillStyle = '#c99a6a'; g.beginPath(); g.roundRect(-.06, -.1, .12, .13, .02); g.fill(); g.strokeStyle = '#8a5e38'; g.lineWidth = .01; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(-.04, -.075 + k * .028); g.lineTo(.04, -.075 + k * .028) } g.stroke(); break;
    case 'scroll': g.fillStyle = '#efe0b8'; g.fillRect(-.06, -.09, .12, .1); g.fillStyle = '#b08a5a'; g.beginPath(); g.roundRect(-.075, -.1, .15, .025, .012); g.fill(); g.beginPath(); g.roundRect(-.075, .0, .15, .025, .012); g.fill(); g.strokeStyle = '#8a6a48'; g.lineWidth = .008; g.beginPath(); g.moveTo(-.04, -.055); g.lineTo(.04, -.055); g.moveTo(-.04, -.03); g.lineTo(.03, -.03); g.stroke(); break;
    case 'laptop': g.fillStyle = '#3a3e44'; g.beginPath(); g.moveTo(-.08, -.01); g.lineTo(.08, -.01); g.lineTo(.1, .02); g.lineTo(-.1, .02); g.closePath(); g.fill(); g.fillStyle = '#4a4e54'; g.fillRect(-.075, -.12, .15, .1); g.fillStyle = '#7ad0f0'; g.fillRect(-.065, -.11, .13, .08); break;
    case 'holopad': g.fillStyle = '#e8eef8'; g.beginPath(); g.roundRect(-.055, -.1, .11, .14, .02); g.fill(); g.fillStyle = 'rgba(111,240,255,.55)'; g.beginPath(); g.moveTo(-.05, -.12); g.lineTo(.05, -.12); g.lineTo(.08, -.26); g.lineTo(-.08, -.26); g.closePath(); g.fill(); g.fillStyle = '#6ff0ff'; g.fillRect(-.04, -.08, .08, .08); break;
    case 'sack': g.fillStyle = '#b8955a'; g.beginPath(); g.moveTo(-.07, .04); g.quadraticCurveTo(-.09, -.06, -.03, -.1); g.lineTo(.03, -.1); g.quadraticCurveTo(.09, -.06, .07, .04); g.closePath(); g.fill(); g.strokeStyle = '#6a4a2a'; g.lineWidth = .015; g.beginPath(); g.moveTo(-.035, -.09); g.lineTo(.035, -.09); g.stroke(); g.fillStyle = '#d8c08a'; g.beginPath(); g.arc(-.012, -.12, .02, 0, 7); g.arc(.018, -.125, .016, 0, 7); g.fill(); break;
    case 'torch': g.rotate(.1); stick(.3, wood, .03); g.fillStyle = '#5e3c24'; g.fillRect(-.025, -.32, .05, .05); g.fillStyle = '#f2a03a'; g.beginPath(); g.moveTo(-.04, -.32); g.quadraticCurveTo(-.05, -.42, 0, -.48); g.quadraticCurveTo(.05, -.42, .04, -.32); g.closePath(); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(-.018, -.32); g.quadraticCurveTo(-.02, -.38, 0, -.41); g.quadraticCurveTo(.02, -.38, .018, -.32); g.fill(); break;
    case 'dstick': g.rotate(.3); stick(.36, wood, .028); g.fillStyle = '#9a8a72'; g.beginPath(); g.moveTo(-.02, -.34); g.lineTo(0, -.42); g.lineTo(.02, -.34); g.fill(); g.fillStyle = '#8a7a62'; g.beginPath(); g.arc(0, -.2, .03, 0, 7); g.fill(); break;
    case 'antler': g.rotate(.4); stick(.16, '#efe6cf', .035); g.strokeStyle = '#efe6cf'; g.lineWidth = .03; g.beginPath(); g.moveTo(0, -.16); g.quadraticCurveTo(.04, -.24, .13, -.2); g.moveTo(0, -.12); g.quadraticCurveTo(-.06, -.18, -.08, -.24); g.stroke(); break;
    case 'jhammer': g.fillStyle = '#d0a020'; g.beginPath(); g.roundRect(-.05, -.26, .1, .16, .02); g.fill(); g.fillStyle = '#3a3e44'; g.fillRect(-.07, -.29, .14, .03); g.fillRect(-.012, -.1, .024, .14); g.strokeStyle = '#2b2018'; g.lineWidth = .012; g.beginPath(); g.moveTo(.05, -.2); g.quadraticCurveTo(.12, -.15, .1, .02); g.stroke(); break;
    case 'csaw': g.rotate(.5); g.fillStyle = '#e8641e'; g.beginPath(); g.roundRect(-.05, -.1, .1, .09, .02); g.fill(); g.fillStyle = '#c9d3de'; g.beginPath(); g.roundRect(-.025, -.34, .05, .25, .025); g.fill(); g.strokeStyle = '#4a4e54'; g.lineWidth = .01; g.setLineDash([.015, .012]); g.beginPath(); g.roundRect(-.03, -.345, .06, .26, .03); g.stroke(); g.setLineDash([]); g.fillStyle = '#2b2018'; g.fillRect(-.04, -.02, .08, .03); break;
    case 'wood': g.fillStyle = '#8a5a32'; g.beginPath(); g.roundRect(-.1, -.06, .2, .07, .03); g.fill(); g.fillStyle = '#c9a070'; g.beginPath(); g.arc(.09, -.025, .03, 0, 7); g.fill(); break;
    case 'stone': g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(0, -.02, .065, 0, 7); g.fill(); break;
    case 'food': g.fillStyle = '#e0b040'; g.beginPath(); g.ellipse(0, -.03, .07, .05, 0, 0, 7); g.fill(); g.fillStyle = '#7cc05a'; g.beginPath(); g.arc(.04, -.07, .03, 0, 7); g.fill(); break;
    case 'gold': g.fillStyle = '#e8b83a'; g.beginPath(); g.arc(0, -.02, .05, 0, 7); g.fill(); break;
  }
  g.restore();
  if (leg) { // a little four-point glint on legendary things
    g.fillStyle = '#ffe9a0'; const gx = x + .05, gy = y - .3;
    g.beginPath(); g.moveTo(gx, gy - .07); g.lineTo(gx + .015, gy - .015); g.lineTo(gx + .07, gy); g.lineTo(gx + .015, gy + .015); g.lineTo(gx, gy + .07); g.lineTo(gx - .015, gy + .015); g.lineTo(gx - .07, gy); g.lineTo(gx - .015, gy - .015); g.closePath(); g.fill();
  }
}
function drawBoat(g, era, cloth, flip) {
  g.save(); if (flip) g.scale(-1, 1);
  const hull = ['#8a6a42', '#7a5232', '#6a4628', '#5e3c24', '#4a3020', '#3e4248', '#5a646e', '#e8eef8'][era];
  g.fillStyle = hull; g.beginPath(); g.moveTo(-.36, -.14); g.lineTo(.4, -.14); g.lineTo(.3, .02); g.lineTo(-.3, .02); g.closePath(); g.fill();
  g.fillStyle = shade(hull, 1.25); g.fillRect(-.36, -.15, .76, .035);
  if (era >= 2 && era <= 4) {
    g.strokeStyle = '#4a3020'; g.lineWidth = .03; g.beginPath(); g.moveTo(-.05, -.14); g.lineTo(-.05, -.75); g.stroke();
    g.fillStyle = era === 2 ? cloth : '#f2ead8'; g.beginPath(); g.moveTo(-.04, -.72); g.quadraticCurveTo(.25, -.45, -.04, -.2); g.closePath(); g.fill();
    if (era === 4) { g.beginPath(); g.moveTo(-.07, -.7); g.quadraticCurveTo(-.3, -.45, -.07, -.22); g.closePath(); g.fill() }
  }
  if (era === 5) { g.fillStyle = '#2a2a2e'; g.fillRect(.02, -.42, .08, .28); g.fillStyle = '#c83a3a'; g.fillRect(.02, -.42, .08, .05) }
  if (era === 6) { g.fillStyle = '#7a848e'; g.fillRect(-.12, -.3, .3, .16) }
  if (era === 7) { g.fillStyle = '#6ff0ff'; g.fillRect(-.36, -.05, .7, .03) }
  g.restore();
}

// ---------------- war machines and planes (late ages) ----------------
function drawTank(g, col, era, flip, frame) {
  g.save(); if (flip) g.scale(-1, 1);
  const body = era >= 7 ? '#dfe6ee' : shade(col, .82), dark = era >= 7 ? '#7a8692' : shade(col, .5);
  // tracks
  g.fillStyle = '#2c2c32'; g.beginPath(); g.roundRect(-.38, -.13, .76, .14, .07); g.fill();
  g.fillStyle = '#55565e'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-.28 + k * .14 + (frame ? .03 : 0), -.06, .035, 0, 7); g.fill() }
  // hull
  g.fillStyle = body; g.beginPath(); g.moveTo(-.36, -.13); g.lineTo(-.3, -.27); g.lineTo(.3, -.27); g.lineTo(.38, -.13); g.closePath(); g.fill();
  g.fillStyle = dark; g.fillRect(-.36, -.15, .74, .025);
  // turret and gun
  g.fillStyle = body; g.beginPath(); g.roundRect(-.16, -.4, .3, .14, .06); g.fill();
  g.fillStyle = dark; g.fillRect(.12, -.35, .34, .045);
  if (era >= 7) { g.fillStyle = '#6ff0ff'; g.fillRect(.42, -.36, .06, .06) }
  g.fillStyle = col; g.fillRect(-.12, -.37, .1, .06);
  g.restore();
}
function drawPlane(g, col, era, flip) {
  g.save(); if (flip) g.scale(-1, 1);
  const body = era >= 7 ? '#eef3f8' : '#e8e2d2';
  if (era >= 7) { // sleek jet
    g.fillStyle = shade(col, .8); g.beginPath(); g.moveTo(-.1, -.02); g.lineTo(-.34, -.3); g.lineTo(-.22, -.3); g.lineTo(.12, -.02); g.closePath(); g.fill();
    g.fillStyle = body; g.beginPath(); g.moveTo(-.5, -.04); g.quadraticCurveTo(.1, -.12, .52, -.02); g.quadraticCurveTo(.1, .06, -.5, .02); g.closePath(); g.fill();
    g.fillStyle = shade(col, .8); g.beginPath(); g.moveTo(-.1, 0); g.lineTo(-.3, .26); g.lineTo(-.18, .26); g.lineTo(.12, 0); g.closePath(); g.fill();
    g.fillStyle = '#5ad8ff'; g.beginPath(); g.ellipse(.3, -.05, .08, .03, 0, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(-.5, -.04); g.lineTo(-.58, -.2); g.lineTo(-.44, -.05); g.fill();
  } else { // propeller plane
    g.fillStyle = shade(col, .85); g.beginPath(); g.roundRect(-.06, -.36, .16, .72, .05); g.fill(); // wings
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, .4, .07, 0, 0, 7); g.fill();
    g.fillStyle = shade(col, .85); g.beginPath(); g.roundRect(-.38, -.13, .08, .26, .03); g.fill(); // tail
    g.fillStyle = col; g.fillRect(-.02, -.07, .1, .14);
    g.fillStyle = '#3a3a40'; g.beginPath(); g.ellipse(.42, 0, .02, .14, 0, 0, 7); g.fill();
  }
  g.restore();
}

// ---------------- animals ----------------
function drawAnimal(g, a, frame, flip) {
  g.save(); if (flip) g.scale(-1, 1);
  const leg = (x, c) => { g.fillStyle = c; g.fillRect(x, -.12, .04, .12) };
  switch (ANIMALS[a].id) {
    case 'woolly':
      leg(-.1 - (frame ? .02 : 0), '#3a3436'); leg(.06 + (frame ? .02 : 0), '#3a3436');
      g.fillStyle = '#f4f0e6'; for (const [x, y, r] of [[-.08, -.2, .09], [.04, -.22, .1], [-.02, -.28, .09], [.1, -.18, .08], [-.12, -.16, .07]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
      g.fillStyle = '#4a4246'; g.beginPath(); g.ellipse(.17, -.22, .055, .065, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(.19, -.23, .012, 0, 7); g.fill();
      break;
    case 'antler':
      leg(-.1, '#6a4a2a'); leg(.07, '#6a4a2a'); leg(-.05 + (frame ? .03 : 0), '#6a4a2a');
      g.fillStyle = '#b07a4c'; g.beginPath(); g.ellipse(0, -.2, .15, .08, 0, 0, 7); g.fill();
      g.fillStyle = '#f2e6d2'; g.beginPath(); g.ellipse(-.13, -.22, .03, .03, 0, 0, 7); g.fill();
      g.fillStyle = '#b07a4c'; g.beginPath(); g.ellipse(.15, -.33, .05, .045, -.4, 0, 7); g.fill(); g.fillRect(.1, -.33, .05, .12);
      g.strokeStyle = '#e8d8b8'; g.lineWidth = .025; g.beginPath(); g.moveTo(.14, -.37); g.lineTo(.1, -.5); g.lineTo(.05, -.55); g.moveTo(.1, -.5); g.lineTo(.14, -.56); g.moveTo(.17, -.37); g.lineTo(.2, -.5); g.lineTo(.26, -.53); g.stroke();
      break;
    case 'prowler':
      leg(-.12 + (frame ? .02 : 0), '#4a5058'); leg(.08 - (frame ? .02 : 0), '#4a5058');
      g.strokeStyle = '#6c7680'; g.lineWidth = .05; g.beginPath(); g.moveTo(-.14, -.2); g.quadraticCurveTo(-.26, -.24, -.28, -.32); g.stroke();
      g.fillStyle = '#6c7680'; g.beginPath(); g.ellipse(0, -.19, .16, .075, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(.16, -.25, .07, .06, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(.2, -.24); g.lineTo(.29, -.22); g.lineTo(.2, -.2); g.fill();
      g.beginPath(); g.moveTo(.12, -.29); g.lineTo(.14, -.37); g.lineTo(.17, -.3); g.fill();
      g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(.18, -.26, .014, 0, 7); g.fill();
      break;
    case 'crab':
      g.strokeStyle = '#b04428'; g.lineWidth = .025; for (let k = -1; k <= 1; k += 2) { g.beginPath(); g.moveTo(k * .06, -.06); g.lineTo(k * .14, -.01); g.stroke() }
      g.fillStyle = '#e0663e'; g.beginPath(); g.ellipse(0, -.08, .1, .065, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(-.13, -.14, .04, 0, 7); g.arc(.13, -.14, .04, 0, 7); g.fill();
      g.fillStyle = '#222'; g.beginPath(); g.arc(-.03, -.14, .015, 0, 7); g.arc(.03, -.14, .015, 0, 7); g.fill();
      break;
    case 'titan': drawTitan(g, frame); break;
    case 'drake': g.scale(1.45, 1.45); drawDrake(g, frame); break;
  }
  g.restore();
}

// a winged fire-lizard, centred on its body, facing right; frame 0 = wings up, 1 = wings down
function drawDrake(g, frame) {
  const red = '#c8452e', dark = '#86281f', belly = '#f2b45a', mem = '#a8352a', memIn = '#e06a44';
  const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill() };
  const wing = (dx, c1, c2) => {
    const up = !frame, P = up ? [.2 + dx, -.1, .1 + dx, -.98, -.12 + dx, -.72, -.32 + dx, -.78, -.42 + dx, -.5, -.22 + dx, -.06] : [.2 + dx, -.06, .12 + dx, .6, -.08 + dx, .38, -.28 + dx, .48, -.4 + dx, .2, -.22 + dx, -.04];
    poly(P, c1);
    g.fillStyle = c2; g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(P[2] * .7 + P[0] * .3, P[3] * .7 + P[1] * .3); g.lineTo(P[6] * .6 + P[0] * .4, P[7] * .6 + P[1] * .4); g.lineTo(P[10], P[11]); g.closePath(); g.fill();
    g.strokeStyle = dark; g.lineWidth = .035; g.beginPath(); for (let i = 2; i <= 8; i += 2) { g.moveTo(P[0], P[1]); g.lineTo(P[i], P[i + 1]) } g.stroke();
  };
  wing(-.12, dark, '#9a3024'); // far wing
  // tail
  g.strokeStyle = red; g.lineWidth = .13; g.beginPath(); g.moveTo(-.3, 0); g.quadraticCurveTo(-.72, .26, -1.0, .02); g.stroke();
  poly([-.96, -.1, -1.14, .04, -.94, .14], dark);
  // legs
  g.strokeStyle = dark; g.lineWidth = .07; g.beginPath(); g.moveTo(-.16, .1); g.lineTo(-.22, .3); g.moveTo(.16, .1); g.lineTo(.12, .3); g.stroke();
  // body and belly
  g.fillStyle = red; g.beginPath(); g.ellipse(0, 0, .42, .2, -.08, 0, 7); g.fill();
  g.fillStyle = belly; g.beginPath(); g.ellipse(.03, .08, .3, .09, -.08, 0, 7); g.fill();
  // spines on the back
  g.fillStyle = dark; for (let k = 0; k < 4; k++) { const x = -.3 + k * .17; poly([x - .05, -.15 + k * .01, x, -.27 + k * .01, x + .05, -.16 + k * .01], dark) }
  // neck and head
  g.strokeStyle = red; g.lineWidth = .15; g.beginPath(); g.moveTo(.28, -.06); g.quadraticCurveTo(.56, -.12, .68, -.32); g.stroke();
  g.fillStyle = red; g.beginPath(); g.ellipse(.78, -.35, .16, .1, .12, 0, 7); g.fill();
  poly([.86, -.4, 1.02, -.32, .88, -.27], red);
  g.fillStyle = belly; g.beginPath(); g.ellipse(.84, -.29, .1, .035, .15, 0, 7); g.fill();
  g.strokeStyle = '#f0e0c0'; g.lineWidth = .04; g.beginPath(); g.moveTo(.7, -.42); g.lineTo(.58, -.56); g.moveTo(.76, -.44); g.lineTo(.7, -.6); g.stroke();
  g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(.8, -.38, .03, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,170,60,.7)'; g.beginPath(); g.arc(1.02, -.33, .035, 0, 7); g.fill();
  wing(0, mem, memIn); // near wing
}

// a walking mountain, about two tiles tall, facing right
function drawTitan(g, frame) {
  const rock = '#857868', dark = '#5e5448', lite = '#a59a88', moss = '#6f9a4a', vein = '#ffb347';
  const blob = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() };
  const lump = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill() };
  const glow = (path, w) => { g.strokeStyle = 'rgba(255,110,40,.35)'; g.lineWidth = w * 2.6; g.stroke(path); g.strokeStyle = vein; g.lineWidth = w; g.stroke(path) };
  const lift = frame ? .08 : 0;
  // back arm and leg (darker)
  lump([-.62, -1.45, -.38, -1.3, -.62, -.72, -.86, -.8], dark);
  blob(-.78, -.62, .24, .2, dark);
  lump([-.48, -.78, -.16, -.78, -.12, -lift, -.52, -lift], dark);
  // body
  lump([-.72, -1.05, -.6, -1.62, -.22, -1.92, .34, -1.86, .7, -1.5, .74, -.98, .46, -.66, -.42, -.64], rock);
  lump([-.72, -1.05, -.42, -.64, .46, -.66, .74, -.98, .3, -.9, -.3, -.92], dark);
  lump([-.6, -1.62, -.22, -1.92, .1, -1.88, -.2, -1.62, -.46, -1.3], lite);
  // front leg
  lump([.0, -.76, .36, -.76, .4, -.08 + lift, -.04, -.08 + lift], rock);
  lump([-.04, -.08 + lift, .4, -.08 + lift, .46, lift * .3, -.08, lift * .3], dark);
  // head
  lump([.18, -1.84, .3, -2.22, .62, -2.26, .78, -2.0, .7, -1.74, .36, -1.7], rock);
  lump([.3, -2.22, .62, -2.26, .54, -2.12, .36, -2.08], lite);
  blob(.6, -2.0, .055, .04, '#ffe08a'); blob(.43, -2.0, .045, .035, '#ffe08a');
  g.fillStyle = 'rgba(255,200,90,.35)'; g.beginPath(); g.arc(.6, -2.0, .11, 0, 7); g.arc(.43, -2.0, .09, 0, 7); g.fill();
  // moss on the shoulders
  blob(-.3, -1.82, .2, .07, moss); blob(.02, -1.9, .14, .055, '#86b45a'); blob(-.52, -1.58, .1, .06, moss);
  // magma veins
  const v = new Path2D(); v.moveTo(-.2, -1.6); v.lineTo(-.05, -1.38); v.lineTo(-.18, -1.18); v.lineTo(.02, -.98);
  v.moveTo(.36, -1.6); v.lineTo(.26, -1.32); v.lineTo(.42, -1.12);
  v.moveTo(.1, -.7); v.lineTo(.16, -.42); v.lineTo(.1, -.2);
  glow(v, .045);
  // front arm, swinging
  const sw = frame ? .12 : -.06;
  lump([.48, -1.52, .74, -1.4, .9 + sw, -.82, .66 + sw, -.76], rock);
  blob(.82 + sw, -.7, .27, .23, rock); blob(.76 + sw, -.62, .2, .12, dark);
  const v2 = new Path2D(); v2.moveTo(.62, -1.36); v2.lineTo(.74 + sw * .6, -1.06); v2.lineTo(.7 + sw, -.86); glow(v2, .035);
}

// ---------------- buildings ----------------
// all drawn with the tile's bottom-centre at 0,0; one tile is 1 wide
function roofShape(g, sh, x0, x1, y, h, col, col2) {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  g.fillStyle = col;
  switch (sh) {
    case 'gable': case 'stilt': g.beginPath(); g.moveTo(x0 - .05, y); g.lineTo(cx, y - h); g.lineTo(x1 + .05, y); g.closePath(); g.fill(); g.fillStyle = col2; g.beginPath(); g.moveTo(cx, y - h); g.lineTo(x1 + .05, y); g.lineTo(cx + w * .1, y); g.closePath(); g.fill(); break;
    case 'dome': g.beginPath(); g.ellipse(cx, y, w / 2 + .04, h, 0, Math.PI, 0); g.fill(); g.fillStyle = col2; g.beginPath(); g.ellipse(cx + w * .12, y, w / 2 * .7, h * .75, 0, Math.PI * 1.5, 0); g.fill(); break;
    case 'flat': g.fillRect(x0 - .03, y - h * .35, w + .06, h * .35); g.fillStyle = col2; g.fillRect(x0 - .03, y - h * .1, w + .06, h * .1); break;
    case 'block': g.fillRect(x0 - .05, y - h * .45, w + .1, h * .45); g.fillStyle = col2; g.fillRect(x0 - .05, y - h * .15, w + .1, h * .15); break;
    case 'spire': g.beginPath(); g.moveTo(x0 - .02, y); g.lineTo(cx, y - h * 1.6); g.lineTo(x1 + .02, y); g.closePath(); g.fill(); g.fillStyle = col2; g.beginPath(); g.moveTo(cx, y - h * 1.6); g.lineTo(x1 + .02, y); g.lineTo(cx, y); g.closePath(); g.fill(); break;
    case 'crystal': g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w * .2, y - h); g.lineTo(cx, y - h * 1.5); g.lineTo(x1 - w * .2, y - h); g.lineTo(x1, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x0 + w * .2, y - h); g.lineTo(cx, y - h * 1.5); g.lineTo(cx, y); g.closePath(); g.fill(); break;
    case 'tent': g.beginPath(); g.moveTo(x0 - .06, y); g.quadraticCurveTo(cx, y - h * 1.5, x1 + .06, y); g.closePath(); g.fill(); break;
  }
}
const SHAPE = {hearth: 'gable', moss: 'dome', ember: 'flat', tide: 'stilt', stone: 'block', sky: 'spire', glim: 'crystal', tusk: 'tent'};
function windows(g, x0, y0, cols, rows, w, h, gx, gy, lit) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    g.fillStyle = lit && ((r * 7 + c * 3) % 4) ? '#ffe7a0' : '#3a4656';
    g.fillRect(x0 + c * gx, y0 + r * gy, w, h);
  }
}
function flag(g, x, y, h, col) {
  g.strokeStyle = '#3a2a20'; g.lineWidth = .025; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke();
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + .2, y - h + .05); g.lineTo(x, y - h + .11); g.closePath(); g.fill();
}
function drawSymbol(g, sym, x, y, r, col) {
  g.save(); g.translate(x, y); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = r * .25;
  switch (sym) {
    case 'sun': g.beginPath(); g.arc(0, 0, r * .45, 0, 7); g.fill(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * r * .6, Math.sin(a) * r * .6); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke() } break;
    case 'moon': g.beginPath(); g.arc(0, 0, r * .8, .6, Math.PI * 2 - .6); g.arc(r * .35, 0, r * .55, Math.PI * 2 - 1, 1, true); g.fill(); break;
    case 'tree': g.fillRect(-r * .12, 0, r * .24, r * .8); g.beginPath(); g.arc(0, -r * .2, r * .6, 0, 7); g.fill(); break;
    case 'flame': g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * .8, 0, 0, r * .8); g.quadraticCurveTo(-r * .8, 0, 0, -r); g.fill(); break;
    case 'wave': g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * .5, -r * .6, 0, 0); g.quadraticCurveTo(r * .5, r * .6, r, 0); g.stroke(); g.beginPath(); g.moveTo(-r, r * .5); g.quadraticCurveTo(-r * .5, -r * .1, 0, r * .5); g.quadraticCurveTo(r * .5, r * 1.1, r, r * .5); g.stroke(); break;
    case 'star': g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .42 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } g.closePath(); g.fill(); break;
    case 'eye': g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * .8, r, 0); g.quadraticCurveTo(0, r * .8, -r, 0); g.fill(); g.fillStyle = '#1a1a2a'; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); break;
    case 'mountain': g.beginPath(); g.moveTo(-r, r * .7); g.lineTo(-r * .2, -r * .7); g.lineTo(r * .2, 0); g.lineTo(r * .5, -r * .4); g.lineTo(r, r * .7); g.closePath(); g.fill(); break;
    case 'spiral': g.beginPath(); for (let k = 0; k < 40; k++) { const a = k * .35, rr = r * k / 40; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } g.stroke(); break;
    case 'hand': g.beginPath(); g.roundRect(-r * .5, -r * .2, r, r * .9, r * .3); g.fill(); for (let k = 0; k < 4; k++) g.fillRect(-r * .5 + k * r * .27, -r * .8, r * .2, r * .7); break;
  }
  g.restore();
}

function drawBuilding(g, type, tier, race, col, extra) {
  const st = STYLE[race], sh = SHAPE[race];
  const T = vtOf(tier), late = ERAS[tier] && ERAS[tier].late ? ERAS[tier].id : '';
  const box = (x0, y0, w, h, c, c2) => { g.fillStyle = c; g.fillRect(x0, y0, w, h); g.fillStyle = c2 || shade(c, .82); g.fillRect(x0 + w * .72, y0, w * .28, h) };
  const door = (x, y, w, h) => { g.fillStyle = '#4a3226'; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]); g.fill() };
  switch (type) {
    case 'house': {
      if (T === 0) { // huts
        if (sh === 'tent') { g.fillStyle = st.wall; g.beginPath(); g.moveTo(-.36, 0); g.lineTo(0, -.6); g.lineTo(.36, 0); g.fill(); g.fillStyle = st.wall2; g.beginPath(); g.moveTo(0, -.6); g.lineTo(.36, 0); g.lineTo(.08, 0); g.fill(); g.strokeStyle = st.trim; g.lineWidth = .04; g.beginPath(); g.moveTo(-.08, -.52); g.quadraticCurveTo(-.2, -.7, -.1, -.78); g.moveTo(.08, -.52); g.quadraticCurveTo(.2, -.7, .1, -.78); g.stroke(); door(0, 0, .14, .2); break }
        if (sh === 'crystal') { for (const [x, h, c] of [[-.18, .45, st.roof2], [.16, .38, st.roof], [0, .62, st.wall2]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - .12, 0); g.lineTo(x, -h); g.lineTo(x + .12, 0); g.fill() } g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(0, -.62); g.lineTo(-.06, -.2); g.lineTo(0, -.1); g.fill(); break }
        if (sh === 'block') { g.fillStyle = st.wall2; for (const [x, y, r] of [[-.2, -.12, .14], [.18, -.12, .14], [0, -.14, .16], [-.1, -.3, .13], [.1, -.3, .13], [0, -.44, .11]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() } g.fillStyle = st.wall; for (const [x, y, r] of [[-.22, -.15, .07], [.0, -.2, .08], [.06, -.36, .06]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() } door(0, 0, .14, .18); break }
        const stilt = sh === 'stilt', by = stilt ? -.18 : 0;
        if (stilt) { g.strokeStyle = st.trim; g.lineWidth = .05; g.beginPath(); g.moveTo(-.24, 0); g.lineTo(-.24, by); g.moveTo(.24, 0); g.lineTo(.24, by); g.moveTo(0, 0); g.lineTo(0, by); g.stroke() }
        g.fillStyle = sh === 'dome' ? st.roof : st.thatch;
        if (sh === 'dome') { g.beginPath(); g.ellipse(0, by, .36, .42, 0, Math.PI, 0); g.fill(); g.fillStyle = st.roof2; g.beginPath(); g.ellipse(.08, by, .24, .34, 0, Math.PI * 1.5, 0); g.fill(); g.fillStyle = '#a9dc78'; g.beginPath(); g.ellipse(-.1, by - .38, .06, .1, -.6, 0, 7); g.fill() }
        else if (sh === 'flat') { g.fillStyle = st.wall; g.beginPath(); g.ellipse(0, by, .34, .38, 0, Math.PI, 0); g.fill(); g.fillStyle = st.wall2; g.beginPath(); g.ellipse(.08, by, .22, .32, 0, Math.PI * 1.5, 0); g.fill() }
        else if (sh === 'spire') { g.fillStyle = st.wall2; g.beginPath(); g.moveTo(-.3, by); g.lineTo(0, by - .72); g.lineTo(.3, by); g.fill(); g.fillStyle = st.roof; g.beginPath(); g.moveTo(0, by - .72); g.lineTo(.3, by); g.lineTo(.06, by); g.fill() }
        else { g.fillStyle = st.wall2; g.fillRect(-.26, by - .22, .52, .22); g.fillStyle = st.thatch; g.beginPath(); g.moveTo(-.36, by - .16); g.lineTo(0, by - .62); g.lineTo(.36, by - .16); g.closePath(); g.fill(); g.fillStyle = shade(st.thatch, .8); g.beginPath(); g.moveTo(0, by - .62); g.lineTo(.36, by - .16); g.lineTo(.1, by - .16); g.fill() }
        door(0, by, .14, .2);
        break;
      }
      if (T <= 2) {
        const stilt = sh === 'stilt', by = stilt ? -.2 : 0, h = sh === 'spire' ? .42 : .32;
        if (stilt) { g.strokeStyle = st.trim; g.lineWidth = .05; g.beginPath(); g.moveTo(-.28, 0); g.lineTo(-.28, by); g.moveTo(.28, 0); g.lineTo(.28, by); g.stroke() }
        const w = sh === 'spire' ? .44 : .62;
        box(-w / 2, by - h, w, h, st.wall, st.wall2);
        if (T === 2 || sh === 'block') { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = .015; for (let y = by - h + .08; y < by; y += .08) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke() } }
        roofShape(g, sh, -w / 2, w / 2, by - h, sh === 'flat' || sh === 'block' ? .2 : .3, st.roof, st.roof2);
        door(-.06, by, .13, .2); windows(g, .08, by - h + .08, 1, 1, .09, .09, 0, 0, false);
        break;
      }
      if (T === 3) {
        const w = .7, h = .55;
        box(-w / 2, -h, w, h, st.wall, st.wall2);
        g.strokeStyle = st.trim; g.lineWidth = .03; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.moveTo(-w / 2 + .12, -h); g.lineTo(-w / 2 + .12, 0); g.moveTo(w / 2 - .12, -h); g.lineTo(w / 2 - .12, 0); g.stroke();
        roofShape(g, sh, -w / 2, w / 2, -h, .3, st.roof, st.roof2);
        door(0, 0, .13, .2); windows(g, -.25, -h + .08, 2, 1, .1, .1, .42, 0, false);
        break;
      }
      if (T === 4 || T === 5) {
        const w = .66, h = T === 4 ? .78 : .86, wall = T === 5 ? mix(st.wall, '#a8553e', .55) : st.wall;
        box(-w / 2, -h, w, h, wall, shade(wall, .82));
        windows(g, -.24, -h + .1, 3, 3, .1, .12, .17, .22, T === 5);
        roofShape(g, sh === 'dome' || sh === 'tent' ? 'gable' : sh, -w / 2, w / 2, -h, .22, st.roof, st.roof2);
        g.fillStyle = '#5a4a44'; g.fillRect(.14, -h - .2, .08, .2);
        door(0, 0, .14, .2);
        break;
      }
      if (T === 6) {
        const w = .74, h = 1.25;
        box(-w / 2, -h, w, h, mix(st.wall, '#c8ccd2', .6), mix(st.wall2, '#9aa0a8', .6));
        windows(g, -.3, -h + .1, 4, 6, .1, .1, .16, .19, true);
        g.fillStyle = st.roof; g.fillRect(-w / 2 - .02, -h - .06, w + .04, .07);
        g.fillStyle = col; g.fillRect(-w / 2, -h + .02, w, .04);
        break;
      }
      if (late === 'signal') { // Signal age: square tower of dark glass with a dish on top
        const w = .66, h = 1.45;
        box(-w / 2, -h, w, h, '#4e6a84', '#3a5068');
        g.fillStyle = '#7fa6c4'; for (let y = -h + .1; y < -.1; y += .13) g.fillRect(-w / 2 + .04, y, w * .66, .05);
        g.fillStyle = col; g.fillRect(-w / 2, -h, w, .06);
        g.strokeStyle = '#8a96a3'; g.lineWidth = .03; g.beginPath(); g.moveTo(.12, -h); g.lineTo(.12, -h - .14); g.stroke();
        g.fillStyle = '#e8eef4'; g.beginPath(); g.ellipse(.12, -h - .16, .12, .05, -.5, 0, Math.PI); g.fill();
        door(0, 0, .14, .18);
        break;
      }
      // Star age: rounded glass tower
      const w = .62, h = 1.6;
      g.fillStyle = '#a8d4ee'; g.beginPath(); g.roundRect(-w / 2, -h, w, h, [.3, .3, .04, .04]); g.fill();
      g.fillStyle = '#6f9cc8'; g.beginPath(); g.roundRect(w * .1, -h + .04, w * .4, h - .04, [0, .28, .04, 0]); g.fill();
      g.fillStyle = col; g.fillRect(-w / 2, -h * .55, w, .05); g.fillRect(-w / 2, -h * .25, w, .05);
      g.fillStyle = '#eaf6ff'; g.fillRect(-w / 2 + .08, -h + .2, .05, h - .3);
      g.fillStyle = st.roof; g.beginPath(); g.arc(0, -h + .02, .08, 0, 7); g.fill();
      break;
    }
    case 'hall': {
      if (T === 0) {
        // big tent + totem + fire pit
        g.fillStyle = st.thatch; g.beginPath(); g.moveTo(-.55, 0); g.lineTo(-.1, -.8); g.lineTo(.35, 0); g.fill();
        g.fillStyle = shade(st.thatch, .78); g.beginPath(); g.moveTo(-.1, -.8); g.lineTo(.35, 0); g.lineTo(0, 0); g.fill();
        door(-.12, 0, .16, .26);
        g.fillStyle = st.trim; g.fillRect(.42, -.85, .08, .85); g.fillStyle = col; g.beginPath(); g.arc(.46, -.86, .09, 0, 7); g.fill();
        g.fillStyle = '#e8e0c8'; g.fillRect(.38, -.62, .16, .05);
        break;
      }
      if (T <= 2) {
        const w = 1.1, h = .45;
        box(-w / 2, -h, w, h, st.wall, st.wall2);
        if (T === 2) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = .015; for (let y = -h + .08; y < 0; y += .08) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke() } }
        roofShape(g, sh === 'spire' || sh === 'crystal' ? 'gable' : sh, -w / 2, w / 2, -h, .42, st.roof, st.roof2);
        door(0, 0, .2, .28); windows(g, -.38, -h + .12, 2, 1, .1, .1, .62, 0, true);
        flag(g, 0, -h - .42, .4, col);
        break;
      }
      if (T <= 4) { // castle keep
        const stone = T === 4 ? '#b8b0a4' : '#a8a096';
        box(-.55, -.55, 1.1, .55, stone, '#8a8278');
        for (const x of [-.6, .38]) { box(x, -1.0, .22, 1.0, stone, '#8a8278'); for (let k = 0; k < 3; k++) { g.fillStyle = stone; g.fillRect(x + k * .08, -1.06, .05, .06) } roofShape(g, 'spire', x - .02, x + .24, -1.0, .2, st.roof, st.roof2) }
        box(-.25, -1.0, .5, .45, stone, '#8a8278');
        for (let k = 0; k < 4; k++) { g.fillStyle = stone; g.fillRect(-.25 + k * .14, -1.06, .08, .06) }
        door(0, 0, .22, .32); windows(g, -.12, -.88, 2, 1, .08, .14, .16, 0, true);
        flag(g, 0, -1.06, .4, col);
        break;
      }
      if (T === 5) { // palace with dome
        box(-.65, -.6, 1.3, .6, '#e6dccb', '#c8bca8');
        windows(g, -.55, -.5, 5, 2, .1, .12, .24, .22, true);
        g.fillStyle = '#d8ccb8'; g.fillRect(-.3, -.85, .6, .25);
        g.fillStyle = mix(st.roof, '#6a9aa8', .5); g.beginPath(); g.ellipse(0, -.85, .32, .38, 0, Math.PI, 0); g.fill();
        g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-.1, -.95, .08, .2, 0, Math.PI, 0); g.fill();
        door(0, 0, .2, .3); flag(g, 0, -1.22, .35, col);
        break;
      }
      if (T === 6) { // capitol tower
        box(-.6, -.5, 1.2, .5, '#d6dade', '#aab0b8');
        box(-.32, -2.0, .64, 1.5, '#c2cad2', '#94a0ac');
        windows(g, -.26, -1.9, 4, 9, .08, .09, .14, .155, true);
        g.fillStyle = col; g.fillRect(-.32, -2.04, .64, .06);
        g.strokeStyle = '#5a646e'; g.lineWidth = .03; g.beginPath(); g.moveTo(0, -2.04); g.lineTo(0, -2.4); g.stroke();
        g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(0, -2.4, .03, 0, 7); g.fill();
        door(0, 0, .2, .28);
        break;
      }
      { // star spire
        g.fillStyle = '#c8e4f6'; g.beginPath(); g.moveTo(-.5, 0); g.lineTo(-.18, -1.8); g.lineTo(0, -2.7); g.lineTo(.18, -1.8); g.lineTo(.5, 0); g.closePath(); g.fill();
        g.fillStyle = '#7aa8d8'; g.beginPath(); g.moveTo(0, -2.7); g.lineTo(.18, -1.8); g.lineTo(.5, 0); g.lineTo(.08, 0); g.closePath(); g.fill();
        g.strokeStyle = col; g.lineWidth = .06; g.beginPath(); g.ellipse(0, -1.6, .42, .12, 0, 0, 7); g.stroke();
        g.fillStyle = '#6ff0ff'; g.beginPath(); g.arc(0, -2.7, .06, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-.06, -1.7, .04, 1.5);
        break;
      }
    }
    case 'temple': {
      const rc = extra && extra.c || '#ffd34a', sym = extra && extra.s || 'sun';
      if (T <= 2) { // shrine: stone ring + altar
        for (const x of [-.36, -.12, .12, .36]) { g.fillStyle = '#9a948a'; g.fillRect(x - .06, -.42, .12, .42); g.fillStyle = '#b8b2a8'; g.fillRect(x - .06, -.42, .05, .42) }
        g.fillStyle = '#8a847a'; g.fillRect(-.46, -.5, .92, .09);
        drawSymbol(g, sym, 0, -.72, .17, rc);
        break;
      }
      if (T <= 4) {
        box(-.5, -.55, 1, .55, '#e8e0d0', '#c8bea8');
        for (const x of [-.4, -.2, 0, .2, .4]) { g.fillStyle = '#fffaf0'; g.fillRect(x - .03, -.5, .06, .5) }
        g.fillStyle = rc; g.beginPath(); g.moveTo(-.58, -.55); g.lineTo(0, -.85); g.lineTo(.58, -.55); g.closePath(); g.fill();
        drawSymbol(g, sym, 0, -1.02, .14, rc);
        break;
      }
      // cathedral
      box(-.5, -.75, 1, .75, '#ece6da', '#c8bea8');
      box(-.16, -1.5, .32, .75, '#ece6da', '#c8bea8');
      g.fillStyle = rc; g.beginPath(); g.moveTo(-.2, -1.5); g.lineTo(0, -1.95); g.lineTo(.2, -1.5); g.closePath(); g.fill();
      g.fillStyle = rc; g.beginPath(); g.arc(0, -1.1, .1, 0, 7); g.fill(); g.fillStyle = '#ffe7a0'; g.beginPath(); g.arc(0, -1.1, .06, 0, 7); g.fill();
      windows(g, -.4, -.6, 3, 1, .08, .22, .3, 0, true);
      drawSymbol(g, sym, 0, -2.1, .13, rc);
      door(0, 0, .2, .3);
      break;
    }
    case 'library': {
      const w = .8, h = T >= 4 ? .6 : .45;
      box(-w / 2, -h, w, h, T >= 5 ? '#d8cfc0' : st.wall, T >= 5 ? '#b8ae9e' : st.wall2);
      if (T >= 4) { g.fillStyle = mix(st.roof, '#5a8a9a', .5); g.beginPath(); g.ellipse(0, -h, .3, .3, 0, Math.PI, 0); g.fill() }
      else roofShape(g, sh === 'crystal' || sh === 'spire' ? 'gable' : sh, -w / 2, w / 2, -h, .28, st.roof, st.roof2);
      g.fillStyle = '#7a3a3a'; g.fillRect(-.3, -h + .1, .1, .14); g.fillStyle = '#3a5a8a'; g.fillRect(-.18, -h + .12, .08, .12); g.fillStyle = '#4a7a3a'; g.fillRect(-.08, -h + .1, .09, .14);
      door(.2, 0, .14, .22);
      break;
    }
    case 'barracks': {
      const w = .9, h = .4;
      g.strokeStyle = st.trim; g.lineWidth = .03; for (let x = -.5; x <= .5; x += .1) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -.2); g.stroke() }
      box(-w / 2, -h - .05, w, h, T >= 5 ? '#8a8a7a' : st.wall2, T >= 5 ? '#6a6a5a' : shade(st.wall2, .8));
      roofShape(g, T >= 5 ? 'flat' : (sh === 'crystal' || sh === 'spire' ? 'gable' : sh), -w / 2, w / 2, -h - .05, .22, T >= 5 ? '#5a5a4a' : st.roof, st.roof2);
      g.strokeStyle = '#c9d3de'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.12, -.38); g.lineTo(.12, -.14); g.moveTo(.12, -.38); g.lineTo(-.12, -.14); g.stroke();
      flag(g, .4, -h - .05, .35, col);
      break;
    }
    case 'forge': {
      box(-.4, -.4, .8, .4, '#8a7a6a', '#6a5a4a');
      roofShape(g, 'flat', -.4, .4, -.4, .18, '#4a3a30', '#3a2a22');
      g.fillStyle = '#4a4040'; g.fillRect(.18, -.78, .14, .4);
      g.fillStyle = '#ff9a3a'; g.beginPath(); g.roundRect(-.28, -.26, .22, .2, .05); g.fill(); g.fillStyle = '#ffe08a'; g.fillRect(-.22, -.2, .1, .1);
      g.fillStyle = '#3a3a40'; g.fillRect(.02, -.14, .2, .06); g.fillRect(.08, -.08, .08, .08);
      break;
    }
    case 'market': {
      for (const [x, c] of [[-.3, col], [.22, '#f2ead8']]) {
        g.strokeStyle = '#6a4a2e'; g.lineWidth = .03; g.beginPath(); g.moveTo(x - .18, 0); g.lineTo(x - .18, -.36); g.moveTo(x + .18, 0); g.lineTo(x + .18, -.36); g.stroke();
        g.fillStyle = '#b08a5a'; g.fillRect(x - .2, -.16, .4, .08);
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#f6f0e2' : c; g.fillRect(x - .22 + k * .11, -.46, .11, .12) }
        g.fillStyle = '#e0a040'; g.beginPath(); g.arc(x - .06, -.19, .04, 0, 7); g.fill(); g.fillStyle = '#c84a3a'; g.beginPath(); g.arc(x + .06, -.19, .04, 0, 7); g.fill();
      }
      break;
    }
    case 'tower': {
      if (T >= 6) { // radar mast
        g.strokeStyle = '#8a96a3'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.2, 0); g.lineTo(0, -1.4); g.lineTo(.2, 0); g.moveTo(-.12, -.5); g.lineTo(.12, -.5); g.moveTo(-.07, -.9); g.lineTo(.07, -.9); g.stroke();
        g.fillStyle = '#d8e0e8'; g.beginPath(); g.ellipse(0, -1.45, .2, .08, -.3, 0, 7); g.fill(); g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(0, -1.52, .03, 0, 7); g.fill();
        break;
      }
      const stone = T >= 3 ? '#b0a89c' : '#9a8f80';
      box(-.18, -1.05, .36, 1.05, stone, shade(stone, .8));
      g.fillStyle = stone; g.fillRect(-.25, -1.15, .5, .14);
      for (let k = 0; k < 3; k++) g.fillRect(-.25 + k * .19, -1.22, .1, .08);
      g.fillStyle = '#2a2a30'; g.fillRect(-.04, -.85, .08, .14); door(0, 0, .14, .22);
      flag(g, 0, -1.22, .3, col);
      break;
    }
    case 'dock': {
      g.fillStyle = '#8a6a42'; g.fillRect(-.5, -.12, 1, .1);
      for (const x of [-.4, -.1, .2, .45]) { g.fillStyle = '#5a3e28'; g.fillRect(x, -.04, .05, .14) }
      if (T >= 5) { g.strokeStyle = '#c8a040'; g.lineWidth = .04; g.beginPath(); g.moveTo(.3, -.1); g.lineTo(.3, -.9); g.lineTo(-.2, -.75); g.stroke(); g.strokeStyle = '#444'; g.lineWidth = .015; g.beginPath(); g.moveTo(-.18, -.75); g.lineTo(-.18, -.4); g.stroke() }
      else { g.fillStyle = st.wall2; g.fillRect(-.42, -.42, .32, .3); roofShape(g, 'gable', -.42, -.1, -.42, .16, st.roof, st.roof2) }
      g.strokeStyle = '#6a4a2e'; g.lineWidth = .02; g.beginPath(); g.arc(.2, -.2, .06, 0, 7); g.stroke();
      break;
    }
    case 'factory': {
      box(-.55, -.45, 1.1, .45, '#9a5a44', '#7a4434');
      g.fillStyle = '#6a6e74'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-.55 + k * .37, -.45); g.lineTo(-.55 + k * .37, -.68); g.lineTo(-.18 + k * .37, -.45); g.closePath(); g.fill() }
      g.fillStyle = '#5a4a44'; g.fillRect(.32, -1.15, .14, .7); g.fillStyle = '#c83a3a'; g.fillRect(.32, -1.1, .14, .05);
      windows(g, -.48, -.32, 4, 1, .1, .12, .2, 0, true);
      break;
    }
    case 'wonder': drawWonder(g, extra && extra.w || 0, col, st); break;
  }
  if (type !== 'house') return;
  if (late === 'copper') { // clay pots and a copper-trimmed doorway
    g.fillStyle = '#b8743e'; g.beginPath(); g.ellipse(.3, -.06, .07, .07, 0, 0, 7); g.fill(); g.fillStyle = '#9a5a30'; g.fillRect(.27, -.15, .06, .04);
    g.fillStyle = '#c8794a'; g.beginPath(); g.ellipse(-.32, -.05, .05, .055, 0, 0, 7); g.fill();
  } else if (late === 'sail') { // blue shutters and a lantern
    g.fillStyle = '#3f7fa0'; for (const x of [-.29, -.15, .13, .27]) g.fillRect(x, -.47, .04, .1);
    g.strokeStyle = '#3a2a20'; g.lineWidth = .02; g.beginPath(); g.moveTo(.08, -.3); g.lineTo(.14, -.3); g.lineTo(.14, -.26); g.stroke();
    g.fillStyle = '#ffd77a'; g.fillRect(.11, -.26, .06, .07);
  } else if (late === 'atom') { // water tank and aerial on the roof
    g.fillStyle = '#8a7a6a'; g.fillRect(-.24, -1.42, .2, .14); g.fillStyle = '#6a5a4a'; g.fillRect(-.22, -1.29, .03, .06); g.fillRect(-.09, -1.29, .03, .06);
    g.strokeStyle = '#5a646e'; g.lineWidth = .02; g.beginPath(); g.moveTo(.2, -1.3); g.lineTo(.2, -1.55); g.moveTo(.13, -1.48); g.lineTo(.27, -1.48); g.stroke();
  }
}
function drawWonder(g, w, col, st) {
  switch (w) {
    case 0: for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, x = Math.cos(a) * .7, y = Math.sin(a) * .3 - .35; g.fillStyle = '#8a847a'; g.fillRect(x - .08, y - .5 + .35, .16, .5); g.fillStyle = '#a8a298'; g.fillRect(x - .08, y - .5 + .35, .06, .5) } g.fillStyle = '#9a948a'; g.fillRect(-.4, -.82, .8, .1); break;
    case 1: for (let k = 0; k < 5; k++) { const w2 = 1.4 - k * .25; g.fillStyle = k % 2 ? '#d8b878' : '#c8a868'; g.fillRect(-w2 / 2, -(k + 1) * .26, w2, .27) } g.fillStyle = col; g.fillRect(-.1, -1.5, .2, .2); break;
    case 2: g.fillStyle = '#9a7a4a'; g.fillRect(-.35, -.3, .7, .3); g.fillStyle = '#c8924a'; g.beginPath(); g.roundRect(-.16, -1.5, .32, 1.2, .1); g.fill(); g.beginPath(); g.arc(0, -1.65, .16, 0, 7); g.fill(); g.strokeStyle = '#c8924a'; g.lineWidth = .08; g.beginPath(); g.moveTo(.14, -1.3); g.lineTo(.35, -1.9); g.stroke(); g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(.36, -1.95, .08, 0, 7); g.fill(); break;
    case 3: g.fillStyle = '#ece6da'; g.fillRect(-.7, -.9, 1.4, .9); for (const x of [-.55, .55]) { g.fillRect(x - .14, -1.8, .28, 1.8); g.fillStyle = col; g.beginPath(); g.moveTo(x - .16, -1.8); g.lineTo(x, -2.4); g.lineTo(x + .16, -1.8); g.fill(); g.fillStyle = '#ece6da' } g.fillStyle = '#7ab0e8'; g.beginPath(); g.arc(0, -.6, .18, 0, 7); g.fill(); break;
    case 4: g.fillStyle = '#d8d0c0'; g.fillRect(-.6, -.6, 1.2, .6); g.fillStyle = '#8aa0b8'; g.beginPath(); g.ellipse(0, -.6, .55, .55, 0, Math.PI, 0); g.fill(); g.fillStyle = '#3a4656'; g.save(); g.translate(.1, -.95); g.rotate(-.7); g.fillRect(0, -.06, .6, .12); g.restore(); break;
    case 5: g.fillStyle = '#7a6a5a'; g.fillRect(-.25, -2.2, .5, 2.2); g.fillStyle = '#f2ead8'; g.beginPath(); g.arc(0, -1.75, .18, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = .03; g.beginPath(); g.moveTo(0, -1.75); g.lineTo(0, -1.88); g.moveTo(0, -1.75); g.lineTo(.09, -1.72); g.stroke(); g.fillStyle = st.roof; g.beginPath(); g.moveTo(-.3, -2.2); g.lineTo(0, -2.6); g.lineTo(.3, -2.2); g.fill(); break;
    case 6: g.strokeStyle = '#b8c4d0'; g.lineWidth = .06; g.beginPath(); g.moveTo(-.5, 0); g.lineTo(0, -2.8); g.lineTo(.5, 0); g.moveTo(-.3, -1); g.lineTo(.3, -1); g.moveTo(-.18, -1.8); g.lineTo(.18, -1.8); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(0, -2.85, .1, 0, 7); g.fill(); break;
    case 7: g.fillStyle = '#5a646e'; g.fillRect(-.6, -.12, 1.2, .12); g.fillStyle = '#f2f6fa'; g.beginPath(); g.moveTo(-.18, -.12); g.lineTo(-.18, -1.9); g.quadraticCurveTo(0, -2.7, .18, -1.9); g.lineTo(.18, -.12); g.closePath(); g.fill(); g.fillStyle = col; g.fillRect(-.18, -1.4, .36, .1); g.beginPath(); g.moveTo(-.18, -.6); g.lineTo(-.38, -.12); g.lineTo(-.18, -.12); g.fill(); g.beginPath(); g.moveTo(.18, -.6); g.lineTo(.38, -.12); g.lineTo(.18, -.12); g.fill(); g.fillStyle = '#6ff0ff'; g.beginPath(); g.arc(0, -1.7, .07, 0, 7); g.fill(); break;
  }
}
const BUILD_BOX = {house: [-.6, -1.85, 1.2, 1.95], hall: [-.75, -2.9, 1.5, 3.0], temple: [-.75, -2.4, 1.5, 2.5], library: [-.6, -1.1, 1.2, 1.2], barracks: [-.6, -.95, 1.2, 1.05],
  forge: [-.6, -1, 1.2, 1.1], market: [-.6, -.7, 1.2, .8], tower: [-.5, -1.7, 1, 1.8], dock: [-.6, -1.1, 1.2, 1.3], factory: [-.7, -1.3, 1.4, 1.4], wonder: [-.95, -3.1, 1.9, 3.2]};

// charms worn around the neck or on a finger (only seen in the person sheet)
function drawCharm(g, a, mc) {
  const gold = mc && mc !== '#888' ? mc : '#e8b83a';
  const cord = () => { g.strokeStyle = '#6a4a2e'; g.lineWidth = .025; g.beginPath(); g.arc(0, -.12, .16, .15, Math.PI - .15); g.stroke() };
  switch (a) {
    case 'fangs': cord(); g.fillStyle = '#efe6cf'; for (const x of [-.08, 0, .08]) { g.beginPath(); g.moveTo(x - .025, .02 + Math.abs(x) * -.3); g.lineTo(x, .13 - Math.abs(x)); g.lineTo(x + .025, .02 + Math.abs(x) * -.3); g.closePath(); g.fill() } break;
    case 'amulet': cord(); g.fillStyle = gold; g.beginPath(); g.arc(0, .06, .07, 0, 7); g.fill(); g.fillStyle = '#c8452e'; g.beginPath(); g.arc(0, .06, .03, 0, 7); g.fill(); break;
    case 'ring': g.strokeStyle = gold; g.lineWidth = .035; g.beginPath(); g.ellipse(0, 0, .09, .07, 0, 0, 7); g.stroke(); g.fillStyle = '#5fb4f0'; g.beginPath(); g.moveTo(0, -.13); g.lineTo(.04, -.08); g.lineTo(0, -.05); g.lineTo(-.04, -.08); g.closePath(); g.fill(); break;
    case 'icon': cord(); g.fillStyle = gold; g.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .035 : .085; g.lineTo(Math.cos(an) * r, .07 + Math.sin(an) * r) } g.closePath(); g.fill(); break;
    case 'stone': g.fillStyle = '#9a948a'; g.beginPath(); g.ellipse(0, 0, .1, .075, -.3, 0, 7); g.fill(); g.strokeStyle = '#efe6cf'; g.lineWidth = .02; g.beginPath(); g.moveTo(-.06, .02); g.quadraticCurveTo(0, -.04, .06, -.01); g.stroke(); break;
    case 'medal': g.fillStyle = '#3f7fa0'; g.beginPath(); g.moveTo(-.06, -.16); g.lineTo(.06, -.16); g.lineTo(.03, -.02); g.lineTo(-.03, -.02); g.closePath(); g.fill(); g.fillStyle = '#c8452e'; g.fillRect(-.015, -.16, .03, .14); g.fillStyle = gold; g.beginPath(); g.arc(0, .04, .07, 0, 7); g.fill(); g.fillStyle = shade(gold, .8); g.beginPath(); g.arc(0, .04, .035, 0, 7); g.fill(); break;
  }
}
