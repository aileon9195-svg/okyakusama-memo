// 画面の部分だけを保存して、電波がなくても開けるようにする。お客様のデータは扱わない。
const PREFIX = 'okyakusama-memo-';
const CACHE = PREFIX + '1.1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // このアプリの古い保存分だけを消す
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fallback = () => caches.match(e.request, { ignoreSearch: true })
    .then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined));
  // 新しい版があれば使い、つながらない・サーバーの調子が悪いときは保存した版で開く
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }
    if (r.status >= 500) return fallback().then(c => c || r);
    return r;
  }).catch(() => fallback().then(c => c || Response.error())));
});
