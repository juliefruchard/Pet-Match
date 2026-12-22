// Changer ce nom supprime les anciens caches, qui contenaient des réponses privées.
const CACHE_NAME = "petmatch-v2";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icon.svg"];
const PUBLIC_API = ["/api/animals", "/api/shelters"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Session et candidatures : données personnelles, jamais conservées sur l'appareil.
  if (url.pathname.startsWith("/api/") && !PUBLIC_API.includes(url.pathname)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return (request.mode === "navigate" && (await caches.match("/"))) || Response.error();
      }),
  );
});
