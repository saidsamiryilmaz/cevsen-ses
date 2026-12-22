// Konularla Risale web sürümü: bir kez açılan dosyalar saklanır,
// sonra internet olmadan da açılır. Yeni sürüm çıkınca kendini yeniler.
// 137 her derlemede numarayla değişir: eski önbellek silinir.
const CACHE = 'kr-137';
const FRESH = ['', 'index.html', 'flutter_bootstrap.js', 'version.json', 'manifest.json'];

self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function isFresh(url) {
  const base = self.registration.scope;
  if (!url.startsWith(base)) return false;
  return FRESH.includes(url.slice(base.length).split('?')[0]);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  // Ses dosyaları (başka sunucularda) ve büyük indirmeler buraya girmez.
  if (isFresh(req.url)) {
    // Önce internet: güncel sürüm gelsin; yoksa saklanan.
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match(self.registration.scope)))
    );
    return;
  }
  // Diğer dosyalar: önce saklanan, yoksa internet (ve sakla).
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
