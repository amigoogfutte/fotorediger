// Gemmer appen på enheden, så den også virker uden internet.
const CACHE = 'fotorediger-v1.6.0', STOR = 'fotorediger-stor-1';
const FILES = ['./index.html', './motor.js', './stemninger.js', './app.js', './ai.js', './visker.js', './sy.wasm', './skarp.wasm', './manifest.webmanifest', './skrift/fg.woff2', './icon-180.png', './icon-192.png'];
const HIMLE = ['sommer', 'slor', 'skydaekke', 'guld', 'solnedgang', 'rosa', 'blaatime', 'uvejr', 'stjerner', 'nordlys'].map(n => new URL(`./himmel/${n}-s.jpg`, self.location).pathname);
const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => caches.open(STOR)).then(c => c.addAll(HIMLE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('fotorediger-') && n !== CACHE && n !== STOR).map(n => caches.delete(n)))).then(() => caches.open(STOR)).then(c => c.delete(new URL('./modeller/skarp.w8', self.location).pathname)).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  // Store filer (AI-modeller og himmelbilleder) ændrer sig ikke: de hentes én gang og bruges derefter fra enheden.
  if (/\/(modeller|ort|himmel)\//.test(url.pathname)) {
    e.respondWith(caches.open(STOR).then(async c => {
      const r = await c.match(url.pathname); if (r) return r;
      const n = await fetch(e.request); if (n.ok) c.put(url.pathname, n.clone()).catch(() => {}); return n;
    }));
    return;
  }
  // Appens egne filer: nyeste udgave fra serveren, men den gemte, hvis der ikke er svar inden 3 sekunder.
  const fraCache = () => caches.match(e.request, { ignoreSearch: true });
  const net = fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).then(r => {
    if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)).catch(() => {}); } return r;
  });
  e.respondWith(new Promise(ok => {
    let f = false; const brug = r => { if (!f && r) { f = true; ok(r); } };
    const t = setTimeout(() => fraCache().then(r => r ? brug(r) : net.then(brug, () => {})), 3000);
    net.then(r => { clearTimeout(t); brug(r); }, () => { clearTimeout(t); fraCache().then(r => brug(r || Response.error())); });
  }));
});
