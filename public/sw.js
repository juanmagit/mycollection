const BASE_PATH = "/mycollection";
const APP_CACHE = "mycollection-app-v1";
const IMAGE_CACHE = "mycollection-images-v1";
const MAX_CACHED_IMAGES = 600;

const PRECACHE_URLS = [
  `${BASE_PATH}/`,
  `${BASE_PATH}/sagas/`,
  `${BASE_PATH}/stats/`,
  `${BASE_PATH}/config/`,
  `${BASE_PATH}/index.txt`,
  `${BASE_PATH}/sagas/index.txt`,
  `${BASE_PATH}/stats/index.txt`,
  `${BASE_PATH}/config/index.txt`,
  `${BASE_PATH}/manifest.webmanifest`,
  `${BASE_PATH}/icons/icon-192.png`,
  `${BASE_PATH}/icons/icon-512.png`,
  `${BASE_PATH}/icons/icon.svg`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            fetch(url, { cache: "no-cache" }).then((response) => {
              if (response.ok) {
                return cache.put(url, response);
              }
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([APP_CACHE, IMAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (!allowedCaches.has(name)) {
              return caches.delete(name);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

async function trimImageCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHED_IMAGES) return;
  const excess = keys.length - MAX_CACHED_IMAGES;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

async function handleImageRequest(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone()).then(() => trimImageCache(cache));
    }
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

async function handleNavigationRequest(request, url) {
  const cache = await caches.open(APP_CACHE);
  const normalizedUrl = `${url.origin}${url.pathname}`;

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(normalizedUrl, response.clone());
    }
    return response;
  } catch {
    const cachedExact = await cache.match(normalizedUrl);
    if (cachedExact) return cachedExact;

    const cachedIgnoreSearch = await cache.match(request, {
      ignoreSearch: true,
    });
    if (cachedIgnoreSearch) return cachedIgnoreSearch;

    const cachedHome = await cache.match(`${BASE_PATH}/`);
    if (cachedHome) return cachedHome;

    return new Response("Sin conexión", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function handleStaticAssetRequest(request, isImmutable) {
  const cache = await caches.open(APP_CACHE);

  if (isImmutable) {
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  }

  // Network-first for mutable same-origin files (RSC .txt payloads, manifest, etc.)
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cache TMDB posters & backdrops for offline viewing
  if (url.hostname === "image.tmdb.org") {
    event.respondWith(handleImageRequest(request));
    return;
  }

  // Only handle same-origin requests within our app basePath
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(BASE_PATH)) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigationRequest(request, url));
    return;
  }

  const isImmutable = url.pathname.startsWith(`${BASE_PATH}/_next/static/`);
  event.respondWith(handleStaticAssetRequest(request, isImmutable));
});
