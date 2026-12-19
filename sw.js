// アプリ本体をスマホに保存して、ネットがなくても開けるようにする仕組み（Service Worker）
// ★ index.html などを更新したら、下の番号を1つ上げてください（生徒のスマホに新しい版が届きます）
const VERSION = 'v1';
const CACHE = 'eitango-' + VERSION;
const FILES = ['./', './index.html', './manifest.json']; // アイコン画像はなくても動きます

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // 記録の送信はそのまま通す
  // ネットにつながっていれば最新版を取りに行き、だめなら（または3秒で返事がなければ）保存済みのものを使う
  const fromCache = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
  const fromNet = fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  const timeout = new Promise((_, ng) => setTimeout(() => ng(new Error('timeout')), 3000));
  e.respondWith(Promise.race([fromNet, timeout]).catch(() => fromCache().then(r => r || fromNet)));
});
