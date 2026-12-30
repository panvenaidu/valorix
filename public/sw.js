// Valorix service worker: lets the home screen app open fast and show a friendly page when offline.
const CACHE = 'valorix-v3';
const OFFLINE = '/offline';

// Keeps the offline page together with its styles, so it still looks right with no connection.
async function saveOffline() {
  const cache = await caches.open(CACHE);
  const page = await fetch(OFFLINE, { cache: 'reload' });
  if (!page.ok) return;
  await cache.put(OFFLINE, page.clone());
  const styles = [...(await page.text()).matchAll(/href="(\/_next\/static\/[^"]+\.css[^"]*)"/g)].map((match) => match[1]);
  await Promise.all([...new Set(styles)].map((href) => cache.add(href).catch(() => undefined)));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(saveOffline().catch(() => undefined));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE).then((page) => page || Response.error())));
    return;
  }
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/app-icon/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});
