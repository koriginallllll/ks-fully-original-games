// Squiggle Squad screens: home + avatar maker, room lobby, the game table, chat, sounds.
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const G = GAME.G;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'kgames.squiggle-squad.me', BEST = 'kgames.squiggle-squad.best';
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ name: G.me.name, av: G.me.av, lang: G.lang, mute })); localStorage.setItem('kgames.lang', G.lang) } catch (e) {} };
  // the games list has its own EN/DE switch (kgames.lang); it wins over what was picked in here before
  let hubLang = null; try { hubLang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('kgames.lang') } catch (e) {}
  let lang = hubLang === 'de' || hubLang === 'en' ? hubLang : saved.lang === 'de' || saved.lang === 'en' ? saved.lang : (/^de\b/i.test(navigator.language || '') ? 'de' : 'en');
  let mute = !!saved.mute, screen = 'home', lastGuess = '', lastTick = -1;
  const t = () => TEXT[lang];

  // ---------- avatars ----------
  const AVC = ['#ffd42e', '#ff86bd', '#43c9f0', '#9fda4f', '#ff8b1f', '#b98cf0', '#e8392d', '#31a14a', '#5b8cf2', '#f6c99b', '#c8c8c8', '#c08a55'];
  const NAMEC = ['#a87600', '#c2367a', '#0f7fa1', '#4a8a14', '#c25a00', '#7a32c9', '#c2271c', '#1d7a2c', '#2449b8', '#a0602e', '#5e5e5e', '#6b4320'];
  const K = '#222226', SW = 'stroke="#222226" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const BODY = [
    'M32 8C47 8 57 19 57 33C57 48 46 59 32 59C18 59 7 48 7 33C7 19 17 8 32 8Z',
    'M33 9C46 9 54 19 55 31C57 47 48 59 32 59C16 59 7 48 9 33C11 19 20 9 33 9Z',
    'M10 35C10 18 19 8 32 8C45 8 54 18 54 35V58L47 53L40 59L33 53L26 59L19 53L12 58L10 56Z',
    'M15 11H49Q56 11 56 18V51Q56 59 48 59H16Q8 59 8 51V18Q8 11 15 11Z',
    'M32 5C37 15 55 22 55 38C55 51 45 59 32 59C19 59 9 51 9 38C9 22 27 15 32 5Z',
  ];
  const EYES = [
    `<circle cx="24" cy="29" r="3.8" fill="${K}"/><circle cx="40" cy="29" r="3.8" fill="${K}"/>`,
    `<circle cx="24" cy="28" r="7" fill="#fff" ${SW} stroke-width="2.5"/><circle cx="40" cy="28" r="7" fill="#fff" ${SW} stroke-width="2.5"/><circle cx="26" cy="29" r="3" fill="${K}"/><circle cx="42" cy="29" r="3" fill="${K}"/>`,
    `<path d="M19 31q5-7 10 0M35 31q5-7 10 0" fill="none" ${SW}/>`,
    `<path d="M19 28q5 5 10 0M35 28q5 5 10 0" fill="none" ${SW}/>`,
    `<circle cx="32" cy="27" r="9" fill="#fff" ${SW}/><circle cx="33" cy="28" r="4" fill="${K}"/>`,
    `<circle cx="24" cy="30" r="3.5" fill="${K}"/><circle cx="40" cy="30" r="3.5" fill="${K}"/><path d="M18 22l9 4M46 22l-9 4" fill="none" ${SW}/>`,
    `<path d="M20 25l7 7M27 25l-7 7M37 25l7 7M44 25l-7 7" fill="none" ${SW}/>`,
    `<path d="M14 24h36v3c0 5-3 8-8 8s-7-3-8-7h-4c-1 4-3 7-8 7s-8-3-8-8z" fill="${K}"/><path d="M18 27l4 4M38 27l4 4" stroke="#fff" stroke-width="2"/>`,
  ];
  const MOUTH = [
    `<path d="M24 41q8 8 16 0" fill="none" ${SW}/>`,
    `<path d="M22 40h20q0 11-10 11t-10-11z" fill="${K}" ${SW} stroke-width="2"/><path d="M27 47.5q5-4 10 0q-5 3-10 0z" fill="#ff86bd"/>`,
    `<path d="M25 44h14" fill="none" ${SW}/>`,
    `<circle cx="32" cy="44" r="4" fill="${K}"/>`,
    `<path d="M24 41q8 7 16 0" fill="none" ${SW}/><path d="M29 44v4a3 3 0 0 0 6 0v-4" fill="#ff86bd" ${SW} stroke-width="2"/>`,
    `<rect x="22" y="39" width="20" height="9" rx="3" fill="#fff" ${SW} stroke-width="2.5"/><path d="M27 39v9M32 39v9M37 39v9" stroke="${K}" stroke-width="1.8"/>`,
    `<path d="M22 44q2.5-3 5 0t5 0t5 0t5 0" fill="none" ${SW}/>`,
    `<path d="M24 41q4 5 8 0q4 5 8 0" fill="none" ${SW}/>`,
  ];
  const HATS = [
    '',
    `<path d="M14 19q0-15 18-15t18 15z" fill="#e8392d" ${SW}/><path d="M46 17h13q2 0 0 4H46z" fill="#e8392d" ${SW}/><circle cx="32" cy="5" r="2" fill="${K}"/>`,
    `<path d="M18 15l-2-14 9 8 7-11 7 11 9-8-2 14z" fill="#ffd42e" ${SW}/><circle cx="32" cy="10" r="2" fill="#e8392d"/>`,
    `<path d="M13 15q1-16 19-16t19 16z" fill="#2e63e8" ${SW}/><rect x="11" y="12" width="42" height="7" rx="3.5" fill="#43c9f0" ${SW}/><circle cx="32" cy="-3" r="4.5" fill="#fff" ${SW}/>`,
    `<path d="M22 13L32 -9 42 13z" fill="#ff86bd" ${SW}/><path d="M27 2l8 4M25 8l10 4" stroke="#ffd42e" stroke-width="3"/><circle cx="32" cy="-9" r="3.5" fill="#ffd42e" ${SW}/>`,
    `<g transform="translate(47 10)"><circle cx="0" cy="-6" r="4.5" fill="#ff86bd" ${SW} stroke-width="2"/><circle cx="6" cy="-1" r="4.5" fill="#ff86bd" ${SW} stroke-width="2"/><circle cx="3" cy="6" r="4.5" fill="#ff86bd" ${SW} stroke-width="2"/><circle cx="-4" cy="5" r="4.5" fill="#ff86bd" ${SW} stroke-width="2"/><circle cx="-6" cy="-2" r="4.5" fill="#ff86bd" ${SW} stroke-width="2"/><circle cx="0" cy="0" r="3.5" fill="#ffd42e" ${SW} stroke-width="2"/></g>`,
    `<path d="M32 9l-13-8v16zM32 9l13-8v16z" fill="#ff86bd" ${SW}/><circle cx="32" cy="9" r="3.5" fill="#e8392d" ${SW} stroke-width="2"/>`,
    `<path d="M19 15q-8-9-2-19q3 9 9 14zM45 15q8-9 2-19q-3 9-9 14z" fill="#e8392d" ${SW}/>`,
    `<path d="M32 9V-1" fill="none" ${SW}/><circle cx="32" cy="-4" r="4.5" fill="#9fda4f" ${SW}/>`,
    `<path d="M9 31q0-27 23-27t23 27" fill="none" stroke="${K}" stroke-width="4"/><rect x="3" y="24" width="10" height="16" rx="4" fill="#e8392d" ${SW}/><rect x="51" y="24" width="10" height="16" rx="4" fill="#e8392d" ${SW}/>`,
  ];
  function avatar(av) {
    av = av || {};
    return `<path d="${BODY[av.b | 0] || BODY[0]}" fill="${AVC[av.c | 0] || AVC[0]}" ${SW}/>` +
      `<path d="M15 34q2 8 8 11" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>` +
      (EYES[av.e | 0] || '') + (MOUTH[av.m | 0] || '') + (HATS[av.h | 0] || '');
  }
  const avSvg = (av, cls = '') => `<svg viewBox="0 -10 64 74" class="${cls}" aria-hidden="true">${avatar(av)}</svg>`;

  // ---------- sounds (made on the fly, no files) ----------
  let ac = null;
  function actx() {
    if (mute) return null;
    if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return null }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, dur, type = 'square', vol = 0.06, slide = 0, delay = 0) {
    const c = actx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.linearRampToValueAtTime(f + slide, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  const SFX = {
    ding: () => { tone(784, .12, 'triangle', .14); tone(1175, .22, 'triangle', .14, 0, .1) },
    blip: () => tone(660, .09, 'square', .045, 120),
    pop: () => tone(380, .09, 'sine', .12, 340),
    tick: () => tone(1050, .035, 'square', .035),
    turn: () => { tone(330, .1, 'square', .05); tone(495, .14, 'square', .05, 0, .09) },
    close: () => tone(540, .12, 'triangle', .1, -140),
    rx: () => tone(820, .05, 'sine', .07, 200),
    end: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'square', .05, 0, i * .13)),
    click: () => tone(520, .03, 'square', .03),
  };

  // ---------- texts & language ----------
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(el => { const v = t()[el.dataset.t]; if (typeof v === 'string') el.textContent = v });
    $('name').placeholder = t().yourName; $('code').placeholder = t().code;
    document.querySelectorAll('#langs button').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
    G.lang = lang; homeStatus();
  }
  function setLang(l) { lang = l; applyLang(); save() }

  // ---------- layout (keeps the 4:3 drawing sheet as big as possible) ----------
  function layout() {
    const vv = window.visualViewport, vh = vv ? vv.height : innerHeight;
    const root = document.documentElement.style;
    root.setProperty('--vh', vh + 'px');
    if (vv) document.querySelectorAll('.screen').forEach(s => s.style.top = vv.offsetTop + 'px');
    if (screen !== 'game') return;
    const main = document.querySelector('#game .main'), r = main.getBoundingClientRect();
    const wide = getComputedStyle(main).gridTemplateAreas.includes('pl st ch');
    const tools = !$('tools').classList.contains('hidden') ? $('tools') : !$('reacts').classList.contains('hidden') ? $('reacts') : null;
    const th = tools ? tools.offsetHeight + 8 : 0;
    let w, h;
    if (wide) { w = r.width - 200 - 250 - 20 - 8; h = r.height - th - 10 }
    else { w = r.width - 6; h = r.height - th - $('players').offsetHeight - 120 - 22 }
    let cw = Math.min(w, h * 4 / 3); cw = Math.max(160, Math.floor(cw)); const ch = Math.floor(cw * 0.75);
    root.setProperty('--cw', cw + 'px'); root.setProperty('--ch', ch + 'px');
    G.board.dirty = true;
  }
  addEventListener('resize', layout);
  if (window.visualViewport) { visualViewport.addEventListener('resize', layout); visualViewport.addEventListener('scroll', layout) }

  function show(id) {
    if (screen === id) return;
    screen = id;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    layout();
  }
  let toastT = 0;
  function toast(msg, dur = 2200) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el) }
    el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, dur);
  }

  // ---------- home ----------
  const DEFAULT_NAMES = ['Doodler', 'Scribbles', 'Picasso', 'Crayon', 'Inky', 'Sketchy', 'Pencil', 'Squiggle'];
  G.me.name = GAME.clean(saved.name || '').slice(0, 14) || DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)] + Math.floor(10 + Math.random() * 89);
  if (saved.av) G.me.av = Object.assign(G.me.av, saved.av);
  $('name').value = G.me.name;
  function drawMe() { $('myav').innerHTML = avatar(G.me.av); $('findav').innerHTML = avatar(G.me.av) }
  $('parts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = b.dataset.p, max = { c: 12, b: 5, e: 8, m: 8, h: 10 };
    if (p === 'r') G.me.av = GAME.randomAv(); else G.me.av[p] = ((G.me.av[p] | 0) + 1) % max[p];
    SFX.click(); drawMe(); save();
  });
  $('name').addEventListener('input', () => { G.me.name = GAME.clean($('name').value).slice(0, 14) || G.me.name; save() });
  $('name').addEventListener('keydown', e => { if (e.key === 'Enter') $('name').blur() });
  $('langs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { setLang(b.dataset.l); SFX.click() } });
  const muteIcon = () => $('mute').innerHTML = mute
    ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 8q3 4 0 8M19 5q6 7 0 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  $('mute').addEventListener('click', () => { mute = !mute; muteIcon(); save(); SFX.click() });
  $('back').addEventListener('click', () => { if (window.parent !== window) parent.postMessage('kgames:close', '*'); else location.href = '../' });
  const busy = on => ['play', 'mkpriv', 'join'].forEach(id => $(id).disabled = on);
  $('play').addEventListener('click', async () => { actx(); SFX.click(); $('err').textContent = ''; busy(true); try { await GAME.quickPlay() } finally { busy(false) } });
  $('mkpriv').addEventListener('click', async () => {
    actx(); SFX.click(); $('err').textContent = ''; busy(true);
    finding('makingRoom');
    await new Promise(r => setTimeout(r, 300));
    const t0 = Date.now(); // give the servers a moment if we're still connecting
    while (!G.bus.up && !G.bus.offline && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 100));
    if (!G.bus.up && !G.bus.offline) { show('home'); $('err').textContent = t().needNet; homeStatus(); busy(false); return }
    GAME.createRoom({ priv: true, offline: !G.bus.up }); busy(false);
  });
  async function joinCode() {
    actx(); SFX.click(); $('err').textContent = ''; busy(true);
    const r = await GAME.joinCode($('code').value); busy(false);
    if (r !== true) { show('home'); $('err').textContent = t()[r] || t().noRoom }
  }
  $('join').addEventListener('click', joinCode);
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') joinCode() });
  $('code').addEventListener('input', () => { $('code').value = $('code').value.toUpperCase().replace(/[^A-Z]/g, '') });

  const T0 = Date.now();
  function homeStatus() {
    const up = G.bus && G.bus.up, off = G.bus && G.bus.offline, slow = !up && !off && Date.now() - T0 > 7000;
    $('netdot').classList.toggle('up', !!up);
    $('status').classList.toggle('bad', slow);
    if (off) $('online').textContent = t().offline;
    else if (!up) $('online').textContent = slow ? t().cantReach : t().connecting;
    else { const n = GAME.onlineCount(lang), r = GAME.liveAds(lang).length; $('online').textContent = t().online(n) + (r ? ' · ' + t().rooms(r) : '') }
    $('gnet').style.opacity = up || G.offline ? 0 : 1;
    renderDiag();
  }
  setInterval(homeStatus, 1000);

  // ---------- connection check (tap the status line) ----------
  function deviceInfo() {
    const ua = navigator.userAgent, ios = /OS (\d+)_(\d+)/.exec(ua), ver = /Version\/(\d+(\.\d+)?)/.exec(ua);
    if (ios) return (/iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : 'iOS') + ' ' + ios[1] + '.' + ios[2];
    if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'iPad (Safari ' + (ver ? ver[1] : '?') + ')';
    const b = /(OPR|Edg|Chrome|Firefox|Version)\/(\d+)/.exec(ua);
    return (/Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : 'other') + (b ? ' · ' + b[1].replace('OPR', 'Opera').replace('Version', 'Safari') + ' ' + b[2] : '');
  }
  function renderDiag() {
    if ($('diag').hidden || !G.bus) return;
    const tx = t(), d = G.bus.diag(), n = d.filter(x => x.state === 'up').length;
    $('diaglist').innerHTML = d.map(x => {
      let st = x.state === 'up' ? tx.srvUp : x.why ? (tx.why[x.why] || x.why) + (x.ms ? ' (' + (x.ms / 1000).toFixed(1) + 's)' : '') : tx.srvTrying;
      if (x.state === 'trying' && x.why) st += ' · ' + tx.srvTrying;
      return `<li class="${x.state === 'up' ? 'up' : x.why ? 'down' : ''}"><b>${esc(x.host)}</b><span>${esc(st)}</span></li>`;
    }).join('');
    let h;
    if (G.bus.offline) h = `<p>${esc(tx.offline)}</p>`;
    else if (n) h = `<p>${esc(tx.netSome(n, d.length))}</p>`;
    else if (!d.some(x => x.why) && Date.now() - T0 < 9000) h = `<p>${esc(tx.netWait)}</p>`;
    else h = `<p>${esc(tx.netNone)}</p><p>${esc(tx.netAllow)}</p><code>${d.map(x => esc(x.host)).join('<br>')}</code><p>${esc(tx.netOther)}</p>`;
    $('diaghelp').innerHTML = h;
    const errs = window.__errs || [];
    $('diagdev').textContent = tx.device + ': ' + deviceInfo() + (errs.length ? ' · ' + tx.errs + ': ' + errs.join(' | ') : '');
  }
  $('status').addEventListener('click', () => { SFX.click(); $('diag').hidden = false; renderDiag() });
  $('diagok').addEventListener('click', () => { SFX.click(); $('diag').hidden = true });
  $('diag').addEventListener('click', e => { if (e.target === $('diag')) $('diag').hidden = true });
  $('diagretry').addEventListener('click', () => { SFX.click(); if (G.bus) G.bus.kick(); renderDiag() });

  function finding(key) { $('findmsg').textContent = t()[key] || key; show('finding') }

  // ---------- lobby ----------
  function renderLobby(s) {
    const isHost = G.isHost, humans = s.players.filter(p => !p.bot).length;
    $('lobbytitle').textContent = s.priv ? t().private : (lang === 'de' ? 'Online-Raum' : 'Online room');
    $('codebox').classList.toggle('hidden', !s.priv);
    $('codeshow').textContent = s.code || '';
    $('seats').innerHTML = Array.from({ length: GAME.CAP }, (_, i) => {
      const p = s.players[i];
      if (!p) return '<div class="seat"><span class="q">?</span></div>';
      return `<div class="seat full">${avSvg(p.av)}<span>${esc(p.name)}${p.bot ? ' <i class="tag">' + t().bot + '</i>' : ''}${p.id === G.me.id ? ' (' + t().you + ')' : ''}</span></div>`;
    }).join('');
    $('sets').classList.toggle('hidden', !s.priv);
    if (s.priv) {
      $('s-rounds').textContent = s.set.rounds; $('s-time').textContent = s.set.time + 's'; $('s-bots').textContent = s.set.bots ? t().on : t().off;
      document.querySelectorAll('#sets button').forEach(b => b.disabled = !isHost);
    }
    $('startbtn').classList.toggle('hidden', !(s.priv && isHost));
    $('startbtn').disabled = s.players.length < 2 && !s.set.bots;
    lobbyMsg();
  }
  function lobbyMsg() {
    const s = G.S; if (!s || s.phase !== 'lobby') return;
    const left = Math.max(0, Math.ceil((G.deadline - Date.now()) / 1000 * GAME.SPEED));
    const humans = s.players.filter(p => !p.bot).length;
    let m = '';
    if (s.offline) m = t().offlineGame;
    else if (!s.priv) m = humans >= 2 ? t().startsIn(left) : t().waitPlayers(left);
    else if (!G.isHost) m = t().waitHost;
    else if (s.players.length < 2 && !s.set.bots) m = t().needPlayers;
    else m = t().shareCode;
    $('lobbymsg').textContent = m;
  }
  $('sets').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !G.S) return;
    const k = b.dataset.s, d = +b.dataset.d, set = G.S.set;
    GAME.setRoom(k, k === 'bots' ? !set.bots : set[k] + d); SFX.click();
  });
  $('startbtn').addEventListener('click', () => { SFX.click(); GAME.startGame() });
  $('lobbyleave').addEventListener('click', () => { SFX.click(); GAME.leave() });
  $('share').addEventListener('click', async () => {
    const code = G.S && G.S.code; if (!code) return;
    const url = location.origin + location.pathname + '#join=' + code;
    const text = (lang === 'de' ? 'Spiel mit mir Squiggle Squad! Code: ' : 'Play Squiggle Squad with me! Code: ') + code;
    try { if (navigator.share) { await navigator.share({ title: 'Squiggle Squad', text, url }); return } } catch (e) { return }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast(lang === 'de' ? 'kopiert!' : 'copied!') } catch (e) { toast(code) }
  });

  // ---------- game table ----------
  const pal = $('pal');
  pal.innerHTML = PAL_ORDER.map(c => `<button data-c="${c}" style="background:${PALETTE[c]}" aria-label="${c}"></button>`).join('');
  $('sizes').innerHTML = SIZES.map((s, i) => `<button data-s="${s}" aria-label="size ${i + 1}"><i style="width:${[5, 9, 15, 24][i]}px;height:${[5, 9, 15, 24][i]}px"></i></button>`).join('');
  const REACT = ['👍', '😂', '🔥', '😮', '❤️'];
  $('reacts').innerHTML = REACT.map((e, i) => `<button data-e="${i}">${e}</button>`).join('');
  function toolsUi() {
    pal.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.c === G.pen.color));
    $('sizes').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.s === G.pen.size));
    $('tbtns').querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === G.pen.tool));
    $('cv').style.cursor = G.pen.on ? (G.pen.tool === 'fill' ? 'cell' : 'crosshair') : 'default';
  }
  pal.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.pen.color = b.dataset.c; if (G.pen.tool === 'eraser') G.pen.tool = 'brush'; toolsUi(); SFX.click() });
  $('sizes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.pen.size = +b.dataset.s; toolsUi(); SFX.click() });
  $('tbtns').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) G.pen.tool = b.dataset.tool;
    if (b.dataset.act === 'undo') G.pen.undo();
    if (b.dataset.act === 'clear') G.pen.clear();
    toolsUi(); SFX.click();
  });
  let lastRx = 0;
  $('reacts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || Date.now() - lastRx < 700) return;
    lastRx = Date.now(); GAME.react(+b.dataset.e); floatRx(G.me.id, +b.dataset.e); SFX.rx();
  });
  $('quit').addEventListener('click', () => { SFX.click(); GAME.leave() });
  $('say').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('msg').value.trim(); if (!v) return;
    lastGuess = v; GAME.guess(v); $('msg').value = '';
  });

  const who = id => G.S && G.S.players.find(p => p.id === id);
  const iAmDrawer = () => G.S && G.S.drawer === G.me.id;
  function nameHtml(p) { return `<b style="--who:${NAMEC[(p.av && p.av.c) | 0]}">${esc(p.name)}:</b> ` }
  function logLine(html, cls) {
    const log = $('log'), near = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; log.appendChild(d);
    while (log.children.length > 150) log.firstChild.remove();
    if (near || cls) log.scrollTop = log.scrollHeight;
  }
  function renderPlayers(s) {
    const list = s.players.slice().sort((a, b) => b.score - a.score || a.j - b.j);
    const ranks = new Map(list.map((p, i) => [p.id, i + 1]));
    const showGain = s.phase === 'reveal';
    $('players').innerHTML = s.players.map(p => {
      const cls = ['pl', p.id === G.me.id ? 'me' : '', p.ok ? 'ok' : '', s.drawer === p.id && (s.phase === 'draw' || s.phase === 'pick') ? 'drawing' : ''].join(' ');
      const badge = s.drawer === p.id && s.phase !== 'end' ? '<svg class="badge" viewBox="0 0 24 24"><path d="M4 20l2-6L16 4l4 4-10 10z" fill="#ffd42e" stroke="#222226" stroke-width="2" stroke-linejoin="round"/><path d="M4 20l2-6 4 4z" fill="#222226"/></svg>'
        : p.ok ? '<svg class="badge" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#9fda4f" stroke="#222226" stroke-width="2"/><path d="M7 12l3 3 7-7" fill="none" stroke="#222226" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
      return `<div class="${cls}"><span class="rk">${s.phase === 'lobby' ? '' : ranks.get(p.id)}</span>${avSvg(p.av)}<div class="nm"><div class="nl"><b>${esc(p.name)}</b>${p.bot ? '<i class="tag">' + t().bot + '</i>' : ''}</div><i>${p.score} ${t().points}</i></div>${badge}${p.gain && (showGain || p.ok) ? `<span class="gain">+${p.gain}</span>` : ''}</div>`;
    }).join('');
  }
  function renderTop(s) {
    const rt = s.round ? t().round(s.round, s.set.rounds) : '', sp = rt.lastIndexOf(' ');
    $('round').innerHTML = rt ? `<span class="round-long">${esc(rt.slice(0, sp + 1))}</span>${esc(rt.slice(sp + 1))}` : '';
    const hint = $('hint'), sub = $('hintsub');
    hint.classList.remove('draw');
    if (s.phase === 'draw' && iAmDrawer() && G.myWord) { hint.textContent = G.myWord; hint.classList.add('draw'); sub.textContent = t().youDraw }
    else if (s.phase === 'draw') {
      hint.textContent = s.hint.map(c => c === ' ' ? ' ' : c).join(' ');
      const parts = s.hint.join('').split(/[ ]+/).map(w => w.replace(/-/g, '').length);
      const d = who(s.drawer);
      sub.textContent = (parts.length > 1 ? parts.join(' + ') : t().letters(parts[0])) + (d ? ' · ' + t().drawing(d.name) : '');
    } else if ((s.phase === 'reveal' || s.phase === 'end') && s.word) { hint.textContent = s.word; sub.textContent = '' }
    else { hint.textContent = '· · ·'; const d = who(s.drawer); sub.textContent = s.phase === 'pick' && d ? t().choosing(d.name) : '' }
    $('msg').placeholder = s.phase === 'draw' && (iAmDrawer() || G.solved) ? t().chatHere : t().guessHere;
    fitHint();
  }
  function fitHint() { // shrink the word line until it fits
    const h = $('hint'); let f = 30; h.style.fontSize = f + 'px';
    while (h.scrollWidth > h.clientWidth + 1 && f > 13) { f -= 2; h.style.fontSize = f + 'px' }
  }
  function ov(html, cls = '') { const o = $('ov'); o.className = 'ov ' + cls; o.innerHTML = html; o.classList.remove('hidden') }
  const hideOv = () => $('ov').classList.add('hidden');
  let ovTimer = 0;
  function banner(html, dur) { clearTimeout(ovTimer); ov(html, 'banner'); if (dur) ovTimer = setTimeout(hideOv, dur) }
  function showPick() {
    const s = G.S; if (!s || s.phase !== 'pick' || !iAmDrawer() || !G.choices) return;
    clearTimeout(ovTimer);
    ov(`<h2>${esc(t().choose)}</h2><div class="choices">${G.choices.map((w, i) => `<button class="btn ${['yel', 'pink', 'cyan'][i]}" data-i="${i}">${esc(w)}</button>`).join('')}</div>`);
    $('ov').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { SFX.click(); ov('<h2>…</h2>'); GAME.choose(+b.dataset.i) });
  }
  function showChoosing(s) {
    const d = who(s.drawer); if (!d) return;
    const r = s.round && (s.order.length === s.players.length - 1) ? `<h3 class="dim">${esc(t().round(s.round, s.set.rounds))}</h3>` : '';
    clearTimeout(ovTimer);
    ov(`${r}${avSvg(d.av)}<h2>${esc(t().choosing(d.name))}</h2>`.replace('<svg ', '<svg style="width:90px;height:100px" '));
  }
  function showReveal(s) {
    const d = who(s.drawer);
    const gains = s.players.filter(p => p.gain).sort((a, b) => b.gain - a.gain);
    clearTimeout(ovTimer);
    ov(`<h3>${esc(t().wordWas())}</h3><div class="word">${esc(s.word || '?')}</div>` +
      `<div class="gains">${gains.length ? gains.map(p => `<span>${esc(p.name)} <b>+${p.gain}</b></span>`).join('') : esc(t().nobody)}</div>`, 'reveal');
  }
  function showPodium(s) {
    const top = s.players.slice().sort((a, b) => b.score - a.score).slice(0, 3);
    const H = Math.max(36, Math.min(100, $('cvwrap').clientHeight * 0.24)), A = Math.round(Math.min(64, H * 0.62));
    const order = [top[1], top[0], top[2]], hs = [0.7, 1, 0.5].map(f => Math.round(f * H)), cols = ['#c8c8c8', '#ffd42e', '#ff8b1f'], pos = [2, 1, 3];
    clearTimeout(ovTimer);
    ov(`<h2>${esc(t().gameOver)} ${top[0] ? esc(t().winner(top[0].name)) : ''}</h2><div class="podium">${order.map((p, i) => p ? `<div>${avSvg(p.av).replace('<svg ', `<svg style="width:${A}px;height:${Math.round(A * 1.15)}px" `)}<span>${esc(p.name)} · ${p.score}</span><div class="blk" style="height:${hs[i]}px;background:${cols[i]}">${pos[i]}</div></div>` : '').join('')}</div><p class="dim" style="margin:0">${esc(s.priv ? t().againPriv : t().again)}</p>`, 'end');
  }
  function floatRx(id, e) {
    const p = who(id), w = $('cvwrap'), el = document.createElement('div');
    el.className = 'float'; el.style.left = (10 + Math.random() * 70) + '%';
    el.innerHTML = `${REACT[e] || '👍'}<small>${esc(p ? p.name : '')}</small>`;
    w.appendChild(el); setTimeout(() => el.remove(), 2300);
  }
  function updateTools(s) {
    const draw = s.phase === 'draw' && iAmDrawer();
    const was = !$('tools').classList.contains('hidden'), wasR = !$('reacts').classList.contains('hidden');
    $('tools').classList.toggle('hidden', !draw);
    $('reacts').classList.toggle('hidden', !(s.phase === 'draw' && !iAmDrawer()));
    G.pen.on = draw;
    toolsUi();
    if (was !== draw || wasR !== !$('reacts').classList.contains('hidden')) layout();
  }
  function renderGame(prev, s) {
    const turnChanged = !prev || prev.turn !== s.turn, phaseChanged = !prev || prev.phase !== s.phase || turnChanged;
    renderPlayers(s); renderTop(s); updateTools(s);
    if (!phaseChanged) return;
    if (s.phase === 'pick') {
      SFX.turn();
      if (iAmDrawer()) { if (G.choices) showPick(); else ov('<h2>…</h2>') }
      else showChoosing(s);
    } else if (s.phase === 'draw') {
      hideOv();
      if (s.golden) { banner(`<h2 class="gold">⭐ ${esc(t().golden)}</h2>`, 2000); SFX.end() }
      if (iAmDrawer()) { G.pen.tool = 'brush'; if (!PALETTE[G.pen.color] || G.pen.color === 'w') G.pen.color = 'k'; toolsUi() }
      else if (!('ontouchstart' in window)) $('msg').focus({ preventScroll: true });
    } else if (s.phase === 'reveal') {
      showReveal(s);
      if (prev && prev.phase === 'draw') logLine(`${esc(t().wordWas())} <b>${esc(s.word || '?')}</b>`, 'sys');
    } else if (s.phase === 'end') {
      showPodium(s); SFX.end();
      const me = s.players.find(p => p.id === G.me.id);
      try { if (me && me.score > (+localStorage.getItem(BEST) || 0)) localStorage.setItem(BEST, me.score) } catch (e) {}
    }
  }

  // ---------- timer ----------
  setInterval(() => {
    const s = G.S; if (!s) return;
    const left = Math.max(0, Math.ceil((G.deadline - Date.now()) / 1000 * GAME.SPEED));
    if (screen === 'lobby') { lobbyMsg(); return }
    if (screen !== 'game') return;
    const show = s.phase === 'draw' || s.phase === 'pick';
    $('timer').textContent = show ? left : '–';
    $('timer').classList.toggle('low', s.phase === 'draw' && left <= 10);
    if (s.phase === 'draw' && left <= 5 && left > 0 && left !== lastTick) { lastTick = left; SFX.tick() }
  }, 200);

  // ---------- what the game tells us ----------
  const UI = {
    net(up) { homeStatus() },
    ads() { if (screen === 'home') homeStatus() },
    finding,
    joined() { $('log').innerHTML = ''; logLine(esc(t().publicNote), 'sys'); if (G.S) UI.state(null, G.S) },
    left() { G.board.reset(); G.pen.on = false; hideOv(); show('home'); homeStatus() },
    state(prev, s) {
      if (!G.joined) return;
      if (s.phase === 'lobby') {
        show('lobby'); renderLobby(s);
        if (prev && s.players.length > prev.players.length && prev.phase === 'lobby') SFX.pop();
      } else {
        const from = screen;
        show('game');
        renderGame(from === 'game' ? prev : null, s);
      }
    },
    chat(id, x, so) {
      const p = who(id); if (!p) return;
      const s = G.S;
      if (so && s.phase === 'draw' && !G.solved && !iAmDrawer()) return;
      logLine(nameHtml(p) + esc(x), so ? 'so' : '');
      if (id !== G.me.id && p.bot) SFX.click();
    },
    sys(m) {
      const k = m.k, n = esc(m.n || '');
      if (k === 'join') { logLine(esc(t().joined(m.n)), 'sys'); SFX.pop() }
      else if (k === 'left') logLine(esc(t().left(m.n)), 'sys');
      else if (k === 'swap') { logLine(esc(t().botReplaced(m.b, m.n)), 'sys'); SFX.pop() }
      else if (k === 'host') logLine(esc(t().newHost(m.n)), 'sys');
    },
    solved(id, pts) {
      const p = who(id); if (!p) return;
      if (id === G.me.id) { logLine(esc(t().youGuessed(lastGuess)) + ` +${pts}`, 'good'); SFX.ding(); $('msg').placeholder = t().chatHere }
      else { logLine(esc(t().guessed(p.name)), 'good'); SFX.blip() }
    },
    reaction(id, e) { floatRx(id, e); SFX.rx() },
    choices() { showPick() },
    myWord() { if (G.S) renderTop(G.S) },
    close(g) { logLine(esc(t().close(g)), 'warn'); SFX.close() },
    nope() { logLine(lang === 'de' ? 'psst, nicht verraten! 🤫' : 'psst, no spoilers! 🤫', 'warn') },
    setLang(l) { setLang(l) },
  };

  // ---------- go ----------
  applyLang(); drawMe(); muteIcon(); layout();
  const board = new Board($('cv')), pen = new Pen(board, null);
  GAME.start({ ui: UI, board, pen });
  homeStatus();
  const jm = /#join=([A-Za-z]{4})/.exec(location.hash);
  if (jm) { $('code').value = jm[1].toUpperCase(); history.replaceState(null, '', location.pathname + location.search); setTimeout(joinCode, 300) }
  if (GAME.DEBUG) window.sq = { GAME, G, UI, board, pen, DOODLE, WORDS, avSvg };
})();
