// offline copy of k´s-fully-original-games: everything is saved on the device on the first visit,
// then pages load from the copy (and quietly update it when there's internet)
const V = 'kgames-3edd557f0f';
const FILES = ["./", "blip-hop/", "mote-mixer/", "blip-hop/cover.png", "blip-hop/index.html", "fonts/lilita-one.woff2", "fonts/pixelify-sans.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "mote-mixer/cover.png", "mote-mixer/engine.js", "mote-mixer/families.js", "mote-mixer/index.html", "mote-mixer/mats.js", "mote-mixer/ui.js"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res }).catch(() => hit || Response.error());
    return hit || net;
  }));
});
