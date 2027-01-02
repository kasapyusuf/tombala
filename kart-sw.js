// Only the card reader is available offline. The drawing page and player data
// stay outside this cache. All ticket URLs use the same HTML, without a hash.
const PAGE = new URL('./kart.html', self.location.href).href;
const CACHE = 'kasabin-card-html-v4:' + PAGE;
const PREVIOUS = 'kasabin-card-html-v3:' + PAGE;

async function update() {
  const response = await fetch(PAGE, { cache: 'no-cache', credentials: 'omit', redirect: 'error' });
  if (response.status !== 200 ||
      !/^text\/html/i.test(response.headers.get('Content-Type') || '') ||
      !(await response.clone().text()).includes('id="ticket"')) {
    throw new Error('Kart sayfası yüklenemedi');
  }
  const cache = await caches.open(CACHE);
  await cache.put(PAGE, response.clone());
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil(update().then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.delete(PREVIOUS).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin + url.pathname !== PAGE) return;
  const pending = update();
  event.waitUntil(pending.catch(() => {}));
  event.respondWith(caches.match(PAGE, { cacheName: CACHE }).then(hit => hit || pending));
});
