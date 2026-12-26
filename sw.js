const C = 'walkmap-5', FILES = ['./', 'manifest.webmanifest', 'yatai-192.png', 'yatai-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('walkmap-') && x != C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// The page opens from the saved copy at once; a newer copy is fetched behind it.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate', key = page ? './' : e.request;
  e.respondWith(caches.open(C).then(async c => {
    const old = await c.match(key, { ignoreSearch: true });
    const net = fetch(page ? './' : e.request, { cache: 'no-cache' }).then(async r => {
      if (r.ok) {
        const tag = x => x && (x.headers.get('etag') || x.headers.get('last-modified'));
        const isNew = page && old && tag(r) && tag(r) !== tag(old);
        await c.put(key, r.clone());
        if (isNew) (await self.clients.matchAll()).forEach(w => w.postMessage('new'));
      }
      return r;
    });
    if (old) { e.waitUntil(net.catch(() => {})); return old; }
    return net;
  }));
});
