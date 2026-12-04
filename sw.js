const CACHE_NAME = 'nsn-cache-v3';
const APP_SHELL = [
  './natationsavoirnager.html',
  './manifest.webmanifest',
  './vendor/xlsx.full.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL).catch(()=>{}))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET') return;
  // Ne jamais intercepter les appels à l'API Google Apps Script : les données
  // doivent toujours passer par le réseau (la gestion hors-ligne des résultats
  // se fait côté application, pas via le cache du service worker).
  if(event.request.url.indexOf('script.google.com') !== -1) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request).then(cached => {
        const networkFetch = fetch(event.request).then(res => {
          if(res && res.ok) cache.put(event.request, res.clone());
          return res;
        }).catch(() => cached || (event.request.mode === 'navigate' ? cache.match('./natationsavoirnager.html') : undefined));
        return cached || networkFetch;
      })
    )
  );
});
