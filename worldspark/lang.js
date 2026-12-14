'use strict';
// ===== Worldspark languages: every tribe speaks its own tongue, and tongues split into daughters =====

// sound sets per people: consonants, vowels, syllable shapes, place endings
const PHON = {
  hearth:{C:'b d g h k l m n p r s t v w',      V:'a e i o u',        P:['CV','CVC','CV','V','CVC','CV'],  E:['ia','or','en','ton','ham','ford','ar','el','wick']},
  moss:  {C:'l m n w y f th sh v',              V:'a o u oo ee ai',   P:['CV','CVV','V','CV','CVC'],       E:['wen','loo','mor','ila','ow','ae','lin','dell']},
  ember: {C:'k z r x g th sk kr t sh',          V:'a e i y',          P:['CVC','CCVC','CV','CVC'],         E:['ax','rak','zith','ek','ur','ix','oth','zar']},
  tide:  {C:'l s sh m n w q h p',               V:'a i u ao ei e',    P:['CV','VC','CV','CVV','CV'],       E:['ua','ish','eli','oa','wai','mar','sei']},
  stone: {C:'d g b k m r th dr gr n',           V:'o u a',            P:['CVC','CVCC','CV','CVC'],         E:['dun','grom','hold','dor','mak','ruk','bur']},
  sky:   {C:'t k p r l s v f ts',               V:'i e a ii',         P:['CV','CVV','CV','CVC'],           E:['ri','sik','tee','pira','vel','kii','fen']},
  glim:  {C:'l n r s z v th',                   V:'i y ae ia e',      P:['CV','CVV','V','CV'],             E:['el','yn','iss','ael','ira','is','eth']},
  tusk:  {C:'g r k h b z m d',                  V:'u o a',            P:['CVC','CV','CVC','CVCC'],         E:['gor','ruk','ush','bok','gash','um','mog']},
};
const EXTRA_C = ['b','d','f','g','h','j','k','l','m','n','p','r','s','t','v','w','z','th','sh','ch','y'];
const CONCEPTS = ['hello','friend','enemy','king','god','war','peace','food','home','love','glory','sun','moon','star','water','fire','land','sky','stone','tree','gold','death','life','people','great','holy','child','sea','mountain','strong','wise','forever','yes','no','for','the'];
const PHRASES = [
  [['hello','friend'], 'hello, friend'], [['glory','king'], 'glory to the ruler!'], [['god','great'], 'our god is great'],
  [['food'], 'food!'], [['home','love'], 'I love home'], [['star','sky'], 'look, stars'], [['sun','life'], 'the sun gives life'],
  [['strong','people'], 'we are strong'], [['gold','gold'], 'gold, gold!'], [['peace','friend'], 'peace, friend'],
  [['child','love'], 'my little one'], [['tree','great'], 'what a big tree'], [['water','life'], 'water is life'],
];
const WAR_PHRASES = [[['war'], 'war!'], [['enemy','death'], 'death to enemies!'], [['for','king'], 'for the ruler!'], [['glory','forever'], 'glory forever!'], [['for','god'], 'for our god!']];
const SOUND_SHIFTS = [
  ['k','ch'], ['p','f'], ['t','d'], ['s','sh'], ['a','e'], ['o','u'], ['u','o'], ['i','e'], ['e','i'], ['r','l'], ['l','r'],
  ['th','t'], ['g','gh'], ['v','w'], ['b','v'], ['d','dh'], ['([aeiouy])\\1','$1'], ['([^aeiouy])([aeiouy])$','$1'],
  ['^([aeiouy])','h$1'], ['([^aeiouy])$','$1a'], ['z','s'], ['sh','s'], ['ee','ie'], ['oo','u'], ['x','ks'], ['kr','gr'], ['m','n'], ['n$','m'],
];
const BAD = ['fuck','shit','cunt','dick','cock','nig','fag','sex','rape','tit','cum','porn','kkk','nazi','hitl','slut','whor','piss','poo','damn','fart','butt','penis','vag','anal','anus','bitch','bastar','crap','homo','pee','ass','dum','gay','suck','kill','die'];

const Lang = {
  fix(w) { return w.replace(/(.)\1\1+/g, '$1$1').replace(/^'+|'+$/g, '') },
  raw(L, rng, syl) {
    let w = '';
    for (let s = 0; s < syl; s++) {
      const p = rng.pick(L.P);
      for (const ch of p) w += ch === 'C' ? rng.pick(L.C) : rng.pick(L.V);
      if (L.race === 'glim' && s === 0 && syl > 1 && rng.f() < .18) w += "'";
    }
    return this.fix(w);
  },
  shift(w, shifts) {
    for (const [a, b] of shifts) {
      const n = w.replace(new RegExp(a, 'g'), b);
      if (n.replace(/'/g, '').length >= 2) w = n;
    }
    return this.fix(w);
  },
  clean(w) { const l = w.toLowerCase(); return !BAD.some(b => l.includes(b)) },
  word(L, rng, syl) {
    for (let t = 0; t < 20; t++) {
      const w = this.shift(this.raw(L, rng, syl || rng.int(1, 2)), L.shifts);
      if (w.length >= 2 && this.clean(w)) return w;
    }
    return 'ka';
  },
  cap: s => s ? s[0].toUpperCase() + s.slice(1) : s,
  // a person's name, like "Vel Tanor"
  person(L, rng) {
    const first = this.cap(this.word(L, rng, rng.f() < .6 ? 2 : 1));
    if (rng.f() < .55) return first;
    let fam = this.word(L, rng, rng.int(1, 2));
    if (rng.f() < .5) fam += rng.pick(L.E);
    return first + ' ' + this.cap(this.fix(fam));
  },
  place(L, rng) {
    for (let t = 0; t < 20; t++) {
      let w = this.word(L, rng, rng.int(1, 2));
      if (rng.f() < .65) w += rng.pick(L.E);
      w = this.fix(w);
      if (w.length >= 4 && w.length <= 11 && this.clean(w)) return this.cap(w);
    }
    return this.cap(this.word(L, rng, 2));
  },
  god(L, rng) {
    let w = this.word(L, rng, rng.int(2, 3));
    if (w.length > 9) w = w.slice(0, 9);
    return this.cap(w);
  },
  adjective(name) { // "Velar" -> "Velari"
    const n = name.replace(/[^A-Za-z']/g, '');
    if (/[aeiouy]$/i.test(n)) return n + (n.length < 6 ? 'n' : 'ns').slice(0, 1);
    if (/(sh|ch|x|z|s)$/i.test(n)) return n + 'i';
    return n + (n.length % 3 === 0 ? 'ic' : n.length % 3 === 1 ? 'ish' : 'i');
  },
  makeLex(L, rng) {
    const lex = {};
    for (const c of CONCEPTS) {
      const short = c === 'for' || c === 'the' || c === 'yes' || c === 'no';
      let w, t = 0;
      do { w = this.word(L, rng, short ? 1 : rng.int(1, 2)) } while (t++ < 8 && Object.values(lex).includes(w));
      lex[c] = w;
    }
    return lex;
  },
  // the root tongue of a whole people
  proto(raceId, rng, id, year) {
    const base = PHON[raceId];
    let C = base.C.split(' '), V = base.V.split(' ');
    C = C.filter(() => rng.f() > .12); if (rng.f() < .5) C.push(rng.pick(EXTRA_C));
    V = V.filter(() => rng.f() > .1); if (V.length < 2) V = base.V.split(' ');
    const P = base.P.slice(); if (rng.f() < .4) P.push(rng.pick(base.P));
    const E = rng.shuffle(base.E.slice()).slice(0, 5);
    const L = {id, race:raceId, parent:-1, root:id, born:year, C, V, P, E, shifts:[], lex:null, name:'', depth:0, hue:0};
    L.lex = this.makeLex(L, rng);
    L.name = 'Old ' + this.cap(this.adjective(this.cap(L.lex.people)));
    return L;
  },
  // a new tongue that grows out of an old one (a few sound changes)
  daughter(P, rng, id, year, placeName) {
    const L = JSON.parse(JSON.stringify(P));
    L.id = id; L.parent = P.id; L.born = year; L.depth = (P.depth || 0) + 1;
    const n = rng.int(2, 3), fresh = [];
    for (let t = 0; t < 30 && fresh.length < n; t++) {
      const s = rng.pick(SOUND_SHIFTS);
      if (fresh.includes(s)) continue;
      // only keep shifts that actually change some words
      const re = new RegExp(s[0]);
      if (Object.values(L.lex).some(w => re.test(w))) fresh.push(s);
    }
    L.shifts = L.shifts.concat(fresh);
    for (const c in L.lex) L.lex[c] = this.shift(L.lex[c], fresh);
    // a couple of brand new words
    const k = rng.pick(CONCEPTS); L.lex[k] = this.word(L, rng, rng.int(1, 2));
    L.name = this.cap(this.adjective(placeName || this.cap(L.lex.people)));
    return L;
  },
  say(L, rng, war) {
    const [ws, en] = rng.pick(war ? WAR_PHRASES : PHRASES);
    let t = ws.map(c => L.lex[c]).join(' ');
    t = this.cap(t) + (war ? '!' : rng.f() < .5 ? '!' : '.');
    return {t, en};
  },
};
