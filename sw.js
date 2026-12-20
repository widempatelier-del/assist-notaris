/* Service worker: aplikasi tetap terbuka tanpa internet.
   Termasuk pustaka pembaca dokumen di lib/ agar baca KTP jalan offline. */
const CACHE = 'anotaris-v16';
const RUNTIME = 'anotaris-lib-v1';
const SHELL = ['./', 'index.html', 'style.css', 'core.js', 'templates.js', 'vault.js', 'sync.js', 'docx.js', 'ocr.js', 'app.js', 'cetak.js', 'keuangan.js', 'views.js', 'fase3.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'lib/tesseract.min.js', 'lib/worker.min.js', 'lib/tesseract-core-lstm.js', 'lib/tesseract-core-lstm.wasm', 'lib/ind.traineddata.gz', 'lib/jspdf.umd.min.js', 'assets/logo-ppat.png', 'assets/logo-notaris.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('anotaris-') && k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const LIB_HOSTS = ['cdn.jsdelivr.net', 'tessdata.projectnaptha.com', 'unpkg.com'];
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (LIB_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.open(RUNTIME).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return; // Google API tidak di-cache
  if (url.pathname.endsWith('/version.json')) return; // selalu dari internet untuk cek versi baru
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => {
    const net = fetch(req).then((res) => { if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())); return res; }).catch(() => hit);
    return hit || net;
  }));
});
