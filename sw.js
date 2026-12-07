const CACHE_NAME = 'nsn-cache-v4';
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
  // Mise en cache fichier par fichier : un échec ponctuel (CDN GitHub Pages
  // temporairement indisponible) sur une icône ne doit pas empêcher la mise
  // en cache des autres fichiers (contrairement à cache.addAll, qui est
  // tout-ou-rien et aurait laissé l'application sans aucun cache hors ligne).
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.all(APP_SHELL.map(url =>
        fetch(url, { cache: 'reload' }).then(res => {
          if(res && res.ok) return cache.put(url, res);
        }).catch(() => {})
      ))
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('nsn-cache-') && k !== CACHE_NAME).map(k => caches.delete(k))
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
