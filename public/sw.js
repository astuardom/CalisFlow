const CACHE_VERSION = "calisflow-v2.5.0";
const STATIC_CACHE = `static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;
const MEDIA_CACHE = `media-${CACHE_VERSION}`;

const APP_SHELL = [
  "/",
  "/index.html",
  "/manifest.json",
  "/offline.html",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

const ALLOWED_EXTERNAL_PREFIXES = [
  "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@",
  "https://raw.githubusercontent.com/JahelCuadrado/ExerciseGymGifsDB/",
  "https://fonts.googleapis.com/",
  "https://fonts.gstatic.com/",
];

const MAX_MEDIA_ENTRIES = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL))
  );
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([STATIC_CACHE, RUNTIME_CACHE, MEDIA_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !validCaches.has(key)).map((key) => caches.delete(key))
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

// Restrict notification clicks strictly to same-origin URLs (prevents open redirect)
function resolveSafeNotificationUrl(rawUrl) {
  const fallback = "/?view=hydration";
  if (typeof rawUrl !== "string" || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (
      parsed.origin === self.location.origin &&
      (parsed.protocol === "https:" || parsed.protocol === "http:")
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data && event.notification.data.url;
  const targetUrl = resolveSafeNotificationUrl(rawUrl);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});

function isCacheableResponse(response) {
  if (!response || !response.ok) return false;
  const cacheControl = (response.headers.get("Cache-Control") || "").toLowerCase();
  if (cacheControl.includes("no-store") || cacheControl.includes("private")) {
    return false;
  }
  return true;
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxEntries) {
    await Promise.all(keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key)));
  }
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put("/index.html", response.clone());
    }
    return response;
  } catch {
    const cachedApp =
      (await caches.match(request)) ||
      (await caches.match("/index.html")) ||
      (await caches.match("/"));
    return cachedApp || (await caches.match("/offline.html"));
  }
}

async function cacheFirst(request, cacheName, maxEntries) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
      if (maxEntries) {
        void trimCache(cacheName, maxEntries);
      }
    }
    return response;
  } catch {
    return new Response("Recurso no disponible sin conexión", { status: 503 });
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  return cached || (await networkPromise) || new Response("Offline", { status: 503 });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (request.headers.has("Authorization")) return;

  const url = new URL(request.url);

  // Navigation requests (SPA routes)
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  // Same-origin static assets only (exclude any future /api/ endpoints)
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/")) return;
    if (/\.(?:js|css|svg|png|jpg|jpeg|webp|woff2?|json)$/.test(url.pathname)) {
      event.respondWith(cacheFirst(request, STATIC_CACHE));
      return;
    }
    return;
  }

  // Scoped external catalog JSON, GIFs, and Google Fonts
  const isAllowedExternal = ALLOWED_EXTERNAL_PREFIXES.some((prefix) =>
    request.url.startsWith(prefix)
  );
  if (isAllowedExternal) {
    if (url.pathname.endsWith(".json")) {
      event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE));
      return;
    }
    event.respondWith(cacheFirst(request, MEDIA_CACHE, MAX_MEDIA_ENTRIES));
  }
});
