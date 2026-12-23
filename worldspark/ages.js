'use strict';
// ===== Worldspark world epochs (long moods of the whole world), town stages, outlaws, old saves =====

// every few decades the whole world changes mood
const EPOCHS = [
  {id:'calm',    en:'The Long Calm',  de:'Die Lange Ruhe', ic:'calm',
    txt:'Peaceful years. Fewer wars, more babies.', deT:'Friedliche Jahre. Weniger Kriege, mehr Babys.', col:'#8fc4a0', fx:{war:-.35, fert:.2}, w:3},
  {id:'bloom',   en:'Greenbloom',     de:'Grünblüte', ic:'bloom',
    txt:'Forests spread and fields overflow.', deT:'Wälder breiten sich aus und Felder quellen über.', col:'#7cc46a', fx:{food:.25, trees:1}, w:2},
  {id:'night',   en:'The Long Night', de:'Die Lange Nacht', ic:'night',
    txt:'The sun hides. Prowlers grow bold and towns light their lamps.', deT:'Die Sonne versteckt sich. Pirscher werden frech, die Städte zünden ihre Lampen an.', col:'#5a6ab8', fx:{food:-.1, beasts:1}, dark:.46, w:1.5},
  {id:'frost',   en:'Frostfall',      de:'Frostfall', ic:'frost',
    txt:'Snow everywhere. Harvests shrink.', deT:'Überall Schnee. Die Ernten schrumpfen.', col:'#bcd8ee', fx:{food:-.25, fert:-.1}, tint:'rgba(226,238,250,.26)', snow:1, w:1.5},
  {id:'scorch',  en:'Sunscorch',      de:'Sonnenglut', ic:'scorch',
    txt:'Burning summers. Droughts and wildfires.', deT:'Brennende Sommer. Dürre und Waldbrände.', col:'#f2a03a', fx:{food:-.2, fire:1}, tint:'rgba(255,176,70,.13)', w:1.5},
  {id:'storm',   en:'Stormtide',      de:'Sturmflut', ic:'storm',
    txt:'Endless rain, lightning and whirlwinds.', deT:'Endloser Regen, Blitze und Wirbelstürme.', col:'#6a86a8', fx:{storm:1, food:.05}, tint:'rgba(50,70,100,.2)', w:1.5},
  {id:'redmoon', en:'The Red Moon',   de:'Der Rote Mond', ic:'redmoon',
    txt:'A red moon hangs in the sky. Rulers grow hungry for war.', deT:'Ein roter Mond hängt am Himmel. Herrscher werden kriegslustig.', col:'#c8452e', fx:{war:.5}, dark:.2, red:1, w:1.2},
  {id:'ash',     en:'Ashfall',        de:'Aschenfall', ic:'ash',
    txt:'The mountains wake. Ash rains down and sickness spreads.', deT:'Die Berge erwachen. Asche regnet herab und Krankheiten breiten sich aus.', col:'#8a7f78', fx:{food:-.1, quake:1, plague:1}, tint:'rgba(80,72,68,.22)', ashy:1, w:1},
];
const EPOCH = Object.fromEntries(EPOCHS.map(e => [e.id, e]));

// how big a town is
const STAGES = [
  {min:0,   en:'Camp',       de:'Lager'},
  {min:10,  en:'Hamlet',     de:'Weiler'},
  {min:22,  en:'Village',    de:'Dorf'},
  {min:45,  en:'Town',       de:'Kleinstadt'},
  {min:90,  en:'City',       de:'Stadt'},
  {min:160, en:'Great city', de:'Großstadt'},
  {min:260, en:'Metropolis', de:'Metropole'},
];

const Ages = {
  cur() { const S = Sim.S; return EPOCH[S && S.epoch && S.epoch.id] || EPOCH.calm },
  mod(key) { return this.cur().fx[key] || 0 },
  name(e) { return GER ? e.de : e.en },
  txt(e) { return GER ? e.deT : e.txt },
  stage(pop) { let i = 0; while (i + 1 < STAGES.length && pop >= STAGES[i + 1].min) i++; return i },
  stageName(i) { const s = STAGES[i]; return GER ? s.de : s.en },
  // a new epoch starts
  begin(id, byGod) {
    const S = Sim.S, rng = Sim.rng, e = EPOCH[id];
    S.epoch = {id, y: S.year, len: byGod ? 35 : rng.int(30, 60)};
    Sim.log(tr(`A new age of the world began: ${e.en}. ${e.txt}`, `Ein neues Weltalter beginnt: ${e.de}. ${e.deT}`), {ic: 'epoch', big: true});
    Sim.overlayDirty = true;
  },
  year() {
    const S = Sim.S, rng = Sim.rng;
    if (!S.epoch) S.epoch = {id: 'calm', y: S.year, len: rng.int(25, 45)};
    if (S.year - S.epoch.y >= S.epoch.len && S.people > 20) {
      const opts = EPOCHS.filter(e => e.id !== S.epoch.id), tot = opts.reduce((m, e) => m + e.w, 0);
      let r = rng.f() * tot, pick = opts[0];
      for (const e of opts) { r -= e.w; if (r <= 0) { pick = e; break } }
      this.begin(pick.id);
    }
    this.outlaws();
  },
  // every second: the epoch's weather and beasts
  tick() {
    const S = Sim.S, M = S.M, rng = Sim.rng, fx = this.cur().fx;
    if (fx.fire && rng.f() < .05) { // dry lightning
      const i = rng.int(0, M.N - 1); if (Sim.flammable(i) && M.b[i] !== B.SNOW) Sim.ignite(i);
    }
    if (fx.storm) {
      if (rng.f() < .08) { const x = rng.int(0, M.W - 1), y = rng.int(0, M.H - 1); (S.rains || (S.rains = [])).push({x, y, r: rng.int(4, 8), t: 16}) }
      if (rng.f() < .012) { const x = rng.int(4, M.W - 5), y = rng.int(4, M.H - 5); if (BIOMES[M.b[y * M.W + x]].cost > 0) (S.torns || (S.torns = [])).push({x, y, a: rng.f() * 7, t: 14}) }
      if (rng.f() < .03) { const x = rng.int(0, M.W - 1), y = rng.int(0, M.H - 1); Sim.emit({t: 'bolt', x: x + .5, y: y + .5, life: .5, seed: rng.int(1, 999)}); Sim.near(x + .5, y + .5, 1, u => { u.hp -= 40; if (u.hp <= 0) Sim.kill(u, null, 'lightning') }); if (rng.f() < .3) Sim.ignite(y * M.W + x) }
    }
    if (fx.trees && rng.f() < .5) {
      for (let t = 0; t < M.N / 400; t++) { const i = rng.int(0, M.N - 1), bi = BIOMES[M.b[i]]; if (bi.tree && M.tr[i] < (bi.trees || 1) && M.bld[i] < 0 && !M.field[i] && !M.pave[i]) { M.tr[i]++; Sim.markDirty(i) } }
    }
    if (fx.beasts && rng.f() < .06) { // prowlers come out of the dark
      let wolves = 0; for (const u of S.units) if (u.r < 0 && ANIMALS[u.a].id === 'prowler') wolves++;
      if (wolves < M.N / 900) {
        const i = rng.int(0, M.N - 1);
        if (World.walk(M, i) && M.own[i] < 0) { const a = ANIMALS.findIndex(A => A.id === 'prowler'); for (let n = 0; n < 3; n++) Sim.mkAnimal(a, i % M.W, (i / M.W) | 0) }
      }
    }
    if (fx.quake && rng.f() < .006) { // a mountain wakes up
      for (let t = 0; t < 40; t++) {
        const i = rng.int(0, M.N - 1), b = M.b[i];
        if (b === B.MOUNTAIN || b === B.HILLS) { this.erupt(i % M.W, (i / M.W) | 0); break }
      }
    }
    if (fx.plague && rng.f() < .004 && S.setts.length) {
      const s = rng.pick(S.setts), res = Sim.res.get(s.id) || [];
      if (res.length > 8) { for (let n = 0; n < 2; n++) { const v = rng.pick(res); if (!(v.imm > S.year)) v.sick = 16 } Sim.log(tr(`Sickness came with the ash to ${s.name}.`, `Mit der Asche kommt eine Krankheit nach ${s.name}.`), {ic: 'plague', k: s.k, x: s.x, y: s.y}) }
    }
  },
  erupt(x, y) {
    const S = Sim.S, M = S.M;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy); if (d > 3.6) continue;
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= M.W || yy >= M.H) continue;
      const j = yy * M.W + xx;
      M.h[j] = Math.max(M.h[j], .84 - d * .055);
      if (M.bld[j] >= 0) { const b = Sim.BL(M.bld[j]); if (b) Sim.removeBuilding(b, true) }
      M.tr[j] = 0; M.field[j] = 0; M.pave[j] = 0;
      World.setBiome(M, j, d < 1 ? B.LAVA : d < 2.4 ? B.MOUNTAIN : B.ASH);
      Sim.markDirty(j);
    }
    Sim.near(x + .5, y + .5, 2, u => Sim.kill(u, null, 'fire'));
    (S.volcs || (S.volcs = [])).push({x, y, t: 45});
    if (typeof Powers !== 'undefined') Powers.landDirty = true;
    const s = S.setts.reduce((b, o) => { const d = Math.hypot(o.x - x, o.y - y); return d < (b ? b[1] : 14) ? [o, d] : b }, null);
    Sim.log(tr(`A volcano burst out of the ground${s ? ' near ' + s[0].name : ''}!`, `Vulkanausbruch${s ? ' bei ' + s[0].name : ''}!`), {ic: 'volcano', x, y, big: true});
  },
  // outlaws gather where towns go hungry or kingdoms fall
  outlaws() {
    const S = Sim.S, rng = Sim.rng;
    if (S.year < 25 || S.people < 60) return;
    let n = 0; for (const u of S.units) if (u.job === 'bandit' && !u.dead) n++;
    if (n > S.people / 120 || rng.f() > .06 + (this.cur().id === 'redmoon' ? .08 : 0)) return;
    const hungry = S.setts.filter(s => s.starve || (s.happy ?? .6) < .4);
    const s = hungry.length ? rng.pick(hungry) : rng.pick(S.setts);
    if (!s) return;
    const M = S.M;
    for (let t = 0; t < 30; t++) {
      const a = rng.f() * 7, d = rng.range(9, 16), x = (s.x + Math.cos(a) * d) | 0, y = (s.y + Math.sin(a) * d) | 0;
      if (x < 2 || y < 2 || x >= M.W - 2 || y >= M.H - 2) continue;
      const i = y * M.W + x;
      if (!World.walk(M, i) || M.own[i] >= 0) continue;
      const band = Sim.makeBandits(x, y, rng.int(3, 5), s.race);
      Sim.log(tr(`Outlaws led by ${band[0].name} made camp near ${s.name}.`, `Banditen unter ${band[0].name} schlagen ihr Lager bei ${s.name} auf.`), {ic: 'outlaw', k: 0, x, y});
      return;
    }
  },
  // town stages: log when a town grows into the next one
  townStage(s) {
    const i = this.stage(s.pop);
    if (i > (s.stg || 0)) {
      const was = s.stg || 0; s.stg = i;
      if (i >= 3 && was < i && s.age > 20) {
        const k = Sim.K(s.k);
        Sim.log(tr(`${s.name} grew into a ${this.stageName(i).toLowerCase()}.`, `${s.name} ist jetzt eine ${this.stageName(i)}.`), {ic: 'town', k: s.k, x: s.x, y: s.y, big: i >= 5});
        if (i >= 4) Sim.emit({t: 'era', x: s.x + .5, y: s.y + .5, life: 1.8, c: k ? k.col : '#fff'});
      }
    } else if (i < (s.stg || 0) - 1) s.stg = i + 1;
  },
  // saves from before the 12 ages: move everything onto the new timeline
  migrate(d) {
    const ERA = [0, 2, 3, 4, 6, 7, 8, 11], TECH = [0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 24, 25, 20, 26, 28, 29, 30, 31, 32, 33, 34, 40, 44, 45, 46, 47];
    const known = new Set();
    for (const k of d.kings) {
      for (let n = 0; n < k.tech; n++) known.add(TECH[n]);
      const nt = k.tech ? TECH[k.tech - 1] + 1 : 0;
      for (let n = 0; n < nt; n++) if (!TECH.slice(0, k.tech).includes(n)) { const f = TECHS[n][2]; for (const key in f) { if (BONUS_KEYS.includes(key)) k.bonus[key] = (k.bonus[key] || 0) + f[key]; else k.flags[key] = 1 } }
      if (k.tech >= 27) k.flags.flight = 1;
      k.tech = nt; k.era = Math.min(ERAS.length - 1, Math.floor(nt / 4));
      k.wonders = (k.wonders || []).map(w => ERA[w] ?? w);
    }
    for (const b of d.blds) { b.tier = ERA[b.tier] ?? b.tier; if (b.wonder != null) b.wonder = ERA[b.wonder] ?? b.wonder }
    d.ver = 3;
  },
  // version 3 -> 4: items got room for more kinds of things (every number holding an item is re-packed)
  migrate4(d) {
    const ks = d.ukeys || [], idx = ['wp', 'tl', 'ar', 'hm', 'ch'].map(k => ks.indexOf(k)).filter(i => i >= 0), bi = ks.indexOf('bio');
    const ITEM_BIO = {arm: 1, loot: 1, heir: 1, buy: 1, god: 1};
    for (const a of d.units || []) {
      for (const i of idx) a[i] = Gear.recode(a[i]);
      if (bi >= 0 && Array.isArray(a[bi])) for (const e of a[bi]) if (ITEM_BIO[e[1]] && typeof e[2] === 'number') e[2] = Gear.recode(e[2]);
    }
    for (const st of d.setts || []) if (st.arm) st.arm = st.arm.map(it => Gear.recode(it));
    for (const R of d.relics || []) R.it = Gear.recode(R.it);
    d.ver = 4; d.fixTools = 1;
  },
};
