// Meta Ads Marketing Lab – offline cache (version changes whenever index.html changes)
const CACHE = 'marketing-lab-36fa8ff853';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-512-maskable.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];
// cache: 'reload' skips the browser's HTTP cache, so a new version never stores an old copy of the page
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('marketing-lab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // the course page: online → always the latest version (saved for offline); offline or very slow → the saved copy
  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const fresh = fetch(new Request('./index.html', { cache: 'no-cache' })).then(r => { if (r.ok) c.put('./index.html', r.clone()); return r; });
      const timeout = new Promise(res => setTimeout(res, 4000));
      try {
        const r = await Promise.race([fresh, timeout.then(() => c.match('./index.html'))]);
        if (r) return r;
        return await fresh;
      } catch (err) { return (await c.match('./index.html')) || Response.error(); }
    }));
    return;
  }
  // own files + Google Fonts: cache first, fill the cache on first use
  if (url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; } catch (err) { return hit || Response.error(); }
    }));
  }
  // everything else (Meta, Google Sheets links…) goes straight to the network
});
