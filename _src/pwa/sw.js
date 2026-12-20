// Northwest Vipers service worker: lets the site open without a signal.
// Pages: fresh when online, the saved copy when not. Styles, scripts, images and fonts: the saved
// copy straight away, refreshed in the background.
// Kept at /sw.js so it covers the whole site. Game-day reminders (web push) would be added here.
// Change VERSION to clear every phone's saved copies, e.g. after a big redesign.

const VERSION = "v1";
const PAGES = "pages-" + VERSION;
const STATIC = "static-" + VERSION;
const PRECACHE = ["/", "/offline/", "/schedule/", "/news/", "/manifest.webmanifest", "/icon-192.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Keep only the newest saved copies, so the site never fills up a phone.
async function trim(cacheName, max) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function networkFirst(request) {
    const cache = await caches.open(PAGES);
    try {
        const response = await fetch(request);
        if (response.ok && !response.redirected) {
            cache.put(request, response.clone());
            trim(PAGES, 60);
        }
        return response;
    } catch (err) {
        const saved = await cache.match(request, { ignoreSearch: true });
        if (saved) return saved;
        return (await cache.match("/offline/")) || new Response("You are offline.", { status: 503 });
    }
}

async function staleWhileRevalidate(request) {
    const cache = await caches.open(STATIC);
    const saved = await cache.match(request);
    const fresh = fetch(request).then((response) => {
        if (response.ok) {
            cache.put(request, response.clone());
            trim(STATIC, 150);
        }
        return response;
    }).catch(() => saved || cache.match(request, { ignoreSearch: true })); // offline: any saved version of the file
    return saved || fresh;
}

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    const path = url.pathname;

    if (request.mode === "navigate") {
        event.respondWith(networkFirst(request));
        return;
    }
    if (/^\/(css|js|assets|img)\//.test(path) || /\.(png|svg|jpe?g|webp|avif|woff2?|webmanifest)$/.test(path)) {
        event.respondWith(staleWhileRevalidate(request));
    }
});
