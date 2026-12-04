// Permite abrir la app sin conexión. Primero intenta la red, así las actualizaciones llegan solas.
const CACHE = 'ikmes-teleprompter-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/prompter.js', 'js/matcher.js', 'js/voice.js', 'js/importer.js', 'js/store.js', 'js/ui.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('ikmes-')).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const library = url.hostname === 'cdn.jsdelivr.net';
  if (request.method !== 'GET' || (url.origin !== location.origin && !library)) return;
  // El modelo de voz es grande y se guarda aparte
  if (url.pathname.includes('/models/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // La biblioteca de PDF tiene versión fija: si ya está guardada se usa directamente
    if (library) {
      const saved = await cache.match(request);
      if (saved) return saved;
    }
    try {
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});
