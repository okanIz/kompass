// Service Worker: hält die App ohne Netz startbereit. Daten liegen in IndexedDB, nicht hier.
const CACHE = 'kompass-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './symbol.svg'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // Seite: erst Netz, sonst die gespeicherte Fassung
    e.respondWith(
      fetch(req)
        .then((res) => {
          const kopie = res.clone();
          caches.open(CACHE).then((c) => c.put('./', kopie));
          return res;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }
  // Dateien: aus dem Speicher, im Hintergrund aktualisieren
  e.respondWith(
    caches.match(req).then((treffer) => {
      const netz = fetch(req)
        .then((res) => {
          if (res.ok) {
            const kopie = res.clone();
            caches.open(CACHE).then((c) => c.put(req, kopie));
          }
          return res;
        })
        .catch(() => treffer);
      return treffer || netz;
    }),
  );
});
