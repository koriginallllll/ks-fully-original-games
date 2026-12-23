'use strict';
// ===== Worldspark simulation: people, animals, towns, work, fighting =====
const DT = .1, YEAR = 10, TPY = 100; // a tick is a tenth of a game second, a year is 10 game seconds

const Sim = {
  S: null, rng: null, headless: false,
  ix: {u: new Map(), s: new Map(), k: new Map(), b: new Map(), l: new Map(), r: new Map()},
  cache: new Map(), fx: [], dirty: null, overlayDirty: true, events: [],
  res: new Map(), pathBudget: 0,

  // ---------------- setup ----------------
  newWorld(o) {
    const M = World.make(o.W, o.H, o.seed, o.type);
    this.S = {ver: 1, seed: o.seed, type: o.type, year: 0, t: 0, tick: 0, M, units: [], setts: [], kings: [], blds: [], langs: [], rels: [], chron: [],
      dip: {}, proto: {}, nid: 1, stats: {born: 0, died: 0, wars: 0, peak: 0}, maxUnits: Math.round(o.W * o.H / (o.small ? 16 : 11)), best: 0};
    this.rng = new RNG(o.seed ^ 0x9e3779b9);
    this.reindex();
    this.initTransient();
    this.spawnWildlife(Math.round(o.W * o.H / 700));
    if (o.peoples) this.seedPeoples(o.peoples);
    this.log(tr('The world was sparked into being.', 'Ein Funke, und die Welt war da.'), {ic: 'spark'});
    return this.S;
  },
  initTransient() {
    const M = this.S.M;
    PF.init(M.N);
    this.cache.clear(); this.fx.length = 0; this.events.length = 0;
    this.chunkW = Math.ceil(M.W / 16); this.chunkH = Math.ceil(M.H / 16);
    this.dirty = new Uint8Array(this.chunkW * this.chunkH);
    this.gw = Math.ceil(M.W / 4); this.gh = Math.ceil(M.H / 4);
    this.ghead = new Int32Array(this.gw * this.gh);
    this.gnext = new Int32Array(8192);
    this.fires = [];
    for (let i = 0; i < M.N; i++) if (M.fire[i]) this.fires.push(i);
    this.overlayDirty = true; this.res.clear();
    this.recount();
  },
  reindex() {
    const S = this.S, ix = this.ix;
    for (const m of Object.values(ix)) m.clear();
    for (const u of S.units) ix.u.set(u.id, u);
    for (const s of S.setts) ix.s.set(s.id, s);
    for (const k of S.kings) ix.k.set(k.id, k);
    for (const b of S.blds) ix.b.set(b.id, b);
    for (const l of S.langs) ix.l.set(l.id, l);
    for (const r of S.rels) ix.r.set(r.id, r);
  },
  U(id) { return this.ix.u.get(id) }, ST(id) { return this.ix.s.get(id) }, K(id) { return this.ix.k.get(id) },
  BL(id) { return this.ix.b.get(id) }, LG(id) { return this.ix.l.get(id) }, RL(id) { return this.ix.r.get(id) },
  markDirty(i) { const M = this.S.M, x = i % M.W, y = (i / M.W) | 0; this.dirty[(y >> 4) * this.chunkW + (x >> 4)] = 1 },
  emit(fx) { if (!this.headless && this.fx.length < 600) this.fx.push(fx) },
  log(t, o = {}) {
    const S = this.S, e = {y: S.year, t, ic: o.ic || 'dot', k: o.k || 0, x: o.x ?? -1, yy: o.y ?? -1, big: !!o.big};
    S.chron.push(e); if (S.chron.length > 500) S.chron.splice(0, S.chron.length - 500);
    if (!this.headless) this.events.push(e);
  },

  // ---------------- languages ----------------
  protoLang(race) {
    const S = this.S, id = S.proto[race];
    if (id && this.LG(id)) return this.LG(id);
    const L = Lang.proto(race, this.rng, S.nid++, S.year);
    L.hue = RACES[RACE_BY_ID[race]] ? 0 : 0;
    S.langs.push(L); this.ix.l.set(L.id, L); S.proto[race] = L.id;
    return L;
  },
  newLang(parent, place) {
    const S = this.S, L = Lang.daughter(parent, this.rng, S.nid++, S.year, place);
    // keep names unique
    if (S.langs.some(o => o.name === L.name)) L.name = (GER ? ['Nieder-', 'Hoch-', 'Neu-', 'Fern-', 'Küsten-', 'Berg-'] : ['Low ', 'High ', 'New ', 'Far ', 'Coastal ', 'Hill '])[this.rng.int(0, 5)] + L.name;
    S.langs.push(L); this.ix.l.set(L.id, L);
    return L;
  },

  // ---------------- people ----------------
  adultAge(u) { return u.adult },
  blank() {
    return {id: 0, r: -1, a: -1, x: 0, y: 0, k: 0, s: 0, name: '', age: 0, life: 1, mhp: 1, hp: 1, str: 1, spd: 1, int: 1, tr: null, job: '', st: 'idle',
      think: 0, cd: 0, kills: 0, lvl: 1, xp: 0, born: 0, dir: 1, ox: 0, oy: 0, carry: 0, ct: '', path: null, pi: 0, tgt: 0, next: null, wk: '', wi: 0,
      wtime: 0, wsp: 1, dest: 0, mv: 0, hurt: 0, bub: null, sick: 0, imm: 0, fly: 0, vx: 0, vy: 0, hero: 0, epi: '', mad: 0, dead: false, cause: '', adult: 1,
      parents: null, famous: 0, wp: 0, tl: 0, ar: 0, hm: 0, ch: 0, bag: null, coin: 0, sk: null, mate: 0, kids: 0, bio: null, band: 0, hx: 0, hy: 0, gj: ''};
  },
  mkUnit(r, x, y, o = {}) {
    const S = this.S, rng = this.rng, R = RACES[r], st = R.stats;
    const traits = [];
    const pool = (o.parents || []).flatMap(p => p.tr.filter(t => !TRAITS[t].god && t !== 'prophet'));
    const nT = rng.f() < .25 ? 0 : rng.f() < .65 ? 1 : 2;
    for (let n = 0; n < nT; n++) {
      const t = pool.length && rng.f() < .6 ? rng.pick(pool) : rng.f() < .015 ? 'genius' : rng.pick(NORMAL_TRAITS);
      if (!traits.includes(t) && !traits.includes(OPPOSITE[t])) traits.push(t);
    }
    const tm = k => traits.reduce((m, t) => m * (TRAITS[t][k] || 1), 1);
    const v = () => .86 + rng.f() * .28;
    const age = o.age ?? rng.range(16, Math.max(20, st.life * .35));
    const L = o.lang || this.protoLang(R.id);
    const u = Object.assign(this.blank(), {id: S.nid++, r, a: -1, x: x + .5, y: y + .5, k: o.k || 0, s: o.s || 0, name: Lang.person(L, rng), age, life: st.life * v() * tm('life'),
      mhp: st.hp * v() * tm('hp'), str: st.str * v() * tm('str'), spd: st.spd * v() * tm('spd'), int: st.int * v() * tm('int'), tr: traits,
      job: 'child', st: 'idle', think: rng.f(), born: S.year - Math.floor(age), dir: rng.f() < .5 ? -1 : 1,
      ox: (rng.f() - .5) * .44, oy: (rng.f() - .5) * .3, adult: Math.min(20, Math.max(10, st.life * .16))});
    u.hp = u.mhp;
    if (age >= this.adultAge(u)) u.job = o.s ? 'gatherer' : 'wanderer';
    this.rollSkills(u, o.parents);
    u.coin = age > 15 ? rng.int(0, 6) : 0;
    this.bio(u, 'born', o.parents ? 1 : 0);
    S.units.push(u); this.ix.u.set(u.id, u);
    return u;
  },
  mkAnimal(a, x, y, age) {
    const S = this.S, A = ANIMALS[a], rng = this.rng;
    const u = Object.assign(this.blank(), {id: S.nid++, r: -1, a, x: x + .5, y: y + .5, name: A.name, age: age ?? rng.range(1, 6), life: A.boss ? 999 : rng.range(10, 18),
      mhp: A.hp, hp: A.hp, str: A.str || 2, spd: A.spd * (.9 + rng.f() * .2), int: 0, tr: [], job: 'animal', think: rng.f(),
      born: S.year, ox: (rng.f() - .5) * .5, oy: (rng.f() - .5) * .4, adult: 1});
    S.units.push(u); this.ix.u.set(u.id, u);
    return u;
  },
  spawnWildlife(n) {
    const M = this.S.M, rng = this.rng;
    for (let t = 0; t < n * 6 && n > 0; t++) {
      const i = rng.int(0, M.N - 1), b = M.b[i];
      if (!World.walk(M, i)) continue;
      const opts = ANIMALS.map((A, k) => A.likes.includes(b) ? k : -1).filter(k => k >= 0);
      if (!opts.length) continue;
      const a = rng.pick(opts), x = i % M.W, y = (i / M.W) | 0;
      const herd = ANIMALS[a].prey ? rng.int(2, 4) : rng.int(1, 3);
      for (let h = 0; h < herd; h++) this.mkAnimal(a, x, y);
      n -= herd;
    }
  },
  traitsOf(u) { return u.tr },
  has(u, t) { return u.tr.includes(t) },
  addTrait(u, t) {
    if (u.tr.includes(t)) return false;
    if (OPPOSITE[t]) u.tr = u.tr.filter(x => x !== OPPOSITE[t]);
    if (t === 'blessed') u.tr = u.tr.filter(x => x !== 'cursed');
    if (t === 'cursed') u.tr = u.tr.filter(x => x !== 'blessed');
    u.tr.push(t);
    const T = TRAITS[t];
    if (T.hp) { u.mhp *= T.hp; u.hp = Math.min(u.mhp, u.hp * T.hp) }
    if (T.str) u.str *= T.str; if (T.spd) u.spd *= T.spd; if (T.int) u.int *= T.int;
    return true;
  },

  // ---------------- spatial grid ----------------
  buildGrid() {
    const S = this.S, us = S.units, gw = this.gw;
    this.ghead.fill(-1);
    if (this.gnext.length < us.length) this.gnext = new Int32Array(us.length * 2);
    for (let n = 0; n < us.length; n++) {
      const u = us[n]; if (u.dead) continue;
      const c = ((u.y >> 2) * gw + (u.x >> 2)) | 0;
      if (c < 0 || c >= this.ghead.length) continue;
      this.gnext[n] = this.ghead[c]; this.ghead[c] = n;
    }
  },
  near(x, y, R, fn) { // calls fn(unit, dist2) for units within R
    const us = this.S.units, gw = this.gw, gh = this.gh, R2 = R * R;
    const cx0 = Math.max(0, (x - R) >> 2), cx1 = Math.min(gw - 1, (x + R) >> 2), cy0 = Math.max(0, (y - R) >> 2), cy1 = Math.min(gh - 1, (y + R) >> 2);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      for (let n = this.ghead[cy * gw + cx]; n >= 0; n = this.gnext[n]) {
        const u = us[n]; if (!u || u.dead) continue;
        const dx = u.x - x, dy = u.y - y, d2 = dx * dx + dy * dy;
        if (d2 <= R2 && fn(u, d2) === false) return;
      }
    }
  },

  // ---------------- movement ----------------
  walkMode(u) {
    if (u.r < 0) return 0;
    const k = u.k && this.K(u.k);
    let m = RACES[u.r].swim ? 1 : 0;
    if (k && (k.flags.sail)) m = 1;
    if (k && (k.flags.ocean)) m = 2;
    if (RACES[u.r].swim && k && k.flags.sail) m = 2;
    return m;
  },
  speed(u) {
    let s = u.spd * 1.45;
    if (u.r >= 0) {
      if (u.age < this.adultAge(u)) s *= .8;
      const k = u.k && this.K(u.k); if (k) s *= 1 + (k.bonus.speed || 0);
      if (u.sick) s *= .7;
    }
    return s;
  },
  stepCost(u, i) {
    const M = this.S.M, b = M.b[i], c = BIOMES[b].cost;
    if (c === 0) return b <= 2 ? (RACES[u.r] && RACES[u.r].swim ? 1.1 : 1.25) : 4;
    let k = c; if (M.riv[i]) k += .5; if (M.pave[i]) k = Math.min(k, .75);
    return k;
  },
  lineClear(x0, y0, x1, y1, mode) {
    const M = this.S.M, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 2);
    for (let k = 1; k <= n; k++) {
      const t = k / n, x = (x0 + (x1 - x0) * t) | 0, y = (y0 + (y1 - y0) * t) | 0;
      if (PF.cost(M, y * M.W + x, mode) === 0) return false;
    }
    return true;
  },
  goTo(u, tx, ty, then, far) {
    const M = this.S.M;
    tx = clamp(tx | 0, 0, M.W - 1); ty = clamp(ty | 0, 0, M.H - 1);
    const mode = this.walkMode(u), ti = ty * M.W + tx;
    u.next = then;
    const d = Math.abs(tx + .5 - u.x) + Math.abs(ty + .5 - u.y);
    if (d < .3) { u.path = null; this.arrive(u); return true }
    if (PF.cost(M, ti, mode) === 0) return false;
    if (d < 40 && this.lineClear(u.x, u.y, tx + .5, ty + .5, mode)) { u.path = [ti]; u.pi = 0; u.st = 'go'; return true }
    if (this.pathBudget <= 0) { u.think = .2 + this.rng.f() * .3; u.st = 'idle'; return true }
    this.pathBudget--;
    const p = PF.find(M, (u.x | 0), (u.y | 0), tx, ty, mode, far ? 14000 : 4500);
    if (!p) return false;
    u.path = p; u.pi = 0; u.st = 'go';
    return true;
  },
  move(u, dt) {
    const M = this.S.M, p = u.path;
    if (!p || u.pi >= p.length) { u.path = null; this.arrive(u); return }
    const ti = p[u.pi], last = u.pi === p.length - 1;
    const tx = ti % M.W + .5 + (last ? u.ox * .6 : u.ox * .4), ty = ((ti / M.W) | 0) + .5 + (last ? u.oy * .6 : u.oy * .4);
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    const ci = (u.y | 0) * M.W + (u.x | 0);
    const step = this.speed(u) / this.stepCost(u, ci) * dt * (M.road[ci] ? 1.3 : 1);
    if (d <= step) { u.x = tx; u.y = ty; u.pi++ } else { u.x += dx / d * step; u.y += dy / d * step }
    if (u.r >= 0) { const ni = (u.y | 0) * M.W + (u.x | 0); if (ni !== ci) this.wearAt(u, ni) }
    if (Math.abs(dx) > .02) u.dir = dx > 0 ? 1 : -1;
    u.mv = 1;
    if (u.pi >= p.length) { u.path = null; this.arrive(u) }
  },
  // feet wear paths into roads between towns
  wearAt(u, i) {
    const j = u.job; if (j !== 'trader' && j !== 'warrior' && j !== 'priest' && j !== 'wanderer') return;
    const M = this.S.M; if (M.b[i] <= 2 || M.bld[i] >= 0 || M.field[i] || M.pave[i] >= 2) return;
    const w = M.wear[i]; if (w < 255) M.wear[i] = w + 1;
    if (w + 1 < 18) return;
    const k = u.k && this.K(u.k), era = k ? k.era : 0, lvl = era < E.iron ? 1 : era < E.steam ? 2 : 3;
    if (M.road[i] < lvl) { M.road[i] = lvl; M.tr[i] = 0; this.markDirty(i) }
  },
  stepToward(u, tx, ty, dt) { // direct steering (for chasing)
    const M = this.S.M, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
    if (d < .01) return;
    const step = Math.min(d, this.speed(u) * dt / this.stepCost(u, (u.y | 0) * M.W + (u.x | 0)));
    const nx = u.x + dx / d * step, ny = u.y + dy / d * step;
    if (PF.cost(M, (ny | 0) * M.W + (nx | 0), this.walkMode(u)) > 0) { u.x = nx; u.y = ny }
    if (Math.abs(dx) > .02) u.dir = dx > 0 ? 1 : -1;
    u.mv = 1;
  },
  onWater(u) { const M = this.S.M; return M.b[(u.y | 0) * M.W + (u.x | 0)] <= 2 },

  // ---------------- main tick ----------------
  step() {
    const S = this.S, M = S.M;
    S.t += DT; S.tick++;
    this.pathBudget = this.headless ? 60 : 36;
    this.buildGrid();
    const us = S.units;
    for (let n = 0; n < us.length; n++) { const u = us[n]; if (!u.dead) this.updUnit(u, DT) }
    // settlements: each one once per second, spread over the ticks
    const st = S.tick % 10;
    for (const s of S.setts) if (s.id % 10 === st) this.updSett(s);
    if (st === 5) { this.recount(); this.kingdomsTick() }
    if (S.tick % 5 === 0) this.fireTick();
    if (S.tick % 20 === 0) this.weatherTick();
    if (S.tick % TPY === 0) this.yearTick();
    // clear the dead
    if (S.tick % 5 === 0) {
      let w = 0;
      for (let n = 0; n < us.length; n++) { const u = us[n]; if (u.dead) { this.ix.u.delete(u.id) } else us[w++] = u }
      us.length = w;
      this.buildGrid(); // indices moved, so powers used between ticks see the right people
    }
  },

  updUnit(u, dt) {
    u.mv = 0;
    if (u.hurt > 0) u.hurt -= dt;
    if (u.cd > 0) u.cd -= dt;
    if (u.bub && u.bub.until < this.S.t) u.bub = null;
    if (u.r >= 0 && (this.S.tick + u.id) % 20 === 0 && u.hp < u.mhp) this.selfCare(u);
    if (u.sick) { u.sick -= dt; u.hp -= dt * 1.2; if (u.hp <= 0) return this.kill(u, null, 'plague'); if (u.sick <= 0) { u.sick = 0; u.imm = this.S.year + 25 } } // survivors stay immune for a while
    if (u.fly) { // thrown by a tornado
      u.fly -= dt; u.x += u.vx * dt; u.y += u.vy * dt; u.mv = 1;
      const M = this.S.M; u.x = clamp(u.x, .5, M.W - .5); u.y = clamp(u.y, .5, M.H - .5);
      if (u.fly <= 0) { u.fly = 0; if (PF.cost(M, (u.y | 0) * M.W + (u.x | 0), 1) === 0) this.kill(u, null, 'storm') }
      return;
    }
    if (u.r < 0 && u.a === DRAKE) return this.updDrake(u, dt);
    if (u.r < 0 && u.a === TITAN && (this.S.tick + u.id) % 5 === 0) this.titanStomp(u);
    // look around for danger every half second
    if (u.st !== 'fight' && (this.S.tick + u.id) % (u.job === 'warrior' || u.r < 0 ? 5 : 10) === 0) this.scan(u);
    if (u.st === 'fight') return this.fight(u, dt);
    if (u.st === 'work') { u.wt -= dt * (u.wsp || 1); if (u.wt <= 0) this.workDone(u); return }
    if (u.path) return this.move(u, dt);
    u.think -= dt;
    if (u.think <= 0) { u.think = .6 + this.rng.f() * .8; this.think(u) }
  },

  // ---------------- danger, fighting ----------------
  hostile(a, b) {
    if (a === b) return false;
    if (a.r < 0 || b.r < 0) {
      if (a.r < 0 && b.r < 0) return (!ANIMALS[a.a].prey && ANIMALS[b.a].prey);
      const an = a.r < 0 ? a : b; return !ANIMALS[an.a].prey;
    }
    if (a.mad || b.mad) return true;
    if (a.job === 'bandit' || b.job === 'bandit') return a.job !== b.job && (a.k || b.k || a.r < 0 || b.r < 0) ? true : false;
    if (!a.k || !b.k || a.k === b.k) return false;
    const ka = this.K(a.k); return !!ka && ka.wars.includes(b.k);
  },
  isFighter(u) { return u.job === 'warrior' || u.job === 'bandit' || u.hero || u.mad || (u.r < 0 && !ANIMALS[u.a].prey) },
  scan(u) {
    if (u.r < 0 && ANIMALS[u.a].prey) { // prey run from hunters
      let thr = null; this.near(u.x, u.y, 2.5, (o) => { if (o !== u && (o.r >= 0 || !ANIMALS[o.a].prey)) { thr = o; return false } });
      if (thr) { const dx = u.x - thr.x, dy = u.y - thr.y, d = Math.hypot(dx, dy) || 1; this.goTo(u, u.x + dx / d * 4, u.y + dy / d * 4, 'wander') }
      return;
    }
    if (u.age < this.adultAge(u) && u.r >= 0) return;
    const fighter = this.isFighter(u), R = fighter ? (u.job === 'warrior' ? 7 : 5.5) : 3.5;
    let best = null, bd = 1e9;
    this.near(u.x, u.y, R, (o, d2) => {
      if (o === u || !this.hostile(u, o)) return;
      if (u.job === 'warrior' && o.r >= 0 && o.age < o.adult) return; // soldiers spare children
      if (u.r < 0 && u.a === TITAN) { if (o.r < 0) return } // titans only care about people
      else if (u.r < 0 && o.r >= 0 && o.job === 'warrior' && this.rng.f() < .5) return; // prowlers avoid soldiers
      else if (u.r < 0 && o.r >= 0 && o.s && this.rng.f() < .7) return; // and mostly towns
      if (d2 < bd) { bd = d2; best = o }
    });
    if (!best) return;
    if (!fighter && u.r >= 0) {
      if (this.has(u, 'coward') || u.job === 'leader' || u.job === 'child' || bd > 2.2 || best.r < 0 && ANIMALS[best.a].boss) { this.flee(u, best); return }
    }
    u.tgt = best.id; u.st = 'fight'; u.path = null;
    if (u.r >= 0 && this.rng.f() < .04 && u.k) this.speak(u, true);
  },
  flee(u, from) {
    const s = u.s && this.ST(u.s);
    if (s && Math.hypot(s.x - u.x, s.y - u.y) > 3) this.goTo(u, s.x, s.y, 'idle');
    else { const dx = u.x - from.x, dy = u.y - from.y, d = Math.hypot(dx, dy) || 1; this.goTo(u, u.x + dx / d * 5, u.y + dy / d * 5, 'idle') }
  },
  range(u) {
    if (u.r < 0) return u.a === TITAN ? 1.4 : u.a === DRAKE ? 4 : .7;
    const it = Gear.hand(u), K = it && Gear.K(it);
    if (!K) return .7;
    const k = u.k && this.K(u.k);
    return K.rng + (K.gun && k && k.flags.range ? 1 : 0);
  },
  weapon(u) { const it = u.r >= 0 && Gear.hand(u); return it ? Gear.K(it) : null },
  // average hit before armour, without the dice
  damageBase(u) {
    if (u.r < 0) return u.str;
    const k = u.k && this.K(u.k), it = Gear.hand(u);
    let d = u.str * .55 + (it ? Gear.pow(it) : 2);
    if (RACES[u.r].id === 'ember' && it) d *= 1.2;
    d *= 1 + (u.lvl - 1) * .09;
    d *= 1 + (this.skill(u, 0) - 6) * .018;
    if (k && k.bonus.str) d *= 1 + k.bonus.str;
    return d;
  },
  damage(u) { return this.damageBase(u) * (.8 + this.rng.f() * .4) },
  cooldown(u, ranged) {
    const it = u.r >= 0 && Gear.hand(u), K = it && Gear.K(it), M = it ? MODS[Gear.mod(it)] : null;
    return (ranged ? 1.6 : 1.1) * (K ? K.cd : 1) * (M && M.cd || 1) / Math.max(.6, Math.min(1.5, u.spd));
  },
  critChance(u) { if (u.r < 0) return .03; const K = this.weapon(u); return (K ? K.crit : .02) + Gear.modOf(u, 'crit') + this.skill(u, 0) * .003 },
  dodge(u) { if (u.r < 0) return 0; return (this.has(u, 'lucky') ? .2 : 0) + Gear.modOf(u, 'dodge') + (RACES[u.r].id === 'sky' ? .05 : 0) },
  armor(t) {
    if (t.r < 0) return t.a === TITAN ? .55 : t.a === DRAKE ? .75 : 1;
    const k = t.k && this.K(t.k);
    const a = Gear.armour(t) + (k ? vtOf(k.era) * .35 : 0) + (k && k.flags.armor && (t.ar || t.hm) ? 1.5 : 0);
    let m = 1 - a / (a + 22);
    if (RACES[t.r].id === 'stone') m *= .7;
    return m;
  },
  fight(u, dt) {
    const t = this.U(u.tgt);
    if (!t || t.dead || !this.hostile(u, t) && !(u.job === 'hunter' && t.r < 0)) { u.tgt = 0; u.st = 'idle'; u.think = .1; return }
    const dx = t.x - u.x, dy = t.y - u.y, d = Math.hypot(dx, dy);
    if (d > 16) { u.tgt = 0; u.st = 'idle'; return }
    const R = this.range(u);
    if (d <= R) {
      if (Math.abs(dx) > .05) u.dir = dx > 0 ? 1 : -1;
      if (u.cd <= 0) this.attack(u, t, R > 1.5);
    } else if (d < 7) this.stepToward(u, t.x, t.y, dt);
    else {
      if (!u.path || (this.S.tick + u.id) % 20 === 0) { const ok = this.goTo(u, t.x, t.y, 'fight', true); if (!ok) { u.tgt = 0; u.st = 'idle'; return } u.st = 'fight' }
      if (u.path) this.move(u, dt); u.st = 'fight';
    }
  },
  attack(u, t, ranged) {
    const rng = this.rng;
    u.cd = this.cooldown(u, ranged);
    const wp = this.weapon(u), it = u.r >= 0 ? Gear.hand(u) : 0, md = it ? MODS[Gear.mod(it)].id : '';
    const high = t.r < 0 && t.a === DRAKE; // drakes fly, so shots go up to them
    if (ranged) this.emit({t: 'shot', x0: u.x, y0: u.y - .3, x1: t.x, y1: t.y - (high ? 2.1 : .25), w: wp && wp.shot ? wp.shot : 'arrow', life: .35});
    else this.emit({t: 'hit', x: t.x, y: t.y - (high ? 1.5 : .3), life: .3, c: u.r < 0 ? '#fff' : md === 'flaming' ? '#ff8a3a' : '#ffe9b0'});
    if (wp && wp.gun && wp.shot !== 'laser' && wp.shot !== 'pulse') this.emit({t: 'smoke', x: u.x + u.dir * .3, y: u.y - .35, life: .9});
    if (rng.f() < this.dodge(t)) { this.emit({t: 'miss', x: t.x, y: t.y - .8, life: .6}); return }
    let dmg = this.damage(u) * (ranged ? .8 : 1) * this.armor(t);
    if (t.r < 0 && u.r >= 0) dmg *= high && !ranged ? .5 : 1.4; // swords barely reach a drake
    if (md === 'flaming' && t.r < 0) dmg *= 1.4;
    if (md === 'holy' && (t.r < 0 && ANIMALS[t.a].boss || t.mad || t.job === 'bandit' || t.tr.includes('cursed'))) dmg *= 1.4;
    if (rng.f() < this.critChance(u)) { dmg *= 1.8; this.emit({t: 'crit', x: t.x, y: t.y - .9, life: .7}) }
    t.hp -= dmg; t.hurt = .22;
    if (md === 'thirsty') u.hp = Math.min(u.mhp, u.hp + dmg * .2);
    if (u.r < 0 && u.a === TITAN) { // a titan's fist hits everyone around
      this.emit({t: 'dust', x: t.x, y: t.y, life: 1});
      this.near(t.x, t.y, 1.3, o => { if (o !== t && o !== u && o.r >= 0 && !o.dead) { o.hp -= dmg * .5; o.hurt = .22; if (o.hp <= 0) this.kill(o, u, 'beast') } });
    }
    if (t.hp <= 0) { this.kill(t, u, u.r < 0 ? 'beast' : 'battle'); if (u.job === 'hunter' && t.r < 0 && ANIMALS[t.a].prey) { u.carry = ANIMALS[t.a].food * 1.5; u.ct = 'food'; u.tgt = 0; u.st = 'idle'; this.goHome(u) } return }
    // hit back or run
    if (t.st !== 'fight' && !t.fly) {
      if (t.r < 0 && ANIMALS[t.a].prey) { const dd = Math.hypot(t.x - u.x, t.y - u.y) || 1; this.goTo(t, t.x + (t.x - u.x) / dd * 5, t.y + (t.y - u.y) / dd * 5, 'wander'); return }
      if (t.r >= 0 && (this.has(t, 'coward') || t.job === 'child')) { this.flee(t, u); return }
      t.tgt = u.id; t.st = 'fight'; t.path = null;
    }
  },
  kill(t, by, cause) {
    if (t.dead) return;
    t.dead = true; t.hp = 0; t.cause = cause;
    const S = this.S;
    if (t.r < 0 && ANIMALS[t.a].boss) {
      const bk = by && by.k && this.K(by.k), dr = t.a === DRAKE;
      const who = by && by.r >= 0 ? (GER ? `, ${dr ? 'abgeschossen' : 'zu Fall gebracht'} von ${by.name}${bk ? ' (' + bk.name + ')' : ''}` : `, ${dr ? 'shot down' : 'brought low'} by ${by.name}${bk ? ' of the ' + bk.name : ''}`) : '';
      this.log(dr ? tr(`The Ember Drake fell from the sky${who}!`, `Der Glutdrache stürzt vom Himmel${who}!`) : tr(`The Crag Titan crashed down${who}!`, `Der Felstitan bricht zusammen${who}!`), {ic: 'star', k: bk ? bk.id : 0, x: t.x, y: t.y, big: true});
      for (let k = 0; k < 14; k++) this.emit({t: 'dust', x: t.x + this.rng.range(-1.2, 1.2), y: t.y + this.rng.range(-.5, .5), life: 1.6});
      if (by && by.r >= 0 && !by.dead && !by.hero) { by.kills = Math.max(by.kills, 8); this.makeHero(by) }
    }
    if (t.r >= 0) S.stats.died++;
    this.emit({t: 'die', x: t.x, y: t.y, life: 1.2, r: t.r, a: t.a});
    if (t.bld) { const b = this.BL(t.bld); if (b) b.busy = 0 }
    if (t.r >= 0 || ANIMALS[t.a].boss) this.loot(by, t);
    if (by && !by.dead && by.r >= 0) {
      const hi = Gear.lid(Gear.hand(by)), R = hi && this.relic(hi); if (R) R.kills++;
      if (t.r >= 0 || ANIMALS[t.a].boss) { this.train(by, 0, .12); if (t.r >= 0 && (by.kills < 3 || t.hero || (t.k && this.K(t.k) && this.K(t.k).ruler === t.id))) this.bio(by, 'kill', t.name) }
    }
    if (t.r >= 0) { this.dropGear(t); if (t.mate) { const m = this.U(t.mate); if (m && !m.dead) { m.mate = 0; this.bio(m, 'widow', t.name) } } }
    if (by && !by.dead) {
      by.kills++; by.xp += 10 + t.lvl * 4;
      while (by.xp >= by.lvl * by.lvl * 12 && by.lvl < 12 && !(by.r < 0 && ANIMALS[by.a].boss)) { by.lvl++; by.mhp *= 1.07; by.hp = Math.min(by.mhp, by.hp + by.mhp * .3); this.emit({t: 'lvl', x: by.x, y: by.y - .8, life: 1}) }
      if (by.r >= 0 && by.kills >= 8 && !by.hero && by.job !== 'bandit') this.makeHero(by);
    }
    if (t.r >= 0 && t.k) {
      const k = this.K(t.k);
      if (k) { k.lost = (k.lost || 0) + 1; if (by && by.k && by.k !== t.k) { const bk = this.K(by.k); if (bk) bk.slain = (bk.slain || 0) + 1 } }
      if (k && k.ruler === t.id) {
        const how = GER ? deHow(cause, by) : cause === 'battle' && by ? `was slain by ${by.name}` : cause === 'old' ? 'died of old age' : cause === 'plague' ? 'died of plague' : cause === 'hunger' ? 'starved' : cause === 'beast' ? 'was eaten by a beast' : 'died';
        this.log(tr(`${this.rulerTitle(k)} ${t.name} of the ${k.name} ${how} at age ${Math.floor(t.age)}.`, `${k.name}: ${this.rulerTitle(k)} ${t.name} ${how} (${Math.floor(t.age)} Jahre alt).`), {ic: 'skull', k: k.id, x: t.x, y: t.y});
        k.ruler = 0;
      } else if (t.hero) this.log(tr(`The legend ${t.name}${t.epi ? ' ' + t.epi : ''} ${cause === 'old' ? 'died peacefully, old and famous' : 'fell'}${by && by.r >= 0 ? ' to ' + by.name : ''}.`, `Die Legende ${t.name}${t.epi ? ' ' + t.epi : ''} ${cause === 'old' ? 'stirbt friedlich, alt und berühmt' : 'ist gefallen'}${by && by.r >= 0 ? ', besiegt von ' + by.name : ''}.`), {ic: 'skull', k: t.k, x: t.x, y: t.y});
    }
  },
  makeHero(u) {
    u.hero = 1;
    const k = u.k && this.K(u.k), L = this.langOf(u);
    const epis = GER ? ['der Kühne', 'der Rote', 'Eisenhand', 'der Ungebrochene', 'Sturmgeboren', 'der Wolf', 'Vielnarbe', 'der Furchtlose', 'Löwenherz', 'der Grimmige', 'Schnellklinge', 'die Mauer'] : ['the Bold', 'the Red', 'Ironhand', 'the Unbroken', 'Stormborn', 'the Wolf', 'Many-Scars', 'the Fearless', 'Lionheart', 'the Grim', 'Swiftblade', 'the Wall'];
    u.epi = this.rng.f() < .4 && L ? (GER ? `„${Lang.cap(L.lex.strong)}“` : `"${Lang.cap(L.lex.strong)}"`) : this.rng.pick(epis);
    this.addTrait(u, 'hero');
    this.bio(u, 'hero', u.epi);
    if (!u.ch || Gear.q(u.ch) < 2) { const era = k ? k.era : 0; u.ch = era < 2 ? Gear.make(KIND.fangs, MAT.bone, 2, MOD.lucky) : era < E.powder ? Gear.make(KIND.amulet, MAT.gold, 2, MOD.lucky) : Gear.make(KIND.medal, MAT.gold, 2, MOD.lucky) } // a trophy that fits the age
    this.log(tr(`${u.name} ${u.epi} became a legend${k ? ' of the ' + k.name : ''} after ${u.kills} victories.`, `${u.name} ${u.epi} wird nach ${u.kills} Siegen zur Legende${k ? ' von ' + k.name : ''}.`), {ic: 'star', k: u.k, x: u.x, y: u.y});
  },
  langOf(u) { const s = u.s && this.ST(u.s); return s ? this.LG(s.lang) : u.r >= 0 ? this.protoLang(RACES[u.r].id) : null },
  speak(u, war) {
    const L = this.langOf(u); if (!L || this.headless) return;
    u.bub = Object.assign(Lang.say(L, this.rng, war), {until: this.S.t + 3.2});
  },

  // ---------------- thinking ----------------
  think(u) {
    if (u.r < 0) return this.thinkAnimal(u);
    const s = u.s && this.ST(u.s);
    if (u.gj !== u.job) { if (!u.sk) this.rollSkills(u); u.gj = u.job; this.jobGear(u) } else if (u.r >= 0 && this.rng.f() < .003) this.toolUp(u);
    if (u.mad) { this.wander(u, 6); return }
    if (u.job === 'bandit') return this.thinkBandit(u);
    if (!s) return this.thinkWanderer(u);
    if (this.rng.f() < .008) this.speak(u, false);
    switch (u.job) {
      case 'child': return this.wanderNear(u, s, 3);
      case 'leader': return this.wanderNear(u, s, 2);
      case 'settler': return this.goTo(u, s.x, s.y, 'settle', true) || this.wanderNear(u, s, 3);
      case 'warrior': return this.thinkWarrior(u, s);
      case 'smith': return this.thinkSmith(u, s);
      case 'builder': return this.thinkBuilder(u, s);
      case 'priest': return this.thinkPriest(u, s);
      case 'scholar': return this.thinkScholar(u, s);
      case 'trader': return this.thinkTrader(u, s);
      case 'hunter': return this.thinkHunter(u, s);
      case 'fisher': return this.thinkFisher(u, s);
      case 'woodcutter': return this.thinkGather(u, s, 'chop');
      case 'miner': return this.thinkGather(u, s, 'mine');
      case 'farmer': return this.thinkGather(u, s, 'farm');
      default: return this.thinkGather(u, s, s.k && this.K(s.k) && this.K(s.k).flags.fields ? 'farm' : 'forage');
    }
  },
  wander(u, R) {
    const M = this.S.M, rng = this.rng;
    for (let t = 0; t < 6; t++) {
      const x = (u.x + rng.range(-R, R)) | 0, y = (u.y + rng.range(-R, R)) | 0;
      if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
      if (BIOMES[M.b[y * M.W + x]].cost > 0 && this.goTo(u, x, y, 'idle')) return;
    }
  },
  wanderNear(u, s, R) {
    const rng = this.rng;
    if (rng.f() < .4) { u.think = 1 + rng.f() * 2; return }
    this.goTo(u, s.x + rng.int(-R, R), s.y + rng.int(-R, R), 'idle');
  },
  goHome(u) {
    const s = u.s && this.ST(u.s);
    if (!s) { u.carry = 0; return }
    const b = this.depot(s, u);
    if (!this.goTo(u, b[0], b[1], 'home')) { this.deposit(u, s) }
  },
  depot(s, u) { // closest drop-off: hall or a market / granary-ish building
    return [s.x, s.y + 1];
  },
  deposit(u, s) {
    if (!u.carry) return;
    const k = s.k && this.K(s.k);
    let n = u.carry;
    if (u.ct === 'food') { n *= Math.max(.3, 1 + Ages.mod('food')); s.food += n; if (k) k.bonus.food && (s.food += n * k.bonus.food) }
    else if (u.ct === 'wood') s.wood += n;
    else if (u.ct === 'stone') s.stone += n;
    else if (u.ct === 'gold') { s.gold += n; if (k) k.gold += n * .5 }
    u.carry = 0; u.ct = '';
    this.wage(u, s);
  },
  arrive(u) {
    const nx = u.next; u.next = null;
    if (u.st === 'fight') return;
    u.st = 'idle';
    const s = u.s && this.ST(u.s);
    switch (nx) {
      case 'home': if (s) this.deposit(u, s); u.think = .2 + this.rng.f() * .5; break;
      case 'work': u.st = 'work'; u.wt = u.wtime || 3; break;
      case 'settle': if (s) { u.job = 'gatherer'; u.think = .1 } break;
      case 'trade': this.tradeArrive(u); break;
      case 'convert': this.priestArrive(u); break;
      case 'wander': case 'idle': default: break;
    }
  },
  // gather jobs: walk to a spot, work, carry stuff home
  thinkGather(u, s, kind) {
    if (u.carry) return this.goHome(u);
    const c = this.sCache(s), rng = this.rng, M = this.S.M;
    let list, wt = 3.5, k2 = kind;
    if (kind === 'farm') {
      list = c.fields;
      if (!list.length || (list.length < Math.min(40, 2 + s.pop * .55) && rng.f() < .3)) {
        const f = this.makeField(s, c); if (f >= 0) { list = [f] }
      }
      if (!list.length) k2 = 'forage';
      wt = 3;
    }
    if (k2 === 'forage') { list = c.forage; wt = 3.5 }
    if (kind === 'chop') { list = c.trees; wt = 4.5; if (!list.length) { k2 = 'forage'; list = c.forage } }
    if (kind === 'mine') { list = c.mines; wt = 5; if (!list.length) { k2 = 'forage'; list = c.forage } }
    if (!list || !list.length) return this.wanderNear(u, s, 4);
    // prefer spots close to the person
    let best = -1, bd = 1e9;
    for (let t = 0; t < 5; t++) {
      const i = list[rng.int(0, list.length - 1)], x = i % M.W, y = (i / M.W) | 0;
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d < bd) { bd = d; best = i }
    }
    u.wk = k2; u.wi = best; u.wtime = wt * (.8 + rng.f() * .4);
    u.wsp = k2 === 'farm' && RACES[u.r].id === 'moss' ? 1.4 : 1;
    if (!this.goTo(u, best % M.W, (best / M.W) | 0, 'work')) { u.think = .5 }
  },
  makeField(s, c) {
    const M = this.S.M, rng = this.rng;
    if (!c.farmable.length) return -1;
    for (let t = 0; t < 6; t++) {
      const i = rng.pick(c.farmable);
      if (M.field[i] || M.bld[i] >= 0 || M.pave[i] || M.tr[i] > 1) continue;
      M.field[i] = 1; M.tr[i] = 0; this.markDirty(i); c.fields.push(i);
      return i;
    }
    return -1;
  },
  workDone(u) {
    const s = u.s && this.ST(u.s), M = this.S.M, i = u.wi, rng = this.rng;
    u.st = 'idle'; u.think = .1;
    if (!s) return;
    const k = s.k && this.K(s.k), gb = (1 + (k ? (k.bonus.gather || 0) + (k.stew || 0) : 0)) * Gear.toolMul(u);
    if (u.wk !== 'build' && u.wk !== 'smith') this.pocket(u, u.wk);
    switch (u.wk) {
      case 'smith': this.smithWork(u, s); u.think = .3; return;
      case 'farm': {
        if (!M.field[i]) { u.carry = 2; break }
        const fv = Math.max(.25, BIOMES[M.b[i]].farm + (M.riv[i] ? .4 : 0) + (this.nearRiver(i) ? .25 : 0));
        if (M.field[i] === 2) { u.carry = 14 * fv * gb; M.field[i] = 1; this.markDirty(i) } else u.carry = 5 * fv * gb;
        u.ct = 'food'; break;
      }
      case 'forage': u.carry = (3.5 + rng.f() * 2) * Math.max(.4, BIOMES[M.b[i]].farm + (M.tr[i] ? .3 : 0)) * gb; u.ct = 'food'; break;
      case 'chop':
        if (M.tr[i] > 0) { M.tr[i]--; this.markDirty(i); u.carry = 6 * gb; u.ct = 'wood'; if (!M.tr[i]) { const c = this.sCache(s); c.trees = c.trees.filter(j => j !== i) } }
        break;
      case 'mine': u.carry = 5 * gb; u.ct = 'stone'; if (rng.f() < .12 + (k && k.era >= E.iron ? .1 : 0)) { u.carry = 4; u.ct = 'gold' } this.emit({t: 'dust', x: u.x, y: u.y, life: .6}); break;
      case 'fish': u.carry = (6 + rng.f() * 3) * (RACES[u.r].id === 'tide' ? 1.5 : 1) * (k && k.flags.sail ? 1.4 : 1); u.ct = 'food'; break;
      case 'build': return this.buildWork(u, s);
      case 'study': if (k) k.know += .5 * u.int * (Gear.hasMod(u, 'wit') ? 1.25 : 1) * (1 + (k.bonus.research || 0)) * (this.has(u, 'genius') ? 2 : 1) * (Gear.bagTake(u, GOOD.scroll) ? 3 : 1); u.think = .3; return;
      case 'pray': s.faith = Math.min(1, (s.faith || 0) + (Gear.bagTake(u, GOOD.candle) ? .05 : .02)); s.happy = Math.min(1, s.happy + .01); return;
    }
    if (u.carry) this.goHome(u);
  },
  nearRiver(i) { const M = this.S.M; return M.riv[i - 1] || M.riv[i + 1] || M.riv[i - M.W] || M.riv[i + M.W] },
  thinkHunter(u, s) {
    if (u.carry) return this.goHome(u);
    let prey = null, bd = 1e9;
    this.near(u.x, u.y, 12, (o, d2) => { if (o.r < 0 && ANIMALS[o.a].prey && d2 < bd) { bd = d2; prey = o } });
    if (prey) { u.tgt = prey.id; u.st = 'fight'; return }
    this.thinkGather(u, s, 'forage');
  },
  thinkFisher(u, s) {
    if (u.carry) return this.goHome(u);
    const c = this.sCache(s), M = this.S.M;
    if (!c.shore.length) return this.thinkGather(u, s, 'forage');
    const i = this.rng.pick(c.shore);
    u.wk = 'fish'; u.wi = i; u.wtime = 4 + this.rng.f() * 2; u.wsp = 1;
    if (!this.goTo(u, i % M.W, (i / M.W) | 0, 'work')) u.think = .5;
  },
  thinkBuilder(u, s) {
    const b = (s.site && this.BL(s.site)) || (s.upg && this.BL(s.upg));
    if (!b) return this.thinkGather(u, s, s.wood < 30 ? 'chop' : s.stone < 20 && this.rng.f() < .5 ? 'mine' : 'chop');
    u.wk = 'build'; u.wi = b.id; u.wtime = 2.5; u.wsp = 1;
    const M = this.S.M;
    if (!this.goTo(u, b.x + (this.rng.f() < .5 ? 0 : this.rng.int(-1, 1)), b.y + 1, 'work')) { if (!this.goTo(u, b.x, b.y, 'work')) u.think = 1 }
  },
  buildWork(u, s) {
    const b = this.BL(u.wi); if (!b) return;
    const k = s.k && this.K(s.k);
    const sp = RACES[u.r].stats.build * (1 + (k ? k.bonus.build || 0 : 0)) * 2.5 * (1 + this.skill(u, 3) * .02) * Gear.toolMul(u);
    this.train(u, 3, .01);
    this.emit({t: 'dust', x: b.x + .5, y: b.y + .7, life: .5});
    if (b.prog < 1) {
      b.prog += sp / this.buildTime(b.type);
      if (b.prog >= 1) this.finishBuilding(b, s);
    } else if (b.tier < (k ? k.era : 0)) {
      b.up = (b.up || 0) + sp / 18;
      if (b.up >= 1) { b.up = 0; b.tier++; if (s.upg === b.id && b.tier >= k.era) s.upg = 0; this.repave(b, s); this.emit({t: 'build', x: b.x + .5, y: b.y + .5, life: .8}) }
    } else if (s.upg === b.id) s.upg = 0;
    u.think = .2;
  },
  buildTime(t) { return t === 'house' ? 6 : t === 'wonder' ? 70 : t === 'hall' ? 4 : 14 },
  thinkWarrior(u, s) {
    const k = this.K(u.k);
    if (this.rng.f() < .12) this.refit(u);
    if (k && k.war && k.war.tgt) {
      const w = k.war, home = u.id % 4 === 0 && s.pop > 6; // a quarter stay to guard home
      if (!home) {
        const T = this.ST(w.tgt);
        if (T) {
          if (w.phase === 'gather') { const R = this.ST(w.rally) || s; return this.goTo(u, R.x + this.rng.int(-2, 2), R.y + this.rng.int(-2, 2), 'idle', true) || this.wanderNear(u, s, 3) }
          return this.goTo(u, T.x + this.rng.int(-1, 1), T.y + this.rng.int(-1, 1), 'raid', true) || this.wanderNear(u, s, 4);
        }
      }
    }
    // patrol the town edges
    const r = Math.max(2, (s.rad || 4) - 1), a = this.rng.f() * Math.PI * 2;
    if (this.rng.f() < .35) { u.think = 1.5; return }
    this.goTo(u, s.x + Math.cos(a) * r * this.rng.f(), s.y + Math.sin(a) * r * this.rng.f(), 'idle');
  },
  thinkPriest(u, s) {
    const rel = s.rel && this.RL(s.rel);
    if (!rel) return this.thinkGather(u, s, 'forage');
    const rng = this.rng;
    if (rng.f() < .45) { // pray at the temple / hall
      const t = s.temple && this.BL(s.temple), x = t ? t.x : s.x, y = t ? t.y + 1 : s.y + 1;
      u.wk = 'pray'; u.wtime = 4; u.wsp = 1;
      return this.goTo(u, x, y, 'work') || (u.think = 1);
    }
    // go spread the word
    const S = this.S, cands = [];
    for (const o of S.setts) {
      if (o === s || o.rel === s.rel) continue;
      const d = Math.abs(o.x - s.x) + Math.abs(o.y - s.y);
      if (d > 46) continue;
      if (o.k !== s.k && this.atWar(o.k, s.k)) continue;
      cands.push(o);
    }
    if (!cands.length) { u.think = 3; return }
    const o = rng.pick(cands); u.dest = o.id;
    this.goTo(u, o.x, o.y + 1, 'convert', true) || (u.think = 2);
  },
  priestArrive(u) {
    const o = this.ST(u.dest), s = this.ST(u.s);
    if (!o || !s || !s.rel) return;
    const rel = this.RL(s.rel); if (!rel) return;
    const pow = .18 * (rel.tenets.includes('zeal') ? 2 : 1) * (this.has(u, 'charming') ? 1.4 : 1);
    if (o.rel === s.rel) { o.faith = Math.min(1, o.faith + pow * .5) }
    else {
      // a town that just changed faith holds on to it for a while
      const fresh = this.S.year - (o.convAt || -99) < 15;
      o.faith = Math.max(fresh ? .1 : -1, (o.faith || 0) - pow * (o.rel ? 1 : 2));
      if (o.faith <= 0) {
        const old = o.rel && this.RL(o.rel);
        o.rel = s.rel; o.faith = .5; o.convAt = this.S.year; this.overlayDirty = true;
        this.emit({t: 'convert', x: o.x + .5, y: o.y, life: 1.5, c: rel.col});
        if (!old || this.S.year - (o.convLog || -99) > 25) o.convLog = this.S.year, this.log(tr(`${o.name} ${old ? 'turned from ' + old.name + ' to' : 'embraced'} ${rel.name}.`, old ? `${o.name} wechselt von „${old.name}“ zu „${rel.name}“.` : `${o.name} nimmt „${rel.name}“ an.`), {ic: 'faith', k: o.k, x: o.x, y: o.y});
      }
    }
    this.speak(u, false); this.train(u, 1, .05);
    u.think = 1; u.dest = 0;
  },
  thinkScholar(u, s) {
    const lib = s.library && this.BL(s.library);
    const x = lib ? lib.x : s.x, y = lib ? lib.y + 1 : s.y + 1;
    u.wk = 'study'; u.wtime = 5; u.wsp = 1;
    this.goTo(u, x + this.rng.int(-1, 1), y, 'work') || (u.think = 1);
  },
  thinkTrader(u, s) {
    if (u.carry) return this.goHome(u);
    const S = this.S, cands = [], k = this.K(s.k);
    for (const o of S.setts) {
      if (o === s || !o.pop) continue;
      const d = Math.abs(o.x - s.x) + Math.abs(o.y - s.y);
      if (d > 60 || d < 6) continue;
      if (o.k !== s.k && this.atWar(o.k, s.k)) continue;
      cands.push(o);
    }
    if (!cands.length) return this.thinkGather(u, s, 'forage');
    const o = this.rng.pick(cands); u.dest = o.id;
    this.goTo(u, o.x, o.y + 1, 'trade', true) || (u.think = 2);
  },
  tradeArrive(u) {
    const o = this.ST(u.dest), s = this.ST(u.s);
    if (!o || !s) return;
    const k1 = this.K(s.k), k2 = this.K(o.k);
    const dist = Math.abs(o.x - s.x) + Math.abs(o.y - s.y);
    const val = (3 + dist * .25) * (k1 && k1.flags.market ? 1.6 : 1) * (this.has(u, 'greedy') ? 1.3 : 1) * (1 + (k1 ? k1.bonus.trade || 0 : 0)) * (1 + this.skill(u, 1) * .02);
    u.coin = (u.coin || 0) + Math.ceil(val * .15); this.train(u, 1, .04);
    if (this.rng.f() < .25) Gear.bagAdd(u, this.rng.f() < .15 ? GOOD.gem : GOOD.spice);
    o.gold += val * .5; if (k2) k2.gold += val * .25;
    u.carry = val; u.ct = 'gold';
    if (k1 && k2 && k1 !== k2) {
      const d = this.dipOf(k1.id, k2.id); d.trade = (d.trade || 0) + 1;
      // ideas travel with traders
      if (k2.tech > k1.tech) k1.know += Math.min(6, k2.tech - k1.tech) * 1.5;
      if (k1.tech > k2.tech) k2.know += Math.min(6, k1.tech - k2.tech) * 1.5;
      if (s.rel && o.rel !== s.rel && this.rng.f() < .2) { o.faith -= .05 }
    }
    this.emit({t: 'coin', x: o.x + .5, y: o.y, life: 1});
    u.dest = 0; this.goHome(u);
  },
  thinkWanderer(u) {
    const S = this.S, M = S.M, rng = this.rng;
    if (u.age < this.adultAge(u)) return this.wander(u, 3);
    // join a nearby town of the same people
    for (const s of S.setts) {
      if (!s.pop) continue;
      const d = Math.abs(s.x - u.x) + Math.abs(s.y - u.y);
      if (d < 14 && s.race === u.r && s.pop < this.housing(s) + 4) {
        u.s = s.id; u.k = s.k; u.job = 'gatherer';
        if (u.kOld && u.kOld !== s.k) u.kOld = 0;
        return this.goTo(u, s.x, s.y, 'idle', true);
      }
    }
    // found a new tribe with friends
    const i = (u.y | 0) * M.W + (u.x | 0);
    let friends = [];
    this.near(u.x, u.y, 6, o => { if (o !== u && o.r === u.r && !o.s && !o.dead && o.age >= this.adultAge(o)) friends.push(o) });
    const R = RACES[u.r];
    const good = BIOMES[M.b[i]].settle * (R.likes.includes(M.b[i]) ? 1.5 : 1);
    if (friends.length >= 2 && good >= .5 && this.freeSpot(u.x | 0, u.y | 0, 7) && rng.f() < .35) {
      this.foundKingdom(u.r, u.x | 0, u.y | 0, [u, ...friends.slice(0, 12)]);
      return;
    }
    // drift toward better land and toward friends
    if (friends.length && rng.f() < .5) { const f = rng.pick(friends); return this.goTo(u, f.x + rng.int(-2, 2), f.y + rng.int(-2, 2), 'idle') }
    let best = null, bv = good;
    for (let t = 0; t < 8; t++) {
      const x = (u.x + rng.range(-9, 9)) | 0, y = (u.y + rng.range(-9, 9)) | 0;
      if (x < 1 || y < 1 || x >= M.W - 1 || y >= M.H - 1) continue;
      const j = y * M.W + x, v = BIOMES[M.b[j]].settle * (R.likes.includes(M.b[j]) ? 1.5 : 1) + (M.own[j] >= 0 ? -1 : 0);
      if (v > bv) { bv = v; best = [x, y] }
    }
    if (best) this.goTo(u, best[0], best[1], 'idle'); else this.wander(u, 5);
  },
  freeSpot(x, y, R) {
    const M = this.S.M;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= M.W || yy >= M.H) return false;
      if (dx * dx + dy * dy > R * R) continue;
      if (M.own[yy * M.W + xx] >= 0) return false;
    }
    return true;
  },
  // the Crag Titan walks to the nearest big town and smashes things on the way
  titanStomp(u) {
    const M = this.S.M, rng = this.rng, x0 = u.x | 0, y0 = u.y | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = x0 + dx, y = y0 + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
      const i = y * M.W + x;
      if (M.bld[i] >= 0 && rng.f() < .3) { const b = this.BL(M.bld[i]); if (b) { this.removeBuilding(b, true); this.emit({t: 'boom', x: x + .5, y: y + .5, life: .9}); this.emit({t: 'dust', x: x + .5, y: y + .5, life: 1.2}) } }
      if (M.tr[i] && rng.f() < .5) { M.tr[i] = 0; this.markDirty(i) }
      if (M.field[i] && rng.f() < .3) { M.field[i] = 0; this.markDirty(i) }
    }
  },
  // the Ember Drake circles a town in the sky and breathes fire on it
  updDrake(u, dt) {
    const S = this.S, M = S.M, rng = this.rng;
    u.mv = 1; u.think -= dt;
    let s = u.s2 && this.ST(u.s2);
    if (!s || u.think <= 0) { // pick a town to burn: big and close ones first
      u.think = 18 + rng.f() * 18;
      const c = S.setts.filter(o => Math.hypot(o.x - u.x, o.y - u.y) < 90).map(o => [o, Math.hypot(o.x - u.x, o.y - u.y) - Math.sqrt(o.pop) * 3]).sort((a, b) => a[1] - b[1]);
      s = c.length ? c[Math.min(c.length - 1, rng.int(0, 2))][0] : null; u.s2 = s ? s.id : 0;
    }
    let tx, ty;
    if (s) { u.ang = (u.ang || 0) + dt * .5; const r = Math.min(6, s.rad || 4); tx = s.x + .5 + Math.cos(u.ang) * r; ty = s.y + .5 + Math.sin(u.ang) * r * .7 }
    else { if (!u.wx || Math.hypot(u.wx - u.x, u.wy - u.y) < 1) { u.wx = rng.range(5, M.W - 5); u.wy = rng.range(5, M.H - 5) } tx = u.wx; ty = u.wy }
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(d, u.spd * 2.4 * dt);
    u.x = clamp(u.x + dx / d * sp, .5, M.W - .5); u.y = clamp(u.y + dy / d * sp, .5, M.H - .5);
    if (Math.abs(dx) > .05) u.dir = dx > 0 ? 1 : -1;
    if (u.cd > 0 || !s || Math.hypot(s.x - u.x, s.y - u.y) > 9) return;
    // breathe fire on someone below, or just on the roofs
    u.cd = 1.5 + rng.f() * 1.2;
    let tgt = null; this.near(u.x, u.y, 4, o => { if (o.r >= 0 && !o.dead) { tgt = o; return false } });
    const fx = clamp(tgt ? tgt.x : u.x + u.dir * 1.5 + rng.range(-1, 1), .5, M.W - .5), fy = clamp(tgt ? tgt.y : u.y + rng.range(-1, 1.5), .5, M.H - .5);
    this.emit({t: 'breath', x0: u.x + u.dir * 1.45, y0: u.y - 2.55, x1: fx, y1: fy, life: .7});
    this.ignite((fy | 0) * M.W + (fx | 0));
    this.near(fx, fy, 1.1, o => { if (o.r >= 0 && !o.dead) { o.hp -= u.str * (.7 + rng.f() * .5) * this.armor(o); o.hurt = .25; if (o.hp <= 0) this.kill(o, u, 'fire') } });
  },
  thinkTitan(u) {
    const rng = this.rng; u.think = .8;
    let best = null, bs = 1e9;
    for (const s of this.S.setts) { const d = Math.hypot(s.x - u.x, s.y - u.y), sc = d - Math.sqrt(s.pop) * 2; if (d > 3 && d < 60 && sc < bs) { bs = sc; best = s } }
    if (best && rng.f() < .85) this.goTo(u, best.x + rng.int(-2, 2), best.y + rng.int(-2, 2), 'idle', true);
    else this.wander(u, 8);
  },
  thinkAnimal(u) {
    const A = ANIMALS[u.a], rng = this.rng;
    if (A.boss) return this.thinkTitan(u);
    if (!A.prey) {
      if (rng.f() < .25) { let tgt = null; this.near(u.x, u.y, 8, (o) => { if (o.r < 0 && ANIMALS[o.a].prey) { tgt = o; return false } }); if (tgt) { u.tgt = tgt.id; u.st = 'fight'; return } }
    }
    if (rng.f() < .5) { u.think = 1 + rng.f() * 3; return }
    this.wander(u, A.prey ? 3 : 7);
  },

  // ---------------- settlements ----------------
  sCache(s) {
    let c = this.cache.get(s.id);
    if (c && this.S.t - c.t < 12) return c;
    const M = this.S.M, R = Math.ceil((s.rad || 4) + 2), out = {t: this.S.t, trees: [], mines: [], fields: [], farmable: [], forage: [], shore: []};
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      const x = s.x + dx, y = s.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
      const i = y * M.W + x, b = M.b[i];
      if (M.own[i] >= 0 && M.own[i] !== s.id) continue;
      if (BIOMES[b].cost === 0) continue;
      if (M.tr[i] && M.bld[i] < 0) out.trees.push(i);
      if (b === B.HILLS || b === B.MOUNTAIN || b === B.TUNDRA && (x + y) % 3 === 0) out.mines.push(i);
      if (M.field[i]) out.fields.push(i);
      else if (BIOMES[b].farm >= .3 && M.bld[i] < 0 && !M.pave[i] && dx * dx + dy * dy <= (R - 1) * (R - 1) && !M.riv[i] && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) out.farmable.push(i);
      if (BIOMES[b].farm > .1) out.forage.push(i);
      if (M.b[i - 1] <= 2 || M.b[i + 1] <= 2 || M.b[i - M.W] <= 2 || M.b[i + M.W] <= 2) out.shore.push(i);
    }
    this.cache.set(s.id, out);
    return out;
  },
  housing(s) {
    const k = this.K(s.k), era = k ? k.era : 0;
    let n = 6;
    for (const id of s.blds) { const b = this.BL(id); if (b && b.type === 'house' && b.prog >= 1) n += RACES[s.race].stats.house + Math.floor(vtOf(b.tier) / 2) }
    return n;
  },
  recount() {
    const S = this.S;
    for (const s of S.setts) { s.pop = 0; s.adults = 0; s.jobs = {}; }
    this.res.clear();
    let people = 0;
    for (const u of S.units) {
      if (u.dead || u.r < 0) continue;
      people++;
      if (!u.s) continue;
      const s = this.ST(u.s); if (!s) { u.s = 0; continue }
      s.pop++;
      if (u.job !== 'child') s.adults++;
      s.jobs[u.job] = (s.jobs[u.job] || 0) + 1;
      let l = this.res.get(s.id); if (!l) this.res.set(s.id, l = []); l.push(u);
    }
    S.people = people;
    if (people > S.stats.peak) S.stats.peak = people;
    for (const k of S.kings) { k.pop = 0; k.nset = 0 }
    for (const s of S.setts) { const k = this.K(s.k); if (k) { k.pop += s.pop; k.nset++ } }
  },
  updSett(s) {
    const S = this.S, rng = this.rng, k = this.K(s.k), res = this.res.get(s.id) || [];
    s.age = (s.age || 0) + 1;
    if (!res.length) { s.empty = (s.empty || 0) + 1; if (s.empty > (s.age < 90 ? 90 : 12)) this.abandon(s); return }
    s.empty = 0;
    const R = RACES[s.race];
    // eating
    const eat = s.pop * .15 * (R.id === 'tusk' ? 1.15 : R.id === 'glim' ? .7 : 1) * (this.relHas(s, 'fasting') ? .8 : 1);
    s.food -= eat;
    s.starve = s.food < 0;
    if (s.food < 0) {
      s.food = 0;
      if (rng.f() < .4) { const v = rng.pick(res); if (!Gear.bagTake(v, GOOD.ration) && !Gear.bagTake(v, GOOD.fish)) { v.hp -= 7; if (v.hp <= 0) this.kill(v, null, 'hunger') } }
    }
    s.food = Math.min(s.food, 60 + s.pop * 12);
    // babies
    const cap = this.housing(s);
    if (s.adults >= 2 && s.pop < cap && s.food > s.pop * .5) {
      let fert = R.stats.fert * (1 + (this.relHas(s, 'fertility') ? .3 : 0) + Ages.mod('fert')) * (s.blessT > S.t ? 2.5 : 1);
      if (res.some(u => u.tr.includes('fertile'))) fert *= 1.2;
      const g = Math.max(0, 1 - Math.pow(S.people / S.maxUnits, 3));
      if (rng.f() < Math.min(.5, s.adults * .014 * fert * g)) this.birth(s, res);
    }
    Ages.townStage(s);
    // jobs
    if (s.age % 4 === 0) this.balanceJobs(s, res, k);
    if (s.age % 5 === 2) this.planBuild(s, k);
    if (s.age % 5 === 4) this.claim(s);
    if (s.age % 11 === 7) this.tryExpand(s, k, res);
    // happiness slowly drifts
    let h = .6 + (s.temple ? .1 : 0) + (s.starve ? -.35 : 0) + (k && s.rel && k.rel === s.rel ? .1 : s.rel && k && k.rel ? -.15 : 0) + (k && k.wars.length ? -.08 : 0) + (k && k.wonders && k.wonders.length ? .05 : 0);
    s.happy = (s.happy ?? .6) * .95 + h * .05;
  },
  relHas(s, t) { const r = s.rel && this.RL(s.rel); return r ? r.tenets.includes(t) : false },
  birth(s, res) {
    const rng = this.rng, adults = res.filter(u => u.job !== 'child' && u.age < u.life * .75);
    if (!adults.length) return;
    const p1 = rng.pick(adults);
    let p2 = p1.mate && this.U(p1.mate);
    if (!p2 || p2.dead || p2.s !== s.id) {
      p2 = adults.find(o => o !== p1 && !o.mate && o.r === p1.r && Math.abs(o.age - p1.age) < 20) || adults.find(o => o !== p1 && !o.mate) || rng.pick(adults);
      if (p2 !== p1 && !p1.mate && !p2.mate) { p1.mate = p2.id; p2.mate = p1.id; this.bio(p1, 'mate', p2.name); this.bio(p2, 'mate', p1.name) }
    }
    const r = rng.f() < .5 ? p1.r : p2.r;
    const u = this.mkUnit(r, s.x, s.y + 1, {age: 0, s: s.id, k: s.k, lang: this.LG(s.lang), parents: p1 === p2 ? [p1] : [p1, p2]});
    u.job = 'child'; u.parents = [p1.id, p2.id];
    p1.kids = (p1.kids || 0) + 1; if (p2 !== p1) p2.kids = (p2.kids || 0) + 1;
    if (p1.kids <= 3) this.bio(p1, 'child', u.name); if (p2 !== p1 && p2.kids <= 3) this.bio(p2, 'child', u.name);
    this.S.stats.born++;
    this.emit({t: 'born', x: u.x, y: u.y - .6, life: 1.1});
  },
  balanceJobs(s, res, k) {
    const adults = res.filter(u => u.job !== 'child' && u.job !== 'leader' && u.job !== 'settler');
    const n = adults.length; if (!n) return;
    const F = k ? k.flags : {}, era = k ? k.era : 0, R = RACES[s.race].stats;
    const atWar = k && k.wars.length > 0;
    const want = {};
    const culture = k ? k.culture : [];
    want.warrior = Math.round(n * (.08 + R.aggr * .1 + (atWar ? .22 : 0) + (culture.includes('martial') ? .07 : 0)));
    if (n >= 4) want.warrior = Math.max(1, want.warrior);
    want.builder = (s.site || s.upg) ? Math.max(1, Math.round(n / 9)) : n > 8 ? 1 : 0;
    if (s.wood < 25) want.woodcutter = Math.max(1, Math.round(n * .16)); else want.woodcutter = Math.round(n * .08);
    want.miner = s.stone < 25 && era >= 0 && n > 5 ? Math.max(1, Math.round(n * .1)) : Math.round(n * .05);
    want.priest = s.rel && s.temple ? Math.max(1, Math.round(n / 14)) : s.rel && n > 10 ? 1 : 0;
    want.scholar = F.library ? Math.round(n / (culture.includes('scholarly') ? 7 : 10)) : 0;
    want.trader = F.trade ? Math.round(n / (culture.includes('mercantile') ? 9 : 15)) : 0;
    const c = this.sCache(s);
    want.fisher = c.shore.length ? Math.round(n * (RACES[s.race].id === 'tide' ? .18 : .08)) : 0;
    want.hunter = era < E.steel ? Math.round(n * .07) : 0;
    want.smith = F.forge && s.blds.some(id => { const b = this.BL(id); return b && b.type === 'forge' && b.prog >= 1 }) ? Math.max(1, Math.round(n / 22)) : 0;
    const flex = new Set(['gatherer', 'farmer']);
    const food = F.fields ? 'farmer' : 'gatherer';
    let total = 0; for (const j in want) total += want[j];
    if (total > n * .75) for (const j in want) want[j] = Math.floor(want[j] * n * .75 / total);
    const count = {}; for (const u of adults) count[u.job] = (count[u.job] || 0) + 1;
    // fix overflows first
    for (const u of adults) {
      if (flex.has(u.job) || u.job === 'wanderer') { if (u.job !== food && u.job !== 'gatherer' || u.job === 'wanderer') { u.job = food } continue }
      if ((count[u.job] || 0) > (want[u.job] || 0) + 1 && u.st !== 'fight') { count[u.job]--; u.job = food; u.st = 'idle'; u.path = null; u.next = null }
    }
    // then fill what's missing, trying to pick people who suit the job
    const pref = {warrior: ['strong', 'brave', 'bloodthirsty', 'tough'], priest: ['pious', 'charming', 'kind'], scholar: ['wise', 'genius'], trader: ['greedy', 'charming'], builder: ['strong'], smith: ['genius', 'strong', 'wise']};
    for (const j in want) {
      let need = (want[j] || 0) - (count[j] || 0);
      while (need > 0) {
        const pool = adults.filter(u => (u.job === 'gatherer' || u.job === 'farmer') && u.st !== 'fight');
        if (!pool.length) break;
        const p = pref[j] || [];
        const pick = pool.find(u => u.tr.some(t => p.includes(t))) || pool[this.rng.int(0, pool.length - 1)];
        if (j === 'warrior' && (this.has(pick, 'coward'))) { if (pool.length < 2) break }
        pick.job = j; pick.st = 'idle'; pick.path = null; pick.next = null; pick.think = .1;
        count[j] = (count[j] || 0) + 1; need--;
      }
    }
  },
  // where to put a new building: spiral out from the hall, keep streets free
  findSpot(s, type) {
    const M = this.S.M, k = this.K(s.k), era = k ? k.era : 0, R = Math.max(3, Math.round((s.rad || 4) - 1));
    const spots = [];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d2 = dx * dx + dy * dy; if (d2 > R * R || d2 === 0) continue;
      const x = s.x + dx, y = s.y + dy; if (x < 1 || y < 1 || x >= M.W - 1 || y >= M.H - 1) continue;
      const i = y * M.W + x, b = M.b[i];
      if (M.bld[i] >= 0 || BIOMES[b].cost === 0 || b === B.MOUNTAIN || M.riv[i]) continue;
      if (M.own[i] !== s.id) continue;
      if (dy === 1 && dx === 0) continue; // the hall's doorstep
      // streets: a grid in later ages, a loose checker early on
      if (era >= E.steel) { if (dy % 3 === 2 || dx % 4 === 3) continue } else if ((dx + dy) % 2 && d2 > 2) continue;
      let water = M.b[i - 1] <= 2 || M.b[i + 1] <= 2 || M.b[i - M.W] <= 2 || M.b[i + M.W] <= 2;
      if (type === 'dock') { if (!water) continue } else if (water && type !== 'house') continue;
      let score = d2 + this.rng.f() * 3 + (M.field[i] ? 4 : 0);
      if (type === 'tower') score = -d2 + this.rng.f() * 4;
      if (type === 'wonder' || type === 'temple') score = d2 * .6;
      spots.push([score, i]);
    }
    if (!spots.length) return -1;
    spots.sort((a, b) => a[0] - b[0]);
    return spots[0][1];
  },
  planBuild(s, k) {
    if (!k) return;
    if (s.site) { const b = this.BL(s.site); if (!b || b.prog >= 1) s.site = 0; else return }
    const F = k.flags, era = k.era, pop = s.pop, has = t => s.blds.some(id => { const b = this.BL(id); return b && b.type === t });
    const count = t => s.blds.filter(id => { const b = this.BL(id); return b && b.type === t }).length;
    let want = null;
    const cap = this.housing(s);
    if (pop >= cap - 2 && count('house') < 46) want = 'house';
    else if (s.rel && !s.temple && pop >= 10) want = 'temple';
    else if (F.library && !s.library && pop >= 14) want = 'library';
    else if (F.barracks && !has('barracks') && pop >= 18 && (k.culture.includes('martial') || k.wars.length || pop > 30)) want = 'barracks';
    else if (F.market && !has('market') && pop >= 22) want = 'market';
    else if (F.forge && !has('forge') && pop >= 26) want = 'forge';
    else if (F.sail && !has('dock') && this.sCache(s).shore.length && pop >= 12) want = 'dock';
    else if (F.tower && count('tower') < (pop > 50 ? 3 : 1) && pop >= 24) want = 'tower';
    else if (F.factory && count('factory') < (pop > 60 ? 2 : 1) && pop >= 34) want = 'factory';
    else if (s.id === k.cap && pop >= 40 && !(k.wonders || []).includes(era) && s.wood > 150 && s.stone > 150) want = 'wonder';
    else if (pop >= cap - 6 && count('house') < 46) want = 'house';
    if (want) {
      const C = BUILD[want];
      // gold can buy what's missing
      const lack = Math.max(0, C.wood - s.wood) + Math.max(0, C.stone - s.stone);
      if (lack > 0 && s.gold >= lack * 1.5) { s.gold -= lack * 1.5; s.wood = Math.max(s.wood, C.wood); s.stone = Math.max(s.stone, C.stone) }
      if (s.wood < C.wood || s.stone < C.stone) { s.needWood = s.wood < C.wood; s.needStone = s.stone < C.stone; return }
      const i = this.findSpot(s, want);
      if (i < 0) return;
      s.wood -= C.wood; s.stone -= C.stone;
      const b = this.addBuilding(s, want, i, 0);
      s.site = b.id;
      if (want === 'wonder') { b.wonder = era; this.log(tr(`The ${k.name} began building the ${WONDERS[era].name} in ${s.name}.`, `${k.name} baut in ${s.name} an einem Weltwunder: ${WONDERS[era].name}.`), {ic: 'wonder', k: k.id, x: s.x, y: s.y}) }
      return;
    }
    // upgrade old buildings to the kingdom's age
    if (!s.upg || !this.BL(s.upg)) {
      s.upg = 0;
      for (const id of s.blds) { const b = this.BL(id); if (b && b.prog >= 1 && b.tier < era && b.type !== 'wonder') { s.upg = b.id; break } }
    }
  },
  addBuilding(s, type, i, prog) {
    const S = this.S, M = S.M, k = this.K(s.k);
    const b = {id: S.nid++, s: s.id, type, x: i % M.W, y: (i / M.W) | 0, tier: k ? k.era : 0, prog, hp: BUILD[type].hp, mhp: BUILD[type].hp};
    S.blds.push(b); this.ix.b.set(b.id, b); s.blds.push(b.id);
    M.bld[i] = b.id; M.field[i] = 0; M.tr[i] = 0; this.markDirty(i);
    if (prog >= 1) this.finishBuilding(b, s, true);
    return b;
  },
  finishBuilding(b, s, quiet) {
    b.prog = 1;
    if (b.type === 'temple') s.temple = b.id;
    if (b.type === 'library') s.library = b.id;
    if (s.site === b.id) s.site = 0;
    this.repave(b, s);
    if (!quiet) this.emit({t: 'build', x: b.x + .5, y: b.y + .5, life: .8});
    if (b.type === 'wonder') {
      const k = this.K(s.k);
      if (k) { k.wonders = k.wonders || []; k.wonders.push(b.wonder); this.log(tr(`The ${WONDERS[b.wonder].name} was completed in ${s.name}! (${WONDERS[b.wonder].desc})`, `Weltwunder fertig: ${WONDERS[b.wonder].name} in ${s.name}! (${WONDERS[b.wonder].desc})`), {ic: 'wonder', k: k.id, x: b.x, y: b.y, big: true}); if (b.wonder === E.star) k.ark = 1; for (const [key, v] of Object.entries(WONDERS[b.wonder].fx || {})) if (key !== 'happy') k.bonus[key] = (k.bonus[key] || 0) + v }
    }
  },
  paveLevel(era) { return era >= E.wires ? 3 : era >= E.steel ? 2 : 1 },
  repave(b, s) {
    const M = this.S.M, k = this.K(s.k), lv = this.paveLevel(k ? k.era : 0);
    const R = b.type === 'hall' || b.type === 'wonder' ? 1 : (b.type === 'house' && (k ? k.era : 0) < E.iron) ? 0 : 1;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = b.x + dx, y = b.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
      const i = y * M.W + x; if (M.b[i] <= 2) continue;
      if (M.pave[i] < lv) { M.pave[i] = lv; M.field[i] = 0; if (M.bld[i] < 0) M.tr[i] = 0; this.markDirty(i) }
    }
    const i = b.y * M.W + b.x; if (M.pave[i] < lv) { M.pave[i] = lv; this.markDirty(i) }
  },
  removeBuilding(b, ruin) {
    const S = this.S, M = S.M, s = this.ST(b.s);
    M.bld[b.y * M.W + b.x] = -1; this.markDirty(b.y * M.W + b.x);
    this.ix.b.delete(b.id);
    const n = S.blds.indexOf(b); if (n >= 0) S.blds.splice(n, 1);
    if (s) {
      s.blds = s.blds.filter(id => id !== b.id);
      if (s.temple === b.id) s.temple = 0; if (s.library === b.id) s.library = 0; if (s.site === b.id) s.site = 0; if (s.upg === b.id) s.upg = 0;
    }
    if (ruin) this.emit({t: 'boom', x: b.x + .5, y: b.y + .5, life: 1, r: .9});
  },
  radius(s) {
    const k = this.K(s.k);
    return Math.min(13, 2.6 + Math.sqrt(s.pop || 1) * .78 + (k ? k.era * .15 : 0) + (s.blds.some(id => { const b = this.BL(id); return b && b.type === 'tower' && b.prog >= 1 }) ? 1.5 : 0));
  },
  claim(s) {
    const M = this.S.M, r = this.radius(s), R = Math.ceil(r);
    s.rad = r;
    let ch = false;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const x = s.x + dx, y = s.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
      const i = y * M.W + x;
      if (M.own[i] >= 0) continue;
      if (M.b[i] < B.SHALLOW) continue;
      M.own[i] = s.id; ch = true;
    }
    if (ch) this.overlayDirty = true;
  },
  tryExpand(s, k, res) {
    if (!k || s.pop < 20 || s.food < s.pop * 1.2 || this.rng.f() > .35) return;
    const S = this.S;
    const maxSet = 2 + Math.floor(k.era * 1.1) + (k.culture.includes('expansionist') ? 3 : 0) + (RACES[k.race].id === 'tusk' ? 2 : 0);
    if (k.nset >= maxSet) return;
    if (S.setts.length > S.maxUnits / 22) return;
    const site = this.findSite(s, k);
    if (!site) return;
    const adults = res.filter(u => u.job !== 'child' && u.job !== 'leader' && u.st !== 'fight');
    if (adults.length < 10) return;
    const n = Math.min(this.rng.int(4, 7), Math.floor(adults.length / 3));
    const ns = this.mkSettlement(k, site[0], site[1], s.race, s.lang, s.rel);
    ns.food = 20; s.food -= 20; ns.wood = Math.min(s.wood, 20); s.wood -= ns.wood;
    for (let m = 0; m < n; m++) { const u = adults[m]; u.s = ns.id; u.job = 'settler'; u.st = 'idle'; u.path = null; u.think = .1 }
    // send a few kids along too
    res.filter(u => u.job === 'child').slice(0, 2).forEach(u => { u.s = ns.id; u.think = .1 });
    this.log(tr(`Settlers from ${s.name} founded ${ns.name}.`, `Siedler aus ${s.name} gründen ${ns.name}.`), {ic: 'flag', k: k.id, x: ns.x, y: ns.y});
  },
  findSite(s, k) {
    const M = this.S.M, rng = this.rng, R = RACES[s.race], sail = k.flags.sail;
    let best = null, bv = 0;
    for (let t = 0; t < 90; t++) {
      const a = rng.f() * Math.PI * 2, d = rng.range(10, sail ? 44 : 26);
      const x = Math.round(s.x + Math.cos(a) * d), y = Math.round(s.y + Math.sin(a) * d);
      if (x < 3 || y < 3 || x >= M.W - 3 || y >= M.H - 3) continue;
      const i = y * M.W + x, b = M.b[i];
      if (BIOMES[b].cost === 0 || M.riv[i] || M.own[i] >= 0) continue;
      if (M.land[i] !== M.land[s.y * M.W + s.x] && !sail) continue;
      if (!this.freeSpot(x, y, 5)) continue;
      let v = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const j = (y + dy) * M.W + x + dx, bb = M.b[j];
        v += BIOMES[bb].settle * (R.likes.includes(bb) ? 1.5 : 1) + (M.riv[j] ? .4 : 0) + (bb <= 2 ? .12 : 0);
      }
      v -= d * .15;
      if (M.land[i] !== M.land[s.y * M.W + s.x]) v += 4; // islands are exciting
      if (v > bv) { bv = v; best = [x, y] }
    }
    return bv > 18 ? best : null;
  },
  mkSettlement(k, x, y, race, lang, rel) {
    const S = this.S, M = S.M, L = this.LG(lang);
    let name = Lang.place(L, this.rng);
    for (let t = 0; t < 5 && S.setts.some(s => s.name === name); t++) name = Lang.place(L, this.rng);
    const s = {id: S.nid++, k: k.id, name, x, y, race, lang, rel: rel || 0, faith: rel ? .6 : 0, food: 30, wood: 20, stone: 0, gold: 0,
      pop: 0, adults: 0, blds: [], founded: S.year, happy: .7, rad: 3, jobs: {}, age: 0};
    S.setts.push(s); this.ix.s.set(s.id, s);
    const i = y * M.W + x;
    if (M.bld[i] >= 0) { const ob = this.BL(M.bld[i]); if (ob) this.removeBuilding(ob) }
    s.hall = this.addBuilding(s, 'hall', i, 1).id;
    if (!k.cap) k.cap = s.id;
    this.claim(s);
    this.overlayDirty = true;
    return s;
  },
  abandon(s, quiet) {
    const S = this.S, M = S.M, k = this.K(s.k);
    for (const id of s.blds.slice()) { const b = this.BL(id); if (b) this.removeBuilding(b, true) }
    for (let i = 0; i < M.N; i++) if (M.own[i] === s.id) M.own[i] = -1;
    const n = S.setts.indexOf(s); if (n >= 0) S.setts.splice(n, 1);
    this.ix.s.delete(s.id); this.cache.delete(s.id);
    for (const u of S.units) if (u.s === s.id) { u.s = 0; if (u.job !== 'child') u.job = 'wanderer'; u.k = 0 }
    this.overlayDirty = true;
    if (!quiet) this.log(tr(`${s.name} was abandoned and fell to ruin.`, `${s.name} wurde verlassen und verfällt.`), {ic: 'ruin', k: s.k, x: s.x, y: s.y});
    if (k) this.checkKingdom(k);
  },
};

// ---------------- path finding (A*) ----------------
const PF = {
  init(N) { this.N = N; this.g = new Float32Array(N); this.from = new Int32Array(N); this.seen = new Uint32Array(N); this.done = new Uint32Array(N); this.gen = 1; this.hi = new Int32Array(1 << 16); this.hf = new Float32Array(1 << 16) },
  cost(M, i, mode) {
    const b = M.b[i];
    if (b <= 2) { if (b === B.DEEP) return mode >= 2 ? 1.3 : 0; return mode >= 1 ? 1.4 : 0 }
    const c = BIOMES[b].cost; if (!c) return 0;
    if (M.fire[i]) return c + 6;
    if (M.pave[i]) return .75;
    return M.riv[i] ? c + .6 : c;
  },
  find(M, sx, sy, tx, ty, mode, maxN) {
    const W = M.W, s = sy * W + sx, t = ty * W + tx;
    if (s === t) return [t];
    const gen = ++this.gen, g = this.g, from = this.from, seen = this.seen, done = this.done;
    let hn = 0; const hi = this.hi, hf = this.hf;
    const push = (i, f) => { if (hn >= hi.length) return; let k = hn++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hi[k] = hi[p]; hf[k] = hf[p]; k = p } hi[k] = i; hf[k] = f };
    const pop = () => { const top = hi[0], li = hi[--hn], lf = hf[hn]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hn) break; if (c + 1 < hn && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hi[k] = hi[c]; hf[k] = hf[c]; k = c } hi[k] = li; hf[k] = lf; return top };
    const h = i => { const dx = Math.abs(i % W - tx), dy = Math.abs(((i / W) | 0) - ty); return (dx + dy - .6 * Math.min(dx, dy)) * .8 };
    g[s] = 0; seen[s] = gen; from[s] = -1; push(s, h(s));
    let n = 0, bestI = s, bestH = h(s);
    while (hn > 0) {
      const i = pop();
      if (done[i] === gen) continue;
      done[i] = gen;
      if (i === t) break;
      if (++n > maxN) break;
      const x = i % W, y = (i / W) | 0, gi = g[i];
      for (let d = 0; d < 8; d++) {
        const dx = DX8[d], dy = DY8[d], nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= M.H) continue;
        const j = ny * W + nx; if (done[j] === gen) continue;
        const c = this.cost(M, j, mode); if (!c) continue;
        if (dx && dy && (!this.cost(M, y * W + nx, mode) || !this.cost(M, ny * W + x, mode))) continue; // no corner cutting
        const ng = gi + c * (dx && dy ? 1.414 : 1);
        if (seen[j] !== gen || ng < g[j]) {
          g[j] = ng; from[j] = i; seen[j] = gen;
          const hh = h(j); push(j, ng + hh);
          if (hh < bestH) { bestH = hh; bestI = j }
        }
      }
    }
    let end = done[t] === gen ? t : (bestH < 3 ? bestI : -1);
    if (end < 0) return null;
    const out = [];
    for (let i = end; i !== s && i >= 0; i = from[i]) out.push(i);
    out.reverse();
    return this.simplify(M, out, mode, sx, sy);
  },
  // drop waypoints we can walk past in a straight line (looks less robotic)
  simplify(M, p, mode, sx, sy) {
    if (p.length < 3) return p;
    const W = M.W, out = []; let ax = sx + .5, ay = sy + .5, k = 0;
    while (k < p.length) {
      let far = k;
      for (let j = Math.min(p.length - 1, k + 8); j > k; j--) {
        const bx = p[j] % W + .5, by = ((p[j] / W) | 0) + .5;
        if (this.clear(M, ax, ay, bx, by, mode, p[k])) { far = j; break }
      }
      out.push(p[far]); ax = p[far] % W + .5; ay = ((p[far] / W) | 0) + .5; k = far + 1;
    }
    return out;
  },
  clear(M, x0, y0, x1, y1, mode, ref) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 2.5), base = this.cost(M, ref, mode);
    for (let k = 1; k < n; k++) {
      const t = k / n, i = ((y0 + (y1 - y0) * t) | 0) * M.W + ((x0 + (x1 - x0) * t) | 0);
      const c = this.cost(M, i, mode); if (!c || c > base + 1.2) return false;
    }
    return true;
  },
};
const DX8 = [1, -1, 0, 0, 1, 1, -1, -1], DY8 = [0, 0, 1, -1, 1, -1, 1, -1];
