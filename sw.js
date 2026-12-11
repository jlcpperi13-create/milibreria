// MiBiblioteca – service worker
// Cambia el número de versión cada vez que subas cambios, para que los móviles cojan la nueva.
const VERSION = "mibiblioteca-v11";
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

  // Otras webs (Firebase, búsqueda de libros y discos, portadas): directas, sin pasar por aquí.
  // Solo se guardan la propia app y las librerías (Firebase y el lector de códigos).
  const libreria = ["www.gstatic.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"]
                   .includes(url.hostname);
  if (url.origin !== location.origin && !libreria) return;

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
      if (r.ok || r.type === "opaque") {
        const copia = r.clone();
        caches.open(VERSION).then(c => c.put(e.request, copia));
      }
      return r;
    }))
  );
});
