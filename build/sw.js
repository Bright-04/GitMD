/* Keeps GitMD working without a connection. build/offline.ts fills in the two values below. */
const CACHE = `gitmd-${'__VERSION__'}`;
const FILES = ['__FILES__'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => names.filter((name) => name !== CACHE))
      .then((old) => Promise.all(old.map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

/** Stores what the page loaded before this worker took over. */
self.addEventListener('message', (event) => {
  const files = event.data
    .map((url) => new URL(url))
    .filter(
      ({ origin, pathname }) => origin === location.origin && pathname.startsWith('/assets/'),
    );
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.allSettled(files.map(async (url) => (await cache.match(url)) ?? cache.add(url))),
      ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin) return;

  if (request.mode === 'navigate') {
    // The page comes fresh whenever possible, so a new release shows up at once.
    event.respondWith(fetch(request).catch(() => caches.match('/')));
  } else if (pathname.startsWith('/assets/')) {
    event.respondWith(fromCacheFirst(event));
  } else {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  }
});

/** Files in /assets never change, because a new version gets a new name. */
async function fromCacheFirst(event) {
  const { request } = event;
  const stored = await caches.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    // The answer does not wait for this, and a full disk must not break it.
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) => cache.put(request, copy))
        .catch(() => {}),
    );
  }
  return response;
}
