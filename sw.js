const CACHE = "niazmandi-marvdasht-v142";
const SHELL = ["./", "./index.html", "./app.js", "./persian-text.js", "./app.css", "./messages.css", "./post-premium.css", "./post-premium.js", "./discovery.js", "./vendor/fuse.min.js", "./vendor/qrcode.min.js", "./admin.html", "./admin.css", "./admin.js", "./admin-login.js", "./admin-advanced.js", "./admin-advanced.css", "./admin-login.css", "./divar-sync.js", "./manifest.webmanifest", "./icons/icon.svg", "./icons/logo.svg", "./about.html", "./contact.html", "./terms.html", "./privacy.html", "./safety.html"];
const APP_CACHE_PREFIX = "niazmandi-marvdasht-";
const NAVIGATION_TIMEOUT_MS = 4500;
const ASSET_TIMEOUT_MS = 6500;

async function fetchWithTimeout(request, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function cachedResponse(request) {
  return (await caches.match(request, { ignoreSearch: true })) ||
    (request.mode === "navigate" ? await caches.match("./index.html") : null);
}

async function updateCache(request, timeoutMs) {
  try {
    const response = await fetchWithTimeout(request, timeoutMs);
    if (response && response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (_) {
    return null;
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    // Bound each asset request so a stalled connection cannot hold installation indefinitely.
    // Successful assets are cached independently; unavailable assets can be retried on the next visit.
    await Promise.allSettled(SHELL.map(path =>
      updateCache(new Request(new URL(path, self.registration.scope)), ASSET_TIMEOUT_MS)
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Keep the previous app cache as a recovery source during a partial/failed update.
    const old = keys.filter(key => key.startsWith(APP_CACHE_PREFIX) && key !== CACHE).sort().reverse();
    await Promise.all(old.slice(1).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept API/auth traffic or third-party requests.
  if (url.origin !== self.location.origin) return;

  const isShellAsset = SHELL.some(path => new URL(path, self.registration.scope).pathname === url.pathname);
  if (request.mode === "navigate") {
    // Start refresh immediately, but never make a returning visitor wait for it.
    const refresh = updateCache(request, NAVIGATION_TIMEOUT_MS);
    event.waitUntil(refresh);
    event.respondWith((async () => {
      const cached = await cachedResponse(request);
      if (cached) return cached;
      return (await refresh) || Response.error();
    })());
    return;
  }

  if (!isShellAsset) return;

  // Prefer a cached app asset immediately; refresh it in the background when possible.
  const refresh = updateCache(request, ASSET_TIMEOUT_MS);
  event.waitUntil(refresh);
  event.respondWith((async () => {
    const cached = await cachedResponse(request);
    if (cached) return cached;
    return (await refresh) || Response.error();
  })());
});

self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; }
    catch (_) { payload = { body: event.data ? event.data.text() : "" }; }
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const visible = windows.filter(client => client.visibilityState === "visible" && !new URL(client.url).pathname.endsWith("/admin.html"));
    if (visible.length) {
      for (const client of visible) client.postMessage({
        type: "marvdasht-push",
        conversationId: payload.conversationId || null
      });
      return;
    }
    await self.registration.showNotification(payload.title || "نیازمندی‌های مرودشت", {
      body: payload.body || "پیام جدیدی دریافت کردید.",
      icon: payload.icon || new URL("./icons/icon.svg", self.registration.scope).href,
      badge: payload.badge || new URL("./icons/icon.svg", self.registration.scope).href,
      tag: payload.tag || "marvdasht-message",
      renotify: false,
      data: {
        url: payload.url || "./?openMessages=1",
        conversationId: payload.conversationId || null
      }
    });
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL(event.notification.data?.url || "./?openMessages=1", self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin && !new URL(client.url).pathname.endsWith("/admin.html") && "navigate" in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
