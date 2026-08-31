const CACHE_NAME = 'bi-explorer-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(err => console.warn('Cache addAll failed:', err));
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      clients.claim(),
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              return caches.delete(cacheName);
            }
          })
        );
      })
    ])
  );
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // ONLY match GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // DO NOT intercept platform API endpoints, dev server endpoints, firebase calls, or any third party Google/Firebase APIs
  if (
    url.includes('/api/') ||
    url.includes('__aistudio') ||
    url.includes('firebase') ||
    url.includes('firestore') ||
    url.includes('google') ||
    !url.startsWith(self.location.origin)
  ) {
    return;
  }

  // Basic fetch handler to satisfy PWA requirements
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
