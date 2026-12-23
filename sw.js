// offline copy of k´s-fully-original-games: everything is saved on the device on the first visit,
// then pages load from the copy (and quietly update it when there's internet)
const V = 'kgames-57e55cd7bf';
const FILES = ["./", "blip-hop/", "mote-mixer/", "squiggle-squad/", "worldspark/", "blip-hop/cheats.js", "blip-hop/cover.png", "blip-hop/de.js", "blip-hop/dlc.js", "blip-hop/game.js", "blip-hop/index.html", "blip-hop/menu.js", "blip-hop/tree.js", "blip-hop/trophies.js", "fonts/alegreya-sans-500.woff2", "fonts/alegreya-sans-700.woff2", "fonts/alegreya-sans-800.woff2", "fonts/fraunces.woff2", "fonts/lilita-one.woff2", "fonts/patrick-hand.woff2", "fonts/pixelify-five-bold.woff2", "fonts/pixelify-five.woff2", "fonts/pixelify-sans.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "manifest.webmanifest", "mote-mixer/cover.png", "mote-mixer/de.js", "mote-mixer/engine.js", "mote-mixer/families.js", "mote-mixer/index.html", "mote-mixer/mats.js", "mote-mixer/ui.js", "squiggle-squad/board.js", "squiggle-squad/cover.png", "squiggle-squad/doodles.js", "squiggle-squad/game.js", "squiggle-squad/index.html", "squiggle-squad/net.js", "squiggle-squad/ui.js", "squiggle-squad/words.js", "worldspark/ages.js", "worldspark/civ.js", "worldspark/cover.jpg", "worldspark/data.js", "worldspark/de.js", "worldspark/gear.js", "worldspark/index.html", "worldspark/lang.js", "worldspark/powers.js", "worldspark/render.js", "worldspark/sim.js", "worldspark/sprites.js", "worldspark/ui.js", "worldspark/world.js"];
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
