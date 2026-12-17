// Squiggle Squad game logic: rooms, matchmaking, the host that runs a room, and the bots.
// One player in each room is the "host": their device keeps the clock, checks guesses and runs the bots.
// If the host leaves, the next player takes over and the game keeps going.
'use strict';
const GAME = (() => {
  const P = 'kgsq1', CAP = 6;
  const qs = new URLSearchParams(location.search), DEBUG = qs.has('debug');
  const SPEED = DEBUG ? (+qs.get('speed') || 1) : 1;
  const ms = x => x / SPEED;
  const now = () => Date.now();
  const rid = n => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n) };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const T = { lobby: P + '/lobby/+', ad: id => P + '/lobby/' + id, room: id => P + '/r/' + id, inbox: id => P + '/u/' + id };

  // ---- words & text ----
  const deacc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const norm = s => deacc(String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')).replace(/[^a-z0-9]/g, '');
  const normLoose = s => deacc(String(s).toLowerCase().replace(/ß/g, 'ss')).replace(/[^a-z0-9]/g, '');
  const sameWord = (g, w) => norm(g) === norm(w) || normLoose(g) === normLoose(w);
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  const isClose = (g, w) => { const a = norm(g), b = norm(w); return b.length >= 4 && lev(a, b) <= (b.length >= 8 ? 2 : 1) };
  const hasWord = (text, w) => { const b = norm(w); return b.length >= 3 && norm(text).includes(b) };
  function clean(s) {
    s = String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim();
    const low = s.toLowerCase();
    for (const bad of BAD_WORDS) {
      let i = low.indexOf(bad);
      while (i >= 0) { s = s.slice(0, i) + '*'.repeat(bad.length) + s.slice(i + bad.length); i = low.indexOf(bad, i + 1) }
    }
    return s;
  }
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) };
  const randomAv = () => ({ c: Math.floor(Math.random() * 12), e: Math.floor(Math.random() * 8), m: Math.floor(Math.random() * 8), h: Math.floor(Math.random() * 10), b: Math.floor(Math.random() * 5) });
  const safeAv = a => { a = a || {}; const n = (v, m) => Math.max(0, Math.min(m - 1, v | 0)); return { c: n(a.c, 12), e: n(a.e, 8), m: n(a.m, 8), h: n(a.h, 10), b: n(a.b, 5) } };

  // ---- the shared state ----
  const G = {
    me: { id: rid(10), name: '', av: randomAv() }, lang: 'en',
    bus: null, ads: new Map(), S: null, isHost: false, H: null, joined: false, room: null,
    deadline: 0, lastHost: 0, hostGone: false, myWord: null, choices: null, solved: false, pending: null,
    ui: null, board: null, pen: null, offline: false, lastRoom: null,
  };

  function send(topic, m) { if (G.bus) G.bus.send(topic, m) }
  // to everyone in my room (and myself)
  function toRoom(m, local = true) { if (!G.room) return; m.r = G.room; send(T.room(G.room), m); if (local) onRoom(Object.assign({}, m, { f: G.me.id })) }
  function toHost(m) { if (!G.S) return; m.r = G.room; if (G.isHost) G.H.onInbox(Object.assign({}, m, { f: G.me.id })); else send(T.inbox(G.S.host), m) }
  function toPlayer(id, m) { m.r = G.room; if (id === G.me.id) setTimeout(() => onInbox(Object.assign({}, m, { f: G.me.id })), 0); else send(T.inbox(id), m) }

  // ---- connecting ----
  function start(opts) {
    G.ui = opts.ui; G.board = opts.board; G.pen = opts.pen;
    G.pen.send = m => { m.u = G.S && G.S.turn; toRoom(m, false) };
    G.bus = new NET.Bus(G.me.id, { will: T.ad(G.me.id) });
    G.offline = G.bus.offline;
    G.bus.on(onMsg);
    G.bus.onState(up => { if (up) G.lastHost = now(); G.ui.net(up) });
    G.bus.sub(T.lobby); G.bus.sub(T.inbox(G.me.id));
    setInterval(memberTick, 500);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && G.joined && !G.isHost && G.S) { G.lastHost = now(); toHost({ t: 'join', name: G.me.name, av: G.me.av, room: G.room }) }
    });
    addEventListener('pagehide', () => leave(true));
  }
  function onMsg(topic, m, retained) {
    if (topic.startsWith(P + '/lobby/')) {
      const host = topic.slice(P.length + 7);
      if (!m) { G.ads.delete(host); return }
      if (m.t !== 'ad' || m.f !== host) return;
      if (retained && Math.abs(now() - (+m.ts || 0)) > 60000) return;
      G.ads.set(host, Object.assign({}, m, { host, at: retained ? Math.min(now(), +m.ts || 0) : now() }));
      if (G.H) G.H.seeAd(G.ads.get(host));
      G.ui.ads();
      return;
    }
    if (!m) return;
    if (topic === T.inbox(G.me.id)) { if (G.isHost && m.t !== 'wel' && m.t !== 'full') G.H.onInbox(m); else onInbox(m); return }
    if (G.room && topic === T.room(G.room)) onRoom(m);
  }
  function liveAds(lang) {
    const t = now();
    return [...G.ads.values()].filter(a => t - a.at < 15000 && (!lang || a.lang === lang));
  }
  function onlineCount(lang) { return liveAds(lang).reduce((n, a) => n + (a.h | 0), 0) }

  // ---- finding a room ----
  const wait = t => new Promise(r => setTimeout(r, t));
  async function waitUp(max) { const t0 = now(); while (!G.bus.up && now() - t0 < max && !G.bus.offline) await wait(100); return G.bus.up }
  async function quickPlay() {
    G.ui.finding('findRoom');
    const up = await waitUp(5000);
    if (!up) return createRoom({ priv: false, offline: true });
    while (now() - G.bus.upSince < 1600) await wait(100); // let the room ads arrive
    const list = liveAds(G.lang).filter(a => !a.priv && (a.h | 0) < CAP && a.room !== G.lastRoom && a.host !== G.me.id)
      .sort((a, b) => (b.h - a.h) || (b.at - a.at));
    for (const a of list.slice(0, 4)) if (await tryJoin(a)) return;
    createRoom({ priv: false });
  }
  async function joinCode(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length < 4) return 'noRoom';
    G.ui.finding('findRoom');
    if (!(await waitUp(5000))) return G.bus.offline ? 'noRoom' : 'noNet';
    const ch = hash(code), t0 = now();
    while (now() - t0 < 3000) {
      const a = [...G.ads.values()].filter(x => x.priv && x.ch === ch && now() - x.at < 60000).sort((x, y) => y.at - x.at)[0];
      if (a) { const r = await tryJoin(a); return r ? true : 'roomFull' }
      await wait(150);
    }
    return 'noRoom';
  }
  function tryJoin(a) {
    return new Promise(res => {
      enterRoom(a.room);
      const done = ok => { clearTimeout(G.pending && G.pending.timer); G.pending = null; if (!ok) exitRoom(); res(ok) };
      G.pending = { room: a.room, done, timer: setTimeout(() => done(false), 3500) };
      send(T.inbox(a.host), { t: 'join', room: a.room, r: a.room, name: G.me.name, av: G.me.av });
    });
  }
  function enterRoom(id) { if (G.room && G.room !== id) G.bus.unsub(T.room(G.room)); G.room = id; G.bus.sub(T.room(id)) }
  function exitRoom() { if (G.room) G.bus.unsub(T.room(G.room)); G.room = null; G.S = null; G.joined = false }

  function createRoom(o) {
    const code = o.priv ? Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('') : '';
    const id = rid(8);
    enterRoom(id);
    G.offline = !!o.offline || G.bus.offline;
    const S = {
      id, lang: G.lang, priv: !!o.priv, code, ch: code ? hash(code) : '', host: G.me.id, epoch: 1, seq: 1,
      set: { rounds: o.priv ? 3 : 2, time: o.priv ? 80 : 75, bots: true }, offline: G.offline,
      players: [{ id: G.me.id, name: G.me.name, av: G.me.av, bot: false, score: 0, j: 1, ok: false, gain: 0 }],
      phase: 'lobby', round: 0, turn: 0, drawer: null, order: [], hint: [], golden: false, word: null, wlen: 0,
    };
    G.isHost = true; G.joined = true; G.H = new Host(S); G.S = S;
    G.H.ends = now() + ms(o.priv ? 0 : (G.offline ? 3000 : 9000));
    G.H.push(); G.H.ad();
    G.ui.joined();
  }
  function leave(quiet) {
    if (!G.room) return;
    if (G.isHost) { G.H.stop(); G.bus.clear(T.ad(G.me.id)); toRoom({ t: 'bye', host: true }, false) }
    else if (G.joined) toHost({ t: 'bye' });
    G.lastRoom = G.room; G.isHost = false; G.H = null;
    exitRoom(); G.myWord = null; G.choices = null;
    if (!quiet) G.ui.left();
  }

  // ---- messages for me ----
  function onInbox(m) {
    if (m.t === 'wel') {
      if (G.pending && m.room === G.pending.room) { acceptWelcome(m); G.pending.done(true); return }
      if (G.joined && m.room === G.room && !G.isHost) acceptWelcome(m);
      return;
    }
    if (m.t === 'full') { if (G.pending) G.pending.done(false); return }
    if (!G.S || m.r !== G.room) return;
    if (m.t === 'gone') { toHost({ t: 'join', name: G.me.name, av: G.me.av, room: G.room }); return }
    if (m.t === 'w3' && m.u === G.S.turn) { G.choices = m.words; G.ui.choices(m.words) }
    else if (m.t === 'word' && m.u === G.S.turn) { G.myWord = m.w; G.ui.myWord(m.w) }
    else if (m.t === 'close') G.ui.close(m.g);
    else if (m.t === 'nope') G.ui.nope();
  }
  function acceptWelcome(m) {
    const first = !G.joined;
    G.joined = true; G.S = null; G.lastHost = now(); G.hostGone = false;
    if (m.s.lang !== G.lang) G.ui.setLang(m.s.lang);
    applyState(m.s, m.left, m.f, true);
    G.board.load(m.ops || []);
    G.pen.reset();
    if (first) G.ui.joined();
  }

  // ---- room messages ----
  function rank(s) { const h = s.players.find(p => p.id === s.host); return s.epoch * 1000 - (h ? h.j : 999) }
  function onRoom(m) {
    if (m.r !== G.room) return;
    const S = G.S;
    switch (m.t) {
      case 'st': {
        if (!m.s || !Array.isArray(m.s.players)) return;
        if (m.f === G.me.id) { if (G.isHost) applyState(m.s, m.left, m.f, true); return }
        if (G.isHost) {
          if (rank(m.s) > rank(S)) { // someone else runs this room better: follow them
            G.H.stop(); G.H = null; G.isHost = false; G.bus.clear(T.ad(G.me.id));
            applyState(m.s, m.left, m.f, true);
            toHost({ t: 'join', name: G.me.name, av: G.me.av, room: G.room });
          } else G.H.push();
          return;
        }
        if (!G.joined) return;
        if (S && m.f !== S.host && rank(m.s) < rank(S)) return;
        applyState(m.s, m.left, m.f, false);
        break;
      }
      case 'ch': if (S) G.ui.chat(m.id, m.x, !!m.so); break;
      case 'sys': if (S) G.ui.sys(m); break;
      case 'ok': if (S) { if (m.id === G.me.id) G.solved = true; G.ui.solved(m.id, m.pts) } break;
      case 'rx': {
        const who = m.id || m.f;
        if (!S || (m.f === G.me.id && !m.id) || !S.players.some(p => p.id === who)) return;
        G.ui.reaction(who, m.e | 0); break;
      }
      case 'ds': case 'dp': case 'df': case 'du': case 'dc': {
        if (!S || m.u !== S.turn || S.phase !== 'draw') return;
        const d = S.players.find(p => p.id === S.drawer);
        if (m.f === G.me.id || !(m.f === S.drawer || (d && d.bot && m.f === S.host))) return;
        G.board.apply(m);
        break;
      }
      case 'bye': if (S && m.f === S.host && m.host) { G.hostGone = true; G.goneAt = now() } if (G.isHost) G.H.drop(m.f); break;
    }
  }
  function applyState(s, left, from, force) {
    const prev = G.S;
    if (!force && from !== s.host) return;
    G.S = s; G.deadline = now() + Math.max(0, +left || 0); G.lastHost = now(); G.hostGone = false;
    if (!prev || prev.turn !== s.turn) { G.board.reset(); G.pen.reset(); G.myWord = null; G.choices = null; G.solved = false }
    const me = s.players.find(p => p.id === G.me.id);
    if (me) G.solved = !!me.ok;
    else if (!G.isHost && G.joined && !force) toHost({ t: 'join', name: G.me.name, av: G.me.av, room: G.room });
    G.ui.state(prev, s);
  }
  // non-hosts: say hi to the host now and then, and take over if the host is gone
  let lastHb = 0;
  function memberTick() {
    if (!G.joined || G.isHost || !G.S) return;
    if (!G.bus.up) { G.lastHost = now(); return }
    if (now() - lastHb > 3000) { lastHb = now(); toHost({ t: 'hb' }) }
    const silent = now() - (G.hostGone ? G.goneAt : G.lastHost);
    const cands = G.S.players.filter(p => !p.bot && p.id !== G.S.host).sort((a, b) => a.j - b.j);
    const k = cands.findIndex(p => p.id === G.me.id);
    if (k >= 0 && silent > (G.hostGone ? 1000 + k * 2500 : 9000 + k * 5000)) becomeHost();
  }
  function becomeHost() {
    if (DEBUG) console.log('[sq] becoming host, silent', now() - G.lastHost, 'gone', G.hostGone);
    const s = JSON.parse(JSON.stringify(G.S)), old = s.host;
    const oldP = s.players.find(p => p.id === old);
    s.epoch++; s.host = G.me.id;
    s.players = s.players.filter(p => p.id !== old); s.order = s.order.filter(id => id !== old);
    G.isHost = true; G.H = new Host(s); G.S = JSON.parse(JSON.stringify(s));
    G.H.adopt();
    toRoom({ t: 'sys', k: 'host', n: G.me.name });
    if (oldP) toRoom({ t: 'sys', k: 'left', n: oldP.name });
    G.H.resume();
  }

  // ---- what the player does ----
  function guess(text) {
    text = String(text || '').slice(0, 100).trim(); if (!text || !G.S) return;
    toHost({ t: 'g', x: text });
  }
  function choose(i) { if (!G.S || !G.choices) return; G.choices = null; toHost({ t: 'pick', i, u: G.S.turn }) }
  function react(e) { if (G.S) toRoom({ t: 'rx', e }, false) }
  function startGame() { if (G.isHost) G.H.startGame() }
  function setRoom(k, v) { if (G.isHost) G.H.setting(k, v) }

  // ================= the host =================
  class Host {
    constructor(S) {
      this.S = S; this.word = null; this.choices = []; this.ends = now(); this.seen = new Map(); this.ghosts = new Map();
      this.bots = new Map(); this.used = new Set(); this.reveals = []; this.lastPush = 0; this.lastAd = 0; this.dur = 1;
      this.rate = new Map(); this.bd = null; this.goldenRound = 0; this.botPickAt = 0;
      S.players.forEach(p => { if (!p.bot) this.seen.set(p.id, now()) });
      this.timer = setInterval(() => this.tick(), 200);
      this.drawTimer = setInterval(() => this.botDraw(), 60);
    }
    stop() { clearInterval(this.timer); clearInterval(this.drawTimer) }
    get lang() { return this.S.lang }
    pub() { return this.S }
    player(id) { return this.S.players.find(p => p.id === id) }
    humans() { return this.S.players.filter(p => !p.bot) }
    push() {
      this.lastPush = now();
      toRoom({ t: 'st', s: JSON.parse(JSON.stringify(this.S)), left: Math.max(0, this.ends - now()) });
    }
    ad() {
      this.lastAd = now();
      if (G.offline) return;
      const S = this.S;
      G.bus.send(T.ad(G.me.id), { t: 'ad', room: S.id, lang: S.lang, priv: S.priv, ch: S.ch, h: this.humans().length, b: S.players.length - this.humans().length, ph: S.phase, nm: G.me.name, ts: now() }, true);
    }
    seeAd(a) {
      // two people pressed PLAY at the same moment and both made a room: the newer, emptier one joins the other
      const S = this.S;
      if (S.priv || S.phase !== 'lobby' || this.humans().length !== 1 || a.host === G.me.id || a.priv || a.lang !== S.lang) return;
      if (now() - a.at > 6000 || (a.h | 0) >= CAP || a.ph !== 'lobby') return;
      if ((a.h | 0) > 1 || ((a.h | 0) === 1 && a.host < G.me.id)) {
        if (this.merging) return; this.merging = true;
        leave(true);
        tryJoin(a).then(ok => { if (!ok) createRoom({ priv: false }) });
      }
    }
    // after taking over from a host who left
    adopt() {
      this.S.players.forEach(p => { if (p.bot) this.bots.set(p.id, this.brain(p)); else this.seen.set(p.id, now()) });
    }
    resume() {
      const S = this.S;
      if (S.phase === 'pick' || S.phase === 'draw' || S.phase === 'reveal') { if (S.set.bots) this.fillBots(); this.nextTurn() }
      else { this.ends = now() + ms(S.phase === 'end' ? 5000 : 8000); this.push() }
    }
    setting(k, v) {
      const s = this.S.set;
      if (k === 'rounds') s.rounds = Math.max(1, Math.min(6, v | 0));
      if (k === 'time') s.time = Math.max(30, Math.min(150, v | 0));
      if (k === 'bots') s.bots = !!v;
      this.push();
    }
    // ---- players ----
    onInbox(m) {
      if ((m.r || m.room) !== this.S.id) return;
      const p = this.player(m.f);
      if (m.t === 'join') return this.join(m);
      if (!p) { if (m.t === 'hb' || m.t === 'g') toPlayer(m.f, { t: 'gone' }); return }
      if (!p.bot) this.seen.set(m.f, now());
      if (m.t === 'g') this.onGuess(p, m.x);
      else if (m.t === 'pick' && m.u === this.S.turn && this.S.phase === 'pick' && m.f === this.S.drawer) this.pickWord(m.i | 0);
      else if (m.t === 'bye') this.drop(m.f);
    }
    join(m) {
      const S = this.S, id = m.f;
      let p = this.player(id);
      if (!p) {
        if (this.humans().length >= CAP) { toPlayer(id, { t: 'full', room: S.id }); return }
        let swapped = null;
        if (S.players.length >= CAP) {
          const bots = S.players.filter(b => b.bot && b.id !== S.drawer).sort((a, b) => a.score - b.score);
          if (bots.length) { swapped = bots[0]; this.remove(swapped.id) }
        }
        p = { id, name: clean(String(m.name || '').slice(0, 14)) || '???', av: safeAv(m.av), bot: false, score: this.ghosts.get(id) || 0, j: ++S.seq, ok: false, gain: 0 };
        S.players.push(p);
        if (S.phase !== 'lobby' && S.phase !== 'end') S.order.push(id);
        toRoom({ t: 'sys', k: swapped ? 'swap' : 'join', n: p.name, b: swapped ? swapped.name : '' });
        if (S.phase === 'lobby' && !S.priv && this.ends - now() < ms(4000)) this.ends = now() + ms(4000);
        if (Math.random() < 0.35) this.botSay(null, 'hi', 600 + Math.random() * 1500);
      }
      this.seen.set(id, now());
      this.push();
      toPlayer(id, { t: 'wel', room: S.id, s: S, left: Math.max(0, this.ends - now()), ops: G.board.snapshot() });
      this.ad();
      if (S.phase === 'pick' && S.drawer === id) toPlayer(id, { t: 'w3', words: this.choices.map(c => c.w), u: S.turn });
      if (S.phase === 'draw' && S.drawer === id && this.word) toPlayer(id, { t: 'word', w: this.word.w, u: S.turn });
    }
    remove(id) {
      const S = this.S, i = S.players.findIndex(p => p.id === id); if (i < 0) return null;
      const [p] = S.players.splice(i, 1);
      S.order = S.order.filter(x => x !== id); this.seen.delete(id); this.bots.delete(id);
      if (!p.bot) this.ghosts.set(id, p.score);
      return p;
    }
    drop(id) {
      if (id === G.me.id) return;
      const S = this.S, p = this.remove(id); if (!p) return;
      toRoom({ t: 'sys', k: 'left', n: p.name });
      const running = S.phase !== 'lobby' && S.phase !== 'end';
      if (running && S.set.bots) this.fillBots();
      if (S.drawer === id && S.phase === 'draw') this.endTurn();
      else if (S.drawer === id && S.phase === 'pick') this.nextTurn();
      else this.push();
      this.ad();
    }
    // ---- bots ----
    brain(p) { return { p, skill: 0.35 + Math.random() * 0.5, chat: 0.3 + Math.random() * 0.7, next: 0, solveAt: 0 } }
    fillBots() {
      const S = this.S, names = shuffle(BOT_NAMES[S.lang].filter(n => !S.players.some(p => p.name === n)));
      while (S.players.length < CAP && names.length) {
        const p = { id: 'b' + rid(7), name: names.pop(), av: randomAv(), bot: true, score: 0, j: ++S.seq, ok: false, gain: 0 };
        S.players.push(p); this.bots.set(p.id, this.brain(p));
        if (S.phase !== 'lobby' && S.phase !== 'end') S.order.push(p.id);
      }
    }
    botSay(id, kind, delay) {
      const S = this.S, list = BOT_TALK[S.lang][kind];
      const bots = S.players.filter(p => p.bot && (!id || p.id === id)); if (!bots.length || !list) return;
      const b = pick(bots);
      setTimeout(() => { if (G.H === this && this.player(b.id)) this.chat(b, pick(list), false) }, ms(delay || 800));
    }
    chat(p, text, so) { toRoom({ t: 'ch', id: p.id, x: text, so: so ? 1 : 0 }) }
    botWrong(b) {
      const w = this.word, list = WORDS[this.lang], S = this.S;
      const known = S.hint.map((c, i) => [c, i]).filter(([c]) => c !== '_' && c !== ' ' && c !== '-');
      const fits = x => x.w.length === w.w.length && x.w !== w.w && known.every(([c, i]) => x.w[i] && x.w[i].toLowerCase() === c.toLowerCase());
      let pool = Math.random() < 0.55 ? list.filter(fits) : [];
      if (!pool.length) pool = list.filter(x => x.g === w.g && x.w !== w.w);
      if (!pool.length) pool = list;
      let g = pick(pool).w;
      if (Math.random() < 0.4) g = g.toLowerCase();
      if (isClose(g, w.w) || sameWord(g, w.w)) return;
      this.chat(b.p, g, false);
    }
    botThink(dt) {
      const S = this.S, d = this.player(S.drawer); if (!d || !this.word) return;
      const t = now(), solvedN = S.players.filter(p => p.ok).length;
      const rv = S.hint.filter(c => c !== '_' && c !== ' ' && c !== '-').length;
      const prog = d.bot ? (this.bd ? this.bd.prog : 1) : Math.min(1, G.board.ink / this.inkGoal);
      for (const b of this.bots.values()) {
        const p = this.player(b.p.id); if (!p || p.ok || p.id === S.drawer) continue;
        if (b.solveAt) { if (t >= b.solveAt) { b.solveAt = 0; this.solve(p) } continue }
        const letters = S.hint.filter(c => c !== ' ' && c !== '-').length || 1;
        let rate;
        if (prog < 0.12) { if (rv / letters < 0.34) continue; rate = 0.02 * b.skill } // nothing drawn yet: only lots of letters help
        else rate = b.skill * (d.bot ? 0.2 * prog * prog : 0.11 * Math.pow(prog, 1.5)) + 0.02 * rv * b.skill + (solvedN ? 0.015 : 0);
        if (t - this.turnAt < ms(4000)) rate *= 0.2;
        if (Math.random() < rate * dt * SPEED) b.solveAt = t + ms(500 + Math.random() * 1400);
        else if (t >= b.next) {
          b.next = t + ms(3500 + Math.random() * 7000) / b.chat;
          if (Math.random() < 0.55 && t - this.turnAt > ms(3000)) this.botWrong(b);
        }
      }
      if (!d.bot && t >= (this.nextRx || 0)) {
        this.nextRx = t + ms(9000 + Math.random() * 12000);
        if (prog > 0.4 && Math.random() < 0.35) { const b = pick([...this.bots.values()]); if (b) toRoom({ t: 'rx', id: b.p.id, e: pick([0, 0, 1, 2, 3]) }, true) }
      }
    }
    startBotDraw() {
      const plan = DOODLE.plan(this.word.k);
      if (!plan) { this.bd = null; return }
      let total = 0;
      for (const o of plan) if (o.t === 's') for (let i = 2; i < o.p.length; i += 2) total += Math.hypot(o.p[i] - o.p[i - 2], o.p[i + 1] - o.p[i - 1]);
      const fills = plan.filter(o => o.t === 'f').length, strokes = plan.length - fills;
      const secs = Math.max(7, Math.min(24, this.S.set.time * 0.3)) - strokes * 0.25 - fills * 0.35;
      this.bd = { plan, i: 0, pt: 0, n: -1, at: now() + ms(1500 + Math.random() * 1500), last: now(), total: Math.max(1, total), done: 0, prog: 0, speed: Math.max(500, total / Math.max(4, secs)) };
    }
    botDraw() {
      const bd = this.bd, S = this.S;
      if (!bd || S.phase !== 'draw') return;
      const t = now(), dt = Math.min(0.2, (t - bd.last) / 1000) * SPEED; bd.last = t;
      if (t < bd.at) return;
      const op = bd.plan[bd.i];
      if (!op) { bd.prog = 1; return }
      const emit = m => { m.u = S.turn; G.board.apply(m); send(T.room(G.room), Object.assign(m, { r: G.room })) };
      if (op.t === 'f') {
        emit({ t: 'df', n: G.board.nextN(), c: op.c, x: op.x, y: op.y });
        bd.i++; bd.at = t + ms(250 + Math.random() * 350); return;
      }
      if (bd.pt === 0) { bd.n = G.board.nextN(); emit({ t: 'ds', n: bd.n, c: op.c, w: op.w, p: op.p.slice(0, 2) }); bd.pt = 2 }
      let budget = bd.speed * dt, j = bd.pt;
      while (j < op.p.length && budget > 0) { budget -= Math.hypot(op.p[j] - op.p[j - 2], op.p[j + 1] - op.p[j - 1]); bd.done += Math.hypot(op.p[j] - op.p[j - 2], op.p[j + 1] - op.p[j - 1]); j += 2 }
      if (j > bd.pt) { emit({ t: 'dp', n: bd.n, a: bd.pt, p: op.p.slice(bd.pt, j) }); bd.pt = j }
      bd.prog = Math.min(1, bd.done / bd.total);
      if (bd.pt >= op.p.length) { bd.i++; bd.pt = 0; bd.at = t + ms(120 + Math.random() * 380) }
    }
    // ---- game flow ----
    startGame() {
      const S = this.S;
      if (S.set.bots) this.fillBots();
      if (S.players.length < 2) return;
      S.players.forEach(p => { p.score = 0; p.gain = 0; p.ok = false });
      this.ghosts.clear(); this.used.clear();
      S.round = 0; S.order = []; this.goldenRound = 0;
      toRoom({ t: 'sys', k: 'start' });
      if (Math.random() < 0.4) this.botSay(null, 'start', 1200);
      this.nextTurn();
    }
    nextTurn() {
      const S = this.S; this.bd = null; this.word = null;
      S.order = S.order.filter(id => this.player(id));
      if (!S.order.length) {
        if (S.round >= S.set.rounds) return this.endGame();
        S.round++; S.order = S.players.map(p => p.id);
      }
      S.drawer = S.order.shift();
      const d = this.player(S.drawer);
      S.turn++; S.phase = 'pick'; S.hint = []; S.word = null; S.golden = false; S.wlen = 0;
      S.players.forEach(p => { p.ok = false; p.gain = 0 });
      const all = WORDS[S.lang].filter(w => !this.used.has(w.w));
      const pool = d.bot ? all.filter(w => DOODLE.has(w.k)) : all;
      this.choices = shuffle(pool.slice()).slice(0, 3);
      this.ends = now() + ms(15000);
      if (d.bot) this.botPickAt = now() + ms(1500 + Math.random() * 2500);
      else toPlayer(d.id, { t: 'w3', words: this.choices.map(c => c.w), u: S.turn });
      this.push();
    }
    pickWord(i) {
      const S = this.S, w = this.choices[Math.max(0, Math.min(this.choices.length - 1, i))]; if (!w) return;
      this.word = w; this.used.add(w.w);
      S.phase = 'draw'; S.wlen = w.w.length;
      this.dur = ms(S.set.time * 1000); this.ends = now() + this.dur; this.turnAt = now();
      S.hint = [...w.w].map(c => (c === ' ' || c === '-') ? c : '_');
      if (this.goldenRound !== S.round && S.players.length > 2 && Math.random() < 0.18) { S.golden = true; this.goldenRound = S.round }
      const letters = S.hint.map((c, i) => c === '_' ? i : -1).filter(i => i >= 0);
      const n = letters.length <= 3 ? 0 : letters.length <= 5 ? 1 : letters.length <= 8 ? 2 : 3;
      const order = shuffle(letters.slice());
      this.reveals = [0.5, 0.68, 0.84].slice(0, n).map((f, k) => ({ at: this.turnAt + this.dur * f, i: order[k] }));
      this.inkGoal = 5000 + Math.random() * 6000;
      this.bots.forEach(b => { b.solveAt = 0; b.next = now() + ms(2000 + Math.random() * 5000) });
      const d = this.player(S.drawer);
      if (d && d.bot) this.startBotDraw();
      else if (d) toPlayer(d.id, { t: 'word', w: w.w, u: S.turn });
      if (Math.random() < 0.12) this.botSay(null, 'start', 1500);
      this.push();
    }
    onGuess(p, raw) {
      const S = this.S, t = now();
      if (t - (this.rate.get(p.id) || 0) < 350) return;
      this.rate.set(p.id, t);
      const text = clean(String(raw).slice(0, 100)); if (!text) return;
      if (S.phase === 'draw' && this.word) {
        if (p.id === S.drawer || p.ok) {
          if (hasWord(text, this.word.w) || isClose(text, this.word.w)) { toPlayer(p.id, { t: 'nope' }); return }
          this.chat(p, text, p.ok);
          return;
        }
        if (sameWord(text, this.word.w)) return this.solve(p);
        if (isClose(text, this.word.w)) toPlayer(p.id, { t: 'close', g: text });
      }
      this.chat(p, text, false);
    }
    solve(p) {
      const S = this.S; if (S.phase !== 'draw' || p.ok) return;
      const n = S.players.filter(x => x.ok).length, frac = Math.max(0, (this.ends - now()) / this.dur);
      let pts = Math.round((50 + 250 * frac) / 5) * 5 + (n === 0 ? 50 : n === 1 ? 25 : 0);
      if (S.golden) pts *= 2;
      p.ok = true; p.gain = pts; p.score += pts;
      toRoom({ t: 'ok', id: p.id, pts });
      if (now() - this.turnAt < ms(8000) && Math.random() < 0.3) this.botSay(null, 'fast', 900);
      const left = S.players.filter(x => !x.ok && x.id !== S.drawer);
      if (!left.length) this.ends = Math.min(this.ends, now() + ms(900));
      this.push();
    }
    endTurn() {
      const S = this.S; if (S.phase !== 'draw') return;
      const d = this.player(S.drawer), solvers = S.players.filter(p => p.ok).length, others = S.players.length - 1;
      if (d && solvers) { let g = 50 * solvers + (solvers === others ? 60 : 0); if (S.golden) g *= 2; d.gain = g; d.score += g }
      S.phase = 'reveal'; S.word = this.word ? this.word.w : '?'; this.bd = null;
      this.ends = now() + ms(5500);
      if (!solvers && Math.random() < 0.5) this.botSay(null, 'none', 700);
      else if (d && !d.bot && solvers >= 2 && Math.random() < 0.45) this.botSay(null, 'nice', 900);
      else if (Math.random() < 0.25) this.botSay(null, 'gg', 900);
      this.push();
    }
    endGame() {
      const S = this.S; S.phase = 'end'; S.drawer = null; S.word = null; this.ends = now() + ms(13000);
      if (Math.random() < 0.6) this.botSay(null, 'end', 1500);
      this.push();
    }
    toLobby() {
      const S = this.S; S.phase = 'lobby'; S.round = 0; S.order = []; S.drawer = null;
      this.ends = now() + ms(S.priv ? 0 : 8000);
      this.push();
    }
    tick() {
      const S = this.S, t = now();
      for (const [id, at] of this.seen) if (id !== G.me.id && t - at > 16000) this.drop(id);
      if (S.phase === 'lobby') {
        if (!S.priv && t >= this.ends) this.startGame();
      } else if (S.phase === 'pick') {
        const d = this.player(S.drawer);
        if (!d) this.nextTurn();
        else if (d.bot && t >= this.botPickAt) this.pickWord(Math.floor(Math.random() * 3));
        else if (t >= this.ends) this.pickWord(Math.floor(Math.random() * 3));
      } else if (S.phase === 'draw') {
        let changed = false;
        for (const r of this.reveals) if (!r.done && t >= r.at) { r.done = true; S.hint[r.i] = this.word.w[r.i]; changed = true }
        this.botThink(0.2);
        if (t >= this.ends) this.endTurn();
        else if (changed) this.push();
      } else if (S.phase === 'reveal') {
        if (t >= this.ends) this.nextTurn();
      } else if (S.phase === 'end') {
        if (t >= this.ends) this.toLobby();
      }
      if (t - this.lastPush > 2500) this.push();
      if (t - this.lastAd > 4000) this.ad();
    }
  }

  return {
    G, start, quickPlay, joinCode, createRoom, leave, guess, choose, react, startGame, setRoom,
    onlineCount, liveAds, CAP, randomAv, clean, norm, sameWord, isClose, DEBUG, SPEED, ms,
  };
})();
