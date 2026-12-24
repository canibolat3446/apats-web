// MERGEN çevrimdışı önbellek. Sürüm değişince eski önbellek silinir.
const CACHE = "mergen-03a39ac60e";
const FILES = ["./","index.html","manifest.webmanifest","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512-maskable.png","icons/icon-512.png","lib/pdf.min.js","lib/pdf.worker.min.js","logo/amblem-beyaz.png","logo/amblem.svg","mergen/arayuz.js","mergen/mergen.css","mergen/plan.js","mergen/rapor.js","mergen/talim.js","mergen/web.js","mergen/xlsx-web.js"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    // Önce internetten yeni sürümü dene, yoksa (çevrimdışı) önbellekteki sayfayı aç.
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put("index.html", c)); } return r; })
      .catch(() => caches.match("index.html", { ignoreSearch: true })));
    return;
  }
  // Büyük okuma (OCR) dosyaları ilk kullanımda önbelleğe alınır.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(y => { if (y.ok) { const c = y.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return y; })));
});
