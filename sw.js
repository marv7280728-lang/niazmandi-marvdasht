const CACHE = "niazmandi-marvdasht-v77";
const SHELL = ["./", "./index.html", "./app.js", "./persian-text.js", "./app.css", "./messages.css", "./post-premium.css", "./post-premium.js", "./discovery.js", "./vendor/fuse.min.js", "./vendor/qrcode.min.js", "./admin.html", "./admin.css", "./admin.js", "./admin-login.js", "./admin-advanced.js", "./admin-advanced.css", "./admin-login.css", "./divar-sync.js", "./manifest.webmanifest", "./icons/icon.svg", "./icons/logo.svg"];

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
        .catch(() => caches.match(request).then(cached => cached || caches.match("./index.html")))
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
    }).catch(() => caches.match(request))
  );
});
