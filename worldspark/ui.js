'use strict';
// ===== Worldspark UI: touch controls, panels, sound, saving, main loop =====
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = n => n >= 10000 ? (n / 1000).toFixed(0) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(Math.round(n));

// ---------------- sound (tiny synth, shared mute with the other games) ----------------
const Snd = {
  ac: null, muted: false, last: {},
  init() { try { this.muted = localStorage.getItem('kgames.mute') === '1' } catch (e) {} },
  ctx() { if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) {} } if (this.ac && this.ac.state === 'suspended') this.ac.resume(); return this.ac },
  tone(f, t0, d, type, vol, f2) {
    const a = this.ac, o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, a.currentTime + t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t0 + d);
    g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(vol, a.currentTime + t0 + .015); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t0 + d);
    o.connect(g); g.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + d + .05);
  },
  noise(t0, d, vol, lp, hp) {
    const a = this.ac, n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 1200;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f); if (hp) { const h = a.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; f.connect(h); h.connect(g) } else f.connect(g);
    g.connect(a.destination); s.start(a.currentTime + t0);
  },
  play(n) {
    if (this.muted) return;
    const now = performance.now(); if (this.last[n] && now - this.last[n] < 90) return; this.last[n] = now;
    const a = this.ctx(); if (!a) return;
    switch (n) {
      case 'pop': this.tone(520 + Math.random() * 200, 0, .09, 'sine', .12, 900); break;
      case 'tap': this.tone(700, 0, .05, 'triangle', .06); break;
      case 'chime': [784, 988, 1175].forEach((f, k) => this.tone(f, k * .07, .5, 'sine', .08)); break;
      case 'era': [523, 659, 784, 1047].forEach((f, k) => this.tone(f, k * .11, .9, 'triangle', .09)); break;
      case 'horn': this.tone(196, 0, .7, 'sawtooth', .05, 185); this.tone(147, .05, .8, 'sawtooth', .04); break;
      case 'bell': [880, 1320].forEach((f, k) => this.tone(f, k * .12, 1.2, 'sine', .08)); break;
      case 'fire': this.noise(0, .5, .12, 900, 200); break;
      case 'rain': this.noise(0, 1.2, .08, 4000, 1500); break;
      case 'thunder': this.noise(0, 1.1, .35, 500); this.tone(60, 0, .8, 'sine', .2, 35); break;
      case 'boom': this.noise(0, 1.2, .4, 400); this.tone(70, 0, .9, 'sine', .3, 30); break;
      case 'quake': this.noise(0, 1.6, .3, 180); break;
      case 'whoosh': this.noise(0, .9, .15, 2500, 400); break;
      case 'wind': this.noise(0, 1.5, .14, 1200, 300); break;
      case 'plague': this.tone(220, 0, .5, 'triangle', .07, 160); break;
      case 'curse': this.tone(330, 0, .5, 'square', .04, 160); break;
      case 'coins': [1320, 1580, 1760].forEach((f, k) => this.tone(f, k * .06, .2, 'square', .03)); break;
      case 'crown': [392, 523, 659, 784].forEach((f, k) => this.tone(f, k * .09, .6, 'triangle', .08)); break;
    }
  },
};

// ---------------- icons ----------------
const IC = {
  look: '<svg viewBox="0 0 40 40"><circle cx="17" cy="17" r="9" fill="none" stroke="#6ff0d6" stroke-width="4"/><path d="M24 24l8 8" stroke="#6ff0d6" stroke-width="5" stroke-linecap="round"/></svg>',
  raise: '<svg viewBox="0 0 40 40"><path d="M3 33c6-14 12-18 17-18s11 4 17 18z" fill="#a8885a"/><path d="M12 33c4-8 6-10 8-10s5 2 8 10z" fill="#c6a674"/><path d="M20 4v11M14 9l6-6 6 6" fill="none" stroke="#ffd34a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lower: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="29" rx="16" ry="7" fill="#3a88b0"/><ellipse cx="20" cy="28" rx="10" ry="3.6" fill="#6ac0de"/><path d="M20 3v14M14 11l6 6 6-6" fill="none" stroke="#6ff0d6" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  meadow: '<svg viewBox="0 0 40 40"><path d="M2 34c8-12 16-14 22-12s10 6 14 12z" fill="#7ab052"/><path d="M8 34c6-8 12-9 16-8" fill="none" stroke="#a6d878" stroke-width="3"/><path d="M28 18l1-5 1 5M32 20l1-4 1 4M12 24l1-5 1 5" stroke="#a6d878" stroke-width="2" fill="none"/><circle cx="30" cy="9" r="4" fill="#ffd34a"/></svg>',
  trees: '<svg viewBox="0 0 40 40"><rect x="11" y="24" width="4" height="10" rx="1" fill="#7a5232"/><circle cx="13" cy="19" r="9" fill="#4f8f42"/><circle cx="10" cy="16" r="4" fill="#78b460"/><rect x="26" y="26" width="4" height="8" rx="1" fill="#7a5232"/><circle cx="28" cy="22" r="7.5" fill="#3f7a38"/><circle cx="26" cy="19" r="3.4" fill="#6aa85a"/></svg>',
  desert: '<svg viewBox="0 0 40 40"><path d="M0 34c8-10 18-12 26-8s12 8 14 8z" fill="#e8c27e"/><path d="M14 34c6-6 14-6 20-2" fill="none" stroke="#d2a660" stroke-width="2"/><rect x="24" y="8" width="5" height="20" rx="2.5" fill="#5f9a56"/><rect x="18" y="13" width="4" height="9" rx="2" fill="#5f9a56"/><rect x="31" y="11" width="4" height="8" rx="2" fill="#5f9a56"/><path d="M20 21h5M28 18h5" stroke="#5f9a56" stroke-width="3"/></svg>',
  snow: '<svg viewBox="0 0 40 40"><path d="M2 35c8-10 16-12 24-8s10 6 12 8z" fill="#e8f0f6"/><g stroke="#bfe8ff" stroke-width="2.6" stroke-linecap="round"><path d="M20 4v20M11 9l18 10M29 9L11 19"/></g></svg>',
  mount: '<svg viewBox="0 0 40 40"><path d="M2 35L15 10l7 11 4-6 12 20z" fill="#8a8278"/><path d="M15 10l-4 8 4-2 3 3 2-3z" fill="#f2f6fa"/><path d="M26 15l-2 4 2-1 2 2z" fill="#f2f6fa"/><path d="M15 10l7 11 4-6 12 20H22z" fill="#6e665e"/></svg>',
  sea: '<svg viewBox="0 0 40 40"><path d="M2 16c5-5 9-5 14 0s9 5 14 0 6-4 8-2v22H2z" fill="#3a88b0"/><path d="M2 25c5-4 9-4 14 0s9 4 14 0 6-3 8-1" fill="none" stroke="#9adcf2" stroke-width="2.6" stroke-linecap="round"/></svg>',
  rain: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="14" rx="14" ry="8" fill="#8a96a8"/><ellipse cx="14" cy="12" rx="7" ry="6" fill="#a8b4c4"/><g stroke="#6ac0f2" stroke-width="2.6" stroke-linecap="round"><path d="M12 25l-2 6M20 25l-2 7M28 25l-2 6"/></g></svg>',
  fire: '<svg viewBox="0 0 40 40"><path d="M20 3c2 8 12 11 12 22a12 12 0 0 1-24 0c0-6 4-9 5-14 2 4 3 6 5 6-1-5 0-10 2-14z" fill="#ff7a2a"/><path d="M20 18c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3z" fill="#ffd24a"/></svg>',
  bolt: '<svg viewBox="0 0 40 40"><path d="M23 2L8 22h10l-4 16 18-22H21z" fill="#ffe14a" stroke="#c89a10" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  meteor: '<svg viewBox="0 0 40 40"><path d="M36 4L14 20" stroke="#ffb05a" stroke-width="6" stroke-linecap="round" opacity=".6"/><path d="M30 6L14 18" stroke="#ffe2a0" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="26" r="9" fill="#8a6a5a"/><circle cx="10" cy="24" r="2.5" fill="#6a4a3e"/><circle cx="16" cy="29" r="2" fill="#6a4a3e"/></svg>',
  quake: '<svg viewBox="0 0 40 40"><path d="M2 26h36v10H2z" fill="#a8885a"/><path d="M20 26l-3 4 4 2-3 4" fill="none" stroke="#3a2a20" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 16l5-5 5 8 5-10 5 9 5-6 4 4" fill="none" stroke="#ff9a5a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tornado: '<svg viewBox="0 0 40 40" fill="none" stroke="#c8d0dc" stroke-width="3.2" stroke-linecap="round"><path d="M6 7h28M9 13h22M12 19h16M15 25h10M18 31h5M19 36h2"/></svg>',
  volcano: '<svg viewBox="0 0 40 40"><path d="M2 36l12-18h12l12 18z" fill="#6e5a50"/><path d="M14 18h12l-3 5h-6z" fill="#ff7a2a"/><path d="M17 18l-2 8M23 18l2 9" stroke="#ff7a2a" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="9" r="4" fill="#7a7078"/><circle cx="23" cy="6" r="5" fill="#8a8088"/><circle cx="20" cy="12" r="2.5" fill="#ffb05a"/></svg>',
  plague: '<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="10" fill="#8cc63e"/><g fill="#8cc63e"><circle cx="20" cy="6" r="3"/><circle cx="34" cy="16" r="3"/><circle cx="30" cy="34" r="3"/><circle cx="9" cy="33" r="3"/><circle cx="6" cy="15" r="3"/></g><g stroke="#8cc63e" stroke-width="2.4"><path d="M20 9v4M31 17l-3 1M28 32l-2-3M11 31l2-3M9 16l3 1"/></g><circle cx="17" cy="19" r="2.5" fill="#4a7a20"/><circle cx="23" cy="24" r="2" fill="#4a7a20"/></svg>',
  bless: '<svg viewBox="0 0 40 40"><path d="M20 3l4 12 13 1-10 8 4 13-11-8-11 8 4-13L3 16l13-1z" fill="#ffd34a"/><circle cx="20" cy="20" r="4" fill="#fff6c8"/></svg>',
  curse: '<svg viewBox="0 0 40 40" fill="none" stroke="#b070ff" stroke-width="3.4" stroke-linecap="round"><path d="M20 20a4 4 0 1 1 4-4 8 8 0 1 1-8-8 12 12 0 1 1-12 12"/></svg>',
  heal: '<svg viewBox="0 0 40 40"><path d="M20 35S5 26 5 15a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11-15 20-15 20z" fill="#ff7a8a"/><path d="M20 13v12M14 19h12" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>',
  hero: '<svg viewBox="0 0 40 40"><path d="M8 30c-4-6-4-14 0-20M32 30c4-6 4-14 0-20" fill="none" stroke="#7ab052" stroke-width="3" stroke-linecap="round"/><path d="M20 7l3.5 8 8.5.6-6.5 5.4 2 8.4L20 25l-7.5 4.4 2-8.4L8 15.6l8.5-.6z" fill="#ffd34a"/></svg>',
  mad: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#7a4ab0"/><path d="M12 14l6 3M28 14l-6 3" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="15" cy="19" r="2.4" fill="#ff5a5a"/><circle cx="25" cy="19" r="2.4" fill="#ff5a5a"/><path d="M12 28c3-3 5 0 8-2s5 1 8-1" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  immortal: '<svg viewBox="0 0 40 40" fill="none" stroke="#ffd34a" stroke-width="4" stroke-linecap="round"><path d="M20 20c-4-6-12-6-12 0s8 6 12 0 12-6 12 0-8 6-12 0z"/></svg>',
  boom: '<svg viewBox="0 0 40 40"><circle cx="20" cy="17" r="9" fill="#f1c29a"/><path d="M11 30c2-5 16-5 18 0v4H11z" fill="#ff9ab0"/><circle cx="17" cy="16" r="1.4" fill="#2b2420"/><circle cx="23" cy="16" r="1.4" fill="#2b2420"/><path d="M17 20q3 2 6 0" stroke="#c96a5a" stroke-width="1.6" fill="none"/><path d="M33 6c-2-3-6-1-4 2l4 4 4-4c2-3-2-5-4-2z" fill="#ff6a8a"/></svg>',
  bounty: '<svg viewBox="0 0 40 40"><path d="M10 14c-6 8-6 22 10 22s16-14 10-22z" fill="#c9a060"/><path d="M14 14l-2-7h16l-2 7z" fill="#a8864a"/><path d="M13 14h14" stroke="#7a5a32" stroke-width="2.4"/><circle cx="20" cy="25" r="5" fill="#ffd34a"/><path d="M20 22v6" stroke="#c89a10" stroke-width="1.6"/></svg>',
  inspire: '<svg viewBox="0 0 40 40"><path d="M20 4a11 11 0 0 0-6 20v5h12v-5a11 11 0 0 0-6-20z" fill="#ffe14a"/><rect x="14" y="30" width="12" height="3" rx="1.5" fill="#9aa6b2"/><rect x="15" y="34" width="10" height="3" rx="1.5" fill="#9aa6b2"/><path d="M17 22l3-6 3 6" stroke="#c89a10" stroke-width="1.8" fill="none"/></svg>',
  gift: '<svg viewBox="0 0 40 40"><path d="M10 22l10-10 10 10" fill="none" stroke="#6ff0d6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 32l10-10 10 10" fill="none" stroke="#ffd34a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="6" r="3" fill="#fff"/></svg>',
  prophet: '<svg viewBox="0 0 40 40"><circle cx="20" cy="12" r="8" fill="#ffd34a" opacity=".35"/><circle cx="20" cy="12" r="4.5" fill="#fff1b0"/><path d="M10 36c0-8 4-14 10-14s10 6 10 14z" fill="#e8d6a8"/><path d="M20 22v14" stroke="#c8b080" stroke-width="2"/></svg>',
  tongue: '<svg viewBox="0 0 40 40"><path d="M5 8h24a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H16l-7 6v-6H5a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill="#6ff0d6"/><path d="M8 15h14M8 20h9" stroke="#0e3a32" stroke-width="2.6" stroke-linecap="round"/><path d="M30 18h5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-1v4l-5-4h-4" fill="#ffd34a"/></svg>',
  discord: '<svg viewBox="0 0 40 40" stroke-linecap="round"><path d="M8 8l24 24M32 8L8 32" stroke="#e8eef4" stroke-width="4"/><path d="M6 27l7 7M34 27l-7 7" stroke="#e2453c" stroke-width="4"/></svg>',
  harmony: '<svg viewBox="0 0 40 40"><path d="M6 22c4-10 14-12 22-8l6-4-2 7c2 8-6 16-16 14-4-1-8-4-10-9z" fill="#f2f6fa"/><path d="M14 22c4 2 9 2 13-1" stroke="#b8c4d0" stroke-width="2" fill="none"/><circle cx="29" cy="15" r="1.4" fill="#2a2a30"/><path d="M8 30c-2 3-2 5 0 6" stroke="#7ab052" stroke-width="2.4" fill="none"/></svg>',
  rebel: '<svg viewBox="0 0 40 40"><path d="M10 36V5" stroke="#d8c8a8" stroke-width="3" stroke-linecap="round"/><path d="M11 6h20l-4 6 4 6H11z" fill="#e2453c"/><path d="M17 12l3-3 3 3-3 3z" fill="#ffd34a"/></svg>',
};
// new power icons (hand-inked in the dock by a CSS outline)
Object.assign(IC, {
  forge: '<svg viewBox="0 0 40 40"><path d="M5 16h24c0 4-4 6-8 6v5h5v6H11v-6h5v-5c-6 0-10-2-11-6z" fill="#8a96a3"/><path d="M5 16h24v3H6z" fill="#b8c2cc"/><path d="M27 4l8 8-3 3-8-8z" fill="#7a5232"/><path d="M24 7l5-5 5 5-5 5z" fill="#5a646e"/><path d="M12 9l2-4M16 10l1-5M9 12l-3-2" stroke="#e8b83a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  arm: '<svg viewBox="0 0 40 40"><path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z" fill="#3f7fa0"/><path d="M20 4l13 5v9c0 9-6 15-13 18z" fill="#2f6280"/><path d="M20 11v17M13 18h14" stroke="#e8b83a" stroke-width="3.4" stroke-linecap="round"/></svg>',
  bandits: '<svg viewBox="0 0 40 40"><path d="M20 4C10 4 7 14 7 22v12h26V22c0-8-3-18-13-18z" fill="#5e4a40"/><path d="M11 23h18v7H11z" fill="#8a2e2a"/><circle cx="15" cy="18" r="2.2" fill="#f3e9d2"/><circle cx="25" cy="18" r="2.2" fill="#f3e9d2"/><path d="M11 30l4 4 4-4 4 4 4-4" fill="none" stroke="#5a1e1a" stroke-width="1.6"/></svg>',
  ep_calm: '<svg viewBox="0 0 40 40"><circle cx="20" cy="17" r="8" fill="#f2c45a"/><path d="M3 27c5-3 9-3 14 0s9 3 14 0 6-2 6-2v11H3z" fill="#6ab0c8"/><path d="M5 31c4-2 8-2 12 0s8 2 12 0" fill="none" stroke="#d8eef4" stroke-width="2" stroke-linecap="round"/></svg>',
  ep_bloom: '<svg viewBox="0 0 40 40"><path d="M20 36V20" stroke="#4f8a3a" stroke-width="3"/><path d="M20 28c-6 0-9-4-9-7 5 0 9 3 9 7zM20 26c5 0 8-3 8-6-4 0-8 2-8 6z" fill="#6aa84a"/><g fill="#e87a9a"><circle cx="20" cy="9" r="4.5"/><circle cx="14" cy="14" r="4.5"/><circle cx="26" cy="14" r="4.5"/><circle cx="16" cy="20" r="4"/><circle cx="24" cy="20" r="4"/></g><circle cx="20" cy="15" r="3.5" fill="#f2c45a"/></svg>',
  ep_night: '<svg viewBox="0 0 40 40"><path d="M26 5a14 14 0 1 0 9 23A12 12 0 0 1 26 5z" fill="#e8dcae"/><g fill="#f3e9d2"><circle cx="9" cy="9" r="1.8"/><circle cx="15" cy="5" r="1.3"/><circle cx="6" cy="18" r="1.3"/></g></svg>',
  ep_frost: '<svg viewBox="0 0 40 40" stroke="#4a86b8" stroke-width="3.2" stroke-linecap="round"><path d="M20 4v32M6 12l28 16M34 12L6 28"/><path d="M15 6l5 4 5-4M15 34l5-4 5 4M5 17l6 0-3-5M35 23l-6 0 3 5M5 23l6 0-3 5M35 17l-6 0 3-5" fill="none" stroke-width="2.4"/></svg>',
  ep_scorch: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#f2a03a"/><g stroke="#e0782a" stroke-width="3" stroke-linecap="round"><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.5 3.5M28.5 28.5L32 32M32 8l-3.5 3.5M11.5 28.5L8 32"/></g></svg>',
  ep_storm: '<svg viewBox="0 0 40 40"><path d="M10 22a7 7 0 0 1 1-14 9 9 0 0 1 17 2 6 6 0 0 1 1 12z" fill="#8a9ab0"/><path d="M21 21l-5 8h5l-3 8 9-11h-5l3-5z" fill="#f2d24a"/></svg>',
  ep_redmoon: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#c8452e"/><circle cx="14" cy="15" r="3.5" fill="#9a2e22"/><circle cx="25" cy="24" r="4.5" fill="#9a2e22"/><circle cx="23" cy="12" r="2" fill="#9a2e22"/></svg>',
  ep_ash: '<svg viewBox="0 0 40 40"><path d="M3 36l11-16h12l11 16z" fill="#7a6a62"/><path d="M14 20h12l-3 4h-6z" fill="#e0782a"/><g fill="#8a8078"><circle cx="15" cy="10" r="4.5"/><circle cx="23" cy="7" r="5.5"/><circle cx="29" cy="12" r="3.5"/></g></svg>',
});
for (const k in IC) IC[k] = IC[k].replace(/#6ff0d6/g, '#3f9a8a').replace(/#ffd34a/g, '#e8b83a').replace(/#ff7a8a/g, '#d8606a').replace(/#b070ff/g, '#8a5ac8');
// small inked event icons (history, toasts) instead of emoji
const EVS = {
  spark: '<path d="M10 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#e8b83a"/>',
  crown: '<path d="M3 15V6l4 4 3-6 3 6 4-4v9z" fill="#e8b83a"/>',
  war: '<path d="M4 4l11 11M16 4L5 15M3 13l4 4M17 13l-4 4"/>',
  peace: '<path d="M4 17C8 12 12 8 17 4"/><path d="M8 12c-2-1-3-3-2-5 2 0 3 2 2 5zM11 9c2 1 4 0 5-2-2-1-4 0-5 2zM12 7c-1-2 0-4 2-5 1 2 0 4-2 5z" fill="#7cae5a"/>',
  ally: '<circle cx="7.5" cy="10" r="4.5" fill="#e8d2a8"/><circle cx="12.5" cy="10" r="4.5"/>',
  sword: '<path d="M14 3h3v3L8 15l-3-3z" fill="#c9d3de"/><path d="M4 11l5 5M3 17l2-2"/>',
  tech: '<path d="M10 2a5.5 5.5 0 0 0-3 10v2h6v-2a5.5 5.5 0 0 0-3-10z" fill="#ffe08a"/><path d="M8 17h4"/>',
  era: '<path d="M5.5 15a4.5 4.5 0 0 1 9 0z" fill="#f2b33d"/><path d="M3 15h14M10 4v3M4.5 7l2 2M15.5 7l-2 2"/>',
  faith: '<path d="M10 2c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#ffd77a"/><path d="M7 18h6"/>',
  art: '<path d="M10 3a7 7 0 1 0 0 14c1.5 0 1.5-1.5.7-2.5-.8-1 0-2.5 1.3-2.5H15a3 3 0 0 0 2-3c0-3.5-3-6-7-6z" fill="#e8d2a8"/><circle cx="7" cy="8" r="1.2" fill="#c8452e"/><circle cx="10.5" cy="6.5" r="1.2" fill="#3f7fa0"/><circle cx="6.5" cy="11.5" r="1.2" fill="#7cae5a"/>',
  culture: '<path d="M4 4h12v5a6 6 0 0 1-12 0z" fill="#efe6cf"/><path d="M7 8h2M11 8h2M8 12q2 1.5 4 0"/>',
  lang: '<path d="M3 4h14v9H9l-4 3v-3H3z" fill="#bfe0d8"/><path d="M6 7.5h8M6 10h5"/>',
  rebel: '<path d="M5 18V3"/><path d="M5 4h10l-3 3.5 3 3.5H5" fill="#c8452e"/>',
  flag: '<path d="M5 18V3"/><path d="M5 4h10l-3 3.5 3 3.5H5" fill="#3f7fa0"/>',
  ruin: '<path d="M6 17V8l2-2 1 2 2-2 1 1v10z" fill="#cfc4b0"/><path d="M3 17h14"/>',
  skull: '<path d="M10 3a6 6 0 0 0-6 6c0 2 1 3 2 4v3h8v-3c1-1 2-2 2-4a6 6 0 0 0-6-6z" fill="#efe6cf"/><circle cx="7.6" cy="9.5" r="1.3" fill="#2b2018"/><circle cx="12.4" cy="9.5" r="1.3" fill="#2b2018"/>',
  star: '<path d="M10 2.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.2L10 13.8l-4.6 2.7 1.1-5.2L2.6 7.8l5.2-.5z" fill="#e8b83a"/>',
  wonder: '<path d="M2 8l8-5 8 5z" fill="#e8d2a8"/><path d="M4 9v6M8 9v6M12 9v6M16 9v6M2 17h16"/>',
  rocket: '<path d="M10 2c3 3 3.5 7 2.5 11h-5C6.5 9 7 5 10 2z" fill="#eef3f8"/><path d="M7.5 13l-2.5 3h3M12.5 13l2.5 3h-3"/><path d="M9 15.5l1 3 1-3" fill="#f2a03a"/>',
  quake: '<path d="M2 10h3l2-5 3 10 2-7 2 4h4"/>',
  volcano: '<path d="M2 17l5-9h6l5 9z" fill="#8a7064"/><path d="M8.5 8l1.5-3 1.5 3" fill="#f2a03a"/>',
  meteor: '<circle cx="7" cy="13" r="4" fill="#8a7064"/><path d="M10 10l7-7M10 13l5-3M7 9.5l3-6"/>',
  plague: '<circle cx="10" cy="10" r="4.5" fill="#8cc63e"/><path d="M10 2.5v3M10 14.5v3M2.5 10h3M14.5 10h3M4.7 4.7l2.1 2.1M13.2 13.2l2.1 2.1M15.3 4.7l-2.1 2.1M4.7 15.3l2.1-2.1"/>',
  fire: '<path d="M10 2c1 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5C8 7 8.5 8 9.5 8 9 6 9 4 10 2z" fill="#f2a03a"/>',
  forge: '<path d="M2 7h13c0 2-2 3-4 3v3h3v3H6v-3h3v-3C5 10 3 9 2 7z" fill="#8a96a3"/><path d="M14 2l4 4M15 5l-2 2" />',
  epoch: '<path d="M5 2h10M5 18h10M6 2c0 5 8 5 8 8s-8 3-8 8M14 2c0 5-8 5-8 8s8 3 8 8"/><path d="M7.5 16.5h5L10 13z" fill="#e8b83a"/>',
  outlaw: '<path d="M10 2c-5 0-7 5-7 10v5h14v-5c0-5-2-10-7-10z" fill="#5e4a40"/><path d="M6 12h8v3H6z" fill="#8a2e2a"/><circle cx="8" cy="9.5" r="1" fill="#f3e9d2" stroke="none"/><circle cx="12" cy="9.5" r="1" fill="#f3e9d2" stroke="none"/>',
  town: '<path d="M2 17V10l4-4 4 4v7zM10 17v-5l4-4 4 4v5z" fill="#e8d2a8"/><path d="M5 17v-3h2v3"/>',
  food: '<path d="M10 18V6"/><path d="M10 6c-2-1-2-3 0-4 2 1 2 3 0 4zM10 10c-3 0-4-2-4-3 2 0 4 1 4 3zM10 10c3 0 4-2 4-3-2 0-4 1-4 3zM10 14c-3 0-4-2-4-3 2 0 4 1 4 3zM10 14c3 0 4-2 4-3-2 0-4 1-4 3z" fill="#e0b040"/>',
  wood: '<rect x="2" y="7" width="14" height="7" rx="3.5" fill="#9a6a3e"/><ellipse cx="15.5" cy="10.5" rx="2.5" ry="3.5" fill="#d8b070"/>',
  stone: '<path d="M3 15l2-6 5-3 5 2 2 7z" fill="#a8a096"/><path d="M8 9l2 3"/>',
  coin: '<circle cx="10" cy="10" r="6.5" fill="#e8b83a"/><path d="M10 6.5v7"/>',
  shell: '<path d="M3.5 14.5Q10 1 16.5 14.5Z" fill="#f0c8b0"/><path d="M10 5.5v8.5M7 8l1.6 6M13 8l-1.6 6"/>',
  people: '<circle cx="10" cy="6" r="3" fill="#f1c29a"/><path d="M4 18c0-5 3-7 6-7s6 2 6 7z" fill="#5b7bb0"/>',
  dot: '<circle cx="10" cy="10" r="2.5" fill="#2b2018"/>',
};
// job names that fit the age: Stone and Copper Age priests are shamans
const jobName = (j, k) => j === 'priest' && (!k || k.era < 2) ? tr('Shaman', 'Schamane') : (JOBS[j] || JOBS.wanderer).name;
const evIc = ic => `<svg class="evi" viewBox="0 0 20 20">${EVS[ic] || EVS.dot}</svg>`;
const EV_SND = {war: 'horn', peace: 'bell', era: 'era', faith: 'chime', rebel: 'horn', crown: 'crown', wonder: 'era', rocket: 'era', epoch: 'era', forge: 'chime', outlaw: 'horn'};

// portraits (drawn once with the vector art)
const Port = {
  cache: new Map(),
  person(ri, cloth, o = {}) {
    const key = ri + cloth + JSON.stringify(o);
    if (this.cache.has(key)) return this.cache.get(key);
    const c = mkCanvas(128, 128), g = c.getContext('2d');
    g.translate(64, 118); g.scale(130, 130); g.lineJoin = 'round'; g.lineCap = 'round';
    drawPerson(g, ri, Object.assign({cloth}, o));
    inkLine(c, 3);
    const url = c.toDataURL(); this.cache.set(key, url); return url;
  },
  // draw something, measure it, then draw it again so it fills a square icon
  fit(fn, S0 = 96) {
    const N = 240, T = mkCanvas(N, N), tg = T.getContext('2d');
    tg.translate(N / 2, N / 2); tg.scale(100, 100); tg.lineJoin = tg.lineCap = 'round'; fn(tg);
    const d = tg.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    const c = mkCanvas(S0, S0), g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
    if (x1 >= 0) {
      const w = (x1 - x0 + 1) / 100, h = (y1 - y0 + 1) / 100, cx = (x0 + x1 + 1) / 200 - N / 200, cy = (y0 + y1 + 1) / 200 - N / 200;
      const s = Math.min(S0 * .8 / w, S0 * .8 / h, S0 * 2.4);
      g.translate(S0 / 2 - cx * s, S0 / 2 - cy * s); g.scale(s, s); fn(g);
    }
    inkLine(c, 2);
    return c;
  },
  // an item's picture: weapons, tools, armour, helmets, charms
  item(it) {
    const K = Gear.K(it); if (!K) return '';
    const leg = Gear.q(it) === 4 ? 1 : 0, mc = K.fixed || K.slot === 'a' || K.slot === 'h' ? '' : MATS[Gear.mat(it)].col;
    const key = 'it' + Gear.kind(it) + mc + leg; let u = this.cache.get(key); if (u) return u;
    const c = this.fit(g => {
      if (K.slot === 'w' || K.slot === 't') drawItem(g, K.art, 0, 0, mc, leg);
      else if (K.slot === 'a') { g.fillStyle = '#b8a888'; g.beginPath(); g.roundRect(-.12, -.42, .24, .27, .08); g.fill(); drawArmour(g, K.art, -.12, .24, '#b8a888') }
      else if (K.slot === 'h') { g.fillStyle = '#e0c8a8'; g.beginPath(); g.arc(0, 0, .12, 0, 7); g.fill(); drawHelm(g, K.art, 0, .12) }
      else drawCharm(g, K.art, mc);
    });
    u = c.toDataURL(); this.cache.set(key, u); return u;
  },
  // a realm's banner: its colour, a pattern and a sign
  bannerCanvas(k) {
    const f = k.flag || (k.flag = {p: k.id % 6, s: SYMBOLS[(k.id * 7 + k.race) % SYMBOLS.length], l: (k.id >> 2) % 2});
    const key = 'bn' + k.col + f.p + f.s + f.l; let c = this.cache.get(key); if (c) return c;
    c = mkCanvas(96, 128); const g = c.getContext('2d');
    const col = k.col, c2 = f.l ? '#f4ead6' : shade(col, .45), sign = f.l ? shade(col, .45) : '#f4ead6';
    const cloth = () => { g.beginPath(); g.moveTo(14, 16); g.lineTo(82, 16); g.lineTo(82, 118); g.lineTo(48, 98); g.lineTo(14, 118); g.closePath() };
    g.lineJoin = 'round';
    g.save(); cloth(); g.clip();
    g.fillStyle = col; g.fillRect(0, 0, 96, 128);
    g.fillStyle = c2;
    if (f.p === 1) g.fillRect(0, 44, 96, 22);
    else if (f.p === 2) g.fillRect(48, 0, 48, 128);
    else if (f.p === 3) { g.beginPath(); g.moveTo(14, 70); g.lineTo(48, 50); g.lineTo(82, 70); g.lineTo(82, 86); g.lineTo(48, 66); g.lineTo(14, 86); g.fill() }
    else if (f.p === 4) { g.beginPath(); g.moveTo(14, 16); g.lineTo(34, 16); g.lineTo(82, 100); g.lineTo(82, 118); g.lineTo(70, 118); g.lineTo(14, 36); g.fill() }
    else if (f.p === 5) { g.lineWidth = 9; cloth(); g.strokeStyle = c2; g.stroke() }
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(62, 0, 34, 128);
    g.restore();
    drawSymbol(g, f.s, 48, f.p === 1 ? 82 : 56, 17, f.p === 2 ? '#f4ead6' : sign);
    if (f.p === 2) { g.save(); g.beginPath(); g.rect(14, 0, 34, 128); g.clip(); drawSymbol(g, f.s, 48, 56, 17, c2); g.restore() }
    cloth(); g.lineWidth = 4; g.strokeStyle = '#2b2018'; g.stroke();
    g.fillStyle = '#c9a25a'; g.beginPath(); g.roundRect(6, 9, 84, 9, 4); g.fill(); g.fillStyle = '#8a6a32'; g.beginPath(); g.arc(8, 13, 5, 0, 7); g.arc(88, 13, 5, 0, 7); g.fill();
    this.cache.set(key, c); return c;
  },
  banner(k) { const key = 'bnu' + k.col + JSON.stringify(k.flag || 0); let u = this.cache.get(key); if (!u) { u = this.bannerCanvas(k).toDataURL(); this.cache.set('bnu' + k.col + JSON.stringify(k.flag), u) } return u },
  animal(a) {
    const key = 'a' + a; if (this.cache.has(key)) return this.cache.get(key);
    const c = mkCanvas(128, 128), g = c.getContext('2d'), big = ANIMALS[a].boss; const fl = ANIMALS[a].flier; g.translate(big ? (fl ? 62 : 60) : 64, big ? (fl ? 76 : 120) : 100); g.scale(big ? (fl ? 37 : 48) : 170, big ? (fl ? 37 : 48) : 170); g.lineJoin = g.lineCap = 'round'; drawAnimal(g, a, 0, false); inkLine(c, 3);
    const url = c.toDataURL(); this.cache.set(key, url); return url;
  },
};

// ---------------- the UI ----------------
const UI = {
  speed: 1, power: null, cat: 'life', painting: null, sheet: null, toastQ: [], unseen: 0, lastSave: 0, started: false,
  opts: {type: 'continents', size: 'm', peoples: '8'},
  init() {
    Snd.init();
    Ren.init($('cv'));
    this.buildDock();
    this.bindTop();
    this.bindInput();
    this.bindStart();
    addEventListener('resize', () => { Ren.resize(); this.placeHint(); if (Sim.S) { const z = Ren.cam.z; Ren.minZ = Ren.fitZ() * .96; Ren.cam.z = Math.max(z, Ren.minZ * .8) } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save() });
    addEventListener('pagehide', () => this.save());
    requestAnimationFrame(t => { this.lastT = t; this.loop(t) });
  },
  // ---------------- dock ----------------
  buildDock() {
    const tabs = $('tabs');
    tabs.innerHTML = `<button class="tab look on" data-c="look">${IC.look.replace('viewBox', 'width="18" height="18" viewBox')}<span>${tr('Look', 'Schauen')}</span></button>` +
      CATS.map(c => `<button class="tab" data-c="${c.id}">${c.name}</button>`).join('');
    tabs.addEventListener('click', e => {
      const b = e.target.closest('.tab'); if (!b) return;
      Snd.play('tap');
      if (b.dataset.c === 'look') { this.setPower(null); return }
      this.cat = b.dataset.c; this.fillRow();
      tabs.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t === b));
    });
    $('prow').addEventListener('click', e => {
      const b = e.target.closest('.pw'), br = e.target.closest('.brush');
      if (br) { Powers.brush = (Powers.brush + 1) % 4; this.fillRow(); Snd.play('tap'); return }
      if (!b) return;
      Snd.play('tap');
      const P = POWER[b.dataset.p];
      if (P.how === 'now') { const msg = Powers.now(P); if (msg) this.hint(msg); this.updateTop(); return }
      this.setPower(this.power && this.power.id === b.dataset.p ? null : P);
    });
    this.cat = 'life'; this.fillRow();
    tabs.querySelector('[data-c="look"]').classList.add('on');
  },
  powerIcon(p) {
    if (p.race != null) return `<img src="${Port.person(p.race, RACES[p.race].cloth)}" alt="">`;
    if (p.animal != null) return `<img src="${Port.animal(p.animal)}" alt="">`;
    if (p.epoch) return IC['ep_' + p.epoch];
    return IC[p.id] || IC.bless;
  },
  fillRow() {
    const ps = POWERS.filter(p => p.cat === this.cat);
    const brushy = ps.some(p => p.how === 'brush');
    const sz = [8, 13, 18, 24][Powers.brush];
    $('prow').innerHTML = ps.map(p => `<button class="pw${this.power === p ? ' on' : ''}" data-p="${p.id}">${this.powerIcon(p)}<span>${esc(p.name)}</span></button>`).join('') +
      (brushy ? `<button class="brush"><i style="width:${sz}px;height:${sz}px"></i>${tr('Size', 'Größe')} ${Powers.brush + 1}</button>` : '');
  },
  setPower(p) {
    this.power = p;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', p ? t.dataset.c === this.cat : t.dataset.c === 'look'));
    if (!p) document.querySelector('.tab.look').classList.add('on');
    this.fillRow();
    if (p) this.hint(`<b>${esc(p.name)}</b> · ${esc(p.tip || '')}${p.how === 'tap' ? tr(' Tap the map.', ' Tipp auf die Karte.') : tr(' Drag on the map.', ' Zieh über die Karte.')}`);
    else this.hint(tr('<b>Look</b> · tap anyone or any town to see their story', '<b>Schauen</b> · tipp auf jemanden oder eine Stadt, um ihre Geschichte zu sehen'));
  },
  hint(html) {
    const h = $('hint'); h.innerHTML = html; h.style.opacity = 1; this.placeHint();
    clearTimeout(this._ht); this._ht = setTimeout(() => h.style.opacity = 0, 3200);
  },
  placeHint() { const d = $('dock').getBoundingClientRect(); $('hint').style.bottom = (innerHeight - d.top + 8) + 'px'; if (d.height) Ren.padB = innerHeight - d.top + 4; const t = document.querySelector('.top').getBoundingClientRect(); if (t.height) Ren.padT = t.bottom + 4 },
  // ---------------- top bar ----------------
  bindTop() {
    $('bBack').onclick = () => this.leave();
    $('speed').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; this.setSpeed(+b.dataset.s); Snd.play('tap') });
    $('bWorld').onclick = () => this.openAlmanac('realms');
    $('bHist').onclick = () => this.openAlmanac('history');
    $('bEpoch').onclick = () => { const E = Ages.cur(), S = Sim.S; this.hint(`<b>${esc(Ages.name(E))}</b> · ${esc(Ages.txt(E))} ${tr('Since year', 'Seit Jahr')} ${S.epoch ? S.epoch.y : 0}.`) };
    $('bMap').onclick = e => this.popover(e.currentTarget, (GER ? [['realm', 'Reiche'], ['faith', 'Glauben'], ['tongue', 'Sprachen'], ['people', 'Völker'], ['era', 'Zeitalter'], ['none', 'Nur Karte']] : [['realm', 'Realms'], ['faith', 'Faiths'], ['tongue', 'Languages'], ['people', 'Peoples'], ['era', 'Ages'], ['none', 'Plain map']]).map(([m, n]) => ({t: n, on: Ren.mode === m, dot: {realm: '#e2453c', faith: '#ffd34a', tongue: '#6ff0d6', people: '#c79bff', era: '#e0964a', none: '#7a8a9a'}[m], fn: () => { Ren.mode = m; Sim.overlayDirty = true; this.hint(tr(`Map shows <b>${n.toLowerCase()}</b>`, `Karte zeigt: <b>${n}</b>`)) }})));
    $('bMenu').onclick = e => this.popover(e.currentTarget, [
      {t: this.watch ? tr('Stop watch mode', 'Zuschau-Modus aus') : tr('Watch mode (camera follows the action)', 'Zuschau-Modus (die Kamera folgt der Action)'), dot: '#b8402e', fn: () => this.toggleWatch(!this.watch)},
      {t: tr('Legends and epochs', 'Legenden und Weltalter'), dot: '#e8b83a', fn: () => this.openAlmanac('legends')},
      {t: tr('Almanac (peoples, faiths, tongues)', 'Almanach (Völker, Glauben, Sprachen)'), dot: '#3f7fa0', fn: () => this.openAlmanac('peoples')},
      {t: tr('Skip 25 years', '25 Jahre überspringen'), dot: '#d8c8a8', fn: () => this.skip(25)},
      {t: tr('Skip 100 years', '100 Jahre überspringen'), dot: '#d8c8a8', fn: () => this.skip(100)},
      {t: tr('New world', 'Neue Welt'), dot: '#4f8a3a', fn: () => this.showStart(true)},
      {t: GER ? (Ren.showLabels ? 'Namen ausblenden' : 'Namen einblenden') : (Ren.showLabels ? 'Hide' : 'Show') + ' names', dot: '#f3e9d2', fn: () => { Ren.showLabels = !Ren.showLabels }},
      {t: Snd.muted ? tr('Sound on', 'Ton an') : tr('Sound off', 'Ton aus'), dot: '#f3e9d2', fn: () => { Snd.muted = !Snd.muted; try { localStorage.setItem('kgames.mute', Snd.muted ? '1' : '0') } catch (e) {} }},
      {t: tr('Save now', 'Jetzt speichern'), dot: '#f3e9d2', fn: () => { this.save(); this.toast({ic: 'star', t: tr('World saved on this device.', 'Welt auf diesem Gerät gespeichert.')}) }},
    ]);
    $('shClose').onclick = () => this.closeSheet();
    $('watchPill').onclick = () => { this.toggleWatch(false); this.fly = null };
  },
  setSpeed(s) { this.speed = s; document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)) },
  popover(anchor, items) {
    const p = $('pop');
    if (!p.hidden && p._a === anchor) { p.hidden = true; return }
    p._a = anchor;
    p.innerHTML = items.map((it, k) => `<button data-k="${k}" class="${it.on ? 'on' : ''}">${it.dot ? `<i style="background:${it.dot}"></i>` : ''}${esc(it.t)}</button>`).join('');
    p.hidden = false;
    const r = anchor.getBoundingClientRect(), w = p.offsetWidth;
    p.style.top = (r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
    p.onclick = e => { const b = e.target.closest('button'); if (!b) return; p.hidden = true; Snd.play('tap'); items[+b.dataset.k].fn() };
  },
  // ---------------- touch / mouse on the map ----------------
  bindInput() {
    const cv = $('cv'), pts = new Map();
    let pan = null, pinch = null, downAt = null, vel = [0, 0];
    this.vel = vel;
    const pos = e => [e.clientX, e.clientY];
    cv.addEventListener('pointerdown', e => {
      $('pop').hidden = true;
      if (this.watch) { this.toggleWatch(false); this.fly = null; this.hint(tr('Watch mode off. You have the camera.', 'Zuschau-Modus aus. Du hast die Kamera.')) }
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, pos(e));
      if (pts.size === 1) {
        downAt = {p: pos(e), t: performance.now()};
        vel[0] = vel[1] = 0;
        const p = this.power;
        if (p && p.how !== 'tap') { const [wx, wy] = Ren.toWorld(...pos(e)); this.painting = {p, x: wx, y: wy, acc: 0, first: true, sx: e.clientX, sy: e.clientY}; Ren.brush = {x: wx, y: wy, r: p.how === 'brush' ? Powers.brushR[Powers.brush] : .6} }
        else pan = {p: pos(e), cam: {...Ren.cam}};
      } else if (pts.size === 2) {
        this.painting = null; Ren.brush = null; pan = null;
        const [a, b] = [...pts.values()];
        pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z: Ren.cam.z, w: Ren.toWorld((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)};
        downAt = null;
      }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) {
        if (e.pointerType === 'mouse' && this.power && this.power.how === 'brush') { const [wx, wy] = Ren.toWorld(e.clientX, e.clientY); Ren.brush = {x: wx, y: wy, r: Powers.brushR[Powers.brush], hover: 1} }
        return;
      }
      const prev = pts.get(e.pointerId); pts.set(e.pointerId, pos(e));
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        Ren.cam.z = clamp(pinch.z * d / pinch.d, Ren.minZ * .8, 64);
        Ren.cam.x = pinch.w[0] - (c[0] - Ren.w / 2) / Ren.cam.z; Ren.cam.y = pinch.w[1] - (c[1] - Ren.h / 2) / Ren.cam.z;
        Ren.clampCam(); this.unfollow();
        return;
      }
      if (this.painting) { const [wx, wy] = Ren.toWorld(e.clientX, e.clientY); this.painting.x = wx; this.painting.y = wy; Ren.brush.x = wx; Ren.brush.y = wy; return }
      if (pan) {
        const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
        if (downAt && Math.hypot(e.clientX - downAt.p[0], e.clientY - downAt.p[1]) < 8) return;
        Ren.cam.x -= dx / Ren.cam.z; Ren.cam.y -= dy / Ren.cam.z; Ren.clampCam();
        vel[0] = dx / Ren.cam.z; vel[1] = dy / Ren.cam.z;
        this.unfollow();
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size === 0) {
        const tap = downAt && Math.hypot(e.clientX - downAt.p[0], e.clientY - downAt.p[1]) < 10 && performance.now() - downAt.t < 450;
        if (tap) {
          const [wx, wy] = Ren.toWorld(e.clientX, e.clientY);
          if (!this.power) this.inspectAt(wx, wy);
          else if (this.power.how === 'tap') { const msg = Powers.use(this.power, wx, wy, true); if (msg) this.hint(esc(msg)) }
        }
        if (this.painting) {
          const P = this.painting; // a very quick tap can end before the next frame: still do it once
          if (P.first) { const msg = Powers.use(P.p, P.x, P.y, true); if (msg) this.hint(esc(msg)) }
          this.painting = null; Ren.brush = null; Powers.settle();
        }
        pan = null; pinch = null; downAt = null;
      } else if (pts.size === 1 && pinch) { pinch = null; const p = [...pts.values()][0]; pan = {p, cam: {...Ren.cam}}; vel[0] = vel[1] = 0 }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const w = Ren.toWorld(e.clientX, e.clientY), f = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018));
      Ren.cam.z = clamp(Ren.cam.z * f, Ren.minZ * .8, 64);
      Ren.cam.x = w[0] - (e.clientX - Ren.w / 2) / Ren.cam.z; Ren.cam.y = w[1] - (e.clientY - Ren.h / 2) / Ren.cam.z; Ren.clampCam();
    }, {passive: false});
    // iOS: stop page zoom gestures
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault());
  },
  unfollow() { if (Ren.sel && Ren.sel.follow) Ren.sel.follow = false },
  inspectAt(wx, wy) {
    const u = Powers.unitAt(wx, wy, Ren.cam.z < 8 ? 1.6 : 1.0);
    if (u) { Snd.play('tap'); return this.inspectUnit(u) }
    const M = Sim.S.M, x = wx | 0, y = wy | 0;
    if (x < 0 || y < 0 || x >= M.W || y >= M.H) return;
    const i = y * M.W + x;
    if (M.own[i] >= 0) { Snd.play('tap'); return this.inspectSett(Sim.ST(M.own[i])) }
    const b = BIOMES[M.b[i]];
    this.hint(GER ? `<b>${b.name}</b>${M.riv[i] ? ' · Fluss' : ''}${M.tr[i] ? ' · ' + M.tr[i] + (M.tr[i] > 1 ? ' Bäume' : ' Baum') : ''} · Höhe ${Math.round(M.h[i] * 100)}` : `<b>${b.name}</b>${M.riv[i] ? ' · river' : ''}${M.tr[i] ? ' · ' + M.tr[i] + ' tree' + (M.tr[i] > 1 ? 's' : '') : ''} · height ${Math.round(M.h[i] * 100)}`);
  },
  // ---------------- side sheet ----------------
  openSheet(kind, id, tab) {
    this.sheet = {kind, id, tab};
    $('sheet').classList.remove('hide');
    this.renderSheet(true);
  },
  closeSheet() { this.sheet = null; $('sheet').classList.add('hide'); Ren.sel = null },
  inspectUnit(u) { Ren.sel = {t: 'u', id: u.id, follow: false}; this.openSheet('unit', u.id) },
  inspectSett(s) { if (!s) return; Ren.sel = {t: 's', id: s.id}; this.openSheet('sett', s.id) },
  inspectKing(k) { if (!k) return; Ren.sel = null; this.openSheet('king', k.id) },
  openAlmanac(tab) { Ren.sel = null; this.openSheet('alm', 0, tab); if (tab === 'history') { this.unseen = 0; $('histBadge').textContent = '' } },
  renderSheet(reset) {
    const sh = this.sheet; if (!sh) return;
    const body = $('shBody'), st = reset ? 0 : body.scrollTop;
    let title = '', html = '', tabs = '';
    if (sh.kind === 'unit') { const u = Sim.U(sh.id); if (!u || u.dead) { html = `<p class="muted" style="font-size:15px;line-height:1.5">${GER ? (sh.name ? `<b style="color:#2b2018">${esc(sh.name)}</b> ist nicht mehr da${sh.age ? `, mit ${sh.age} Jahren` : ''}. Die Geschichte lebt im Geschichtsbuch weiter.` : 'Nicht mehr da.') : sh.name ? `<b style="color:#2b2018">${esc(sh.name)}</b> is gone now${sh.age ? `, at age ${sh.age}` : ''}. Their story lives on in the history book.` : 'They are gone now.'}</p>`; title = tr('Gone', 'Nicht mehr da') } else { sh.name = u.name; sh.age = Math.floor(u.age); html = this.unitHTML(u)[1]; title = u.r < 0 ? tr('Creature', 'Tier') : u.hero ? tr('Legend', 'Legende') : 'Person' } }
    else if (sh.kind === 'sett') { const s = Sim.ST(sh.id); if (!s) { html = `<p class="muted">${tr('This town is no more.', 'Diese Stadt gibt es nicht mehr.')}</p>`; title = tr('Ruins', 'Ruinen') } else { html = this.settHTML(s)[1]; title = this.settLevel(s.pop) } }
    else if (sh.kind === 'king') { const k = Sim.K(sh.id); if (!k) { html = `<p class="muted">${tr('This realm has fallen.', 'Dieses Reich ist untergegangen.')}</p>`; title = tr('Fallen', 'Untergegangen') } else { html = this.kingHTML(k)[1]; title = tr('Realm', 'Reich') } }
    else {
      title = tr('World almanac', 'Welt-Almanach');
      tabs = (GER ? [['realms', 'Reiche'], ['legends', 'Legenden'], ['peoples', 'Völker'], ['faiths', 'Glauben'], ['tongues', 'Sprachen'], ['history', 'Geschichte']] : [['realms', 'Realms'], ['legends', 'Legends'], ['peoples', 'Peoples'], ['faiths', 'Faiths'], ['tongues', 'Tongues'], ['history', 'History']]).map(([t, n]) => `<button data-tab="${t}" class="${sh.tab === t ? 'on' : ''}">${n}</button>`).join('');
      html = this['alm_' + sh.tab]();
    }
    $('shTitle').textContent = title;
    $('shTabs').innerHTML = tabs; $('shTabs').style.display = tabs ? '' : 'none';
    body.innerHTML = html;
    body.scrollTop = st;
    if (!this._sheetBound) {
      this._sheetBound = true;
      $('shTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; this.sheet.tab = b.dataset.tab; Snd.play('tap'); this.renderSheet(true) });
      body.addEventListener('click', e => this.sheetClick(e));
      body.addEventListener('touchstart', () => { this._touchSheet = performance.now() }, {passive: true});
    }
  },
  sheetClick(e) {
    const t = e.target.closest('[data-k],[data-s],[data-u],[data-act],[data-go],[data-tab-go]'); if (!t) return;
    Snd.play('tap');
    if (t.dataset.tabGo) { this.sheet.tab = t.dataset.tabGo; return this.renderSheet(true) }
    if (t.dataset.k) return this.inspectKing(Sim.K(+t.dataset.k));
    if (t.dataset.s) { const s = Sim.ST(+t.dataset.s); if (s) { this.flyTo(s.x + .5, s.y + .5, 14); this.inspectSett(s) } return }
    if (t.dataset.u) { const u = Sim.U(+t.dataset.u); if (u) { this.flyTo(u.x, u.y, 20); this.inspectUnit(u) } return }
    if (t.dataset.go) { const [x, y] = t.dataset.go.split(',').map(Number); if (x >= 0) this.flyTo(x + .5, y + .5, 12); return }
    const a = t.dataset.act, sh = this.sheet;
    const u = sh.kind === 'unit' && Sim.U(sh.id), s = sh.kind === 'sett' && Sim.ST(sh.id), k = sh.kind === 'king' && Sim.K(sh.id);
    const at = u ? [u.x, u.y] : s ? [s.x + .5, s.y + .5] : k && Sim.ST(k.cap) ? [Sim.ST(k.cap).x + .5, Sim.ST(k.cap).y + .5] : null;
    if (a === 'follow' && u) { Ren.sel = {t: 'u', id: u.id, follow: true}; Ren.cam.z = Math.max(Ren.cam.z, 22); this.hint(tr(`Following <b>${esc(u.name)}</b>. Drag the map to stop.`, `Du folgst <b>${esc(u.name)}</b>. Zieh die Karte, um aufzuhören.`)); return }
    if (a === 'home' && s) { this.flyTo(s.x + .5, s.y + .5, 14); return }
    if (a && at) { const msg = Powers.use(POWER[a], at[0], at[1] - (u ? -.3 : 0), true); if (msg) this.hint(esc(msg)); this.renderSheet() }
  },
  flyTo(x, y, z) { this.fly = {x, y, z: Math.max(Ren.cam.z, z || Ren.cam.z)} },
  // watch mode: the camera drifts to wherever the story is happening
  toggleWatch(on) {
    this.watch = on ? {hold: 0, next: 0} : null;
    $('watchPill').hidden = !on; document.body.classList.toggle('watching', !!on);
    if (on) { this.closeSheet(); this.setPower(null); if (!this.speed) this.setSpeed(1); this.hint(tr('<b>Watch mode</b> · the camera follows wars, wonders and disasters. Tap the map to take over.', '<b>Zuschau-Modus</b> · die Kamera folgt Kriegen, Weltwundern und Katastrophen. Tipp auf die Karte, um zu übernehmen.')) }
  },
  watchPick() {
    const S = Sim.S, rng = Math.random;
    if (rng() < .45) { // a fight, if there is one
      const f = S.units.filter(u => !u.dead && u.r >= 0 && u.st === 'fight');
      if (f.length) { const u = f[(rng() * f.length) | 0]; return [u.x, u.y, 22 + rng() * 8] }
    }
    const ss = S.setts.filter(s => s.pop > 5); if (!ss.length) return null;
    let tot = 0; for (const s of ss) tot += Math.sqrt(s.pop);
    let r = rng() * tot; for (const s of ss) { r -= Math.sqrt(s.pop); if (r <= 0) return [s.x + .5, s.y + .5, 12 + rng() * 10] }
    return null;
  },
  watchTick(T) {
    const w = this.watch; if (!w || this.fly || T < w.next) return;
    const p = this.watchPick(); w.next = T + 9;
    if (p) this.fly = {x: p[0], y: p[1], z: p[2], slow: 1};
  },
  bar(label, v, max, col, txt) { return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${clamp(v / max * 100, 2, 100)}%;background:${col}"></i></div><em>${txt}</em></div>` },
  kchip(k) { return k ? `<span class="kchip" data-k="${k.id}"><i style="background:${k.col}"></i>${esc(k.name)}</span>` : '' },
  schip(s) { return s ? `<span class="kchip" data-s="${s.id}"><i style="background:#cdb68c;border-radius:50%"></i>${esc(s.name)}</span>` : '' },
  traitChips(u) { return u.tr.map(t => { const T = TRAITS[t]; return `<span class="tr ${T.god ? 'god' : T.good ? 'good' : ''}" title="${esc(T.txt)}">${esc(T.name)}</span>` }).join('') || `<span class="muted">${tr('nothing special', 'nichts Besonderes')}</span>` },
  // what a person looks like in their portrait (same as on the map)
  lookOf(u) {
    const k = u.k && Sim.K(u.k), child = u.age < u.adult;
    const [item, mc, leg] = child ? [null, '', 0] : Ren.unitItem(u);
    const hK = !child && u.hm ? Gear.K(u.hm) : null, aK = !child && u.ar ? Gear.K(u.ar) : null;
    return {cloth: u.band ? '#5e4a40' : k ? k.col : RACES[u.r].cloth, item, mc, leg, child, helm: hK ? hK.art : null, arm: aK ? aK.art : null, crown: u.job === 'leader', hero: u.hero, bandit: !!u.band};
  },
  coinSvg: '<svg class="evi" viewBox="0 0 20 20" style="width:16px;height:16px;display:inline-block;vertical-align:-3px"><circle cx="10" cy="10" r="6.5" fill="#e8b83a"/><path d="M10 6.5v7"/></svg>',
  shellSvg: '<svg class="evi" viewBox="0 0 20 20" style="width:16px;height:16px;display:inline-block;vertical-align:-3px"><path d="M3.5 14.5Q10 1 16.5 14.5Z" fill="#f0c8b0"/><path d="M10 5.5v8.5M7 8l1.6 6M13 8l-1.6 6"/></svg>',
  // before a realm invents money (Currency), wealth is counted in shells, not coins
  money(k) { return k && k.flags && k.flags.market ? this.coinSvg : this.shellSvg },
  slotHTML(it, label, wide) {
    if (!it || !Gear.K(it)) return `<div class="slot${wide ? ' wide' : ''}"><div class="e"></div><div><small>${label}</small><span>${tr('nothing', 'nichts')}</span></div></div>`;
    const q = Gear.q(it), R = Gear.lid(it) && Sim.relic(Gear.lid(it));
    const nm = R ? esc(R.n) : esc(Gear.plain(it)), sub = (R ? esc(Gear.plain(it)) + ' · ' : '') + esc(Gear.tip(it));
    return `<div class="slot${wide ? ' wide' : ''}${q === 4 ? ' leg' : ''}"><img src="${Port.item(it)}" alt=""><div><small>${label}</small><b class="q${q}">${nm}</b><span>${sub}</span></div></div>`;
  },
  bagHTML(u) {
    const goods = [];
    for (let i = 0; u.bag && i < u.bag.length; i += 2) { const G = GOODS[u.bag[i]]; if (G) goods.push(`<span><i style="background:${G.col}"></i>${esc(GER ? G.de : G.en)}${u.bag[i + 1] > 1 ? ' ×' + u.bag[i + 1] : ''}</span>`) }
    return `<div class="bag"><b class="muted">${tr('Bag', 'Tasche')}</b><span>${this.money(u.k && Sim.K(u.k))}${Math.floor(u.coin || 0)}</span>${goods.join('')}</div>`;
  },
  pchip(o) { return `<span class="kchip" data-u="${o.id}"><i style="background:${RACES[o.r].col};border-radius:50%"></i>${esc(o.name)}</span>` },
  // one line of someone's life story
  bioText(u, e) {
    const [, kind, a] = e, it = typeof a === 'number' && a > 63 ? Gear.name(a, !GER) : '', A = esc(a);
    switch (kind) {
      case 'born': return a ? tr('Born into a family', 'In eine Familie geboren') : tr('Sparked into the world by a god', 'Von einem Gott in die Welt gesetzt');
      case 'arm': return tr(`Was handed ${esc(it)}`, `Bekam: ${esc(it)}`);
      case 'kill': return tr(`Defeated ${A}`, `Besiegte ${A}`);
      case 'hero': return tr(`Became a legend: ${esc(u.name)} ${A}`, `Wurde zur Legende: ${esc(u.name)} ${A}`);
      case 'mate': return tr(`Fell in love with ${A}`, `Verliebte sich in ${A}`);
      case 'child': return tr(`Had a child: ${A}`, `Bekam ein Kind: ${A}`);
      case 'widow': return tr(`Mourned ${A}, their love`, `Trauerte um ${A}, die große Liebe`);
      case 'forge': return tr(`Forged ${A}, a legendary work`, `Schmiedete ${A}, ein legendäres Werk`);
      case 'loot': return tr(`Took ${esc(it)} from a fallen foe`, `Erbeutete: ${esc(it)}`);
      case 'heir': return tr(`Inherited ${esc(it)}`, `Erbte: ${esc(it)}`);
      case 'gem': return tr('Found a gem deep in the mine', 'Fand einen Edelstein tief in der Mine');
      case 'buy': return tr(`Bought ${esc(it)} at the market`, `Kaufte auf dem Markt: ${esc(it)}`);
      case 'outlaw': return tr('Turned outlaw', 'Wurde gesetzlos');
      case 'ruler': return tr(`Took the throne of the ${A}`, `Bestieg den Thron von ${A}`);
      case 'god': return tr(`Was given ${esc(it)} by the gods`, `Bekam von den Göttern: ${esc(it)}`);
    }
    return '';
  },
  unitHTML(u) {
    const S = Sim.S;
    if (u.r < 0) {
      const A = ANIMALS[u.a];
      return [A.name, `<div class="who"><img src="${Port.animal(u.a)}" alt=""><div><b>${A.name}</b><span>${esc(A.desc)}</span><span>${Math.floor(u.age)} ${tr('years old', 'Jahre alt')}</span></div></div>
        <div class="card">${this.bar(tr('Health', 'Gesundheit'), u.hp, u.mhp, '#6fbf5a', Math.ceil(u.hp))}${this.bar(tr('Kills', 'Siege'), u.kills, 10, '#c8452e', u.kills)}</div>
        <div class="acts"><button data-act="heal" class="teal">${tr('Heal', 'Heilen')}</button><button data-act="bless">${tr('Bless', 'Segnen')}</button></div>`];
    }
    const R = RACES[u.r], k = Sim.K(u.k), s = Sim.ST(u.s), L = Sim.langOf(u), rel = s && Sim.RL(s.rel);
    const child = u.age < u.adult, job = child ? tr('Child', 'Kind') : k && k.ruler === u.id ? Sim.rulerTitle(k) : jobName(u.job, k);
    const look = this.lookOf(u), port = Port.person(u.r, look.cloth, look), st = Stats.of(u);
    let saying = '';
    if (L) { const r = new RNG(u.id * 7 + 3), sy = Lang.say(L, r, u.job === 'warrior'); saying = GER ? `<div class="card"><h3>Lieblingsspruch</h3><div style="font:800 17px Fraunces,Georgia,serif">„${esc(sy.t)}“</div><div class="muted">heißt „${esc(sy.en)}“ auf ${esc(L.name)}</div></div>` : `<div class="card"><h3>Favourite saying</h3><div style="font:800 17px Fraunces,Georgia,serif">“${esc(sy.t)}”</div><div class="muted">means “${esc(sy.en)}” in ${esc(L.name)}</div></div>` }
    const band = u.band && Sim.U(u.band);
    const worth = [u.wp, u.tl, u.ar, u.hm, u.ch].reduce((m, it) => m + Gear.value(it), 0);
    const gear = child ? '' : `<div class="card"><h3>${tr('Gear', 'Ausrüstung')}<small>${tr('worth', 'Wert')} ${fmt(worth)} ${this.money(u.k && Sim.K(u.k))}</small></h3><div class="slots">
      ${this.slotHTML(u.wp, tr('Weapon', 'Waffe'), true)}${this.slotHTML(u.tl, tr('Tool', 'Werkzeug'))}${this.slotHTML(u.ch, tr('Charm', 'Glücksbringer'))}${this.slotHTML(u.ar, tr('Armour', 'Rüstung'))}${this.slotHTML(u.hm, tr('Helmet', 'Helm'))}</div>${this.bagHTML(u)}</div>`;
    const need = u.lvl * u.lvl * 12, f1 = v => v >= 10 ? Math.round(v) : v.toFixed(1);
    const fight = `<div class="card"><h3>${tr('Fighting', 'Kampf')}<small>${tr('level', 'Stufe')} ${u.lvl} · ${u.kills} ${tr(u.kills === 1 ? 'victory' : 'victories', u.kills === 1 ? 'Sieg' : 'Siege')}</small></h3>
      ${this.bar(tr('Health', 'Gesundheit'), u.hp, u.mhp, u.hp / u.mhp > .5 ? '#6fbf5a' : '#c8452e', Math.ceil(u.hp) + '/' + Math.ceil(u.mhp))}
      ${u.lvl < 12 ? this.bar(tr('Experience', 'Erfahrung'), u.xp, need, '#8a6ad0', Math.floor(u.xp / need * 100) + '%') : ''}
      <div class="sgrid"><div><b>${f1(st.dmg[0])}–${f1(st.dmg[1])}</b><span>${tr('damage', 'Schaden')}</span></div><div><b>${st.aps.toFixed(2)}</b><span>${tr('hits / sec', 'Treffer / s')}</span></div><div><b>${st.rng.toFixed(1)}</b><span>${tr('reach', 'Reichweite')}</span></div><div><b>${st.arm}%</b><span>${tr('armour', 'Rüstung')}</span></div>
      <div><b>${st.crit}%</b><span>${tr('big hits', 'Volltreffer')}</span></div><div><b>${st.dodge}%</b><span>${tr('dodge', 'Ausweichen')}</span></div><div><b>${(+st.spd).toFixed(2)}</b><span>${tr('speed', 'Tempo')}</span></div><div><b>${(+st.int).toFixed(2)}</b><span>${tr('smarts', 'Köpfchen')}</span></div></div>
      ${this.bar(tr('Strength', 'Stärke'), u.str, 26, '#d8803a', u.str.toFixed(1))}</div>`;
    const skills = `<div class="card"><h3>${tr('Skills', 'Fähigkeiten')}</h3>${SKILLS.map((K, i) => this.bar(GER ? K.de : K.en, Sim.skill(u, i), 20, K.col, Sim.skill(u, i))).join('')}</div>`;
    const mate = u.mate && Sim.U(u.mate), par = (u.parents || []).map(id => Sim.U(id)).filter(o => o && !o.dead && o.r >= 0);
    const kids = u.kids ? S.units.filter(o => o.parents && o.parents.includes(u.id) && !o.dead) : [];
    const fam = `<div class="card"><h3>${tr('Family', 'Familie')}</h3><dl class="kv">
      <dt>${tr('Partner', 'Partner')}</dt><dd>${mate && !mate.dead ? this.pchip(mate) : '—'}</dd>
      <dt>${tr('Parents', 'Eltern')}</dt><dd>${par.length ? par.map(o => this.pchip(o)).join('') : u.parents ? tr('passed on', 'verstorben') : tr('none, made by a god', 'keine, von einem Gott')}</dd>
      <dt>${tr('Children', 'Kinder')}</dt><dd>${u.kids ? `${u.kids}${kids.length < u.kids ? tr(` (${kids.length} alive)`, ` (${kids.length} leben)`) : ''}` : '—'}</dd></dl>
      ${kids.length ? `<div style="margin-top:6px">${kids.slice(0, 8).map(o => this.pchip(o)).join('')}</div>` : ''}</div>`;
    const story = u.bio && u.bio.length ? `<div class="card"><h3>${tr('Life story', 'Lebensgeschichte')}</h3><ul class="story">${u.bio.map(e => { const t = this.bioText(u, e); return t ? `<li><b>${e[0]}</b><span>${t}</span></li>` : '' }).join('')}</ul></div>` : '';
    const html = `<div class="who"><img src="${port}" alt=""><div><b>${esc(u.name)}${u.epi ? ' ' + esc(u.epi) : ''}</b><span>${R.one} · ${Math.floor(u.age)} ${tr('years', 'Jahre')} · ${esc(job)}</span><div>${this.kchip(k)}${this.schip(s)}${band && band !== u ? this.pchip(band) : ''}</div></div></div>
      ${gear}${fight}${skills}
      <div class="card"><h3>${tr('Traits', 'Eigenschaften')}</h3>${this.traitChips(u)}</div>
      ${fam}${story}
      <div class="card"><dl class="kv">
        <dt>${tr('Born', 'Geboren')}</dt><dd>${tr('year', 'Jahr')} ${u.born}</dd>
        <dt>${tr('Speaks', 'Spricht')}</dt><dd>${L ? esc(L.name) : '—'}</dd>
        <dt>${tr('Faith', 'Glaube')}</dt><dd>${rel ? esc(rel.name) : tr('none yet', 'noch keiner')}</dd>
        <dt>${tr('Lives to', 'Wird etwa')}</dt><dd>${tr('about ', '')}${Math.round(u.life * (1 + (k ? k.bonus.life || 0 : 0)))}${tr('', ' Jahre alt')}${u.tr.includes('immortal') ? tr(' (never dies of age)', ' (stirbt nie an Altersschwäche)') : ''}</dd>
        ${u.sick ? `<dt>${tr('Health', 'Gesundheit')}</dt><dd style="color:#4f8a3a">${tr('sick with plague', 'hat die Seuche')}</dd>` : ''}
      </dl></div>${saying}
      <div class="acts"><button data-act="follow" class="teal">${tr('Follow', 'Folgen')}</button><button data-act="forge" class="gold">${POWER.forge.name}</button><button data-act="bless">${tr('Bless', 'Segnen')}</button><button data-act="hero">${tr('Make legend', 'Zur Legende')}</button><button data-act="heal" class="teal">${tr('Heal', 'Heilen')}</button><button data-act="immortal">${tr('Immortal', 'Unsterblich')}</button><button data-act="mad">${tr('Madness', 'Wahnsinn')}</button></div>`;
    return [u.name, html];
  },
  settLevel(p) { return Ages.stageName(Ages.stage(p)) },
  settHTML(s) {
    const k = Sim.K(s.k), L = Sim.LG(s.lang), rel = Sim.RL(s.rel), res = Sim.res.get(s.id) || [];
    const races = {}; for (const u of res) races[u.r] = (races[u.r] || 0) + 1;
    const jobs = Object.entries(s.jobs || {}).sort((a, b) => b[1] - a[1]).map(([j, n]) => `<span class="tr good">${jobName(j, k)} ${n}</span>`).join('');
    const bc = {}; for (const id of s.blds) { const b = Sim.BL(id); if (b) bc[b.type] = (bc[b.type] || 0) + 1 }
    const blds = Object.entries(bc).map(([t, n]) => `<span class="tr god">${BUILD[t].name}${n > 1 ? ' ×' + n : ''}</span>`).join('');
    const famous = res.filter(u => u.hero || u.famous || (k && k.ruler === u.id)).slice(0, 8).map(u => this.pchip(u)).join('');
    const si = Ages.stage(s.pop), nx = STAGES[si + 1];
    const stage = `<div class="card"><h3>${Ages.stageName(si)}<small>${tr('town stage', 'Stufe')} ${si + 1} / ${STAGES.length}</small></h3>${nx ? this.bar(tr('Next', 'Nächste'), s.pop - STAGES[si].min, nx.min - STAGES[si].min, '#3f7fa0', `${s.pop}/${nx.min}`) + `<div class="muted">${tr(`Becomes a ${nx.en.toLowerCase()} at ${nx.min} people`, `Wird ab ${nx.min} Leuten ${['Weiler', 'Dorf'].includes(nx.de) ? 'zum' : 'zur'} ${nx.de}`)}</div>` : `<div class="muted">${tr('As big as towns get.', 'Größer geht es nicht.')}</div>`}</div>`;
    const arm = (s.arm || []).slice().sort((a, b) => Gear.score(b) - Gear.score(a));
    const smiths = res.filter(u => u.job === 'smith').length;
    const armoury = `<div class="card"><h3>${tr('Armoury', 'Waffenkammer')}<small>${arm.length} ${tr('items', 'Teile')} · ${smiths} ${tr(smiths === 1 ? 'smith' : 'smiths', smiths === 1 ? 'Schmied' : 'Schmiede')}</small></h3>${arm.length ? `<div class="slots">${arm.map(it => this.slotHTML(it, (KINDS[Gear.kind(it)].slot === 'w' ? tr('weapon', 'Waffe') : KINDS[Gear.kind(it)].slot === 'h' ? tr('helmet', 'Helm') : KINDS[Gear.kind(it)].slot === 'a' ? tr('armour', 'Rüstung') : tr('charm', 'Glücksbringer')))).join('')}</div>` : `<div class="muted">${k && k.flags.forge ? tr('Empty. Smiths fill it once the town has a forge.', 'Leer. Schmiede füllen sie, sobald die Stadt eine Schmiede hat.') : tr('Empty. Needs Copper Smelting and a forge.', 'Leer. Braucht Kupferschmelze und eine Schmiede.')}</div>`}</div>`;
    const html = `<div class="who"><div><b>${esc(s.name)}</b><span>${this.settLevel(s.pop)}${k && k.cap === s.id ? tr(' · capital', ' · Hauptstadt') : ''} · ${tr('founded year', 'gegründet im Jahr')} ${s.founded}</span><div>${this.kchip(k)}</div></div></div>
      ${stage}
      <div class="card"><dl class="kv">
        <dt>${tr('People', 'Einwohner')}</dt><dd>${s.pop} / ${Sim.housing(s)} ${tr('homes', 'Wohnplätze')}</dd>
        <dt>${tr('Peoples', 'Völker')}</dt><dd>${Object.entries(races).map(([r, n]) => `${RACES[r].name} ${n}`).join(', ') || '—'}</dd>
        <dt>${tr('Language', 'Sprache')}</dt><dd>${L ? esc(L.name) : '—'}</dd>
        <dt>${tr('Faith', 'Glaube')}</dt><dd>${rel ? esc(rel.name) + ` (${Math.round((s.faith || 0) * 100)}%)` : tr('none', 'keiner')}</dd>
        <dt>${tr('Mood', 'Stimmung')}</dt><dd>${Math.round((s.happy ?? .6) * 100)}%${s.starve ? tr(' · starving!', ' · Hungersnot!') : ''}</dd>
      </dl></div>
      <div class="card"><h3>${tr('Stores', 'Vorräte')}</h3><div class="store"><span>${evIc('food')} ${fmt(s.food)}</span><span>${evIc('wood')} ${fmt(s.wood)}</span><span>${evIc('stone')} ${fmt(s.stone)}</span><span>${evIc(k && k.flags.market ? 'coin' : 'shell')} ${fmt(s.gold)}</span></div></div>
      ${armoury}
      <div class="card"><h3>${tr('Jobs', 'Berufe')}</h3>${jobs || `<span class="muted">${tr('nobody', 'niemand')}</span>`}</div>
      <div class="card"><h3>${tr('Buildings', 'Gebäude')}</h3>${blds}</div>
      ${famous ? `<div class="card"><h3>${tr('Famous folk', 'Berühmte Leute')}</h3>${famous}</div>` : ''}
      <div class="acts"><button data-act="home" class="teal">${tr('Go there', 'Hinfliegen')}</button><button data-act="arm" class="gold">${POWER.arm.name}</button><button data-act="bounty">${POWER.bounty.name}</button><button data-act="boom">${POWER.boom.name}</button><button data-act="inspire">${POWER.inspire.name}</button><button data-act="prophet">${POWER.prophet.name}</button><button data-act="tongue">${POWER.tongue.name}</button><button data-act="rebel">${POWER.rebel.name}</button></div>`;
    return [s.name, html];
  },
  // legendary weapons, great fighters and the age of the world
  alm_legends() {
    const S = Sim.S, E = Ages.cur(), ep = S.epoch || {y: 0, len: 40};
    const relics = (S.relics || []).slice().sort((a, b) => (a.lost ? 1 : 0) - (b.lost ? 1 : 0) || b.kills - a.kills || b.y - a.y);
    const how = R => R.how === 'god' ? tr('forged by the gods', 'von den Göttern geschmiedet') : R.how === 'drake' ? tr(`made from an Ember Drake by ${R.by}`, `aus einem Glutdrachen gemacht von ${R.by}`) : R.how === 'titan' ? tr(`made from a Crag Titan by ${R.by}`, `aus einem Felstitanen gemacht von ${R.by}`) : tr(`forged by ${R.by}`, `geschmiedet von ${R.by}`);
    const rl = relics.slice(0, 30).map(R => {
      const own = R.own && Sim.U(R.own), at = R.at && Sim.ST(R.at);
      const where = own && !own.dead ? `${tr('carried by', 'getragen von')} <span class="kchip" data-u="${own.id}" style="margin:0">${esc(own.name)}</span>` : at ? `${tr('rests in the armoury of', 'liegt in der Waffenkammer von')} ${esc(at.name)}` : tr(`lost in year ${R.lost || '?'}`, `verschollen seit Jahr ${R.lost || '?'}`);
      return `<div class="rel"${R.lost ? ' style="opacity:.6"' : ''}><img src="${Port.item(R.it)}" alt=""><div style="flex:1"><b>${esc(R.n)}</b><span>${esc(Gear.plain(R.it))} · ${how(R)}, ${tr('year', 'Jahr')} ${R.y}${R.kn ? ' · ' + esc(R.kn) : ''}</span><span>${R.kills} ${tr('foes slain', 'besiegte Feinde')}${R.hist.length > 1 ? ' · ' + tr('owners', 'Besitzer') + ': ' + R.hist.map(esc).join(' → ') : ''}</span><span>${where}</span></div></div>`;
    }).join('');
    const top = S.units.filter(u => !u.dead && u.r >= 0 && u.kills > 0).sort((a, b) => b.kills * 3 + b.lvl - a.kills * 3 - a.lvl).slice(0, 10);
    const tl = top.map(u => { const k = Sim.K(u.k), it = Gear.hand(u); return `<button class="li" data-u="${u.id}"><img src="${Port.person(u.r, this.lookOf(u).cloth, this.lookOf(u))}" alt="" style="width:40px;height:40px;flex:none"><span class="t"><b>${esc(u.name)}${u.epi ? ' ' + esc(u.epi) : ''}</b><span>${k ? esc(k.name) : u.band ? tr('outlaw', 'gesetzlos') : RACES[u.r].one} · ${tr('level', 'Stufe')} ${u.lvl}${it ? ' · ' + esc(Gear.name(it)) : ''}</span></span><span class="n">${u.kills}<br><small class="muted">${tr('victories', 'Siege')}</small></span></button>` }).join('');
    const eps = EPOCHS.map(e => `<span class="tr ${e === E ? 'god' : 'good'}" style="${e === E ? '' : 'opacity:.65'}">${esc(Ages.name(e))}</span>`).join('');
    return `<div class="card"><h3>${IC['ep_' + E.id].replace('<svg', '<svg style="width:26px;height:26px"')} ${esc(Ages.name(E))}<small>${tr('since year', 'seit Jahr')} ${ep.y}</small></h3><div style="font-weight:600">${esc(Ages.txt(E))}</div><div class="muted" style="margin-top:4px">${tr('World epochs change every few decades. You can start one yourself in the Epochs tab.', 'Weltalter wechseln alle paar Jahrzehnte. Du kannst selbst eins starten, im Tab Weltalter.')}</div><div style="margin-top:6px">${eps}</div></div>
      <div class="card"><h3>${tr('Legendary things', 'Legendäre Dinge')}<small>${relics.length}</small></h3>${rl || `<div class="muted">${tr('None yet. Great smiths sometimes forge one, heroes make them from slain monsters, or use the Godforge power.', 'Noch keine. Große Schmiede schmieden manchmal eins, Helden machen sie aus erlegten Monstern, oder nutz die Götterschmiede.')}</div>`}</div>
      <div class="card"><h3>${tr('Greatest fighters alive', 'Größte lebende Kämpfer')}</h3>${tl ? `<div class="list">${tl}</div>` : `<div class="muted">${tr('Nobody has won a fight yet.', 'Noch hat niemand einen Kampf gewonnen.')}</div>`}</div>`;
  },
  kingHTML(k) {
    const S = Sim.S, ruler = Sim.U(k.ruler), cap = Sim.ST(k.cap), L = Sim.LG(k.lang), rel = Sim.RL(k.rel);
    const next = k.tech < TECHS.length ? TECHS[k.tech] : null, need = next ? techCost(k.tech) : 1;
    const techs = ERAS.map((e, ei) => ei > k.era + 2 ? '' : `<i>${esc(e.name)}</i>` + TECHS.slice(ei * 4, ei * 4 + 4).map((t, j) => { const n = ei * 4 + j; return `<span class="${n < k.tech ? 'has' : n === k.tech ? 'next' : ''}" title="${esc(t[1])}">${esc(t[0])}</span>` }).join('')).join('') + (k.era + 3 < ERAS.length ? `<i>… ${ERAS.length - k.era - 3} ${tr('more ages', 'weitere Zeitalter')}</i>` : '');
    let army = 0; for (const u of S.units) if (u.k === k.id && (u.job === 'warrior' || u.hero)) army++;
    const towns = S.setts.filter(s => s.k === k.id).sort((a, b) => b.pop - a.pop).map(s => `<span class="kchip" data-s="${s.id}"><i style="background:${k.col};border-radius:50%"></i>${esc(s.name)} ${s.pop}</span>`).join('');
    const rels = S.kings.filter(o => o !== k).map(o => {
      const d = S.dip[Sim.dkey(k.id, o.id)]; if (!d) return '';
      const st = k.wars.includes(o.id) ? `<b style="color:#b8402e">${tr('at war', 'im Krieg')}</b>` : d.ally ? `<b style="color:#4f8a3a">${tr('allies', 'verbündet')}</b>` : d.truce > S.year ? `<span class="muted">${tr('truce', 'Waffenruhe')}</span>` : `<span class="muted">${d.op > 30 ? tr('friendly', 'freundlich') : d.op < -30 ? tr('hostile', 'feindlich') : 'neutral'}</span>`;
      return `<div class="row" style="margin:4px 0">${this.kchip(o)}<span style="margin-left:auto">${st}</span></div>`;
    }).join('');
    const works = k.works.slice(-5).reverse().map(w => `<div style="margin:3px 0"><b>${GER ? '„' + esc(w.t) + '“' : '“' + esc(w.t) + '”'}</b> <span class="muted">${esc(w.f)} ${tr('by', 'von')} ${esc(w.by)}, ${tr('year', 'Jahr')} ${w.y}</span></div>`).join('');
    const words = L ? ['sun', 'water', 'fire', 'king', 'god', 'war', 'peace', 'friend', 'home'].map(c => `<div>${esc(L.lex[c])}<small>${GER ? CONCEPT_DE[c] : c}</small></div>`).join('') : '';
    const html = `<div class="who"><img src="${Port.banner(k)}" alt="" style="width:60px;height:80px;border-radius:0;background:none"><div><b>${esc(k.name)}</b><span>${RACES[k.race].name} · ${tr('founded year', 'gegründet im Jahr')} ${k.founded}${k.rebel ? tr(' · born from rebellion', ' · aus einem Aufstand geboren') : ''}</span><span>${ruler ? `${Sim.rulerTitle(k)} <b style="display:inline;font:inherit;color:#2b2018;text-decoration:underline" data-u="${ruler.id}">${esc(ruler.name)}</b>, ${tr('age', 'Alter')} ${Math.floor(ruler.age)}` : tr('no ruler right now', 'gerade kein Herrscher')}</span></div></div>
      <div class="card"><h3>${ERAS[k.era].name}</h3>${next ? this.bar(tr('Learning', 'Forschung'), k.know, need, ERAS[k.era].col, Math.min(99, Math.floor(k.know / need * 100)) + '%') + `<div class="muted" style="margin-top:2px">${tr('Next idea:', 'Nächste Idee:')} <b style="color:#2b2018">${next[0]}</b> · ${esc(next[1])}</div>` : `<div class="muted">${tr('Knows everything there is to know.', 'Weiß alles, was man wissen kann.')}</div>`}<div class="techs" style="margin-top:8px">${techs}</div>${k.ascended ? `<p style="color:#5a3a9a;font-weight:800">${tr(`Launched the Star Ark in year ${k.ascended}!`, `Hat im Jahr ${k.ascended} die Sternenarche gestartet!`)}</p>` : ''}</div>
      <div class="card"><dl class="kv">
        <dt>${tr('People', 'Einwohner')}</dt><dd>${k.pop}</dd><dt>${tr('Towns', 'Städte')}</dt><dd>${k.nset}</dd><dt>${tr('Army', 'Armee')}</dt><dd>${army} ${tr('soldiers', 'Soldaten')}</dd>
        <dt>${tr('Enemies slain', 'Besiegte Feinde')}</dt><dd>${k.slain || 0}</dd><dt>${tr('Own fallen', 'Eigene Gefallene')}</dt><dd>${k.lost || 0}</dd><dt>${tr('Treasury', 'Schatzkammer')}</dt><dd>${this.money(k)} ${fmt(k.gold)}</dd>
        <dt>${tr('Wonders', 'Weltwunder')}</dt><dd>${(k.wonders || []).map(w => WONDERS[w].name).join(', ') || '—'}</dd>
      </dl></div>
      <div class="card"><h3>${tr('Culture', 'Kultur')}</h3>${k.culture.map(c => `<span class="tr good" title="${esc(CULTURE[c].txt)}">${CULTURE[c].name}</span>`).join('')}<div class="muted" style="margin-top:4px">${k.culture.map(c => CULTURE[c].txt).join(' · ')}</div>${works ? `<div style="margin-top:8px">${works}</div>` : ''}</div>
      <div class="card"><h3>${tr('Faith', 'Glaube')}</h3>${rel ? `<div class="row">${this.symSVG(rel)}<div><b>${esc(rel.name)}</b><div class="muted">${tr('worships', 'betet zu')} ${esc(rel.god)} · ${rel.tenets.map(t => TENETS[t].name).join(', ')}</div></div></div>` : '<span class="muted">' + tr('No faith yet', 'Noch kein Glaube') + (k.flags.religion ? tr(' (a prophet may appear soon)', ' (bald könnte ein Prophet auftauchen)') : tr(' (needs Mysticism)', ' (braucht Mystik)')) + '</span>'}</div>
      <div class="card"><h3>${tr('Language', 'Sprache')}: ${L ? esc(L.name) : '—'}</h3><div class="words">${words}</div></div>
      <div class="card"><h3>${tr('Towns', 'Städte')}</h3>${towns}</div>
      <div class="card"><h3>${tr('Neighbours', 'Nachbarn')}</h3>${rels || `<span class="muted">${tr('Has not met anyone yet.', 'Hat noch niemanden getroffen.')}</span>`}</div>
      <div class="acts"><button data-act="gift">${POWER.gift.name}</button><button data-act="inspire">${POWER.inspire.name}</button><button data-act="discord">${POWER.discord.name}</button><button data-act="harmony" class="teal">${POWER.harmony.name}</button></div>`;
    return [k.name, html];
  },
  symSVG(rel) {
    const c = mkCanvas(60, 60), g = c.getContext('2d'); drawSymbol(g, rel.sym, 30, 30, 22, rel.col);
    return `<img class="sym" src="${c.toDataURL()}" alt="">`;
  },
  alm_realms() {
    const S = Sim.S;
    if (!S.kings.length) return `<p class="muted">${tr('No realms yet. Pick a people in the Life tab and drop a few of them on some nice green land.', 'Noch keine Reiche. Wähl ein Volk im Tab Leben und setz ein paar davon auf schönes grünes Land.')}</p>`;
    const ks = S.kings.slice().sort((a, b) => b.pop - a.pop);
    const E = Ages.cur();
    return `<div class="card" style="display:flex;gap:10px;align-items:center;cursor:pointer" data-tab-go="legends">${IC['ep_' + E.id].replace('<svg', '<svg style="width:30px;height:30px;flex:none"')}<div><b class="serif" style="font-size:16px">${esc(Ages.name(E))}</b><div class="muted">${esc(Ages.txt(E))}</div></div></div><div class="muted" style="margin-bottom:8px">${tr(`Year ${S.year} · ${S.people} people · ${S.setts.length} towns · ${S.rels.length} faiths · ${S.langs.length} languages · ${S.stats.wars} wars so far`, `Jahr ${S.year} · ${S.people} Leute · ${S.setts.length} Städte · ${S.rels.length} Glauben · ${S.langs.length} Sprachen · bisher ${S.stats.wars} Kriege`)}</div>${this.popChart()}<div class="list">` +
      ks.map(k => `<button class="li" data-k="${k.id}"><img src="${Port.banner(k)}" alt="" style="width:24px;height:32px;flex:none"><span class="t"><b>${esc(k.name)}</b><span>${RACES[k.race].name} · ${ERAS[k.era].name}${k.wars.length ? ` · <span style="color:#b8402e;font-weight:800">${tr('at war', 'im Krieg')}</span>` : ''}</span></span><span class="n">${k.pop}<br><small class="muted">${k.nset} ${GER ? (k.nset === 1 ? 'Stadt' : 'Städte') : 'town' + (k.nset === 1 ? '' : 's')}</small></span></button>`).join('') + '</div>';
  },
  // stacked population of every realm over time
  popChart() {
    const S = Sim.S, H = S.hist, KI = S.kinfo || {};
    if (!H || H.length < 3) return '';
    const W = 320, Hh = 120, n = H.length, ids = [];
    for (const e of H) for (let i = 1; i < e.length; i += 2) if (!ids.includes(e[i])) ids.push(e[i]);
    const tot = H.map(e => { let t = 0; for (let i = 2; i < e.length; i += 2) t += e[i]; return t });
    const max = Math.max(10, ...tot), X = j => (j / (n - 1) * W).toFixed(1), Y = v => (Hh - v / max * (Hh - 6)).toFixed(1);
    const base = new Array(n).fill(0); let paths = '';
    for (const id of ids) {
      const top = H.map((e, j) => { for (let i = 1; i < e.length; i += 2) if (e[i] === id) return base[j] + e[i + 1]; return base[j] });
      let d = 'M' + X(0) + ',' + Y(top[0]); for (let j = 1; j < n; j++) d += 'L' + X(j) + ',' + Y(top[j]);
      for (let j = n - 1; j >= 0; j--) d += 'L' + X(j) + ',' + Y(base[j]);
      const info = KI[id] || ['#888', '?'];
      paths += `<path d="${d}Z" fill="${info[0]}" fill-opacity=".85" stroke="#2b2018" stroke-width=".7"><title>${esc(info[1])}</title></path>`;
      for (let j = 0; j < n; j++) base[j] = top[j];
    }
    return `<div class="card" style="padding:10px 12px 8px"><div class="row" style="justify-content:space-between;font-size:12px;color:var(--dim);margin-bottom:4px"><b style="color:#2b2018;font-size:14px">${tr('People in every realm', 'Leute in jedem Reich')}</b><span>${tr('up to', 'bis')} ${fmt(max)}</span></div>
      <svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" style="display:block;width:100%;height:120px;border-radius:6px;background:#efe3c6;border:1.5px solid rgba(43,32,24,.4)">${paths}</svg>
      <div class="row" style="justify-content:space-between;font-size:11px;color:var(--dim);margin-top:3px"><span>${tr('year', 'Jahr')} ${H[0][0]}</span><span>${tr('year', 'Jahr')} ${H[n - 1][0]}</span></div></div>`;
  },
  alm_peoples() {
    const S = Sim.S, cnt = {};
    for (const u of S.units) if (u.r >= 0) cnt[u.r] = (cnt[u.r] || 0) + 1;
    const mx = {hp: 180, str: 17, spd: 1.45, int: 1.8, fert: 1.6, life: 220};
    return RACES.map((R, i) => `<div class="card"><div class="who" style="margin-bottom:6px"><img src="${Port.person(i, R.cloth)}" alt=""><div><b>${R.name}</b><span>${esc(R.desc)}</span><span style="color:#7a5410">${esc(R.special)}</span><span>${cnt[i] || 0} ${tr('alive now', 'leben gerade')}</span></div></div>
      ${this.bar(tr('Health', 'Gesundheit'), R.stats.hp, mx.hp, '#6fe08a', R.stats.hp)}${this.bar(tr('Strength', 'Stärke'), R.stats.str, mx.str, '#ff9a5a', R.stats.str)}${this.bar(tr('Speed', 'Tempo'), R.stats.spd, mx.spd, '#6ac0f2', R.stats.spd)}
      ${this.bar(tr('Smarts', 'Köpfchen'), R.stats.int, mx.int, '#c79bff', R.stats.int)}${this.bar(tr('Kids', 'Kinder'), R.stats.fert, mx.fert, '#ff9ab0', R.stats.fert)}${this.bar(tr('Lifespan', 'Lebensdauer'), R.stats.life, mx.life, '#ffd34a', R.stats.life + tr('y', ' J.'))}
      ${this.bar(tr('War-hungry', 'Kriegslust'), R.stats.aggr, 1, '#e2453c', Math.round(R.stats.aggr * 100) + '%')}
      <div class="muted">${tr('Loves', 'Mag')}: ${R.likes.map(b => BIOMES[b].name).join(', ')}</div></div>`).join('');
  },
  alm_faiths() {
    const S = Sim.S;
    if (!S.rels.length) return `<p class="muted">${tr('No faiths yet. They appear once a realm discovers Mysticism, or use the Prophet power.', 'Noch keine Glauben. Sie entstehen, sobald ein Reich Mystik entdeckt. Oder nutz die Kraft Prophet.')}</p>`;
    const fol = {}; for (const s of S.setts) if (s.rel) fol[s.rel] = (fol[s.rel] || 0) + s.pop;
    return S.rels.slice().sort((a, b) => (fol[b.id] || 0) - (fol[a.id] || 0)).map(r => {
      const p = r.parent && Sim.RL(r.parent), home = Sim.ST(r.home);
      return `<div class="card" style="${fol[r.id] ? '' : 'opacity:.55'}"><div class="row">${this.symSVG(r)}<div style="flex:1"><b style="font-size:15px">${esc(r.name)}</b><div class="muted">${tr('god', 'Gott')}: ${esc(r.god)} · ${tr('founded year', 'gegründet im Jahr')} ${r.founded} ${tr('by', 'von')} ${esc(r.founder)}${home ? tr(' in ', ' in ') + esc(home.name) : ''}${p ? tr(' · split from ', ' · abgespalten von ') + esc(p.name) : ''}</div></div><b style="color:#2b2018">${fol[r.id] || 0}</b></div>
        <div style="margin-top:6px">${r.tenets.map(t => `<span class="tr god" title="${esc(TENETS[t].txt)}">${TENETS[t].name}</span>`).join('')}</div><div class="muted">${r.tenets.map(t => TENETS[t].txt).join(' · ')}</div>${fol[r.id] ? '' : `<div class="muted">${tr('no followers left', 'keine Anhänger mehr')}</div>`}</div>`;
    }).join('');
  },
  alm_tongues() {
    const S = Sim.S, sp = {};
    for (const s of S.setts) sp[s.lang] = (sp[s.lang] || 0) + s.pop;
    const kids = {}; for (const L of S.langs) if (L.parent >= 0) (kids[L.parent] = kids[L.parent] || []).push(L);
    const tot = L => (sp[L.id] || 0) + (kids[L.id] || []).reduce((a, c) => a + tot(c), 0);
    const node = L => {
      const n = sp[L.id] || 0;
      const words = ['sun', 'water', 'king', 'god', 'peace'].map(c => `<div>${esc(L.lex[c])}<small>${GER ? CONCEPT_DE[c] : c}</small></div>`).join('');
      return `<div class="tree-node"><div class="card" style="margin:6px 0;${n ? '' : 'opacity:.6'}"><div class="row"><b style="flex:1">${esc(L.name)}</b><span class="muted">${n ? n + tr(' speakers', ' Sprecher') : L.parent < 0 ? tr('root tongue', 'Ursprache') : tr('no speakers', 'keine Sprecher')}</span></div><div class="muted">${L.parent < 0 ? tr('the ancient tongue of the ', 'die alte Sprache · ') + RACES[RACE_BY_ID[L.race]].name : tr('born in year ', 'entstanden im Jahr ') + L.born}</div><div class="words">${words}</div></div>${(kids[L.id] || []).map(node).join('')}</div>`;
    };
    const roots = S.langs.filter(L => L.parent < 0 && tot(L) > 0);
    if (!roots.length) return `<p class="muted">${tr('No one speaks yet.', 'Noch spricht niemand.')}</p>`;
    return `<div class="muted" style="margin-bottom:6px">${tr('Every people starts with an ancient root tongue. Each tribe, far town and rebellion grows its own new language out of it — see how the words change.', 'Jedes Volk beginnt mit einer alten Ursprache. Aus ihr wachsen neue Sprachen für jeden Stamm, jede ferne Stadt und jeden Aufstand. Schau, wie sich die Wörter verändern.')}</div>` + roots.map(r => node(r).replace('tree-node', 'tree-node" style="border:0;margin:0;padding:0')).join('');
  },
  alm_history() {
    const S = Sim.S, f = this.histF || 'all';
    const filt = {all: () => true, big: e => e.big, war: e => ['war', 'peace', 'sword', 'rebel', 'ally', 'outlaw'].includes(e.ic), faith: e => e.ic === 'faith', tech: e => ['tech', 'era', 'wonder', 'rocket', 'town', 'epoch'].includes(e.ic), people: e => ['crown', 'skull', 'star', 'art', 'culture', 'lang', 'forge'].includes(e.ic)};
    const chips = (GER ? [['all', 'Alles'], ['big', 'Große Momente'], ['war', 'Kriege'], ['tech', 'Erfindungen'], ['faith', 'Glaube'], ['people', 'Leute']] : [['all', 'All'], ['big', 'Big moments'], ['war', 'Wars'], ['tech', 'Inventions'], ['faith', 'Faith'], ['people', 'People']]).map(([k, n]) => `<button class="chip${f === k ? ' on' : ''}" data-hf="${k}" style="padding:6px 10px;font-size:12.5px">${n}</button>`).join('');
    const evs = S.chron.filter(filt[f]).slice(-160).reverse();
    setTimeout(() => $('shBody').querySelectorAll('[data-hf]').forEach(b => b.onclick = () => { this.histF = b.dataset.hf; this.renderSheet(true) }), 0);
    return `<div class="chips" style="margin-bottom:8px">${chips}</div>` + evs.map(e => `<div class="ev${e.big ? ' big' : ''}" data-go="${e.x},${e.yy}"><span class="y">${e.y}</span><span class="i">${evIc(e.ic)}</span><span>${esc(e.t)}</span></div>`).join('');
  },
  // ---------------- toasts ----------------
  toast(e) {
    const box = $('toasts');
    const el = document.createElement('div'); el.className = 'toast glass';
    el.innerHTML = `<span class="ic">${evIc(e.ic)}</span><span>${esc(e.t)}</span>`;
    if (e.x >= 0) el.onclick = () => this.flyTo(e.x + .5, (e.yy ?? e.y) + .5, 12);
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400) }, 5200);
  },
  pullEvents() {
    const evs = Sim.events; if (!evs.length) return;
    for (const e of evs) {
      if (e.big && this.watch && e.x >= 0 && this.T >= this.watch.hold) { this.fly = {x: e.x + .5, y: e.yy + .5, z: e.ic === 'era' || e.ic === 'crown' ? 14 : 18, slow: 1}; this.watch.hold = this.T + 6; this.watch.next = this.T + 8 }
      if (e.big) { this.toast(e); if (EV_SND[e.ic]) Snd.play(EV_SND[e.ic]); if (e.x >= 0 && e.ic === 'era') Ren.parts.push({t: 'text', txt: e.t.replace(GER ? /^.* erreicht die / : /^The .* entered the /, '').replace('!', ''), x: e.x + .5, y: e.yy - 1.5, life: 3, max: 3, size: 18, c: '#f6eedb'}) }
      this.unseen++;
    }
    evs.length = 0;
    if (!(this.sheet && this.sheet.kind === 'alm' && this.sheet.tab === 'history')) $('histBadge').textContent = this.unseen > 99 ? '99+' : this.unseen || '';
    else this.unseen = 0;
  },
  // ---------------- main loop ----------------
  loop(t) {
    const dt = Math.min(.1, (t - this.lastT) / 1000); this.lastT = t; this.T = t / 1000;
    if (this.watch && this.started && Sim.S) this.watchTick(this.T);
    if (Sim.S && !this.busy) {
      if (this.speed > 0) {
        this.acc = (this.acc || 0) + dt * this.speed / DT;
        let n = Math.floor(this.acc); this.acc -= n;
        const t0 = performance.now();
        while (n-- > 0) { Sim.step(); if (performance.now() - t0 > 24) { this.acc = 0; break } }
      }
      // painting with a power
      const P = this.painting;
      if (P) {
        P.acc -= dt;
        if (P.acc <= 0) { P.acc = P.p.every || .15; const msg = Powers.use(P.p, P.x, P.y, P.first); if (msg && P.first) this.hint(esc(msg)); P.first = false }
      }
      // map glide
      if (this.fly) {
        const c = Ren.cam, f = this.fly, kp = f.slow ? 1 - Math.pow(.05, dt) : .14, kz = f.slow ? 1 - Math.pow(.08, dt) : .12;
        c.x += (f.x - c.x) * kp; c.y += (f.y - c.y) * kp; c.z += (f.z - c.z) * kz;
        f.age = (f.age || 0) + dt;
        // done when there, or when the map edge stops us getting closer
        if ((Math.abs(f.x - c.x) < .05 && Math.abs(f.y - c.y) < .05 && Math.abs(f.z - c.z) < .1) || f.age > 5) this.fly = null;
        Ren.clampCam();
      } else if (!this.painting && (Math.abs(this.vel[0]) > .001 || Math.abs(this.vel[1]) > .001)) {
        Ren.cam.x -= this.vel[0]; Ren.cam.y -= this.vel[1]; this.vel[0] *= .9; this.vel[1] *= .9; Ren.clampCam();
      }
      Ren.pullFx();
      Ren.frame(dt);
      if (Ren.brush) this.drawBrush();
      if (this.started) this.pullEvents(); else Sim.events.length = 0;
      this._uiT = (this._uiT || 0) + dt;
      if (this._uiT > .3) { this._uiT = 0; this.updateTop(); if (this.sheet && this.sheet.kind !== 'alm' && performance.now() - (this._touchSheet || 0) > 1500) this.renderSheet() }
      if (this.started && t - this.lastSave > 45000) { this.lastSave = t; this.save() }
    }
    requestAnimationFrame(tt => this.loop(tt));
  },
  drawBrush() {
    const g = Ren.g, b = Ren.brush, [x, y] = Ren.toScreen(b.x, b.y);
    g.setTransform(Ren.dpr, 0, 0, Ren.dpr, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); g.arc(x, y, Math.max(10, b.r * Ren.cam.z), 0, 7); g.stroke(); g.setLineDash([]);
  },
  updateTop() {
    const S = Sim.S;
    $('tYear').textContent = tr('Year ', 'Jahr ') + S.year;
    const E = Ages.cur(); if (this._ep !== E.id) { this._ep = E.id; $('eDot').style.background = E.col; $('eName').textContent = Ages.name(E) }
    let top = 0; for (const k of S.kings) top = Math.max(top, k.era);
    $('tInfo').textContent = GER ? `${S.kings.length} ${S.kings.length === 1 ? 'Reich' : 'Reiche'} · ${fmt(S.people || 0)} Leute · ${S.kings.length ? ERAS[top].name : 'noch niemand'}` : `${S.kings.length} realm${S.kings.length === 1 ? '' : 's'} · ${fmt(S.people || 0)} people · ${S.kings.length ? ERAS[top].name : 'no one yet'}`;
    if (this.started) { try { const b = +(localStorage.getItem('kgames.worldspark.best') || 0); if (S.year > b) localStorage.setItem('kgames.worldspark.best', S.year) } catch (e) {} }
  },
  // ---------------- worlds ----------------
  sizes: {s: [128, 88, 12], m: [192, 128, 10], l: [256, 170, 8]},
  makeWorld(o, seed) {
    const [W, H, PX] = this.sizes[o.size];
    const small = Math.min(screen.width, screen.height) < 500;
    Sim.newWorld({W, H, seed: seed ?? (Math.random() * 1e9) | 0, type: o.type, peoples: +o.peoples, small});
    if (small) Sim.S.maxUnits = Math.min(Sim.S.maxUnits, 1500);
    Sim.S.maxUnits = Math.min(Sim.S.maxUnits, 2600);
    Sim.S.px = PX;
    Terrain.init(Sim.S.M, PX);
    Ren.newWorld();
  },
  bindStart() {
    document.querySelectorAll('.start .chips').forEach(ch => ch.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      ch.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
      this.opts[ch.dataset.o] = b.dataset.v; Snd.play('tap');
    }));
    $('startRaces').innerHTML = RACES.map((R, i) => `<img src="${Port.person(i, R.cloth, {frame: i % 2})}" alt="${R.name}" title="${R.name}">`).join('');
    $('bGo').onclick = () => { Snd.ctx(); Snd.play('era'); this.busyOn(tr('Shaping the world…', 'Die Welt entsteht…'), ''); setTimeout(() => { this.makeWorld(this.opts); this.begin(); this.busyOff(); if (this.opts.peoples === '0') { this.cat = 'life'; this.setPower(POWERS[0]); this.hint(tr('Pick a people below and <b>drag on green land</b> to place them', 'Wähl unten ein Volk und <b>zieh über grünes Land</b>, um es dort anzusiedeln')) } }, 60) };
    $('bCont').onclick = () => { Snd.ctx(); this.busyOn(tr('Waking your world…', 'Deine Welt wacht auf…'), ''); setTimeout(() => { if (this.load()) { this.begin(); this.busyOff() } else { this.busyOff(); this.toast({ic: 'skull', t: tr('Could not load that world, sorry. Make a new one!', 'Die Welt konnte nicht geladen werden, sorry. Mach eine neue!')}) } }, 60) };
    this.showStart(false);
  },
  showStart(fromMenu) {
    this.started = false; if (this.watch) this.toggleWatch(false);
    if (fromMenu) this.save();
    this.closeSheet();
    const saved = this.savedInfo();
    $('bCont').hidden = !saved; if (saved) $('bCont').textContent = tr(`Continue my world (year ${saved.year})`, `Meine Welt weiterspielen (Jahr ${saved.year})`);
    $('start').hidden = false;
    // a living world behind the menu
    this.makeWorld({type: 'continents', size: 'm', peoples: '8'}, 4242 + ((Math.random() * 1000) | 0));
    Sim.headless = true; for (let n = 0; n < 1600; n++) Sim.step(); Sim.headless = false;
    for (let c = 0; c < Sim.dirty.length; c++) if (Sim.dirty[c]) { Sim.dirty[c] = 0; const cx = (c % Sim.chunkW) * 16, cy = ((c / Sim.chunkW) | 0) * 16; Terrain.update(cx, cy, cx + 15, cy + 15) }
    Ren.cam.z = Ren.minZ * 1.6; this.setSpeed(2);
  },
  begin() {
    $('start').hidden = true; this.started = true; this.setSpeed(1);
    this.placeHint(); Ren.fit();
    Sim.events.length = 0; this.unseen = 0; $('histBadge').textContent = '';
    this.lastSave = performance.now();
    this.hint(tr('Pinch to zoom · drag to move · tap anyone to see their story', 'Mit zwei Fingern zoomen · ziehen zum Bewegen · tipp auf jemanden für seine Geschichte'));
  },
  busyOn(t, s) { this.busy = true; $('busyT').textContent = t; $('busyS').textContent = s; $('busyP').style.width = '0'; $('busy').hidden = false },
  busyOff() { this.busy = false; $('busy').hidden = true },
  skip(years) {
    if (this.busy) return;
    const S = Sim.S, target = S.year + years, startLen = S.chron.length, start = S.year;
    this.busyOn(tr(`Skipping ${years} years…`, `${years} Jahre vergehen…`), '');
    Sim.headless = true;
    const run = () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 30 && Sim.S.year < target) Sim.step();
      $('busyP').style.width = ((Sim.S.year - start) / years * 100) + '%';
      $('busyS').textContent = tr(`Year ${Sim.S.year} · ${Sim.S.kings.length} realms · ${fmt(Sim.S.people || 0)} people`, `Jahr ${Sim.S.year} · ${Sim.S.kings.length} Reiche · ${fmt(Sim.S.people || 0)} Leute`);
      if (Sim.S.year < target) return requestAnimationFrame(run);
      Sim.headless = false;
      for (let c = 0; c < Sim.dirty.length; c++) if (Sim.dirty[c]) { Sim.dirty[c] = 0; const cx = (c % Sim.chunkW) * 16, cy = ((c / Sim.chunkW) | 0) * 16; Terrain.update(cx, cy, cx + 15, cy + 15) }
      Sim.overlayDirty = true; this.busyOff(); Snd.play('era');
      const n = Sim.S.chron.length - startLen;
      this.toast({ic: 'spark', t: tr(`${years} years flew by. ${n} things happened. Look at the history!`, `${years} Jahre sind vergangen. ${n} Dinge sind passiert. Schau in die Geschichte!`)});
      this.openAlmanac('history');
    };
    requestAnimationFrame(run);
  },
  // ---------------- save / load ----------------
  KEY: 'kgames.worldspark.world',
  b64(a) { const u = a instanceof Uint8Array ? a : new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s) },
  unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u },
  // tiny run-length packing (PackBits) so saves stay small: most map layers are long runs of the same byte
  pack(a) {
    const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), out = new Uint8Array(u.length + (u.length >> 7) + 8); let o = 0, i = 0;
    while (i < u.length) {
      let r = 1; while (i + r < u.length && r < 128 && u[i + r] === u[i]) r++;
      if (r >= 3) { out[o++] = 257 - r; out[o++] = u[i]; i += r; continue }
      let j = i, n = 0; // literal run until the next run of 3
      while (j < u.length && n < 128 && !(j + 2 < u.length && u[j] === u[j + 1] && u[j] === u[j + 2])) { j++; n++ }
      out[o++] = n - 1; out.set(u.subarray(i, j), o); o += n; i = j;
    }
    return out.subarray(0, o);
  },
  unpack(p, T, n) {
    const out = new Uint8Array(n * T.BYTES_PER_ELEMENT); let o = 0, i = 0;
    while (i < p.length && o < out.length) { const c = p[i++]; if (c < 128) { out.set(p.subarray(i, i + c + 1), o); o += c + 1; i += c + 1 } else { out.fill(p[i++], o, o + 257 - c); o += 257 - c } }
    return new T(out.buffer);
  },
  save() {
    if (!this.started || !Sim.S) return;
    try {
      const S = Sim.S, M = S.M;
      const map = {W: M.W, H: M.H, N: M.N, seed: M.seed, type: M.type, rivers: M.rivers, landSize: M.landSize};
      for (const k of Object.keys(MAP_ARRAYS)) map[k] = this.b64(this.pack(M[k]));
      const skip = {path: 1, next: 1, bub: 1, mv: 1}, keys = Object.keys(Sim.blank());
      const live = S.units.filter(u => !u.dead);
      for (const u of live) for (const k in u) if (!keys.includes(k) && !skip[k]) keys.push(k);
      const ukeys = keys.filter(k => !skip[k]);
      const units = live.map(u => ukeys.map(k => k === 'st' && u.st === 'go' ? 'idle' : u[k] === undefined ? null : u[k]));
      const data = Object.assign({}, S, {ver: 4, M: map, units, ukeys, rng: Sim.rng.s, saved: Date.now()});
      const json = JSON.stringify(data, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
      localStorage.setItem(this.KEY, json);
      localStorage.setItem(this.KEY + '.info', JSON.stringify({year: S.year, kings: S.kings.length}));
    } catch (e) { console.warn('save failed', e) }
  },
  savedInfo() { try { return JSON.parse(localStorage.getItem(this.KEY + '.info') || 'null') } catch (e) { return null } },
  load() {
    try {
      const raw = localStorage.getItem(this.KEY); if (!raw) return false;
      const d = JSON.parse(raw), m = d.M; if (d.ver !== 2 && d.ver !== 3 && d.ver !== 4) return false;
      if (d.ver === 2) Ages.migrate(d);
      if (d.ver === 3) Ages.migrate4(d);
      const M = {W: m.W, H: m.H, N: m.N, seed: m.seed, type: m.type, rivers: m.rivers, landSize: m.landSize};
      for (const [k, T] of Object.entries(MAP_ARRAYS)) M[k] = m[k] ? this.unpack(this.unb64(m[k]), T, m.N) : new T(m.N);
      const ks = d.ukeys; delete d.ukeys;
      d.M = M; d.units = d.units.map(a => { const u = Sim.blank(); for (let i = 0; i < ks.length; i++) u[ks[i]] = a[i]; return u });
      Sim.rng = new RNG(d.rng); delete d.rng;
      Sim.S = d; Sim.reindex(); Sim.initTransient();
      if (d.fixTools) { delete d.fixTools; for (const u of d.units) { Sim.fixTool(u); if (u.r >= 0 && u.hm && u.k && Sim.K(u.k) && Sim.K(u.k).era < 1 && !Gear.lid(u.hm)) u.hm = 0 } }
      Terrain.init(M, d.px || 10); Ren.newWorld();
      return true;
    } catch (e) { console.warn('load failed', e); return false }
  },
  leave() { this.save(); if (window.parent !== window) parent.postMessage('kgames:close', '*'); else location.href = '../' },
};
const MAP_ARRAYS = {h: Float32Array, b: Uint8Array, b0: Uint8Array, tr: Uint8Array, moist: Float32Array, temp: Float32Array, riv: Uint8Array, field: Uint8Array, pave: Uint8Array, own: Int32Array, bld: Int32Array, fire: Uint8Array, ash: Uint16Array, land: Int32Array, road: Uint8Array, wear: Uint8Array};

UI.init();
if (/[?&]debug/.test(location.search)) window.ws = {Sim, Ren, UI, Powers, Terrain, POWER, TITAN, DRAKE};
