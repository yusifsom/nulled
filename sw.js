const CACHE_PREFIX = 'nulled-pwa::';
const CACHE_VERSION = 'v1.0.4';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const REQUIRED_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/domain/state.js',
  './js/ui/threshold.js'
];

const OPTIONAL_ASSETS = [
  './assets/icon-180.png',
  './assets/icon.svg'
];

function getScopeBaseUrl() {
  return self.registration && self.registration.scope
    ? self.registration.scope
    : self.location.href;
}

function resolveScopedUrl(relPath) {
  return new URL(relPath, getScopeBaseUrl()).href;
}

async function matchInOwnCache(requestOrUrl) {
  const cache = await caches.open(CACHE_NAME);
  return cache.match(requestOrUrl);
}

self.addEventListener('install', (event) => {
  const requiredUrls = REQUIRED_ASSETS.map((relPath) => resolveScopedUrl(relPath));
  const optionalUrls = OPTIONAL_ASSETS.map((relPath) => resolveScopedUrl(relPath));

  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(requiredUrls);

      await Promise.allSettled(
        optionalUrls.map((url) => cache.add(url))
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  const scopeUrl = new URL(getScopeBaseUrl());
  if (!requestUrl.pathname.startsWith(scopeUrl.pathname)) return;

  const indexUrl = resolveScopedUrl('./index.html');
  const rootUrl = resolveScopedUrl('./');
  const isNavigation = event.request.mode === 'navigate';

  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(indexUrl, copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedIndex = await matchInOwnCache(indexUrl);
          if (cachedIndex) return cachedIndex;
          return matchInOwnCache(rootUrl);
        })
    );
    return;
  }

  event.respondWith(
    matchInOwnCache(event.request).then(async (cached) => {
      if (cached) return cached;

      try {
        const response = await fetch(event.request);
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          const cache = await caches.open(CACHE_NAME);
          await cache.put(event.request, copy);
        }
        return response;
      } catch (_) {
        return matchInOwnCache(event.request);
      }
    })
  );
});
