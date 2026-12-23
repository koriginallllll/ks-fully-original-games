'use strict';
// ===== Worldspark civilisation: kingdoms, rulers, tech, diplomacy, wars, faiths, culture, rebellions, history =====
const TITLE_SETS = {
  hearth:['Tribe','Chiefdom','Kingdom','Empire'], moss:['Grove','Circle','Realm','Great Realm'], ember:['Clan','Dominion','Dominion','Empire'],
  tide:['Pod','Shoals','Sea Kingdom','Sea Empire'], stone:['Hold','Holds','Kingdom','Under-Empire'], sky:['Flock','Aerie','Sky Realm','Sky Empire'],
  glim:['Cluster','Lattice','Lattice','Radiance'], tusk:['Clan','Horde','Horde','Great Horde'],
};
const BONUS_KEYS = ['food', 'gather', 'research', 'life', 'speed', 'build', 'trade'];
const RACE_TENETS = {hearth:['harvest','ancestors','tolerance'], moss:['nature','peace','harvest'], ember:['sacrifice','holywar','zeal'], tide:['sea','fertility','tolerance'],
  stone:['ancestors','fasting','holywar'], sky:['knowledge','zeal','peace'], glim:['knowledge','fasting','peace'], tusk:['sacrifice','fertility','holywar']};

Object.assign(Sim, {
  // ---------------- kingdoms ----------------
  seedPeoples(n) {
    const S = this.S, M = S.M, rng = this.rng;
    const races = rng.shuffle([...RACES.keys()]).slice(0, n), spots = [];
    const minD = Math.max(14, Math.sqrt(M.W * M.H / n) * .55);
    for (const r of races) {
      const R = RACES[r]; let best = null, bv = -1e9;
      for (let t = 0; t < 500; t++) {
        const x = rng.int(4, M.W - 5), y = rng.int(4, M.H - 5), i = y * M.W + x;
        if (BIOMES[M.b[i]].cost === 0 || M.riv[i] || M.b[i] === B.MOUNTAIN) continue;
        if (M.landSize[M.land[i]] < 120) continue;
        let v = 0;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const j = (y + dy) * M.W + x + dx, b = M.b[j];
          v += BIOMES[b].settle + (R.likes.includes(b) ? 1.1 : 0) + (M.riv[j] ? .3 : 0);
        }
        let dmin = 1e9; for (const [sx, sy] of spots) dmin = Math.min(dmin, Math.hypot(sx - x, sy - y));
        if (dmin < minD) v -= (minD - dmin) * 6;
        if (v > bv) { bv = v; best = [x, y] }
      }
      if (!best) continue;
      spots.push(best);
      const group = [];
      for (let m = 0; m < 9; m++) group.push(this.mkUnit(r, best[0] + rng.int(-1, 1), best[1] + rng.int(-1, 1), {age: rng.range(15, Math.max(22, R.stats.life * .3))}));
      for (let m = 0; m < 3; m++) group.push(this.mkUnit(r, best[0], best[1], {age: rng.range(1, 8)}));
      this.foundKingdom(r, best[0], best[1], group);
    }
  },
  // a colour that stands out from the realms around (x, y), so wars are easy to follow
  pickColour(x, y) {
    const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255] };
    const dist = (a, b) => { const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]; return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db) };
    const others = this.S.kings.filter(k => k.col && k.col[0] === '#').map(k => { const c = this.ST(k.cap); return {c: hex(k.col), d: c && x != null ? Math.hypot(c.x - x, c.y - y) : 60} });
    let cands = KCOLS.filter(c => !this.S.kings.some(k => k.col === c));
    if (!cands.length) cands = Array.from({length: 12}, () => { const h = this.rng.int(0, 359) / 360, s = .62, l = .52, f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) }; return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('') });
    let best = cands[0], bs = -1;
    for (const c of cands) {
      const rgb = hex(c); let sc = 1e9;
      for (const o of others) sc = Math.min(sc, dist(rgb, o.c) * (1 + o.d / 40));
      sc += this.rng.f() * 40;
      if (sc > bs) { bs = sc; best = c }
    }
    return best;
  },
  foundKingdom(r, x, y, members) {
    const S = this.S, rng = this.rng, R = RACES[r];
    const L = this.newLang(this.protoLang(R.id), null);
    let base = Lang.cap(L.lex.people.replace(/'/g, ''));
    if (base.length < 4) base = Lang.cap(Lang.fix(L.lex.people + rng.pick(L.E)));
    for (let t = 0; t < 6 && S.kings.some(k => k.base === base); t++) base = Lang.place(L, rng);
    L.name = Lang.adjective(base);
    if (S.langs.some(o => o !== L && o.name === L.name)) L.name = tr('New ', 'Neu-') + L.name;
    const pool = RACE_CULTURE[R.id], culture = [rng.pick(pool)];
    const c2 = rng.f() < .6 ? rng.pick(pool) : rng.pick(Object.keys(CULTURE)); if (!culture.includes(c2)) culture.push(c2);
    const k = {id: S.nid++, name: '', base, adj: Lang.adjective(base), race: r, col: this.pickColour(x, y), cap: 0, ruler: 0, lang: L.id, rel: 0,
      know: 0, tech: 0, era: 0, flags: {}, bonus: {}, culture, founded: S.year, wars: [], allies: [], gold: 0, wonders: [], works: [],
      modern: rng.pick(MODERN_TITLES), lost: 0, slain: 0, tier: 0, pop: 0, nset: 0, warsWon: 0};
    S.kings.push(k); this.ix.k.set(k.id, k);
    const s = this.mkSettlement(k, x, y, r, L.id, 0);
    for (const u of members) { u.s = s.id; u.k = k.id; if (u.job !== 'child') u.job = 'gatherer'; u.st = 'idle'; u.path = null; u.think = rng.f() }
    s.food = 60; s.wood = 30;
    this.recount();
    this.crown(k, true);
    this.nameKingdom(k, true);
    this.log(tr(`The ${R.name} of ${s.name} came together as the ${k.name}.`, `Neues Reich: ${k.name} (${R.name} aus ${s.name}).`), {ic: 'crown', k: k.id, x, y, big: true});
    return k;
  },
  nameKingdom(k, quiet) {
    const R = RACES[k.race], set = TITLE_SETS[R.id];
    const tier = k.nset >= 7 ? 3 : k.nset >= 3 ? 2 : k.nset >= 2 ? 1 : 0;
    const modern = k.era >= E.steam && k.culture.some(c => c === 'mercantile' || c === 'scholarly' || c === 'honorable' || c === 'artisan');
    let name;
    if (GER) name = deKingName(k, tier, modern);
    else if (k.rebel && tier < 2) name = `Free ${k.base}`;
    else if (modern) name = `${k.era >= E.star ? 'Star ' : ''}${k.modern} of ${k.base}`;
    else { const t = set[Math.max(tier, k.tier || 0)]; name = (t.includes(' ') || t === 'Empire' || t === 'Horde' || t === 'Clan' || t === 'Tribe' || t === 'Pod' || t === 'Flock' || t === 'Cluster' || t === 'Grove' || t === 'Hold') ? `${k.adj} ${t}` : `${t} of ${k.base}` }
    k.tier = Math.max(k.tier || 0, tier);
    if (name !== k.name) {
      const old = k.name; k.name = name;
      if (!quiet && old) this.log(tr(`The ${old} became the ${name}.`, `${old} heißt jetzt ${name}.`), {ic: 'crown', k: k.id, big: k.tier >= 2});
    }
  },
  rulerTitle(k) { return RACES[k.race].ruler[vtOf(k.era)] },
  crown(k, quiet) {
    const s = this.ST(k.cap); if (!s) return;
    const res = (this.res.get(s.id) || []).filter(u => u.job !== 'child' && !u.mad);
    if (!res.length) return;
    let best = null, bv = -1;
    for (const u of res) { const v = u.age * .5 + u.lvl * 6 + u.kills * 2 + (u.tr.includes('ambitious') ? 8 : 0) + (u.tr.includes('charming') ? 5 : 0) + (u.hero ? 20 : 0) + this.skill(u, 1) + this.skill(u, 2); if (v > bv) { bv = v; best = u } }
    best.job = 'leader'; best.st = 'idle'; best.path = null;
    this.bio(best, 'ruler', k.name);
    k.ruler = best.id;
    if (!quiet) this.log(tr(`${best.name} was crowned ${this.rulerTitle(k)} of the ${k.name}.`, `${k.name}: ${best.name} ist jetzt ${this.rulerTitle(k)}.`), {ic: 'crown', k: k.id, x: best.x, y: best.y});
  },
  checkKingdom(k) {
    const S = this.S;
    const own = S.setts.filter(s => s.k === k.id);
    if (own.length) {
      if (!this.ST(k.cap) || this.ST(k.cap).k !== k.id) { own.sort((a, b) => b.pop - a.pop); k.cap = own[0].id; this.log(tr(`The ${k.name} moved its capital to ${own[0].name}.`, `${k.name} hat eine neue Hauptstadt: ${own[0].name}.`), {ic: 'crown', k: k.id, x: own[0].x, y: own[0].y}) }
      return;
    }
    k.dead = true;
    this.log(tr(`The ${k.name} has fallen. It lasted ${S.year - k.founded} years.`, `${k.name} ist untergegangen, nach ${deYears(S.year - k.founded)}.`), {ic: 'ruin', k: k.id, big: true});
    for (const o of S.kings) { o.wars = o.wars.filter(id => id !== k.id); o.allies = o.allies.filter(id => id !== k.id); if (o.war && o.war.vs === k.id) o.war = null }
    for (const u of S.units) if (u.k === k.id) { u.k = 0; u.s = 0; if (u.job !== 'child') u.job = 'wanderer' }
    S.kings.splice(S.kings.indexOf(k), 1); this.ix.k.delete(k.id);
    this.overlayDirty = true;
  },
  capture(s, k) {
    const old = this.K(s.k);
    s.k = k.id; s.happy = .3; s.capturedAt = this.S.year;
    for (const u of (this.res.get(s.id) || [])) { u.k = k.id; if (u.st === 'fight') { u.st = 'idle'; u.tgt = 0 } if (u.job === 'leader') u.job = 'gatherer' }
    for (const u of this.S.units) if (u.s === s.id) u.k = k.id;
    k.warsWon = (k.warsWon || 0) + 1;
    this.overlayDirty = true;
    this.emit({t: 'capture', x: s.x + .5, y: s.y, life: 2, c: k.col});
    this.log(tr(`The ${k.name} captured ${s.name}${old ? ' from the ' + old.name : ''}!`, `${k.name} erobert ${s.name}${old ? ' von ' + old.name : ''}!`), {ic: 'sword', k: k.id, x: s.x, y: s.y, big: !!(old && old.cap === s.id)});
    if (old) { if (old.cap === s.id) old.cap = 0; this.recount(); this.checkKingdom(old) }
    if (k.war) k.war.tgt = 0;
  },

  // ---------------- every second: rulers, armies, sieges, plague ----------------
  kingdomsTick() {
    const S = this.S, rng = this.rng;
    for (const k of S.kings.slice()) {
      if (k.dead) continue;
      if (!this.ST(k.cap)) { this.checkKingdom(k); if (k.dead) continue }
      const r = this.U(k.ruler);
      if (!r || r.dead || r.k !== k.id) { k.ruler = 0; this.crown(k) }
      const rr = this.U(k.ruler); k.stew = rr ? (this.skill(rr, 2) - 8) * .006 : 0;
      if (k.wars.length) this.warTick(k); else k.war = null;
    }
    Ages.tick();
    // plague spreads person to person
    for (const u of S.units) {
      if (!u.sick || u.dead) continue;
      const vac = u.k && this.K(u.k) && this.K(u.k).flags.plague;
      this.near(u.x, u.y, 1.3, o => { if (!o.sick && o !== u && o.r >= 0 && !(o.imm > this.S.year) && rng.f() < (vac ? .02 : .09)) o.sick = 18 + rng.f() * 10 });
      if (vac) u.sick = Math.min(u.sick, 6);
    }
    this.hazards();
  },
  warTick(k) {
    const S = this.S, rng = this.rng;
    if (!k.war) k.war = {tgt: 0, rally: 0, phase: 'gather', t: 0};
    const w = k.war; w.t++;
    let T = w.tgt && this.ST(w.tgt);
    if (!T || !k.wars.includes(T.k)) {
      // pick the closest enemy town we can reach
      const mine = S.setts.filter(s => s.k === k.id);
      let best = null, bd = 1e9, from = null;
      const M = S.M;
      for (const e of S.setts) {
        if (!k.wars.includes(e.k)) continue;
        for (const m of mine) {
          const same = M.land[m.y * M.W + m.x] === M.land[e.y * M.W + e.x];
          if (!same && !k.flags.sail && !RACES[k.race].swim) continue;
          const d = Math.hypot(e.x - m.x, e.y - m.y) * (same ? 1 : 1.8);
          if (d < bd) { bd = d; best = e; from = m }
        }
      }
      if (!best) { w.tgt = 0; return }
      w.tgt = best.id; w.rally = from.id; w.phase = 'gather'; w.t = 0; T = best;
    }
    if (w.phase === 'gather' && w.t > 14) { w.phase = 'march'; w.t = 0 }
    if (w.phase === 'march' && w.t > 90) { w.phase = 'gather'; w.t = 0 }
    if (w.phase !== 'march') return;
    // siege: our soldiers at their hall and nobody left to defend it
    let att = 0, def = 0;
    this.near(T.x + .5, T.y + .5, 5, o => {
      if (o.r < 0) return;
      if (o.k === k.id && (o.job === 'warrior' || o.hero) && Math.hypot(o.x - T.x - .5, o.y - T.y - .5) < 3.6) att++;
      else if (o.k === T.k && o.job !== 'child' && (o.job === 'warrior' || o.st === 'fight')) def++;
    });
    if (att >= 1 && k.era >= E.powder && rng.f() < .1) { // cannons!
      const bs = T.blds.map(id => this.BL(id)).filter(Boolean), b = bs.length && rng.pick(bs);
      if (b) { this.emit({t: 'shot', x0: T.x + rng.range(-5, 5), y0: T.y + rng.range(-5, 5), x1: b.x + .5, y1: b.y + .3, w: 'shell', life: .6}); b.hp -= 60; if (rng.f() < .3) this.ignite(b.y * S.M.W + b.x); if (b.hp <= 0 && b.type !== 'hall') this.removeBuilding(b, true) }
    }
    if (att >= 3 && def === 0) { T.siege = (T.siege || 0) + 1; if (T.siege >= 4) { T.siege = 0; this.capture(T, k) } }
    else T.siege = 0;
  },

  // ---------------- diplomacy ----------------
  dkey(a, b) { return a < b ? a + '_' + b : b + '_' + a },
  dipOf(a, b) { const key = this.dkey(a, b); return this.S.dip[key] || (this.S.dip[key] = {op: 0, war: 0, ally: 0, truce: 0, trade: 0, wars: 0, since: 0}) },
  atWar(a, b) { const k = this.K(a); return !!k && k.wars.includes(b) },
  power(k) { let p = 0; for (const u of this.S.units) if (u.k === k.id && (u.job === 'warrior' || u.hero)) p += Gear.pow(Gear.hand(u)) + Gear.armour(u) + u.str * .5; return p + k.pop * 2 },
  declareWar(a, b, why, noAllies) {
    if (a === b || a.wars.includes(b.id)) return;
    const S = this.S, d = this.dipOf(a.id, b.id);
    a.wars.push(b.id); b.wars.push(a.id);
    d.war = 1; d.ally = 0; d.since = S.year; d.wars++; d.op = Math.min(d.op, -40);
    a.allies = a.allies.filter(id => id !== b.id); b.allies = b.allies.filter(id => id !== a.id);
    S.stats.wars++;
    const cap = this.ST(a.cap);
    this.log(tr(`WAR! The ${a.name} declared war on the ${b.name} ${why}.`, `KRIEG! ${a.name} erklärt ${b.name} den Krieg${deWhy(why)}.`), {ic: 'war', k: a.id, x: cap ? cap.x : -1, y: cap ? cap.y : -1, big: true});
    for (const u of S.units) if ((u.k === a.id || u.k === b.id) && u.job === 'warrior' && this.rng.f() < .1) this.speak(u, true);
    if (!noAllies) for (const id of b.allies.slice()) { const al = this.K(id); if (al && al !== a && this.rng.f() < .7) this.declareWar(al, a, 'to defend their ally', true) }
  },
  makePeace(a, b, why) {
    if (!a.wars.includes(b.id)) return;
    const S = this.S, d = this.dipOf(a.id, b.id);
    a.wars = a.wars.filter(id => id !== b.id); b.wars = b.wars.filter(id => id !== a.id);
    d.war = 0; d.truce = S.year + 12; d.op = Math.max(d.op + 25, -20);
    if (a.war && a.war.tgt && this.ST(a.war.tgt) && this.ST(a.war.tgt).k === b.id) a.war = null;
    if (b.war && b.war.tgt && this.ST(b.war.tgt) && this.ST(b.war.tgt).k === a.id) b.war = null;
    const cap = this.ST(a.cap);
    this.log(tr(`Peace between the ${a.name} and the ${b.name}${why ? ' ' + why : ''} after ${Math.max(1, S.year - d.since)} years of war.`, `Frieden zwischen ${a.name} und ${b.name}${deWhy(why)} nach ${deYears(Math.max(1, S.year - d.since))} Krieg.`), {ic: 'peace', k: a.id, x: cap ? cap.x : -1, y: cap ? cap.y : -1, big: true});
  },
  diplomacy() {
    const S = this.S, rng = this.rng, ks = S.kings;
    for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
      const A = ks[a], Bk = ks[b], ca = this.ST(A.cap), cb = this.ST(Bk.cap);
      if (!ca || !cb) continue;
      const dist = Math.hypot(ca.x - cb.x, ca.y - cb.y);
      const d = this.dipOf(A.id, Bk.id);
      if (dist > 85 && !d.war && !d.trade) continue;
      const rA = this.RL(A.rel), rB = this.RL(Bk.rel);
      const LA = this.LG(A.lang), LB = this.LG(Bk.lang);
      let T = A.race === Bk.race ? 18 : -6;
      if (A.rel && A.rel === Bk.rel) T += 25;
      else if (rA && rB) T -= (rA.tenets.includes('tolerance') || rB.tenets.includes('tolerance')) ? 4 : 16;
      if (LA && LB && LA.root === LB.root) T += 8;
      T -= Math.max(0, 40 - dist) * .6; // crowded borders
      T += Math.min(20, (d.trade || 0) * 2); d.trade = (d.trade || 0) * .6;
      T -= d.wars * 6;
      for (const k of [A, Bk]) {
        const r = this.U(k.ruler);
        if (r) { if (r.tr.includes('kind') || r.tr.includes('peaceful')) T += 8; if (r.tr.includes('cruel') || r.tr.includes('bloodthirsty')) T -= 10; if (r.tr.includes('charming')) T += 6; T += (this.skill(r, 1) - 8) * .7 }
        if (k.culture.includes('isolationist')) T -= 8;
        if (k.culture.includes('honorable')) T += 4;
      }
      if (A.allies.some(id => Bk.wars.includes(id)) || Bk.allies.some(id => A.wars.includes(id))) T -= 25;
      d.op += (T - d.op) * .18 + rng.gauss() * 6;
      d.op = clamp(d.op, -100, 100);
      if (d.war) {
        const yrs = S.year - d.since;
        const p = .04 + Math.max(0, yrs - 4) * .025 + (d.op > -10 ? .1 : 0);
        if (rng.f() < p) this.makePeace(A, Bk);
        continue;
      }
      if (d.ally) { if (d.op < 10) { d.ally = 0; A.allies = A.allies.filter(i => i !== Bk.id); Bk.allies = Bk.allies.filter(i => i !== A.id); this.log(tr(`The alliance of the ${A.name} and the ${Bk.name} broke apart.`, `Das Bündnis von ${A.name} und ${Bk.name} ist zerbrochen.`), {ic: 'peace', k: A.id}) } continue }
      if (d.op > 52 && rng.f() < .12 && A.allies.length < 3 && Bk.allies.length < 3) {
        d.ally = 1; A.allies.push(Bk.id); Bk.allies.push(A.id);
        this.log(tr(`The ${A.name} and the ${Bk.name} swore an alliance.`, `${A.name} und ${Bk.name} schließen ein Bündnis.`), {ic: 'ally', k: A.id, x: ca.x, y: ca.y});
        continue;
      }
      if (d.truce > S.year) continue;
      // war?
      for (const [X, Y] of [[A, Bk], [Bk, A]]) {
        if (X.wars.length >= 2 || X.pop < 20 || Y.pop < 10 || S.year - X.founded < 15) continue;
        const R = RACES[X.race].stats, rel = this.RL(X.rel), ruler = this.U(X.ruler);
        let aggr = R.aggr + (X.culture.includes('martial') ? .25 : 0) + (rel && rel.tenets.includes('peace') ? -.35 : 0) + (rel && rel.tenets.includes('holywar') && X.rel !== Y.rel ? .3 : 0);
        if (ruler && ruler.tr.includes('bloodthirsty')) aggr += .3; if (ruler && ruler.tr.includes('peaceful')) aggr -= .3;
        if (ruler) aggr += (this.skill(ruler, 0) - 8) * .01;
        aggr += Ages.mod('war');
        if (aggr <= .05) continue;
        const pw = this.power(X) / Math.max(1, this.power(Y));
        const p = (d.op < -25 ? .1 : d.op < -5 ? .02 : 0) * aggr * clamp(pw, .3, 2.5);
        if (rng.f() < p) {
          let why;
          if (rel && rel.tenets.includes('holywar') && X.rel !== Y.rel) why = `in the name of ${rel.god}`;
          else if (dist < 35) why = rng.pick(['over the border lands', 'to take their fields', 'over a stolen herd', 'after a border skirmish']);
          else if (d.wars) why = rng.pick(['for revenge', 'to settle an old score']);
          else why = rng.pick(['for glory', 'to grow the realm', 'after an insult to the ruler', 'for their gold']);
          this.declareWar(X, Y, why);
          break;
        }
      }
    }
  },

  // ---------------- religion ----------------
  foundReligion(k, s, prophet, parent) {
    const S = this.S, rng = this.rng, L = this.LG(s.lang);
    const god = Lang.god(L, rng), sym = parent && rng.f() < .5 ? parent.sym : rng.pick(SYMBOLS);
    let name;
    const base = parent ? (parent.base || parent.name).replace(/^(The|Der|Die|Das) /, '') : '';
    if (parent) {
      const h = this.ST(parent.home); let dir = '';
      if (h) { const dx = s.x - h.x, dy = s.y - h.y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 14) dir = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'Northern' : 'Southern') : (dx < 0 ? 'Western' : 'Eastern') }
      const pre = (dir ? [dir] : []).concat(rng.shuffle(['Reformed', 'New', 'True', 'Free', 'Pure', 'Living', 'Hidden', 'Second', 'Old']));
      name = pre.map(p => GER ? `${base} (${SPLIT_DE[p]})` : p + ' ' + base).find(n => !S.rels.some(r => r.name === n)) || (GER ? `${base} (letzte Linie)` : 'Last ' + base);
    } else name = rng.pick(RELIGION_FORMS).replace('#G', god).replace('#S', SYMBOL_WORDS[sym]).replace('#A', rng.pick(ADJ));
    for (let t = 0; t < 4 && !parent && S.rels.some(r => r.name === name); t++) name = rng.pick(RELIGION_FORMS).replace('#G', Lang.god(L, rng)).replace('#S', SYMBOL_WORDS[sym]).replace('#A', rng.pick(ADJ));
    const pool = RACE_TENETS[RACES[s.race].id].concat(Object.keys(TENETS));
    let tenets = parent ? parent.tenets.slice() : [];
    if (parent) tenets[rng.int(0, tenets.length - 1)] = rng.pick(Object.keys(TENETS));
    while (tenets.length < 2) { const t = rng.pick(tenets.length ? Object.keys(TENETS) : pool); if (!tenets.includes(t) && !(t === 'peace' && tenets.includes('holywar')) && !(t === 'holywar' && tenets.includes('peace'))) tenets.push(t) }
    tenets = [...new Set(tenets)];
    const hue = rng.int(0, 359);
    const rel = {id: S.nid++, name, base: base || name, god: parent ? parent.god : god, sym, tenets, col: `hsl(${hue},62%,58%)`, hue, founded: S.year, founder: prophet ? prophet.name : '?', k: k.id, home: s.id, parent: parent ? parent.id : 0};
    S.rels.push(rel); this.ix.r.set(rel.id, rel);
    s.rel = rel.id; s.faith = 1;
    if (k.cap === s.id || !k.rel || !this.RL(k.rel)) k.rel = rel.id;
    if (prophet) { this.addTrait(prophet, 'prophet'); prophet.job = 'priest'; this.speak(prophet, false) }
    this.overlayDirty = true;
    this.emit({t: 'convert', x: s.x + .5, y: s.y, life: 2.5, c: rel.col});
    if (parent) this.log(tr(`Schism! In ${s.name}, ${prophet ? prophet.name : 'rebels'} broke away from ${parent.name} and founded ${rel.name}.`, `Spaltung! In ${s.name} sagt sich ${prophet ? prophet.name : 'eine Gruppe'} von „${parent.name}“ los und gründet „${rel.name}“.`), {ic: 'faith', k: k.id, x: s.x, y: s.y, big: true});
    else this.log(tr(`In ${s.name}, the prophet ${prophet ? prophet.name : ''} began to preach ${rel.name}, worship of ${rel.god}.`, `In ${s.name} predigt ${prophet ? 'der Prophet ' + prophet.name : 'ein Prophet'} einen neuen Glauben: „${rel.name}“, zu Ehren von ${rel.god}.`), {ic: 'faith', k: k.id, x: s.x, y: s.y, big: true});
    return rel;
  },
  religionYear() {
    const S = this.S, rng = this.rng;
    for (const k of S.kings) {
      const cap = this.ST(k.cap); if (!cap) continue;
      if (!k.rel || !this.RL(k.rel)) {
        if (cap.rel && this.RL(cap.rel)) { k.rel = cap.rel; continue }
        if (k.flags.religion && rng.f() < .1 * RACES[k.race].stats.faith * (k.culture.includes('pious') ? 1.6 : 1)) {
          const res = (this.res.get(cap.id) || []).filter(u => u.job !== 'child');
          if (res.length) this.foundReligion(k, cap, res.find(u => u.tr.includes('pious')) || rng.pick(res));
        }
      } else if (cap.rel && cap.rel !== k.rel && this.RL(cap.rel)) {
        const old = this.RL(k.rel); k.rel = cap.rel;
        this.log(tr(`The ${k.name} made ${this.RL(cap.rel).name} its state faith${old ? ', leaving ' + old.name : ''}.`, `${k.name} macht „${this.RL(cap.rel).name}“ zum Staatsglauben${old ? ' und verlässt „' + old.name + '“' : ''}.`), {ic: 'faith', k: k.id});
      }
    }
    for (const s of S.setts) {
      const k = this.K(s.k); if (!k) continue;
      if (!s.rel && k.rel && rng.f() < .25) { s.rel = k.rel; s.faith = .4; this.overlayDirty = true }
      else if (s.rel && k.rel && s.rel !== k.rel && !(S.year - (s.convAt || -99) < 15) && rng.f() < .04 * (1 - s.faith)) { s.rel = k.rel; s.faith = .5; s.convAt = S.year; this.overlayDirty = true }
      if (s.rel && !this.RL(s.rel)) s.rel = 0;
    }
    // big faiths split
    for (const r of S.rels.slice()) {
      const ss = S.setts.filter(s => s.rel === r.id);
      if (!ss.length) { if (S.year - r.founded > 5) { r.dead = r.dead || S.year } continue }
      r.dead = 0;
      const ks = new Set(ss.map(s => s.k));
      if (ss.length >= 7 && ks.size >= 2 && rng.f() < .035) {
        const s = rng.pick(ss.filter(s => s.k !== r.k) .concat(ss).slice(0, ss.length)); const k = this.K(s.k);
        if (!k) continue;
        const res = (this.res.get(s.id) || []).filter(u => u.job !== 'child');
        const nr = this.foundReligion(k, s, res.length ? rng.pick(res) : null, r);
        for (const o of ss) if (o.k === s.k) o.rel = nr.id;
        if (k.rel === r.id) k.rel = nr.id;
      }
    }
  },

  // ---------------- tech ----------------
  research(k) {
    const S = this.S;
    let rate = 0;
    for (const s of S.setts) if (s.k === k.id) rate += (2 + s.pop * .1) * RACES[s.race].stats.int + (s.library ? 3 : 0) + (s.pop > 40 ? 2 : 0);
    let mul = 1 + (k.bonus.research || 0) + (k.culture.includes('scholarly') ? .25 : 0);
    const rel = this.RL(k.rel); if (rel && rel.tenets.includes('knowledge')) mul += .2;
    k.know += rate * mul;
    let n = 0;
    while (k.tech < TECHS.length && k.know >= techCost(k.tech) && n++ < 3) {
      k.know -= techCost(k.tech);
      this.discover(k);
    }
  },
  discover(k, quiet) {
    const n = k.tech, [name, txt, f] = TECHS[n];
    k.tech++;
    for (const key in f) { if (BONUS_KEYS.includes(key)) k.bonus[key] = (k.bonus[key] || 0) + f[key]; else k.flags[key] = 1 }
    const cap = this.ST(k.cap);
    const newEra = Math.min(ERAS.length - 1, Math.floor(k.tech / 4));
    if (newEra > k.era) {
      k.era = newEra;
      this.log(tr(`The ${k.name} entered the ${ERAS[k.era].name}!`, `${k.name} erreicht die ${ERAS[k.era].name}!`), {ic: 'era', k: k.id, x: cap ? cap.x : -1, y: cap ? cap.y : -1, big: true});
      if (cap) this.emit({t: 'era', x: cap.x + .5, y: cap.y + .5, life: 2.5, c: ERAS[k.era].col});
      for (const u of this.S.units) if (u.k === k.id && !u.dead) this.fixTool(u); // everyone picks up the tools of the new age
      // towns get new paving over time
      for (const s of this.S.setts) if (s.k === k.id) for (const id of s.blds) { const b = this.BL(id); if (b && b.type === 'hall') this.repave(b, s) }
      this.nameKingdom(k);
    } else if (!quiet) this.log(tr(`The ${k.name} discovered ${name}: ${txt}.`, `${k.name} entdeckt ${name}: ${txt}.`), {ic: 'tech', k: k.id, x: cap ? cap.x : -1, y: cap ? cap.y : -1});
    if (f.ascend && k.ark) this.launchArk(k);
  },
  launchArk(k) {
    if (k.ascended) return;
    k.ascended = this.S.year;
    const cap = this.ST(k.cap);
    this.emit({t: 'rocket', x: cap ? cap.x + .5 : 0, y: cap ? cap.y : 0, life: 6});
    this.log(tr(`The ${k.name} launched the Star Ark! Their people are now among the stars.`, `${k.name} startet die Sternenarche! Ihr Volk lebt jetzt zwischen den Sternen.`), {ic: 'rocket', k: k.id, x: cap ? cap.x : -1, y: cap ? cap.y : -1, big: true});
  },

  // ---------------- culture, art, rebellion, language drift ----------------
  cultureYear() {
    const S = this.S, rng = this.rng;
    for (const k of S.kings) {
      const cap = this.ST(k.cap); if (!cap) continue;
      const art = .025 + (k.culture.includes('artisan') ? .05 : 0) + k.era * .004;
      if (k.pop >= 15 && rng.f() < art) {
        const res = (this.res.get(cap.id) || []).filter(u => u.job !== 'child');
        if (res.length) {
          const who = res.find(u => u.tr.includes('wise') || u.tr.includes('genius')) || rng.pick(res);
          const L = this.LG(cap.lang), places = S.setts.filter(s => s.k === k.id).map(s => s.name);
          const P = rng.f() < .4 && this.RL(k.rel) ? this.RL(k.rel).god : rng.f() < .5 ? rng.pick(places) : Lang.cap(L.lex[rng.pick(['sun', 'moon', 'star', 'sea', 'mountain', 'fire', 'land'])]);
          const Wd = rng.pick(GER ? ART_WORDS_DE : ['Sun', 'Moon', 'River', 'Sword', 'Crown', 'Star', 'Mountain', 'Flame', 'Sea', 'Wind', 'Tower', 'Rose', 'Shadow', 'Wolf', 'Bell', 'Harvest', 'Storm', 'Lantern']);
          const title = rng.pick(ART_NAMES).replace('#P', P).replace('#A', rng.pick(ADJ)).replace('#W', Wd).replace('#W', rng.pick(GER ? ART_WORDS2_DE : ['Ash', 'Dawn', 'Iron', 'Silk', 'Stone', 'Salt']));
          const form = rng.pick(ARTFORMS);
          k.works.push({t: title, f: form, by: who.name, y: S.year}); if (k.works.length > 12) k.works.shift();
          who.famous = (who.famous || 0) + 1;
          this.log(tr(`${who.name} of ${cap.name} created ${form} "${title}".`, `${who.name} aus ${cap.name} erschafft „${title}“ (${form}).`), {ic: 'art', k: k.id, x: cap.x, y: cap.y});
        }
      }
      // culture changes with history
      const add = c => { if (k.culture.includes(c)) return; if (k.culture.length >= 3) k.culture.shift(); k.culture.push(c); this.log(tr(`The ${k.adj} people grew ${CULTURE[c].name.toLowerCase()}: ${CULTURE[c].txt}.`, `${k.name} wird ${CULTURE[c].name.toLowerCase()}: ${CULTURE[c].txt}.`), {ic: 'culture', k: k.id}) };
      if ((k.warsWon || 0) >= 3 && rng.f() < .08) add('martial');
      if (k.flags.market && k.gold > 300 && rng.f() < .04) add('mercantile');
      if (k.flags.sail && S.setts.filter(s => s.k === k.id && this.sCache(s).shore.length).length >= 3 && rng.f() < .04) add('seafaring');
      if (k.tech > 12 && rng.f() < .015) add('scholarly');
      if (k.nset >= 6 && rng.f() < .02) add('expansionist');
    }
  },
  rebellionYear() {
    const S = this.S, rng = this.rng;
    for (const s of S.setts.slice()) {
      const k = this.K(s.k); if (!k || k.cap === s.id || s.pop < 10) continue;
      const cap = this.ST(k.cap); if (!cap) continue;
      const dist = Math.hypot(s.x - cap.x, s.y - cap.y);
      const L1 = this.LG(s.lang), L2 = this.LG(cap.lang);
      // language drift in far away towns
      if (dist > 24 && s.lang === cap.lang && S.year - s.founded > 40 && rng.f() < .035) {
        const L = this.newLang(L1, s.name); s.lang = L.id; this.overlayDirty = true;
        this.log(tr(`In far-off ${s.name}, people now speak ${L.name}, a new tongue grown from ${L1.name}.`, `Im fernen ${s.name} spricht man jetzt ${L.name}, eine neue Sprache, die aus ${L1.name} entstanden ist.`), {ic: 'lang', k: k.id, x: s.x, y: s.y});
        continue;
      }
      // conquered towns slowly learn the rulers' language
      if (s.capturedAt && L1 && L2 && L1.root !== L2.root && S.year - s.capturedAt > 40 && rng.f() < .03) {
        s.lang = cap.lang; this.overlayDirty = true;
        this.log(tr(`The people of ${s.name} now speak ${L2.name}; ${L1.name} is fading there.`, `In ${s.name} spricht man jetzt ${L2.name}, ${L1.name} stirbt dort langsam aus.`), {ic: 'lang', k: k.id, x: s.x, y: s.y});
      }
      let unrest = dist / 55 + (s.rel && k.rel && s.rel !== k.rel ? .3 : 0) + (L1 && L2 && L1.root !== L2.root ? .25 : L1 !== L2 ? .1 : 0) + (k.wars.length ? .15 : 0) + (s.starve ? .3 : 0) + (1 - (s.happy ?? .6)) * .6 + (s.race !== k.race ? .2 : 0) - k.era * .03;
      if (unrest > .95 && rng.f() < .05 + (unrest - .95) * .2) this.rebel(s);
    }
  },
  rebel(s, forced) {
    const S = this.S, rng = this.rng, old = this.K(s.k); if (!old) return;
    if (old.cap === s.id) return false;
    const L = this.newLang(this.LG(s.lang), s.name);
    const k = {id: S.nid++, name: '', base: s.name, adj: Lang.adjective(s.name), race: s.race, col: this.pickColour(s.x, s.y), cap: s.id, ruler: 0, lang: L.id, rel: s.rel || old.rel,
      know: old.know * .5, tech: old.tech, era: old.era, flags: Object.assign({}, old.flags), bonus: Object.assign({}, old.bonus), culture: old.culture.slice(), founded: S.year,
      wars: [], allies: [], gold: 0, wonders: [], works: [], modern: rng.pick(MODERN_TITLES), lost: 0, slain: 0, tier: 0, rebel: 1, pop: 0, nset: 1, warsWon: 0};
    const c = rng.pick(Object.keys(CULTURE)); if (!k.culture.includes(c)) { if (k.culture.length >= 3) k.culture.shift(); k.culture.push(c) }
    S.kings.push(k); this.ix.k.set(k.id, k);
    const joined = [s];
    for (const o of S.setts) if (o !== s && o.k === old.id && o.id !== old.cap && Math.hypot(o.x - s.x, o.y - s.y) < 16 && (o.happy ?? .6) < .5) joined.push(o);
    for (const o of joined) { o.k = k.id; o.lang = o === s ? L.id : o.lang; for (const u of S.units) if (u.s === o.id) { u.k = k.id; if (u.job === 'leader') u.job = 'gatherer' } }
    this.recount();
    this.nameKingdom(k, true);
    this.crown(k, true);
    this.overlayDirty = true;
    const r = this.U(k.ruler);
    this.log(tr(`REBELLION! ${s.name}${joined.length > 1 ? ' and ' + (joined.length - 1) + ' more towns' : ''} broke free from the ${old.name}${r ? ', led by ' + r.name : ''}. The ${k.name} speaks ${L.name}.`, `AUFSTAND! ${s.name}${joined.length === 2 ? ' und 1 weitere Stadt' : joined.length > 2 ? ' und ' + (joined.length - 1) + ' weitere Städte' : ''} ${joined.length > 1 ? 'reißen' : 'reißt'} sich von ${old.name} los${r ? ', angeführt von ' + r.name : ''}. ${k.name} spricht ${L.name}.`), {ic: 'rebel', k: k.id, x: s.x, y: s.y, big: true});
    this.emit({t: 'capture', x: s.x + .5, y: s.y, life: 2, c: k.col});
    this.declareWar(old, k, 'to crush the rebels', true);
    this.checkKingdom(old);
    return true;
  },

  // ---------------- every year ----------------
  yearTick() {
    const S = this.S, rng = this.rng, M = S.M;
    S.year++;
    if (S.year > S.best) S.best = S.year;
    { const w = M.wear; if (w) for (let i = 0; i < w.length; i++) if (w[i]) w[i] = (w[i] * .8) | 0 } // unused paths grow back
    // population history for the almanac chart
    if (S.year % 2 === 0) {
      const H = S.hist || (S.hist = []), KI = S.kinfo || (S.kinfo = {});
      H.push([S.year, ...S.kings.filter(k => k.pop > 0).flatMap(k => [k.id, k.pop])]);
      for (const k of S.kings) KI[k.id] = [k.col, k.name];
      if (H.length > 250) H.splice(0, H.length - 250);
      if (S.year % 50 === 0) { const live = new Set(); for (const e of H) for (let i = 1; i < e.length; i += 2) live.add(e[i]); for (const id in KI) if (!live.has(+id)) delete KI[id] }
    }
    // getting older
    const wild = ANIMALS.map(() => 0);
    for (const u of S.units) {
      if (u.dead) continue;
      if (u.r < 0) { wild[u.a]++; u.age++; if (u.age > u.life) this.kill(u, null, 'old'); continue }
      const wasKid = u.age < this.adultAge(u);
      u.age++;
      if (wasKid && u.age >= this.adultAge(u)) { u.job = u.s ? 'gatherer' : 'wanderer'; u.think = .1 }
      const k = u.k && this.K(u.k);
      let life = u.life * (1 + (k ? k.bonus.life || 0 : 0));
      if (k && k.ruler === u.id && this.RL(k.rel) && this.RL(k.rel).tenets.includes('ancestors')) life *= 1.08;
      if (u.age > life && !u.tr.includes('immortal')) this.kill(u, null, 'old');
    }
    // animals have babies
    for (const u of S.units.slice()) {
      if (u.dead || u.r >= 0 || u.age < 2 || ANIMALS[u.a].boss) continue;
      const A = ANIMALS[u.a], cap = Math.round(M.N / (A.prey ? 420 : 1400));
      if (wild[u.a] < cap && rng.f() < (A.prey ? .22 : .1)) { this.mkAnimal(u.a, u.x | 0, u.y | 0, 0); wild[u.a]++ }
    }
    if (wild[0] + wild[1] < 4 && rng.f() < .3) this.spawnWildlife(6);
    for (const k of S.kings.slice()) { this.research(k); this.nameKingdom(k); const r = this.U(k.ruler); if (r) this.train(r, 2, .08) }
    Ages.year();
    this.diplomacy();
    this.religionYear();
    if (S.year % 2 === 0) this.cultureYear();
    this.rebellionYear();
    // nature: fields ripen, forests and ash regrow
    for (let t = 0; t < M.N / 60; t++) {
      const i = rng.int(0, M.N - 1), b = M.b[i];
      if (M.field[i] === 1 && rng.f() < .9) { M.field[i] = 2; this.markDirty(i) }
      if (b === B.ASH && M.ash[i]) { M.ash[i]--; if (!M.ash[i]) { M.b[i] = M.b0[i] === B.ASH ? B.GRASS : M.b0[i]; this.markDirty(i) } }
      const bi = BIOMES[b];
      if (bi.tree && M.tr[i] < (bi.trees || 1) && M.bld[i] < 0 && !M.field[i] && !M.pave[i] && rng.f() < .25) {
        // trees spread from neighbours
        if (M.tr[i - 1] || M.tr[i + 1] || M.tr[i - M.W] || M.tr[i + M.W]) { M.tr[i]++; this.markDirty(i) }
      }
    }
    for (let i = 0; i < M.N; i++) if (M.field[i] === 1 && (i + S.year) % 3 === 0) { M.field[i] = 2; this.markDirty(i) }
  },

  // ---------------- fire & weather & disasters ----------------
  flammable(i) { const M = this.S.M, b = M.b[i]; return M.tr[i] > 0 || M.bld[i] >= 0 || M.field[i] > 0 || b === B.GRASS || b === B.SAVANNA || b === B.FOREST || b === B.JUNGLE || b === B.TAIGA },
  raining(i) { const M = this.S.M, x = i % M.W, y = (i / M.W) | 0; return (this.S.rains || []).some(r => Math.hypot(r.x - x, r.y - y) < r.r) },
  ignite(i) {
    const M = this.S.M;
    if (M.fire[i] || M.b[i] <= 2 || !this.flammable(i) || this.raining(i)) return;
    M.fire[i] = 8 + this.rng.int(0, 8); this.fires.push(i); this.markDirty(i);
  },
  fireTick() {
    const S = this.S, M = S.M, rng = this.rng;
    if (!this.fires.length) return;
    const cur = this.fires; this.fires = [];
    for (const i of cur) {
      if (!M.fire[i]) continue;
      M.fire[i]--;
      const x = i % M.W, y = (i / M.W) | 0;
      this.near(x + .5, y + .5, .9, u => {
        u.hp -= 4; u.hurt = .2; if (u.hp <= 0) return this.kill(u, null, 'fire');
        if (!u.path && u.st !== 'fight') { const a = rng.f() * 7; this.goTo(u, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 'idle') }
      });
      if (M.bld[i] >= 0) { const b = this.BL(M.bld[i]); if (b) { b.hp -= 25; if (b.hp <= 0) this.removeBuilding(b, true) } }
      const dry = M.b[i] === B.SAVANNA ? 1.5 : M.b[i] === B.JUNGLE || M.b[i] === B.SWAMP ? .4 : 1;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX8[d], ny = y + DY8[d]; if (nx < 0 || ny < 0 || nx >= M.W || ny >= M.H) continue;
        const j = ny * M.W + nx; if (M.fire[j]) continue;
        const p = (M.tr[j] ? .04 * M.tr[j] / 2 + .015 : M.bld[j] >= 0 ? .035 : .012) * dry;
        if (rng.f() < p) this.ignite(j);
      }
      if (M.fire[i] && this.raining(i)) M.fire[i] = 0;
      if (M.fire[i]) this.fires.push(i);
      else {
        const b = M.b[i];
        if (M.tr[i] || M.field[i] || b === B.GRASS || b === B.FOREST || b === B.JUNGLE || b === B.SAVANNA || b === B.TAIGA) { M.tr[i] = 0; M.field[i] = 0; if (M.b[i] !== B.ASH) { M.b0[i] = M.b[i]; M.b[i] = B.ASH } M.ash[i] = rng.int(4, 12) }
        this.markDirty(i);
      }
    }
  },
  weatherTick() {
    const S = this.S, M = S.M, rng = this.rng;
    if (S.rains) {
      for (const r of S.rains) {
        r.t -= 2;
        for (let n = 0; n < 14; n++) {
          const x = (r.x + rng.range(-r.r, r.r)) | 0, y = (r.y + rng.range(-r.r, r.r)) | 0; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
          const i = y * M.W + x, b = M.b[i];
          M.fire[i] = 0;
          if (b === B.ASH) { M.b[i] = M.b0[i] === B.ASH ? B.GRASS : M.b0[i]; M.ash[i] = 0; this.markDirty(i) }
          else if (b === B.DESERT && rng.f() < .05) { World.setBiome(M, i, B.SAVANNA); this.markDirty(i) }
          else if (BIOMES[b].tree && M.tr[i] < 3 && M.bld[i] < 0 && !M.field[i] && !M.pave[i] && rng.f() < .25) { M.tr[i]++; this.markDirty(i) }
          if (M.field[i] === 1) { M.field[i] = 2; this.markDirty(i) }
        }
      }
      S.rains = S.rains.filter(r => r.t > 0);
    }
    if (S.volcs) {
      for (const v of S.volcs) {
        v.t -= 2;
        for (let n = 0; n < 3; n++) {
          const a = rng.f() * 7, d = rng.range(1.5, 7), x = (v.x + Math.cos(a) * d) | 0, y = (v.y + Math.sin(a) * d) | 0;
          if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue;
          this.emit({t: 'lava', x0: v.x + .5, y0: v.y, x1: x + .5, y1: y + .5, life: 1.1});
          const i = y * M.W + x;
          this.ignite(i); this.near(x + .5, y + .5, 1.2, u => { u.hp -= 25; if (u.hp <= 0) this.kill(u, null, 'fire') });
        }
      }
      S.volcs = S.volcs.filter(v => v.t > 0);
    }
  },
  hazards() { // every second: tornadoes move about
    const S = this.S, M = S.M, rng = this.rng;
    if (!S.torns || !S.torns.length) return;
    for (const t of S.torns) {
      t.t -= 1;
      t.a += rng.range(-.8, .8);
      t.x = clamp(t.x + Math.cos(t.a) * 1.6, 2, M.W - 3); t.y = clamp(t.y + Math.sin(t.a) * 1.6, 2, M.H - 3);
      this.near(t.x, t.y, 2.2, u => { if (u.fly || u.r < 0 && ANIMALS[u.a].boss) return; u.fly = .9; const a = rng.f() * 7; u.vx = Math.cos(a) * 4; u.vy = Math.sin(a) * 4 - 1; u.hp -= 14; u.hurt = .3; u.st = 'idle'; u.path = null; if (u.hp <= 0) this.kill(u, null, 'storm') });
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = (t.x | 0) + dx, y = (t.y | 0) + dy, i = y * M.W + x;
        if (M.tr[i]) { M.tr[i] = 0; this.markDirty(i) }
        if (M.bld[i] >= 0) { const b = this.BL(M.bld[i]); if (b) { b.hp -= 50; if (b.hp <= 0) this.removeBuilding(b, true) } }
      }
    }
    S.torns = S.torns.filter(t => t.t > 0);
  },
});
