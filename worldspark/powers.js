'use strict';
// ===== Worldspark god powers =====
const CATS = [
  {id: 'life', name: 'Life'}, {id: 'land', name: 'Land'}, {id: 'sky', name: 'Nature'}, {id: 'fate', name: 'Fate'}, {id: 'civ', name: 'Civ'}, {id: 'ages', name: 'Epochs'},
];
const POWERS = [
  ...RACES.map((R, i) => ({id: 'r' + i, cat: 'life', name: R.name, race: i, how: 'drag', every: .2, tip: R.desc})),
  ...ANIMALS.map((A, i) => ({id: 'a' + i, cat: 'life', name: A.name, animal: i, how: 'drag', every: .25, tip: A.desc})).filter(p => !ANIMALS[p.animal].boss),
  {id: 'raise', cat: 'land', name: 'Raise', how: 'brush', every: .05, tip: 'Push the ground up. Make islands and hills.'},
  {id: 'lower', cat: 'land', name: 'Sink', how: 'brush', every: .05, tip: 'Push the ground down. Make lakes and seas.'},
  {id: 'meadow', cat: 'land', name: 'Meadow', how: 'brush', every: .07, tip: 'Green grass, the best land for towns.'},
  {id: 'trees', cat: 'land', name: 'Forest', how: 'brush', every: .07, tip: 'Grow trees. Woodcutters love it.'},
  {id: 'desert', cat: 'land', name: 'Desert', how: 'brush', every: .07, tip: 'Hot sand. Emberkin like it, nobody else does.'},
  {id: 'snow', cat: 'land', name: 'Snow', how: 'brush', every: .07, tip: 'Cold land. Glimmers feel at home.'},
  {id: 'mount', cat: 'land', name: 'Mountain', how: 'brush', every: .07, tip: 'Rocky peaks. Stonebacks dig here.'},
  {id: 'sea', cat: 'land', name: 'Water', how: 'brush', every: .05, tip: 'Flood it.'},
  {id: 'rain', cat: 'sky', name: 'Rain', how: 'drag', every: .6, tip: 'Puts out fires, ripens fields, grows forests.'},
  {id: 'fire', cat: 'sky', name: 'Fire', how: 'brush', every: .1, tip: 'Burn it all. Forests burn fast.'},
  {id: 'bolt', cat: 'sky', name: 'Lightning', how: 'drag', every: .3, tip: 'Zap!'},
  {id: 'meteor', cat: 'sky', name: 'Meteor', how: 'tap', tip: 'A rock from space. Leaves a crater.'},
  {id: 'quake', cat: 'sky', name: 'Quake', how: 'tap', tip: 'Shakes buildings to pieces.'},
  {id: 'tornado', cat: 'sky', name: 'Tornado', how: 'tap', tip: 'A spinning storm that throws people around.'},
  {id: 'volcano', cat: 'sky', name: 'Volcano', how: 'tap', tip: 'Raises a fire mountain that rains lava.'},
  {id: 'plague', cat: 'sky', name: 'Plague', how: 'tap', tip: 'A sickness that jumps between people. Vaccines help.'},
  {id: 'titan', cat: 'fate', name: 'Titan', animal: TITAN, how: 'tap', tip: 'Wake a Crag Titan. It stomps towns until an army brings it down.'},
  {id: 'drake', cat: 'fate', name: 'Drake', animal: DRAKE, how: 'tap', tip: 'Set loose an Ember Drake. It burns towns from the sky until archers shoot it down.'},
  {id: 'bless', cat: 'fate', name: 'Bless', how: 'brush', every: .2, tip: 'Stronger, tougher, smarter. Golden glow.'},
  {id: 'curse', cat: 'fate', name: 'Curse', how: 'brush', every: .2, tip: 'Weaker and slower.'},
  {id: 'heal', cat: 'fate', name: 'Heal', how: 'brush', every: .2, tip: 'Full health, no sickness.'},
  {id: 'hero', cat: 'fate', name: 'Legend', how: 'tap', tip: 'Turn one person into a living legend.'},
  {id: 'mad', cat: 'fate', name: 'Madness', how: 'tap', tip: 'One person goes mad and attacks everyone.'},
  {id: 'immortal', cat: 'fate', name: 'Immortal', how: 'tap', tip: 'One person stops aging forever.'},
  {id: 'boom', cat: 'fate', name: 'Baby boom', how: 'tap', tip: 'A town has lots of babies for a while.'},
  {id: 'bounty', cat: 'fate', name: 'Bounty', how: 'tap', tip: 'Gift a town food, wood, stone and gold.'},
  {id: 'forge', cat: 'fate', name: 'Godforge', how: 'tap', tip: 'Tap a person: the gods forge them a legendary weapon with its own name.'},
  {id: 'arm', cat: 'fate', name: 'Armoury', how: 'tap', tip: 'Tap a town: its armoury fills with fine weapons and armour.'},
  {id: 'bandits', cat: 'fate', name: 'Outlaws', how: 'tap', tip: 'A band of outlaws makes camp here and raids whoever comes by.'},
  {id: 'inspire', cat: 'civ', name: 'Inspire', how: 'tap', tip: 'A spark of genius: the realm learns a lot at once.'},
  {id: 'gift', cat: 'civ', name: 'Next age', how: 'tap', tip: 'Push a realm straight into its next age.'},
  {id: 'prophet', cat: 'civ', name: 'Prophet', how: 'tap', tip: 'A prophet starts a brand new faith in this town.'},
  {id: 'tongue', cat: 'civ', name: 'New tongue', how: 'tap', tip: 'This town starts speaking a new language.'},
  {id: 'discord', cat: 'civ', name: 'Discord', how: 'tap', tip: 'This realm declares war on its nearest neighbour.'},
  {id: 'harmony', cat: 'civ', name: 'Harmony', how: 'tap', tip: 'This realm makes peace with everyone.'},
  {id: 'rebel', cat: 'civ', name: 'Rebellion', how: 'tap', tip: 'This town rises up and becomes its own realm.'},
  ...EPOCHS.map(e => ({id: 'ep_' + e.id, cat: 'ages', name: GER ? e.de : e.en, how: 'now', epoch: e.id, tip: GER ? e.deT : e.txt})),
];
if (GER) { for (const c of CATS) c.name = CATS_DE[c.id] || c.name; for (const p of POWERS) if (POWERS_DE[p.id]) [p.name, p.tip] = POWERS_DE[p.id] }
const POWER = Object.fromEntries(POWERS.map(p => [p.id, p]));

const Powers = {
  brushR: [1.2, 2.5, 4, 6.5], brush: 1,
  landDirty: false,
  settAt(wx, wy) {
    const M = Sim.S.M, x = wx | 0, y = wy | 0;
    if (x < 0 || y < 0 || x >= M.W || y >= M.H) return null;
    const o = M.own[y * M.W + x];
    if (o >= 0) return Sim.ST(o);
    let best = null, bd = 9;
    for (const s of Sim.S.setts) { const d = Math.hypot(s.x + .5 - wx, s.y + .5 - wy); if (d < bd) { bd = d; best = s } }
    return best;
  },
  unitAt(wx, wy, R = 1.1, people) {
    let best = null, bd = R * R;
    for (const u of Sim.S.units) {
      if (people && u.r < 0) continue;
      const dx = u.x - wx, dy = (u.y - .3) - wy, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u }
    }
    return best;
  },
  // returns a short message for the screen, or null
  use(p, wx, wy, first) {
    const S = Sim.S, M = S.M, rng = Sim.rng, x = wx | 0, y = wy | 0;
    if (x < 0 || y < 0 || x >= M.W || y >= M.H) return null;
    const i = y * M.W + x, R = this.brushR[this.brush];
    if (p.race != null) {
      if (BIOMES[M.b[i]].cost === 0 && !RACES[p.race].swim) return first ? tr('They need land to stand on.', 'Die brauchen Land unter den Füßen.') : null;
      const n = first ? 3 : 1;
      for (let k = 0; k < n; k++) { const u = Sim.mkUnit(p.race, x, y, {age: rng.range(16, 28)}); u.x += rng.range(-.4, .4); u.y += rng.range(-.3, .3); Sim.emit({t: 'spark', x: u.x, y: u.y - .5, life: .7, c: '#fff'}) }
      Snd.play('pop');
      return null;
    }
    if (p.animal != null && ANIMALS[p.animal].boss) {
      const A = ANIMALS[p.animal];
      if (BIOMES[M.b[i]].cost === 0 && !A.flier) return tr('Titans need land to stand on.', 'Titanen brauchen Land unter den Füßen.');
      const t = Sim.mkAnimal(p.animal, x, y); Snd.play(A.flier ? 'fire' : 'quake'); Ren.shake = A.flier ? .3 : .8;
      const era = S.kings.reduce((m, k) => Math.max(m, k.era || 0), 0); // tougher titans for stronger worlds
      t.mhp = t.hp = Math.round(t.mhp * (1 + era * .9)); t.str *= 1 + era * .3;
      Sim.emit({t: 'boom', x: t.x, y: t.y, life: 1.2}); for (let k = 0; k < 10; k++) Sim.emit({t: 'dust', x: t.x + rng.range(-1, 1), y: t.y + rng.range(-.4, .4), life: 1.4});
      Sim.log(A.flier ? tr(`An Ember Drake took to the skies${this.whereTxt(wx, wy)}!`, `Glutdrache in Sicht${this.whereTxt(wx, wy)}!`) : tr(`A Crag Titan woke up${this.whereTxt(wx, wy)}!`, `Ein Felstitan erwacht${this.whereTxt(wx, wy)}!`), {ic: A.flier ? 'fire' : 'quake', x, y, big: true});
      return null;
    }
    if (p.animal != null) {
      if (BIOMES[M.b[i]].cost === 0) return null;
      Sim.mkAnimal(p.animal, x, y); Snd.play('pop');
      return null;
    }
    switch (p.id) {
      case 'raise': case 'lower': case 'meadow': case 'trees': case 'desert': case 'snow': case 'mount': case 'sea':
        this.terraform(p.id, wx, wy, R); return null;
      case 'fire': this.inRadius(wx, wy, R * .7, j => { if (rng.f() < .5) Sim.ignite(j) }); Snd.play('fire'); return null;
      case 'rain': (S.rains || (S.rains = [])).push({x, y, r: 5, t: 14}); Snd.play('rain'); return null;
      case 'bolt': {
        Sim.emit({t: 'bolt', x: wx, y: wy, life: .5, seed: rng.int(1, 999)}); Snd.play('thunder');
        Sim.near(wx, wy, 1.3, u => { u.hp -= 90; u.hurt = .4; if (u.hp <= 0) Sim.kill(u, null, 'lightning') });
        Sim.ignite(i); if (M.bld[i] >= 0) { const b = Sim.BL(M.bld[i]); if (b) { b.hp -= 120; if (b.hp <= 0) Sim.removeBuilding(b, true) } }
        Ren.shake = .2; return null;
      }
      case 'meteor': {
        Sim.emit({t: 'meteor', x: wx, y: wy, life: 1.2}); Snd.play('whoosh');
        setTimeout(() => { if (Sim.S === S) this.crater(wx, wy) }, 900);
        return null;
      }
      case 'quake': {
        Ren.shake = 1.6; Snd.play('quake');
        for (const b of S.blds.slice()) { const d = Math.hypot(b.x - x, b.y - y); if (d < 10) { b.hp -= rng.range(40, 170) * (1 - d / 12); if (b.hp <= 0) Sim.removeBuilding(b, true) } }
        Sim.near(wx, wy, 10, u => { u.hp -= 6; u.hurt = .3 });
        this.inRadius(wx, wy, 9, j => { if (M.tr[j] && rng.f() < .25) { M.tr[j]--; Sim.markDirty(j) } });
        Sim.log(tr(`A great earthquake shook the land${this.whereTxt(wx, wy)}.`, `Ein großes Erdbeben erschüttert das Land${this.whereTxt(wx, wy)}.`), {ic: 'quake', x, y});
        return null;
      }
      case 'tornado': (S.torns || (S.torns = [])).push({x: wx, y: wy, a: rng.f() * 7, t: 16}); Snd.play('wind'); return null;
      case 'volcano': {
        this.inRadius(wx, wy, 3.6, (j, d) => {
          M.h[j] = Math.max(M.h[j], .84 - d * .055);
          if (M.bld[j] >= 0) { const b = Sim.BL(M.bld[j]); if (b) Sim.removeBuilding(b, true) }
          M.tr[j] = 0; M.field[j] = 0; M.pave[j] = 0;
          World.setBiome(M, j, d < 1 ? B.LAVA : d < 2.4 ? B.MOUNTAIN : B.ASH);
          Sim.markDirty(j);
        });
        Sim.near(wx, wy, 2, u => Sim.kill(u, null, 'fire'));
        (S.volcs || (S.volcs = [])).push({x, y, t: 45});
        this.landDirty = true; Ren.shake = .8; Snd.play('boom');
        Sim.log(tr(`A volcano burst out of the ground${this.whereTxt(wx, wy)}!`, `Vulkanausbruch${this.whereTxt(wx, wy)}!`), {ic: 'volcano', x, y, big: true});
        return null;
      }
      case 'plague': {
        let n = 0; Sim.near(wx, wy, 3, u => { if (u.r >= 0) { u.sick = 25; n++ } });
        Snd.play('plague');
        if (n) Sim.log(tr(`A plague broke out${this.whereTxt(wx, wy)}.`, `Seuchenausbruch${this.whereTxt(wx, wy)}!`), {ic: 'plague', x, y, big: true});
        return n ? null : tr('No people there to get sick.', 'Da ist niemand, der krank werden kann.');
      }
      case 'bless': case 'curse': case 'heal': {
        let n = 0;
        Sim.near(wx, wy, R, u => {
          if (p.id === 'heal') { u.hp = u.mhp; u.sick = 0 } else if (u.r >= 0) Sim.addTrait(u, p.id === 'bless' ? 'blessed' : 'cursed');
          n++; Sim.emit({t: 'spark', x: u.x + rng.range(-.2, .2), y: u.y - .4, life: .9, c: p.id === 'curse' ? '#b070ff' : p.id === 'heal' ? '#6fe08a' : '#ffd34a', vy: -.8});
        });
        if (n && first) Snd.play(p.id === 'curse' ? 'curse' : 'chime');
        return null;
      }
      case 'forge': {
        const u = this.unitAt(wx, wy, 1.6, true); if (!u) return tr('Tap right on a person.', 'Tipp genau auf eine Person.');
        if (u.age < u.adult) return tr('That one is still a child.', 'Das ist noch ein Kind.');
        const k = u.k && Sim.K(u.k), ranged = u.wp ? !!Gear.K(u.wp).shot : Sim.wantsRanged(u, k);
        const base = Sim.eraWeapon(k, ranged, 4, MOD[rng.pick(['keen', 'heavy', 'swift', 'flaming', 'thirsty', 'holy'])]);
        const R = Sim.newRelic(base, null, k, 'god');
        if (u.wp && Gear.lid(u.wp)) Sim.relicOwner(u.wp, null, u.s && Sim.ST(u.s));
        u.wp = R.it; Sim.relicOwner(R.it, u); u.famous = 1; Sim.bio(u, 'god', R.it);
        Sim.log(tr(`The gods forged ${R.n} for ${u.name}.`, `Die Götter schmieden ${R.n} für ${u.name}.`), {ic: 'forge', k: u.k, x, y, big: true});
        Sim.emit({t: 'convert', x: u.x, y: u.y - .3, life: 1.2, c: '#f2b33d'}); for (let n = 0; n < 6; n++) Sim.emit({t: 'spark', x: u.x + rng.range(-.3, .3), y: u.y - .5, life: .9, c: '#ffe9a0', vy: -1});
        Snd.play('chime'); UI.inspectUnit(u);
        return null;
      }
      case 'bandits': {
        if (BIOMES[M.b[i]].cost === 0) return tr('Outlaws need land to camp on.', 'Banditen brauchen Land für ihr Lager.');
        Sim.makeBandits(x, y, 5 + rng.int(0, 2));
        Sim.log(tr(`A band of outlaws made camp${this.whereTxt(wx, wy)}.`, `Eine Bande Gesetzloser schlägt ihr Lager auf${this.whereTxt(wx, wy)}.`), {ic: 'outlaw', x, y, big: true});
        Snd.play('horn'); return null;
      }
      case 'hero': case 'mad': case 'immortal': {
        const u = this.unitAt(wx, wy, 1.6, true); if (!u) return tr('Tap right on a person.', 'Tipp genau auf eine Person.');
        if (p.id === 'hero') { if (!u.hero) { u.kills = Math.max(u.kills, 1); Sim.makeHero(u) } }
        if (p.id === 'immortal') { Sim.addTrait(u, 'immortal'); Sim.log(tr(`${u.name} was made immortal by the gods.`, `Die Götter machen ${u.name} unsterblich.`), {ic: 'star', k: u.k, x, y}) }
        if (p.id === 'mad') { u.mad = 1; Sim.addTrait(u, 'mad'); u.s = 0; u.k = 0; u.job = 'wanderer'; Sim.log(tr(`${u.name} went mad!`, `${u.name} wird wahnsinnig!`), {ic: 'skull', x, y}) }
        Sim.emit({t: 'convert', x: u.x, y: u.y - .3, life: 1.2, c: p.id === 'mad' ? '#b070ff' : '#ffd34a'});
        Snd.play(p.id === 'mad' ? 'curse' : 'chime');
        UI.inspectUnit(u);
        return null;
      }
    }
    // town / realm powers
    const s = this.settAt(wx, wy);
    if (!s) return tr('Tap on a town.', 'Tipp auf eine Stadt.');
    const k = Sim.K(s.k);
    Sim.emit({t: 'convert', x: s.x + .5, y: s.y, life: 1.5, c: '#ffd34a'});
    switch (p.id) {
      case 'boom': s.blessT = S.t + 45; for (let n = 0; n < 6; n++) Sim.emit({t: 'born', x: s.x + rng.range(-1, 2), y: s.y + rng.range(-1, 1), life: 1.4}); Snd.play('chime'); return tr(`${s.name} is having a baby boom!`, `${s.name} hat einen Babyboom!`);
      case 'arm': {
        if (!s.arm) s.arm = [];
        for (let n = 0; n < 6; n++) {
          const q = rng.f() < .3 ? 3 : 2, slot = n % 3;
          const it = slot === 0 ? Sim.eraWeapon(k, n === 3 && Sim.wantsRanged({id: 3}, k), q, Sim.rollMod(WEAPON_MODS.filter(m => m !== 'cursed'), .3)) : slot === 1 ? Sim.eraBody(k, q, Sim.rollMod(ARMOR_MODS, .25)) : Sim.eraHelm(k, q, 0);
          if (!it) continue; // (no helmets in the Stone Age)
          if (s.arm.length >= 14) s.arm.shift();
          s.arm.push(it);
        }
        for (let n = 0; n < 6; n++) Sim.emit({t: 'spark', x: s.x + rng.range(-1, 2), y: s.y, life: 1, c: '#c9d3de', vy: -1});
        Snd.play('coins'); return tr(`The armoury of ${s.name} is full of fine gear.`, `Die Waffenkammer von ${s.name} ist voller guter Ausrüstung.`);
      }
      case 'bounty': s.food += 250; s.wood += 120; s.stone += 120; s.gold += 80; for (let n = 0; n < 6; n++) Sim.emit({t: 'coin', x: s.x + rng.range(-1, 2), y: s.y, life: 1.2}); Snd.play('coins'); return tr(`${s.name} received a bounty.`, `${s.name} hat ein Geschenk bekommen.`);
      case 'inspire': if (!k) return null; k.know += techCost(k.tech) * .9; Sim.research(k); Snd.play('chime'); Sim.log(tr(`A spark of genius lit up the ${k.name}.`, `Ein Geistesblitz erleuchtet ${k.name}.`), {ic: 'tech', k: k.id, x: s.x, y: s.y}); return null;
      case 'gift': {
        if (!k) return null; if (k.tech >= TECHS.length) return tr(`The ${k.name} already knows everything.`, `${k.name} weiß schon alles.`);
        const e = k.era; let n = 0; while (k.tech < TECHS.length && k.era === e && n++ < 4) Sim.discover(k, true);
        Snd.play('era'); return null;
      }
      case 'prophet': {
        if (!k) return null;
        const res = (Sim.res.get(s.id) || []).filter(u => u.job !== 'child');
        if (!res.length) return tr('Nobody lives there yet.', 'Da wohnt noch niemand.');
        Sim.foundReligion(k, s, rng.pick(res), null); Snd.play('chime'); return null;
      }
      case 'tongue': {
        const L = Sim.newLang(Sim.LG(s.lang), s.name); s.lang = L.id; Sim.overlayDirty = true;
        Sim.log(tr(`The people of ${s.name} began to speak ${L.name}.`, `In ${s.name} spricht man jetzt ${L.name}.`), {ic: 'lang', k: s.k, x: s.x, y: s.y}); Snd.play('chime');
        return null;
      }
      case 'discord': {
        if (!k) return null;
        const cap = Sim.ST(k.cap) || s; let best = null, bd = 1e9;
        for (const o of S.kings) { if (o === k || k.wars.includes(o.id)) continue; const c = Sim.ST(o.cap); if (!c) continue; const d = Math.hypot(c.x - cap.x, c.y - cap.y); if (d < bd) { bd = d; best = o } }
        if (!best) return tr('There is nobody left to fight.', 'Es ist niemand mehr zum Kämpfen da.');
        Sim.dipOf(k.id, best.id).truce = 0; Sim.declareWar(k, best, 'because the gods whispered hate'); Snd.play('horn'); return null;
      }
      case 'harmony': {
        if (!k) return null; if (!k.wars.length) { for (const o of S.kings) if (o !== k) { const d = Sim.dipOf(k.id, o.id); d.op = Math.max(d.op, 40) } return tr(`The ${k.name} feels peaceful.`, `${k.name} ist friedlich gestimmt.`) }
        for (const id of k.wars.slice()) { const o = Sim.K(id); if (o) Sim.makePeace(k, o, 'by the will of the gods') }
        Snd.play('bell'); return null;
      }
      case 'rebel': {
        if (!k) return null; if (k.cap === s.id) return tr('A capital can\'t rebel. Pick another town.', 'Eine Hauptstadt kann nicht rebellieren. Nimm eine andere Stadt.');
        if (s.pop < 3) return tr('Too few people to rebel.', 'Zu wenige Leute für einen Aufstand.');
        Sim.rebel(s, true); Snd.play('horn'); return null;
      }
    }
    return null;
  },
  // powers that act at once, no tap on the map
  now(p) {
    if (p.epoch) { Ages.begin(p.epoch, true); Snd.play('era'); Ren.shake = .2; return `<b>${esc(p.name)}</b> · ${esc(p.tip)}` }
    return null;
  },
  whereTxt(wx, wy) { const s = this.settAt(wx, wy); return s && Math.hypot(s.x - wx, s.y - wy) < 14 ? tr(' near ', ' bei ') + s.name : '' },
  inRadius(wx, wy, R, fn) {
    const M = Sim.S.M, r = Math.ceil(R);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = (wx | 0) + dx, y = (wy | 0) + dy; if (x < 1 || y < 1 || x >= M.W - 1 || y >= M.H - 1) continue;
      const d = Math.hypot(x + .5 - wx, y + .5 - wy); if (d > R) continue;
      fn(y * M.W + x, d);
    }
  },
  retile(j) { // fix a tile's ground after its height changed
    const M = Sim.S.M, h = M.h[j];
    const water = h < SEA;
    if (water) {
      const nb = h < SEA - .13 ? B.DEEP : h < SEA - .035 ? B.OCEAN : B.SHALLOW;
      if (M.bld[j] >= 0) { const b = Sim.BL(M.bld[j]); if (b) Sim.removeBuilding(b, true) }
      M.tr[j] = 0; M.field[j] = 0; M.pave[j] = 0; M.riv[j] = 0; if (M.road) M.road[j] = 0;
      if (nb < B.SHALLOW) M.own[j] = -1;
      World.setBiome(M, j, nb);
    } else {
      const x = j % M.W, sd = (M.b[j - 1] <= 2 || M.b[j + 1] <= 2 || M.b[j - M.W] <= 2 || M.b[j + M.W] <= 2) ? 1 : 4;
      const old = M.b[j], nb = World.classify(M, j, sd);
      if (old <= 2 || old === B.BEACH || nb === B.MOUNTAIN || nb === B.PEAK || nb === B.HILLS || old === B.HILLS || old === B.MOUNTAIN || old === B.PEAK) World.setBiome(M, j, nb);
      if (BIOMES[M.b[j]].cost === 0 && M.bld[j] >= 0) { const b = Sim.BL(M.bld[j]); if (b) Sim.removeBuilding(b, true) }
    }
  },
  terraform(id, wx, wy, R) {
    const M = Sim.S.M, rng = Sim.rng;
    this.inRadius(wx, wy, R, (j, d) => {
      const f = 1 - d / (R + .5);
      switch (id) {
        case 'raise': M.h[j] = Math.min(.95, M.h[j] + .022 * f + .004); this.retile(j); break;
        case 'lower': M.h[j] = Math.max(.02, M.h[j] - .022 * f - .004); this.retile(j); break;
        case 'sea': if (M.h[j] >= SEA - .05) { M.h[j] = SEA - .05 - f * .03; this.retile(j) } break;
        case 'mount': M.h[j] = Math.max(M.h[j], .7 + f * .15); this.retile(j); break;
        default: {
          if (M.h[j] < SEA) { M.h[j] = SEA + .015 + f * .01; this.retile(j) }
          if (M.h[j] > .77) M.h[j] = .62 + f * .02;
          const nb = id === 'meadow' ? B.GRASS : id === 'desert' ? B.DESERT : id === 'snow' ? B.SNOW : null;
          if (nb != null) { World.setBiome(M, j, nb); if (id !== 'meadow' || rng.f() < .7) M.tr[j] = id === 'meadow' && rng.f() < .1 ? 1 : 0; if (id === 'snow') M.temp[j] = Math.min(M.temp[j], .1); if (id === 'desert') { M.temp[j] = Math.max(M.temp[j], .7); M.moist[j] = Math.min(M.moist[j], .2) } }
          if (id === 'trees') {
            const b = M.b[j];
            if (!BIOMES[b].tree || b === B.DESERT || b === B.BEACH || b === B.SAVANNA || b === B.GRASS) World.setBiome(M, j, M.temp[j] < .3 ? B.TAIGA : M.temp[j] > .66 ? B.JUNGLE : B.FOREST);
            if (M.bld[j] < 0 && !M.pave[j]) { M.tr[j] = Math.min(3, M.tr[j] + 1 + (rng.f() < .5 ? 1 : 0)); M.field[j] = 0 }
          }
          if (M.b[j] !== B.ASH) M.ash[j] = 0;
        }
      }
      Sim.markDirty(j);
    });
    this.landDirty = true;
  },
  crater(wx, wy) {
    const S = Sim.S, M = S.M, x = wx | 0, y = wy | 0;
    Sim.emit({t: 'boom', x: wx, y: wy, life: 1.4, r: 3.5}); Ren.shake = 1.2; Snd.play('boom');
    this.inRadius(wx, wy, 4, (j, d) => {
      if (d < 3) { M.h[j] = Math.max(.05, M.h[j] - .14 * (1 - d / 3.2)); this.retile(j) }
      if (M.bld[j] >= 0 && d < 3.2) { const b = Sim.BL(M.bld[j]); if (b) Sim.removeBuilding(b, true) }
      if (M.b[j] > 2) { M.tr[j] = 0; M.field[j] = 0; if (d < 3.2 && M.b[j] !== B.MOUNTAIN && M.b[j] !== B.PEAK) { M.b0[j] = M.b[j]; M.b[j] = B.ASH; M.ash[j] = 15 } }
      if (d > 2.6) Sim.ignite(j);
      Sim.markDirty(j);
    });
    Sim.near(wx, wy, 4.5, (u, d2) => { if (d2 < 7) Sim.kill(u, null, 'meteor'); else { u.hp -= 40; u.hurt = .4; if (u.hp <= 0) Sim.kill(u, null, 'meteor') } });
    this.landDirty = true;
    Sim.log(tr(`A meteor struck${this.whereTxt(wx, wy)}!`, `Meteoreinschlag${this.whereTxt(wx, wy)}!`), {ic: 'meteor', x, y, big: true});
  },
  // after the brush lifts, refresh landmasses and towns' cached tiles
  settle() {
    if (!this.landDirty) return;
    this.landDirty = false;
    World.labelLand(Sim.S.M); Sim.cache.clear(); Sim.overlayDirty = true;
  },
};
