const CACHE = "niazmandi-marvdasht-v140";
const SHELL = ["./", "./index.html", "./app.js", "./persian-text.js", "./app.css", "./messages.css", "./post-premium.css", "./post-premium.js", "./discovery.js", "./vendor/fuse.min.js", "./vendor/qrcode.min.js", "./admin.html", "./admin.css", "./admin.js", "./admin-login.js", "./admin-advanced.js", "./admin-advanced.css", "./admin-login.css", "./divar-sync.js", "./manifest.webmanifest", "./icons/icon.svg", "./icons/logo.svg", "./about.html", "./contact.html", "./terms.html", "./privacy.html", "./safety.html"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never intercept or cache Supabase/API, external fonts, or third-party requests.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true }).then(cached => cached || caches.match("./index.html")))
    );
    return;
  }

  const isShellAsset = SHELL.some(path => new URL(path, self.registration.scope).pathname === url.pathname);
  if (!isShellAsset) return;

  // Always prefer the latest deployed app shell; use cache only when offline.
  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(() => caches.match(request, { ignoreSearch: true }))
  );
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
