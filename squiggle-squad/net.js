// Squiggle Squad networking.
// A tiny MQTT 3.1.1 client over WebSocket, and a "bus" that talks to a few free public
// MQTT brokers at the same time. Every message goes out on all of them; the receiver keeps
// the first copy and puts them back in order. So if one broker is down the game keeps going.
'use strict';
const NET = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  // The last one uses the normal web port 443, so it also gets through school and hotel Wi-Fi
  // that only lets normal websites through.
  const DEFAULT_BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://public:public@public.cloud.shiftr.io',
  ];
  // "wss://user:pass@host/path" -> the WebSocket address plus the MQTT login
  function parseUrl(u) {
    const m = /^(wss?:\/\/)(?:([^:@\/]*):([^@\/]*)@)?(.*)$/.exec(u);
    if (!m) return { url: u, host: u, user: '', pass: '' };
    return { url: m[1] + m[4], host: m[4].split(/[:\/]/)[0], user: m[2] ? decodeURIComponent(m[2]) : '', pass: m[3] ? decodeURIComponent(m[3]) : '' };
  }

  function vlen(n) { // MQTT "remaining length" bytes
    const out = [];
    do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 128; out.push(b) } while (n > 0);
    return out;
  }
  function str(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b] }
  function packet(head, body) { return new Uint8Array([head, ...vlen(body.length), ...body]) }

  class Mqtt {
    constructor(url, clientId, will, onMsg, onState) {
      const p = parseUrl(url);
      this.url = p.url; this.host = p.host; this.user = p.user; this.pass = p.pass;
      this.cid = clientId; this.will = will; this.onMsg = onMsg; this.onState = onState;
      this.subs = new Set(); this.up = false; this.ws = null; this.buf = new Uint8Array(0);
      this.pid = 1; this.tries = 0; this.closed = false; this.lastRx = 0; this.timer = null;
      // what happened, for the connection check screen
      this.diag = { state: 'trying', why: '', ms: 0, attempts: 0, everUp: false, at: Date.now() };
      this.connect();
    }
    note(state, why, t0) { Object.assign(this.diag, { state, why, ms: t0 ? Date.now() - t0 : 0, at: Date.now() }) }
    connect() {
      if (this.closed) return;
      let ws;
      const t0 = Date.now(); let opened = false, timedOut = false; this.ackFail = false;
      this.diag.attempts++;
      if (this.diag.state !== 'up') this.diag.state = 'trying';
      try { ws = new WebSocket(this.url, ['mqtt']) } catch (e) { this.note('down', 'error', t0); this.retry(); return }
      this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
      const dead = setTimeout(() => { if (!this.up) { timedOut = true; try { ws.close() } catch (e) {} } }, 8000);
      ws.onopen = () => {
        opened = true;
        let flags = 0x02; // clean session
        const pay = str(this.cid);
        // will: retained + empty = clears our lobby ad if we vanish. Skipped on servers that need a login
        // (not sure they all take it, and stale ads time out on their own anyway).
        if (this.will && !this.user) { flags |= 0x04 | 0x20; pay.push(...str(this.will.topic), 0, 0) }
        if (this.user) { flags |= 0x80; pay.push(...str(this.user)) }
        if (this.user && this.pass) { flags |= 0x40; pay.push(...str(this.pass)) }
        ws.send(packet(0x10, [...str('MQTT'), 4, flags, 0, 40, ...pay]));
      };
      ws.onmessage = e => { this.lastRx = Date.now(); this.feed(new Uint8Array(e.data)) };
      ws.onclose = ws.onerror = () => {
        clearTimeout(dead);
        if (this.ws !== ws) return;
        this.ws = null;
        if (this.up) { this.up = false; this.note('down', 'lost', 0); this.onState() }
        else if (!this.ackFail) this.note('down', opened ? 'noanswer' : timedOut ? 'timeout' : 'blocked', t0);
        this.retry();
      };
    }
    retry() {
      if (this.closed) return;
      clearTimeout(this.timer);
      const wait = Math.min(15000, 800 * Math.pow(2, this.tries++)) * (0.7 + Math.random() * 0.6);
      this.timer = setTimeout(() => this.connect(), wait);
    }
    feed(chunk) {
      const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length);
      let at = 0;
      for (;;) {
        if (b.length - at < 2) break;
        let len = 0, mul = 1, i = at + 1, ok = false;
        while (i < b.length && i < at + 5) { const x = b[i++]; len += (x & 127) * mul; mul *= 128; if (!(x & 128)) { ok = true; break } }
        if (!ok || b.length < i + len) break;
        this.handle(b[at], b.subarray(i, i + len));
        at = i + len;
      }
      this.buf = b.slice(at);
    }
    handle(head, body) {
      const type = head >> 4;
      if (type === 2) { // CONNACK
        if (body[1] !== 0) { this.ackFail = true; this.note('down', 'refused', 0); try { this.ws.close() } catch (e) {} return }
        this.up = true; this.tries = 0; this.diag.everUp = true; this.note('up', '', 0);
        for (const t of this.subs) this.sendSub(t, true);
        this.onState();
      } else if (type === 3) { // PUBLISH
        const qos = (head >> 1) & 3, tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        const pay = body.subarray(2 + tl + (qos ? 2 : 0));
        if (qos === 1) { const id = body.subarray(2 + tl, 4 + tl); this.raw(packet(0x40, [id[0], id[1]])) }
        this.onMsg(topic, pay.length ? dec.decode(pay) : '', !!(head & 1));
      }
    }
    raw(p) { if (this.ws && this.ws.readyState === 1) try { this.ws.send(p) } catch (e) {} }
    sendSub(topic, on) {
      const id = this.pid = (this.pid % 65000) + 1;
      if (on) this.raw(packet(0x82, [id >> 8, id & 255, ...str(topic), 0]));
      else this.raw(packet(0xa2, [id >> 8, id & 255, ...str(topic)]));
    }
    sub(topic) { if (this.subs.has(topic)) return; this.subs.add(topic); if (this.up) this.sendSub(topic, true) }
    unsub(topic) { if (!this.subs.delete(topic)) return; if (this.up) this.sendSub(topic, false) }
    pub(topic, text, retain) {
      if (!this.up) return false;
      this.raw(packet(retain ? 0x31 : 0x30, [...str(topic), ...enc.encode(text)]));
      return true;
    }
    ping() {
      if (!this.up) return;
      if (Date.now() - this.lastRx > 60000) { try { this.ws.close() } catch (e) {} return }
      this.raw(new Uint8Array([0xc0, 0]));
    }
    close() {
      this.closed = true; clearTimeout(this.timer);
      if (this.ws) { this.raw(new Uint8Array([0xe0, 0])); try { this.ws.close() } catch (e) {} }
      this.ws = null; this.up = false;
    }
  }

  // ---- the bus: several brokers, one stream of messages ----
  class Bus {
    constructor(myId, opts = {}) {
      this.id = myId; this.inst = Math.random().toString(36).slice(2, 8);
      this.handlers = []; this.stateHandlers = [];
      this.seq = new Map();     // my next number per topic
      this.seen = new Map();    // sender instance + topic -> {next, buf, timer}
      this.subs = new Set();
      let list = DEFAULT_BROKERS;
      try { const q = new URLSearchParams(location.search).get('brokers'); if (q !== null) list = q ? q.split(',') : [] } catch (e) {}
      this.offline = !list.length || opts.offline;
      const will = opts.will ? { topic: opts.will } : null;
      this.conns = this.offline ? [] : list.map((u, i) =>
        new Mqtt(u, 'sq' + myId + 'x' + i + Math.random().toString(36).slice(2, 5), will,
          (t, s, r) => this.rx(t, s, r), () => this.changed()));
      this.wasUp = false; this.upSince = 0;
      this.pinger = setInterval(() => this.conns.forEach(c => c.ping()), 20000);
      // phones kill sockets in the background: try again right away when we're back
      addEventListener('online', () => this.kick());
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.kick() });
    }
    get up() { return this.conns.some(c => c.up) }
    get count() { return this.conns.filter(c => c.up).length }
    diag() { return this.conns.map(c => Object.assign({ host: c.host }, c.diag)) }
    // try every server again right now (after the Wi-Fi came back, or from the check screen)
    kick() { this.conns.forEach(c => { if (!c.up && !c.closed) { c.tries = 0; clearTimeout(c.timer); if (!c.ws) c.connect() } }) }
    changed() {
      const up = this.up;
      if (up && !this.wasUp) this.upSince = Date.now();
      this.wasUp = up;
      this.stateHandlers.forEach(f => f(up));
    }
    on(f) { this.handlers.push(f) }
    onState(f) { this.stateHandlers.push(f) }
    sub(t) { this.subs.add(t); this.conns.forEach(c => c.sub(t)) }
    unsub(t) { this.subs.delete(t); this.conns.forEach(c => c.unsub(t)) }
    send(topic, msg, retain) {
      const q = (this.seq.get(topic) || 0) + 1; this.seq.set(topic, q);
      msg.f = this.id; msg.i = this.inst; msg.q = q;
      const s = JSON.stringify(msg);
      let any = false;
      for (const c of this.conns) any = c.pub(topic, s, retain) || any;
      return any;
    }
    clear(topic) { this.conns.forEach(c => c.pub(topic, '', true)) } // wipe a retained message
    rx(topic, text, retained) {
      if (!text) { this.deliver(topic, null, retained); return }
      let m; try { m = JSON.parse(text) } catch (e) { return }
      if (!m || typeof m !== 'object' || m.f === this.id) return;
      if (!this.subs.has(topic) && ![...this.subs].some(s => s.endsWith('/+') && topic.startsWith(s.slice(0, -1)))) return;
      if (typeof m.q !== 'number' || typeof m.i !== 'string') return;
      if (retained) { this.deliver(topic, m, true); return } // old stored ad, no ordering needed
      const key = m.i + '|' + topic;
      let st = this.seen.get(key);
      if (!st) { st = { next: m.q, buf: new Map(), timer: 0 }; this.seen.set(key, st) }
      if (m.q < st.next || st.buf.has(m.q)) return; // a copy from the other broker
      if (m.q === st.next) {
        st.next++; this.deliver(topic, m, false);
        while (st.buf.has(st.next)) { const x = st.buf.get(st.next); st.buf.delete(st.next); st.next++; this.deliver(topic, x, false) }
        if (!st.buf.size) { clearTimeout(st.timer); st.timer = 0 }
      } else {
        st.buf.set(m.q, m); // something got lost on the way: wait a moment for the other broker's copy
        if (!st.timer) st.timer = setTimeout(() => this.skip(topic, st), 400);
      }
      if (this.seen.size > 400) { const k = this.seen.keys().next().value; this.seen.delete(k) }
    }
    skip(topic, st) {
      st.timer = 0;
      const ks = [...st.buf.keys()].sort((a, b) => a - b);
      for (const k of ks) { const x = st.buf.get(k); st.buf.delete(k); st.next = k + 1; this.deliver(topic, x, false) }
    }
    deliver(topic, m, retained) { for (const f of this.handlers) try { f(topic, m, retained) } catch (e) { console.error(e) } }
    close() { clearInterval(this.pinger); this.conns.forEach(c => c.close()) }
  }
  return { Bus, DEFAULT_BROKERS };
})();
