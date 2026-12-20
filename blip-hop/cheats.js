// ===== Blip Hop: the secret cheat menu (found through the crack in the universe on planet 12) =====
// SV.cheats = {id: 1} for toggles, SV.crack = found it once, SV.autoOn = Tesla auto drive++ switched on in the HUD

const CHEATS = [
  {id: 'tesla', name: ['Tesla auto drive++', 'Tesla auto drive++'],
    desc: ['Puts an AUTO button in the game. Turn it on n Blip flies to the next planet the best way possible, all by itself, until u turn it off.',
      'Packt nen AUTO-Knopf ins Spiel. Mach ihn an und Blip fliegt ganz allein auf dem besten Weg zum nächsten Planeten, bis du ihn ausmachst.']},
  {id: 'brrr', act: 1, name: ['Money printer go brrr', 'Gelddrucker go brrr'],
    desc: ['+10,000 stardust n +25 comet cores. Right now. Tap as much as u want.', '+10.000 Sternenstaub und +25 Kometenkerne. Sofort. So oft du willst.']},
  {id: 'god', name: ['God mode fr', 'God-Modus fr'],
    desc: ["Rocks can't touch u n if u fly off the screen u just pop back. Literally can't lose.", 'Felsen können dir nix und wenn du aus dem Bild fliegst, ploppst du einfach zurück. Verlieren unmöglich.']},
  {id: 'x10', name: ['x10 dust no cap', 'x10 Staub, kein Cap'],
    desc: ['Every bit of dust u get is x10.', 'Jedes bisschen Staub ist x10.']},
  {id: 'unlock', name: ['Unlock EVERYTHING', 'ALLES freischalten'],
    desc: ['Maxes the whole upgrade tree. No grind, every power. Turn it off n ur real upgrades come back.', 'Maxt den ganzen Upgrade-Baum. Kein Grind, alle Kräfte. Mach es aus, dann kommen deine echten Upgrades zurück.']},
  {id: 'chonk', name: ['Mega chonky rings', 'Mega fette Ringe'],
    desc: ['Landing rings get HUGE. Missing is kinda hard now.', 'Die Landeringe werden RIESIG. Danebenfliegen ist jetzt echt schwer.']},
  {id: 'midas', name: ['Midas touch', 'Midas-Touch'],
    desc: ['Every planet is golden = a comet core on every hop.', 'Jeder Planet ist golden = ein Kometenkern bei jedem Sprung.']},
  {id: 'moons', name: ['Moon army', 'Mond-Armee'],
    desc: ['8 lil moons fly around Blip, grab all the dust n smash rocks.', '8 Lil Monde fliegen um Blip, schnappen allen Staub und zertrümmern Felsen.']},
  {id: 'magnet', name: ['Black hole magnet', 'Schwarzes-Loch-Magnet'],
    desc: ['Blip sucks in every dust mote on the whole screen.', 'Blip saugt jedes Staubkörnchen auf dem ganzen Bildschirm ein.']},
  {id: 'aim', name: ['Wallhack aim', 'Wallhack-Zielen'],
    desc: ['Super long aim dots, always on.', 'Super lange Zielpunkte, immer an.']},
  {id: 'norocks', name: ['Rocks? Never heard of em', 'Felsen? Nie gehört'],
    desc: ['No space rocks at all. Zero.', 'Gar keine Weltraumfelsen mehr. Null.']},
  {id: 'zoom', name: ['Big brain zoom', 'Big-Brain-Zoom'],
    desc: ['See WAY more of space.', 'Sieh VIEL mehr vom All.']},
  {id: 'slowmo', name: ['Slow-mo', 'Zeitlupe'],
    desc: ['Everything moves at half speed. Matrix style.', 'Alles läuft halb so schnell. Matrix-Style.']},
  {id: 'rainbow', name: ['Rainbow Blip', 'Regenbogen-Blip'],
    desc: ['Blip goes full rainbow n leaves a rainbow trail.', 'Blip wird komplett Regenbogen und zieht ne Regenbogen-Spur.']},
  {id: 'disco', name: ['Disco space', 'Disco-Weltall'],
    desc: ['Space flashes party colors. Unce unce unce.', 'Das All blinkt in Party-Farben. Unce unce unce.']},
  {id: 'big', secret: 1, name: ['Big Blip', 'Big Blip'],
    desc: ['SECRET CHEAT. Blip is twice as big. Chonky boy.', 'GEHEIMER CHEAT. Blip ist doppelt so groß. Dicker Junge.']},
  {id: 'tiny', secret: 1, name: ['Tiny Blip', 'Tiny Blip'],
    desc: ['SECRET CHEAT. Blip is teeny tiny.', 'GEHEIMER CHEAT. Blip ist winzig klein.']},
  {id: 'off', act: 1, name: ['All cheats off', 'Alle Cheats aus'],
    desc: ['Back to normal, legit Blip Hop.', 'Zurück zu normalem, ehrlichem Blip Hop.']}
];
const L2 = a => a[DE ? 1 : 0];
let cheatOpen = false, cheatFrom = 'start';
const cheatOn = id => id === 'unlock' ? !!SV.lvBak : !!(SV.cheats && SV.cheats[id]);
const anyCheat = () => Object.keys(SV.cheats || {}).some(k => SV.cheats[k]) || !!SV.lvBak;
const autoOn = () => !!(SV.cheats && SV.cheats.tesla && SV.autoOn);

function setCheat(id, on) {
  if (!SV.cheats) SV.cheats = {};
  if (id === 'unlock') {
    if (on && !SV.lvBak) { SV.lvBak = Object.assign({}, SV.lv); for (const n of NODES) SV.lv[n.id] = n.max }
    else if (!on && SV.lvBak) { SV.lv = SV.lvBak; delete SV.lvBak }
  } else if (on) SV.cheats[id] = 1;
  else delete SV.cheats[id];
  if (id === 'tesla' && !on) SV.autoOn = 0;
  saveGame();
}
function useCheat(id, row) {
  if (id === 'brrr') {
    SV.dust += 10000; SV.cores += 25; saveGame(); sfx.gold();
    row.classList.remove('pop'); void row.offsetWidth; row.classList.add('pop');
  } else if (id === 'off') {
    for (const c of CHEATS) if (!c.act) setCheat(c.id, false);
    SV.cheats = {}; SV.autoOn = 0; saveGame(); sfx.nope();
  } else {
    const on = !cheatOn(id);
    if (on && (id === 'big' || id === 'tiny')) setCheat(id === 'big' ? 'tiny' : 'big', false); // can't be both
    setCheat(id, on); on ? sfx.buy() : sfx.tick();
  }
  renderCheats();
}
function renderCheats() {
  $('ccur').innerHTML = curHTML(SV.dust, SV.cores);
  const list = $('clist'), shown = CHEATS.filter(c => !c.secret || SV.secret);
  if (list.children.length !== shown.length) { list.innerHTML = ''; for (const c of shown) {
    const b = document.createElement('button');
    b.className = 'crow' + (c.act ? ' act' : ''); b.dataset.id = c.id;
    b.innerHTML = `<span class="cn"></span><span class="cd"></span><span class="ct"></span>`;
    b.querySelector('.cn').textContent = L2(c.name); b.querySelector('.cd').textContent = L2(c.desc);
    b.addEventListener('click', () => useCheat(c.id, b));
    if (c.secret) b.classList.add('secret');
    list.appendChild(b);
  } }
  for (const b of list.children) {
    const c = CHEATS.find(q => q.id === b.dataset.id), on = !c.act && cheatOn(c.id);
    b.classList.toggle('on', on);
    b.querySelector('.ct').textContent = c.act ? tr('DO IT', 'LOS') : on ? tr('ON', 'AN') : tr('OFF', 'AUS');
  }
}
function openCheats(from) {
  cheatFrom = from; cheatOpen = true; audioOn();
  $('cheats').hidden = false; $('start').hidden = true; $('end').hidden = true;
  $('cback').textContent = from === 'game' || from === 'run' ? tr('BACK TO SPACE', 'ZURÜCK INS ALL') : tr('BACK', 'ZURÜCK');
  renderCheats(); mcResize();
  $('clist').scrollTop = 0;
  [523, 392, 659, 784, 1047].forEach((f, i) => beep(f, f * 1.01, .06, .04, i * .06));
}
function closeCheats() {
  cheatOpen = false; $('cheats').hidden = true;
  if (cheatFrom === 'game' && state === 'play' && egg) eggBack();
  else if (state === 'play') cheatsChanged(); // opened with the button in the middle of a run
  else if (cheatFrom === 'end' && state === 'over') { $('end').hidden = false; badge($('eupg')) }
  else showStart();
  last = performance.now();
}

// ---------- green 0/1 rain behind the menu ----------
const mc = $('mc'), mg = mc.getContext('2d');
let mcols = [], ctime = 0;
function mcResize() {
  const P2 = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / 200));
  mc.width = Math.ceil(innerWidth / P2); mc.height = Math.ceil(innerHeight / P2);
  mcols = Array.from({length: Math.ceil(mc.width / 4)}, () => ({y: rand(-mc.height, mc.height), sp: rand(18, 60), len: 4 + (Math.random() * 14 | 0), seed: Math.random() * 1000 | 0}));
}
addEventListener('resize', () => { if (cheatOpen) mcResize() });
function cheatFrame(dt) {
  mg.fillStyle = '#000'; mg.fillRect(0, 0, mc.width, mc.height);
  mcols.forEach((c, i) => {
    c.y += c.sp * dt;
    if ((c.y - c.len * 6) > mc.height) { c.y = rand(-40, 0); c.sp = rand(18, 60); c.len = 4 + (Math.random() * 14 | 0) }
    const head = Math.floor(c.y / 6);
    for (let k = 0; k < c.len; k++) {
      const slot = head - k, y = slot * 6;
      if (y < -6 || y > mc.height) continue;
      const bits = GLYPH[(ih(i, slot, c.seed + Math.floor(ctime * 2 + k * .1)) & 1) ? '1' : '0'];
      mg.fillStyle = k === 0 ? GREEN[0] : k < 3 ? GREEN[1] : k < c.len * .6 ? GREEN[2] : GREEN[3];
      for (let j = 0; j < 15; j++) if (bits[j] === '1') mg.fillRect(i * 4 + j % 3, y + (j / 3 | 0), 1, 1);
    }
  });
  ctime += dt;
  $('ctitle').dataset.cur = Math.floor(ctime * 2) % 2 ? '_' : '\u00a0';
}

// ---------- Tesla auto drive++: flies Blip to the next planet the best way ----------
// It looks one orbit ahead, plays every possible launch forward (moving planets, rocks, gates, gravity)
// and lets go at the moment with the cleanest landing, closest to the middle of the next planet.
const auto = {plan: null, p: null, next: 0, since: 0};
const planetX = (q, T) => q.move ? q.bx + Math.sin(T * q.sp + q.ph) * q.move : q.x;
function simLaunch(a, rad, T, p, dir, cy = camY, loose = false) {
  const v = speed(), dt = 1 / 60, eggFrom = p.n === eggN, god = CH().god;
  let x = planetX(p, T) + Math.cos(a) * rad, y = p.y + Math.sin(a) * rad, vx = -Math.sin(a) * dir * v, vy = Math.cos(a) * dir * v;
  let t = 0, bounces = run.bounces, shells = run.shells, risk = 0, loot = 0;
  const Lw = x0 + 3, Rw = x0 + viewW - 3, span = viewW + 60, wait = T - time; // the camera keeps sliding while Blip flies
  const got = new Set();
  for (let i = 0; i < 240; i++) {
    const TT = T + t + dt;
    if (ST.gravity) for (const q of planets) {
      if (q.visited) continue;
      const dx = planetX(q, TT) - x, dy = q.y - y, d = Math.hypot(dx, dy), range = q.R * (1.9 + .5 * ST.gravity);
      if (d > range || d < 1) continue;
      const va = Math.atan2(vy, vx), da = angDiff(Math.atan2(dy, dx), va);
      if (Math.abs(da) > Math.PI * .55) continue;
      const turn = (1.3 + 1.1 * ST.gravity) * dt * (1.3 - d / range), na = va + clamp(da, -turn, turn), sp = Math.hypot(vx, vy);
      vx = Math.cos(na) * sp; vy = Math.sin(na) * sp;
    }
    x += vx * dt; y += vy * dt; t += dt;
    cy += (camT - cy) * Math.min(1, dt * 3.5);
    if (eggFrom && vx > 0 && x > Rw) return null; // don't fall into the crack by accident
    if (bounces > 0 && ((x < Lw && vx < 0) || (x > Rw && vx > 0))) { vx = -vx; bounces--; risk += .25 }
    for (const rk of rocks) {
      if (rk.dead) continue;
      let rx = rk.x + rk.vx * (wait + t); rx = ((rx - (x0 - 30)) % span + span) % span + x0 - 30;
      if (Math.hypot(x - rx, y - rk.y) > rk.r + 7) continue;
      if (ST.iron || god || run.odT > t) continue;
      if (shells > 0) { shells--; risk += 1.5 } else return null;
    }
    for (const gt of gates) if (!gt.used && Math.hypot(x - gt.x, y - gt.y) < gt.r + 3) return {cost: -1 + t * .2 + risk};
    for (const m of motes) if (!m.got && !got.has(m) && Math.hypot(x - m.x, y - m.y) < Math.max(10, ST.magR * .7)) { got.add(m); loot += m.kind === 'core' ? .3 : .03 }
    for (const q of planets) {
      if (q === p && t < .5) continue;
      const dx = x - planetX(q, TT), dy = y - q.y, d = Math.hypot(dx, dy);
      if (d >= q.R) continue;
      if (q.visited) return {cost: 6 + t + risk, back: true, hit: q.n, t}; // safe but wastes a hop
      const bimp = Math.abs(dx * vy - dy * vx) / (Math.hypot(vx, vy) || 1), f = bimp / q.R;
      if (f > (loose ? .97 : .88)) return null; // too close to the edge of the ring, not worth the risk
      return {cost: f * 1.2 + (f < ST.bullZone * .85 ? -.3 : 0) + (f > .7 ? .6 : 0) + risk + t * .15 - loot, hit: q.n, t, f};
    }
    if (y < cy - 28 || y > cy + viewH + 28 || x < x0 - 20 || x > x0 + viewW + 20) return null; // a bit safer than the real edges
  }
  return null;
}
function autoPlan() {
  const b = blip, p = b.p, dt = 1 / 60, v = speed(), loose = time - auto.since > 2.5; // waited long: take a riskier shot
  let a = b.a, rad = b.rad, loop = b.loop, T = time, cy = camY, best = null;
  const steps = Math.ceil(Math.min(TAU * p.R / (v * ST.orbitMul) * 1.15, 3) / dt);
  for (let k = 0; k <= steps; k++) {
    if (k % 2 === 0) {
      const r = simLaunch(a, rad, T, p, b.dir, cy, loose);
      if (r) {
        const late = run.streak > 0 && loop > TAU * 1.45 ? 2.5 : 0, cost = r.cost + k * dt * .35 + late;
        if (!best || cost < best.cost) best = {cost, T, back: r.back};
      }
    }
    rad += (p.R - rad) * Math.min(1, dt * 6);
    const da = v * ST.orbitMul / rad * dt;
    a += b.dir * da; loop += da; T += dt;
    cy += (camT - cy) * Math.min(1, dt * 3.5);
  }
  return best;
}
function autoTick() {
  const b = blip;
  if (!autoOn() || b.mode !== 'orbit') { auto.plan = null; return }
  if (auto.p !== b.p) auto.since = time;
  if (auto.p !== b.p || time >= auto.next) { auto.p = b.p; auto.plan = autoPlan(); auto.next = time + .2 }
  if (auto.plan && time >= auto.plan.T - 1e-4) {
    const r = simLaunch(b.a, b.rad, time, b.p, b.dir, camY, time - auto.since > 2.5); // check once more before letting go
    if (r && r.cost <= auto.plan.cost + .5) { auto.last = Object.assign({from: b.p.n, at: time}, r); auto.plan = null; auto.p = null; launch() }
    else { auto.plan = autoPlan(); auto.next = time + .2 }
  }
}

// ---------- buttons ----------
$('cback').addEventListener('click', closeCheats);
{ let ts = []; // tap the title 5 times: secret cheats show up
  $('ctitle').addEventListener('click', () => {
    const now = performance.now(); ts = ts.filter(t => now - t < 3000); ts.push(now);
    if (ts.length < 5) return;
    ts = []; SV.secret = 1; saveGame(); renderCheats(); sfx.warp();
    $('ctitle').classList.remove('glitchy'); void $('ctitle').offsetWidth; $('ctitle').classList.add('glitchy');
    if (typeof unlockTrophy === 'function') unlockTrophy('inception');
  });
}
$('scheat').addEventListener('click', () => openCheats('start'));
$('echeat').addEventListener('click', () => openCheats('end'));
$('hcheat').addEventListener('click', () => { if (state === 'play' && !egg) openCheats('run') });
$('auto').addEventListener('click', () => {
  SV.autoOn = SV.autoOn ? 0 : 1; saveGame(); auto.plan = null;
  SV.autoOn ? sfx.buy() : sfx.tick();
});
let autoShown = null;
function cheatSync() { // AUTO button in the HUD + the secret button on the start card
  const show = state === 'play' && !!(SV.cheats && SV.cheats.tesla) && !treeOpen && !cheatOpen;
  const hc = !!SV.crack && state === 'play' && !treeOpen && !cheatOpen && !egg; // once the crack is found the menu is always one tap away
  const key = show + ':' + autoOn() + ':' + hc + ':' + anyCheat();
  if (key !== autoShown) {
    autoShown = key;
    $('hcheat').hidden = !hc; $('hcheat').classList.toggle('on', anyCheat());
    const btn = $('auto');
    btn.hidden = !show; btn.classList.toggle('on', autoOn());
    btn.setAttribute('aria-label', autoOn() ? tr('autopilot on', 'Autopilot an') : tr('autopilot off', 'Autopilot aus'));
  }
}
