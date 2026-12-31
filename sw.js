// Keeps the whole app on the device so it opens without internet. Written by tools/pages.py; V changes whenever a file changes.
const V = 'ocean-helper-13a9c95217';
const FILES = ["./", "fonts/en.ttf", "fonts/fonts.css", "fonts/ko.ttf", "fonts/say-ko.woff", "fonts/say-zh.woff", "fonts/zh.ttf", "icon-192.png", "icon-512.png", "index.html", "js/animals.js", "js/breath-plan.js", "js/breath.js", "js/bubble.js", "js/cast.js", "js/config.js", "js/data.js", "js/day.js", "js/deco.js", "js/fishing.js", "js/flow.js", "js/food.js", "js/geom.js", "js/guide.js", "js/homes.js", "js/house.js", "js/hub.js", "js/lang.js", "js/life.js", "js/main.js", "js/offline.js", "js/openwater.js", "js/parent.js", "js/pet.js", "js/pics.js", "js/plan.js", "js/rig.js", "js/schools.js", "js/seabed.js", "js/sound.js", "js/store.js", "js/tank.js", "js/things.js", "js/ui.js", "js/vendor/post.js", "js/vendor/three.js", "js/visitors.js", "js/voice.js", "js/water.js", "js/weeds.js", "js/words.js", "manifest.json", "style.css", "voice/all.mp3", "voice/index.json"];
// A Korean or Chinese guide is a big file: it is kept from the first time somebody uses it, and fetched again with a new version only where it was kept.
const TALK = /\/voice\/(ko|zh)(-more)?\.(json|mp3)$/;
self.addEventListener('install', e => e.waitUntil((async () => {
  const had = new Set(); for (const n of await caches.keys()) if (n.startsWith('ocean-helper-') && n !== V) for (const r of await (await caches.open(n)).keys()) if (TALK.test(new URL(r.url).pathname)) had.add(new URL(r.url).pathname);
  const c = await caches.open(V); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await Promise.all([...had].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { }))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ocean-helper-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V), talk = TALK.test(new URL(e.request.url).pathname), again = talk && e.request.cache === 'reload', r = !again && (await c.match(e.request, { ignoreSearch: true }) ?? (talk ? null : await caches.match(e.request))); if (r) return r;
    if (!talk) return fetch(e.request); const n = await fetch(new Request(e.request.url, { cache: 'no-cache' })); if (n.ok) e.waitUntil(c.put(e.request.url, n.clone()).catch(() => { })); return n;
  })());
});
