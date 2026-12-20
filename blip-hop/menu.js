// ===== Blip Hop: menus, the upgrade tree screen, input and the main loop =====

// ---------- pixel icons for the HTML bits ----------
function pixPath(rows) { let d = ''; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') d += `M${x} ${y}h1v1h-1z` }); return d }
function pixSVG(rows, col, shadow) {
  const w = rows[0].length, h = rows.length, d = pixPath(rows);
  return `<svg viewBox="0 0 ${w + 1} ${h + 1}" shape-rendering="crispEdges" aria-hidden="true">${shadow ? `<path d="${d}" fill="${shadow}" transform="translate(1 1)"/>` : ''}<path d="${d}" fill="${col}"/></svg>`;
}
const DUST_SVG = pixSVG(['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'], FIRE[1], INK);
const CORE_SVG = pixSVG(['..###..', '.#####.', '##.####', '#######', '.#####.', '..###..', '...#...'], CORE_C[1], INK);
const fmt = n => Math.floor(n).toLocaleString(DE ? 'de-DE' : 'en-US');
const curHTML = (d, c) => `<span class="cur" title="${tr('stardust', 'Sternenstaub')}">${DUST_SVG}<b>${fmt(d)}</b></span><span class="cur" title="${tr('comet cores', 'Kometenkerne')}">${CORE_SVG}<b>${fmt(c)}</b></span>`;
function badge(btn) { btn.querySelector('.badge').hidden = !affordable() }

// ---------- start + end cards ----------
function showStart() {
  state = 'start';
  $('end').hidden = true; $('start').hidden = false;
  $('scur').innerHTML = curHTML(SV.dust, SV.cores);
  $('sbest').textContent = SV.runs ? tr('best: ', 'Rekord: ') + best + tr(' planets  ·  runs: ', ' Planeten  ·  Runden: ') + SV.runs : '';
  $('wipe').hidden = !SV.runs;
  $('scheat').hidden = !SV.crack;
  setTitle(); updTrophyBtns(); checkSaveTrophies();
  badge($('supg')); dlcSticker();
}
const LOOT = DE ? [['head', 'Intro geskippt'], ['planets', 'Planeten'], ['motes', 'Staubkörnchen'], ['bulls', 'Headshots'], ['gold', 'Goldene Planeten'], ['skill', 'Tricks + Fähigkeiten'], ['piggy', 'Sparschwein++']]
  : [['head', 'Skipped intro'], ['planets', 'Planets'], ['motes', 'Dust motes'], ['bulls', 'Headshots'], ['gold', 'Golden planets'], ['skill', 'Tricks + abilities'], ['piggy', 'Piggy Bank++']];
LOOT.push(DE ? ['interest', 'Stonks-Zinsen'] : ['interest', 'Stonks interest']);
function showEnd() {
  $('final').textContent = score;
  $('endtitle').textContent = score >= 80 ? tr('Literally GOATED!', 'Absolut GOAT!') : score >= 40 ? tr('Space legend fr!', 'Weltraum-Legende fr!') : score >= 15 ? tr('Sooo close bro!', 'Sooo knapp, Bro!') : tr('Lost in space lol', 'Im All verloren lol');
  $('nb').innerHTML = run.isNew && score > 0 ? '<span class="newbest">' + tr('NEW BEST LETS GO!', 'NEUER REKORD, LETS GO!') + '</span>' : '<span class="dim">' + tr('best: ', 'Rekord: ') + best + '</span>';
  let h = '';
  for (const [k, label] of LOOT) if (run.by[k]) h += `<div><span>${label}</span><span>+${fmt(run.by[k])}</span></div>`;
  h += `<div class="tot"><span>${tr('Stardust', 'Sternenstaub')}</span><span>${DUST_SVG}+${fmt(run.total)}</span></div>`;
  if (run.cores) h += `<div class="tot core"><span>${tr('Comet cores', 'Kometenkerne')}</span><span>${CORE_SVG}+${run.cores}</span></div>`;
  $('loot').innerHTML = h;
  $('echeat').hidden = !SV.crack;
  if (run.skill) $('endtitle').textContent = 'SKILL ISSUE';
  updTrophyBtns();
  badge($('eupg')); dlcSticker();
  $('end').hidden = false;
}
function startRun() {
  audioOn();
  if (treeOpen) { treeOpen = false; $('tree').hidden = true }
  $('start').hidden = true; $('end').hidden = true;
  reset();
  state = 'play';
}

// ---------- the upgrade tree ----------
const TU = 30; // tree units -> tree pixels
const tcv = $('tc'), tg = tcv.getContext('2d');
let TP = 0, tcw = 0, tch = 0, tcx = 0, tcy = 0, ttx = null, tty = null, tTime = 0, sel = null, treeOpen = false, treeSeen = false;
let tparts = [], tbg = null, tstars = [], tpop = {};
const nodeCache = new Map();
const TB = (() => { const xs = NODES.map(n => n.x * TU), ys = NODES.map(n => n.y * TU); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)} })();
const hOf = n => ({sq: 9, oct: 12, leg: 15, dlc: 15, myth: 17})[n.shape];

function treeResize() {
  if (!TP) TP = Math.max(2, P);
  TP = clamp(TP, 1, 6);
  tcw = Math.ceil(innerWidth / TP); tch = Math.ceil(innerHeight / TP);
  tcv.width = tcw; tcv.height = tch;
  tbg = makeSky(tcw, tch, ['#0c0b1c', '#100f24', '#17153a', '#1d1942']);
  tstars = Array.from({length: Math.round(tcw * tch / 110)}, () => ({u: Math.random(), v: Math.random(), d: [.15, .3, .5][Math.floor(Math.random() * 3)], tw: rand(0, TAU)}));
  clampCam();
}
function clampCam() {
  const extra = sel && !$('info').hidden ? $('info').offsetHeight / TP : 0;
  tcx = clamp(tcx, TB.x0, TB.x1); tcy = clamp(tcy, TB.y0, TB.y1 + extra);
}
function nstate(n) {
  const l = lvOf(n.id);
  if (l >= n.max) return 'max';
  if (l > 0) return 'own';
  if (isOpen(n)) return 'open';
  if (n.from.some(id => isOpen(NODE[id])) || n.also.some(id => isOpen(NODE[id]))) return 'peek'; // next to something you can buy: a "?" shape
  return n.shape === 'sq' ? 'hide' : 'tease';               // rare ones always show their shape far away
}
const NODE_LOOK = { // border, fill, icon color
  max: C => [FIRE[1], C[1], INK],
  own: C => [C[0], C[2], C[0]],
  open: C => ['#fff4d0', '#24204a', C[1]],
  peek: () => ['#3a3566', '#17153a', '#3a3566'],
  tease: () => ['#2a2452', '#120f28', '#2a2452']
};
function nodeSprite(n, st) {
  const key = n.id + ':' + st;
  if (nodeCache.has(key)) return nodeCache.get(key);
  const h = hOf(n), dia = n.shape === 'dlc', myth = n.shape === 'myth', cut = ({sq: 1, oct: 5, leg: 6, dlc: h, myth: 7})[n.shape], o = h + (myth ? 9 : 2), size = o * 2 + 3;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const q = c.getContext('2d');
  const shp = (hh, cc, col, dy = 0) => { if (dia) cc = hh; q.fillStyle = col; for (let y = -hh; y <= hh; y++) { const k = Math.max(0, cc - (hh - Math.abs(y))); q.fillRect(o - hh + k, o + y + dy, 2 * hh + 1 - 2 * k, 1) } };
  const spikes = (len, w0, col, dy = 0) => { // the 4 points on a mythic one
    q.fillStyle = col;
    for (let t = 0; t <= len; t++) {
      const w = Math.round(w0 * (1 - t / len)), r = h + t;
      q.fillRect(o - w, o - r + dy, 2 * w + 1, 1); q.fillRect(o - w, o + r + dy, 2 * w + 1, 1);
      q.fillRect(o - r, o - w + dy, 1, 2 * w + 1); q.fillRect(o + r, o - w + dy, 1, 2 * w + 1);
    }
  };
  const C = CAT[n.cat], dark = st === 'tease' && n.dlc; // DLC gates + mythics glow a little even far away
  const [border, fill, icol] = dark ? [C[2], '#0f1424', C[2]] : NODE_LOOK[st](C);
  if (myth) { spikes(8, 6, INK, 2); spikes(8, 6, INK); spikes(6, 4, st === 'max' ? C[0] : border) }
  shp(h + 1, cut + 1, INK, 2);       // drop shadow
  shp(h + 1, cut + 1, INK);          // outline
  shp(h, cut, border);
  shp(h - 2, Math.max(0, cut - 1), fill);
  if (n.shape !== 'sq' && (st === 'max' || st === 'own')) shp(h - 4, Math.max(0, cut - 2), st === 'max' ? C[0] : fill); // inner glow ring for rare ones
  if (n.shape !== 'sq' && st === 'max') shp(h - 5, Math.max(0, cut - 3), C[1]);
  if (dia) shp(h - 7, 0, st === 'max' ? C[0] : border), shp(h - 8, 0, st === 'max' ? C[1] : fill); // a gem inside the gate
  const icon = st === 'peek' || (st === 'tease' && !dia) ? ICONS.q : ICONS[n.icon], sc = n.shape === 'sq' || dia ? 1 : 2, start = o - Math.floor(9 * sc / 2);
  q.fillStyle = icol;
  icon.forEach((row, y) => { for (let x = 0; x < 9; x++) if (row[x] === '#') q.fillRect(start + x * sc, start + y * sc, sc, sc) });
  const out = {c, o};
  nodeCache.set(key, out);
  return out;
}
function tRect(x, y, w, h, col) { tg.fillStyle = col; tg.fillRect(x, y, w, h) }
function tline(x1, y1, x2, y2, col, dotted, phase = 0) {
  const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1), sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
  let err = dx + dy, i = 0;
  tg.fillStyle = col;
  for (let guard = 0; guard < 2000; guard++) {
    if (!dotted || (i + phase) % 3 === 0) tg.fillRect(x1, y1, 1, dotted ? 1 : 2);
    if (x1 === x2 && y1 === y2) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x1 += sx }
    if (e2 <= dx) { err += dx; y1 += sy }
    i++;
  }
}
const tsx = n => R0(n.x * TU - tcx + tcw / 2), tsy = n => R0(n.y * TU - tcy + tch / 2);
function tText(str, x, y, col, sz = 1) { const sg = g; g = tg; drawText(str, x, y, col, sz); g = sg }

function treeFrame(dt) {
  tTime += dt;
  if (ttx != null) {
    const k = Math.min(1, dt * 9);
    tcx += (ttx - tcx) * k; tcy += (tty - tcy) * k;
    if (Math.abs(ttx - tcx) < .5 && Math.abs(tty - tcy) < .5) ttx = tty = null;
  }
  tg.drawImage(tbg, 0, 0);
  for (const st of tstars) {
    const x = R0(((st.u * tcw - tcx * st.d) % tcw + tcw) % tcw), y = R0(((st.v * tch - tcy * st.d) % tch + tch) % tch);
    tRect(x, y, 1, 1, Math.sin(tTime * 1.5 + st.tw) > .6 ? STAR[1] : STAR[2]);
  }
  const SM = {};
  for (const n of NODES) SM[n.id] = nstate(n);
  const hidden = st => st === 'hide' || st === 'tease';
  // lines between nodes
  const phase = Math.floor(tTime * 5) % 3;
  for (const n of NODES) {
    const sc = SM[n.id];
    if (hidden(sc)) continue;
    for (const f of n.from) {
      if (hidden(SM[f])) continue;
      const a = NODE[f], x1 = tsx(a), y1 = tsy(a), x2 = tsx(n), y2 = tsy(n);
      if (sc === 'own' || sc === 'max') { tline(x1, y1 + 2, x2, y2 + 2, INK); tline(x1, y1, x2, y2, sc === 'max' ? CAT[n.cat][1] : CAT[n.cat][2]) }
      else if (sc === 'open') tline(x1, y1, x2, y2, STAR[0], true, 3 - phase);
      else tline(x1, y1, x2, y2, '#2f2a5c', true);
    }
  }
  // the nodes
  for (const n of NODES) {
    const st = SM[n.id];
    if (st === 'hide') continue;
    const x = tsx(n), y = tsy(n), h = hOf(n);
    if (x < -h - 10 || x > tcw + h + 10 || y < -h - 14 || y > tch + h + 14) continue;
    let pop = 0;
    if (tpop[n.id] != null) { const k = tTime - tpop[n.id]; if (k < .5) pop = Math.floor(k * 12) % 2; else delete tpop[n.id] }
    const sp = nodeSprite(n, st);
    tg.drawImage(sp.c, x - sp.o, y - sp.o - pop);
    if (n.shape !== 'sq' && st !== 'peek') { // rare ones twinkle
      const tw = ({leg: 3, myth: 4})[n.shape] || 2;
      for (let i = 0; i < tw; i++) {
        const a = tTime * .9 + i * TAU / tw + n.x, rr = h + 4 + (n.shape === 'myth' ? 5 : 0) + Math.sin(tTime * 2 + i);
        const sx = R0(x + Math.cos(a) * rr), sy = R0(y + Math.sin(a) * rr), on = Math.sin(tTime * 5 + i * 2 + n.y) > .2;
        const col = st === 'tease' ? STAR[2] : CAT[n.cat][0];
        tRect(sx, sy, 1, 1, col);
        if (on && st !== 'tease') { tRect(sx - 1, sy, 1, 1, CAT[n.cat][1]); tRect(sx + 1, sy, 1, 1, CAT[n.cat][1]); tRect(sx, sy - 1, 1, 1, CAT[n.cat][1]); tRect(sx, sy + 1, 1, 1, CAT[n.cat][1]) }
      }
    }
    if ((st === 'open' || st === 'own') && n.max > 1 || st === 'max' && n.max > 1) { // level pips
      const l = lvOf(n.id), pw = n.max * 3 - 1, px0 = x - Math.floor(pw / 2), py0 = y + h + 4;
      tRect(px0 - 1, py0 - 1, pw + 2, 4, INK);
      for (let i = 0; i < n.max; i++) tRect(px0 + i * 3, py0, 2, 2, i < l ? (st === 'max' ? FIRE[1] : CAT[n.cat][0]) : '#3a3566');
    }
    if ((st === 'open' || st === 'own') && canBuy(n)) { const z = TP <= 2 ? 2 : 1; tText('!', x, y - h - 6 - 5 * z - (Math.floor(tTime * 3) % 2), FIRE[1], z) }
  }
  // selection corners
  if (sel) {
    const x = tsx(sel), y = tsy(sel), r = hOf(sel) + 3 + (Math.floor(tTime * 3) % 2), L = 4;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = x + sx * r, cy = y + sy * r;
      tRect(Math.min(cx, cx - sx * (L - 1)), cy, L, 1, STAR[0]);
      tRect(cx, Math.min(cy, cy - sy * (L - 1)), 1, L, STAR[0]);
    }
  }
  // sparkles from buying
  for (const q of tparts) { q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .93; q.vy *= .93 }
  tparts = tparts.filter(q => q.life < q.max);
  for (const q of tparts) {
    const k = q.life / q.max, col = q.cols[Math.min(q.cols.length - 1, Math.floor(k * q.cols.length))];
    tRect(R0(q.x - tcx + tcw / 2), R0(q.y - tcy + tch / 2), q.big && k < .5 ? 2 : 1, q.big && k < .5 ? 2 : 1, col);
  }
}
function tburst(x, y, cols, n, sp) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(sp * .3, sp); tparts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rand(.4, .9), cols, big: Math.random() < .5}) }
}

function openTree() {
  audioOn();
  treeOpen = true;
  $('tree').hidden = false; $('start').hidden = true; $('end').hidden = true;
  treeResize();
  if (!treeSeen) { tcx = 0; tcy = -20; treeSeen = true }
  sel = null; $('info').hidden = true; ttx = tty = null;
  const th = $('thint');
  if (!th.dataset.n) th.dataset.n = th.innerHTML;
  th.innerHTML = SV.dlcSeen ? th.dataset.n : tr('GIANT DLC installed! 4 new sectors in the far corners: 64 upgrades, 8 DLC powers n 4 MYTHIC ones. Drag to look!', 'GIANT DLC installiert! 4 neue Sektoren in den äußeren Ecken: 64 Upgrades, 8 DLC-Kräfte und 4 MYTHISCHE. Zieh zum Umschauen!');
  th.classList.toggle('dlc', !SV.dlcSeen);
  th.hidden = false;
  if (!SV.dlcSeen) { SV.dlcSeen = 1; saveGame() }
  $('tcur').innerHTML = curHTML(SV.dust, SV.cores);
  last = performance.now();
}
function dlcSticker() { for (const id of ['supg', 'eupg']) $(id).querySelector('.dlcnew').hidden = !!SV.dlcSeen }
function closeTree() {
  treeOpen = false; $('tree').hidden = true;
  if (state !== 'start') reset();
  showStart();
}
function nodeAt(cx, cy) {
  const tx = cx / TP - tcw / 2 + tcx, ty = cy / TP - tch / 2 + tcy;
  let bestN = null, bd = 1e9;
  for (const n of NODES) {
    if (nstate(n) === 'hide') continue;
    const r = hOf(n) + Math.max(4, 16 / TP), dx = Math.abs(n.x * TU - tx), dy = Math.abs(n.y * TU - ty);
    if (dx <= r && dy <= r && dx + dy < bd) { bd = dx + dy; bestN = n }
  }
  return bestN;
}
function select(n) {
  sel = n;
  $('thint').hidden = true;
  showInfo(n);
  sfx.tick();
  // slide the camera so the node sits in the open space above the info box
  const topSpace = 76, bottom = innerHeight - $('info').offsetHeight - 16, mid = (topSpace + bottom) / 2;
  ttx = clamp(n.x * TU, TB.x0, TB.x1);
  tty = n.y * TU + tch / 2 - mid / TP;
}
function deselect() { sel = null; $('info').hidden = true; $('thint').hidden = true }
function showInfo(n) {
  const st = nstate(n), l = lvOf(n.id), C = CAT[n.cat], info = $('info');
  const kind = n.shape === 'dlc' ? tr('DLC GATE', 'DLC-TOR') : n.shape === 'myth' ? tr('MYTHIC POWER', 'MYTHISCHE KRAFT')
    : n.shape === 'oct' ? (n.dlc ? tr('DLC ABILITY', 'DLC-FÄHIGKEIT') : tr('RARE ABILITY', 'SELTENE FÄHIGKEIT'))
    : n.shape === 'leg' ? tr('LEGENDARY ABILITY', 'LEGENDÄRE FÄHIGKEIT') : n.id === 'core' ? tr('THE HEART', 'DAS HERZ') : n.dlc ? tr('DLC UPGRADE', 'DLC-UPGRADE') : 'UPGRADE';
  info.hidden = false; info.dataset.shape = n.dlc && n.shape !== 'sq' ? (n.shape === 'myth' ? 'myth' : 'dlc') : n.shape;
  const btn = $('buy');
  if (st === 'peek' || st === 'tease') {
    $('iicon').innerHTML = n.shape === 'dlc' ? pixSVG(ICONS.gate, C[1], INK) : pixSVG(ICONS.q, '#5d5891', INK);
    $('iname').textContent = n.shape === 'dlc' ? n.name : '???'; $('iname').style.color = n.dlc && n.shape !== 'sq' ? C[0] : '#a9a3d6';
    $('ilv').textContent = kind;
    $('idesc').textContent = n.shape === 'dlc' ? tr(`Part of the GIANT DLC! Get ${NODE[n.from[0]].name} to open this sector. (Or walk in backwards from a legendary tip.)`, `Teil vom GIANT DLC! Hol dir ${NODE[n.from[0]].name}, dann geht der Sektor auf. (Oder lauf rückwärts von ner legendären Spitze rein.)`)
      : n.shape === 'myth' ? tr('A MYTHIC power sleeps here... the strongest stuff in the whole game. Max out a DLC ability next to it.', 'Hier schläft ne MYTHISCHE Kraft... das stärkste Zeug im ganzen Spiel. Maxe ne DLC-Fähigkeit daneben.')
      : n.shape === 'sq' ? tr('Buy the one next to it to see what this is.', 'Kauf das daneben, dann siehst du, was das ist.') : tr('Somethin rare is hidin here... keep upgradin this way bro!', 'Hier versteckt sich was Seltenes... upgrade weiter in die Richtung, Bro!');
    $('ifx').innerHTML = '';
    btn.innerHTML = tr('LOCKED', 'GESPERRT'); btn.className = 'go off';
    return;
  }
  $('iicon').innerHTML = pixSVG(ICONS[n.icon], C[1], INK);
  $('iname').textContent = n.name; $('iname').style.color = C[0];
  $('ilv').textContent = kind + '  ·  ' + (n.max > 1 ? tr('level ', 'Stufe ') + l + tr(' of ', ' von ') + n.max : l ? tr('got it!', 'hast du!') : tr('not yet', 'noch nicht'));
  $('idesc').textContent = n.desc;
  const showFx = n.shape === 'sq' || n.max > 1;
  const NOW = tr('now:', 'jetzt:'), NEXT = tr('next:', 'danach:'), GIVES = tr('gives:', 'bringt:');
  $('ifx').innerHTML = !showFx ? '' : l >= n.max ? `<div>${NOW} <b>${n.fx(l)}</b>  ${tr('(maxed)', '(voll)')}</div>` : l ? `<div>${NOW} <b>${n.fx(l)}</b></div><div>${NEXT} <b>${n.fx(l + 1)}</b></div>` : `<div>${GIVES} <b>${n.fx(1)}</b></div>`;
  if (l >= n.max) { btn.innerHTML = tr('MAXED', 'VOLL'); btn.className = 'go off maxed'; return }
  if (st !== 'open' && st !== 'own') { btn.innerHTML = tr('LOCKED', 'GESPERRT'); btn.className = 'go off'; return }
  const dc = dustCost(n), cc = coreCost(n);
  btn.innerHTML = `${tr('BUY', 'KAUFEN')} <span class="cost">${DUST_SVG}${fmt(dc)}</span>` + (cc ? `<span class="cost">${CORE_SVG}${cc}</span>` : '');
  btn.className = canBuy(n) ? 'go' : 'go off';
}
$('buy').addEventListener('click', () => {
  if (!sel) return;
  if (!canBuy(sel)) {
    sfx.nope();
    const b = $('buy'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    return;
  }
  const before = new Set(NODES.filter(n => nstate(n) !== 'hide' && nstate(n) !== 'tease' && nstate(n) !== 'peek').map(n => n.id));
  buy(sel);
  const x = sel.x * TU, y = sel.y * TU, rare = sel.shape !== 'sq';
  tburst(x, y, [CAT[sel.cat][0], CAT[sel.cat][1], FIRE[0], STAR[1]], rare ? 60 : 26, rare ? 120 : 70);
  tpop[sel.id] = tTime;
  for (const n of NODES) if (!before.has(n.id) && nstate(n) === 'open') { tpop[n.id] = tTime; tburst(n.x * TU, n.y * TU, [STAR[0], STAR[1]], 10, 40) }
  rare ? sfx.big() : sfx.buy();
  checkSaveTrophies();
  $('tcur').innerHTML = curHTML(SV.dust, SV.cores);
  showInfo(sel);
});

// drag to look around, pinch or +/- to zoom, tap to pick
{
  const ptrs = new Map();
  let drag = null, pinch = null, wheelT = 0;
  const mid = () => { const [a, b] = [...ptrs.values()]; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y)} };
  tcv.addEventListener('pointerdown', e => {
    try { tcv.setPointerCapture(e.pointerId) } catch (er) {}
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (ptrs.size === 1) drag = {x: e.clientX, y: e.clientY, cx: tcx, cy: tcy, moved: false};
    else if (ptrs.size === 2) { pinch = mid(); drag = null }
  });
  tcv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pinch && ptrs.size === 2) {
      const m = mid(), r = m.d / pinch.d;
      if (r > 1.3) { zoomAt(1, m.x, m.y); pinch = mid() } else if (r < .77) { zoomAt(-1, m.x, m.y); pinch = mid() }
    } else if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 7) drag.moved = true;
      if (drag.moved) { tcx = drag.cx - dx / TP; tcy = drag.cy - dy / TP; ttx = tty = null; clampCam() }
    }
  });
  const up = e => {
    if (drag && !drag.moved && ptrs.size === 1 && ptrs.has(e.pointerId)) { const n = nodeAt(e.clientX, e.clientY); if (n) select(n); else deselect() }
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size) drag = null;
  };
  tcv.addEventListener('pointerup', up);
  tcv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; drag = null });
  tcv.addEventListener('wheel', e => { e.preventDefault(); if (performance.now() - wheelT < 120) return; wheelT = performance.now(); zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY) }, {passive: false});
}
function zoomAt(dir, cx = innerWidth / 2, cy = innerHeight / 2) {
  const nt = clamp(TP + dir, 1, 6);
  if (nt === TP) return;
  const wx = cx / TP - tcw / 2 + tcx, wy = cy / TP - tch / 2 + tcy;
  TP = nt; treeResize();
  tcx = wx - (cx / TP - tcw / 2); tcy = wy - (cy / TP - tch / 2);
  ttx = tty = null; clampCam(); sfx.tick();
}
$('zin').addEventListener('click', () => zoomAt(1));
$('zout').addEventListener('click', () => zoomAt(-1));
$('tback').addEventListener('click', closeTree);
$('tplay').addEventListener('click', startRun);
$('ix').addEventListener('click', deselect);

// ---------- buttons + input ----------
const MINUS = 'M2 5h8v2H2z', PLUSP = 'M5 2h2v3h3v2H7v3H5V7H2V5h3z';
$('zin').innerHTML = `<svg viewBox="0 0 12 12"><path d="${PLUSP}" fill="currentColor"/></svg>`;
$('zout').innerHTML = `<svg viewBox="0 0 12 12"><path d="${MINUS}" fill="currentColor"/></svg>`;
$('tback').innerHTML = $('back').innerHTML;
$('mute').innerHTML = muteIcon();

addEventListener('pointerdown', e => {
  lastTouch = time;
  if (state !== 'play' || treeOpen || cheatOpen || trophyOpen || e.target.closest('button')) return;
  audioOn();
  if (run.sleep) { run.sleep = 0; addText(tr('HUH?!', 'HÄ?!'), blip.x, blip.y - 14, STAR[0], 1.2); return } // that tap just wakes Blip up
  scoreTapCheck(e);
  if (blip.mode === 'orbit') launch(); else if (blip.mode === 'fly') nudge();
});
addEventListener('keydown', e => {
  lastTouch = time;
  if ((e.code !== 'Space' && e.code !== 'Enter') || treeOpen || cheatOpen || trophyOpen) return;
  if (state === 'play' && run.sleep) { run.sleep = 0; return }
  e.preventDefault();
  if (state === 'play') { if (blip.mode === 'orbit') launch(); else nudge() }
  else if (state === 'start' || state === 'over') startRun();
});
$('play').addEventListener('click', startRun);
$('again').addEventListener('click', startRun);
$('supg').addEventListener('click', openTree);
$('eupg').addEventListener('click', openTree);
// inside the games list (opened in a frame) tell it to close us, otherwise just go back to the list
const leave = () => {
  if (state === 'play' || state === 'dying') endRun(); // bank the dust first
  if (window.parent !== window) parent.postMessage('kgames:close', '*'); else location.href = '../';
};
$('home').addEventListener('click', leave);
$('back').addEventListener('click', leave);
$('mute').addEventListener('click', () => {
  muted = !muted; store.set(MUTE_KEY, muted ? '1' : '0');
  $('mute').innerHTML = muteIcon(); audioOn();
});
{
  let armed = 0;
  $('wipe').addEventListener('click', () => {
    if (Date.now() - armed < 3000) {
      Object.assign(SV, {dust: 0, cores: 0, lv: {}, runs: 0, total: 0, pend: null, cheats: {}, crack: 0, autoOn: 0, ach: {}, fails: 0, bin: 0, blop: 0, secret: 0}); delete SV.lvBak; saveGame(); setTitle(); drawHow();
      armed = 0; $('wipe').textContent = tr('reset progress', 'Fortschritt löschen'); showStart(); return;
    }
    armed = Date.now(); $('wipe').textContent = tr('tap again to wipe ALL upgrades', 'nochmal tippen, dann sind ALLE Upgrades weg');
    setTimeout(() => { if (Date.now() - armed >= 2900) $('wipe').textContent = tr('reset progress', 'Fortschritt löschen') }, 3000);
  });
}
document.addEventListener('visibilitychange', () => { last = performance.now() });

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(1 / 30, (now - last) / 1000)); // rAF time can be a hair before `last`
  last = now;
  if (treeOpen) treeFrame(dt);
  else if (cheatOpen) cheatFrame(dt);
  else if (trophyOpen) {}
  else {
    const sub = autoOn() && state === 'play' ? 4 : 1; // finer steps while the autopilot drives
    if (SPEED > 1) for (let i = 0; i < SPEED; i++) { if (hook) hook(); for (let k = 0; k < sub; k++) update(1 / 60 / sub) }
    else { if (hook) hook(); for (let k = 0; k < sub; k++) update(dt / sub) }
    draw();
  }
  cheatSync();
  requestAnimationFrame(frame);
}

if (DEBUG) window.blipDebug = {
  get: () => ({blip, planets, score, state, run, motes, rocks, gates, wish, ST, camY, viewH, viewW, x0, treeOpen, TP, tcx, tcy, camX, egg, eggN, cheatOpen, glitch}),
  openCheats, closeCheats, setCheat, useCheat, autoPlan, simLaunch, CHEATS,
  ACH, unlockTrophy, openTrophies, closeTrophies, egg: () => ({lastTouch, XMAS}),
  launch, nudge, startRun, openTree, closeTree, endRun, select: id => select(NODE[id]), zoomAt,
  SV, NODES, NODE, stats, canBuy, buy, saveGame, affordable,
  setHook: f => { hook = f },
  give: (d, c) => { SV.dust += d; SV.cores += c; saveGame() },
  setLv: o => { Object.assign(SV.lv, o); saveGame() }
};

resize();
drawHow();
reset();
if (COVER) { // a still scene for the games list tile
  document.querySelectorAll('.hud,.over,#tree').forEach(e => e.remove());
  planets = [Object.assign(newPlanet(110, 175, 0), {pal: PLANETS[0], ring: false, visited: true, R: 52, r: 32}),
             Object.assign(newPlanet(310, 70, 2), {pal: PLANETS[1], ring: true, visited: false, R: 46, r: 22}),
             Object.assign(newPlanet(50, 25, 3), {pal: PLANETS[4], ring: false, visited: false, R: 26, r: 11})];
  camY = 0; state = 'cover'; time = 1.3; rocks = []; gates = []; motes = [];
  blip = {mode: 'fly', x: 200, y: 122, vx: 160, vy: -64, t: 0, from: null, p: planets[0]};
  for (let k = 0; k < 26; k++) {
    const back = k * 3.2;
    parts.push({x: blip.x - blip.vx / 172 * back + rand(-2.5, 2.5), y: blip.y - blip.vy / 172 * back + rand(-2.5, 2.5), vx: 0, vy: 0, life: k / 26 * .5, max: .5, cols: FIRE, big: k % 2 === 0});
  }
  shoot = null; draw();
  window.coverPNG = cv.toDataURL('image/png');
} else {
  showStart();
  requestAnimationFrame(frame);
}
