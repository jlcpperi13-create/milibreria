// MiEstantería – service worker
// Cambia el número de versión cada vez que subas cambios, para que los móviles cojan la nueva.
const VERSION = "miestanteria-v2";
const ARCHIVOS = ["./", "./index.html", "./manifest.json",
                  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(claves => Promise.all(claves.filter(k => k !== VERSION).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;

  // Firebase (login y datos): siempre por la red, que ya tiene su propia caché
  if (url.hostname.includes("googleapis.com") || url.hostname.includes("firebaseapp.com")) return;

  // La página: primero la red (para coger cambios), y si no hay cobertura, la guardada
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(r => {
        const copia = r.clone();
        caches.open(VERSION).then(c => c.put("./index.html", copia));
        return r;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Lo demás (iconos, librerías de Firebase): la guardada, y si no está, de la red y se guarda
  e.respondWith(
    caches.match(e.request).then(guardada => guardada || fetch(e.request).then(r => {
      if (r.ok && (url.origin === location.origin || url.hostname === "www.gstatic.com")) {
        const copia = r.clone();
        caches.open(VERSION).then(c => c.put(e.request, copia));
      }
      return r;
    }))
  );
});
