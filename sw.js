// Ritam service worker – app radi offline
// Cache ime mijenjaj samo kad mijenjaš ikone ili manifest
const V = 'ritam-1.1.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  if (u.origin === location.origin) {
    // version.json uvijek s interneta, da aplikacija vidi novu verziju
    if (u.pathname.endsWith('/version.json')) return;
    if (r.mode === 'navigate') {
      // Mreža prvo (da dobiješ nove verzije), keš kad nema interneta
      e.respondWith(
        fetch(r).then(res => {
          const c = res.clone();
          caches.open(V).then(x => x.put('./index.html', c));
          return res;
        }).catch(() => caches.match('./index.html'))
      );
      return;
    }
    e.respondWith(caches.match(r).then(m => m || fetch(r)));
    return;
  }

  // Google fontovi: keš pa osvježi
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V).then(async c => {
      const m = await c.match(r);
      const f = fetch(r).then(res => { c.put(r, res.clone()); return res; }).catch(() => m);
      return m || f;
    }));
  }
});
