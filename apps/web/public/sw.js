/*
 * Service worker de UNSCH FEDUP (Sprint 10, RNF-004). Sin dependencias.
 * - Navegación pública: red primero; sin red, el shell guardado (la SPA muestra la copia local de datos).
 * - /assets, /logos, /img, /iconos y fuentes: caché primero (inmutables o de larga duración).
 * - Instantáneas: manifest.json red primero con respaldo; datos.vN.json caché primero (inmutables).
 * - Nunca intercepta /admin, /api/v1/admin ni /cdn-cgi: deben pasar por Cloudflare Access.
 */
const VERSION = 'v2';
/** Dominio propio de R2 para las instantáneas de producción (ADR-002). */
const DATOS = ['datos-juegos.mesa-maestra.site'];
const SHELL = `unsch-fedup-shell-${VERSION}`;
const ESTATICOS = `unsch-fedup-estaticos-${VERSION}`;
const CACHE_DATOS = `unsch-fedup-datos-${VERSION}`;
const VIGENTES = [SHELL, ESTATICOS, CACHE_DATOS];
const FUENTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) =>
        Promise.all(
          claves
            .filter((k) => k.startsWith('unsch-fedup-') && !VIGENTES.includes(k))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const privada = (p) =>
  p === '/admin' ||
  p.startsWith('/admin/') ||
  p.startsWith('/api/v1/admin') ||
  p.startsWith('/cdn-cgi/');

async function redPrimero(req, cache, clave) {
  try {
    const r = await fetch(req);
    if (r.ok) (await caches.open(cache)).put(clave ?? req, r.clone());
    return r;
  } catch {
    const guardada = await caches.match(clave ?? req);
    if (guardada) return guardada;
    throw new Error('sin red');
  }
}

async function cachePrimero(req, cache) {
  const guardada = await caches.match(req);
  if (guardada) return guardada;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') (await caches.open(cache)).put(req, r.clone());
  return r;
}

/** Conserva solo las 3 instantáneas más recientes. */
async function recortarDatos() {
  const c = await caches.open(CACHE_DATOS);
  const claves = (await c.keys()).filter((k) => /datos\.v\d+\.json$/.test(k.url));
  const version = (k) => Number(/datos\.v(\d+)\.json$/.exec(k.url)[1]);
  claves.sort((a, b) => version(b) - version(a));
  await Promise.all(claves.slice(3).map((k) => c.delete(k)));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  const esDatos = DATOS.includes(url.host) || (url.origin === self.location.origin && url.pathname.startsWith('/api/v1/publico/'));
  if (esDatos) {
    if (url.pathname.endsWith('/manifest.json')) e.respondWith(redPrimero(req, CACHE_DATOS));
    else if (/datos\.v\d+\.json$/.test(url.pathname)) {
      e.respondWith(cachePrimero(req, CACHE_DATOS).then((r) => (e.waitUntil(recortarDatos()), r)));
    }
    return;
  }
  if (url.origin !== self.location.origin) {
    if (FUENTES.includes(url.host)) e.respondWith(cachePrimero(req, ESTATICOS));
    return;
  }
  if (privada(url.pathname)) return;

  if (req.mode === 'navigate') {
    // Todas las rutas públicas sirven el mismo index.html (SPA): se guarda bajo «/».
    e.respondWith(redPrimero(req, SHELL, '/').catch(() => caches.match('/')));
    return;
  }
  if (/^\/(assets|logos|img|iconos)\//.test(url.pathname)) {
    e.respondWith(cachePrimero(req, ESTATICOS));
    return;
  }

});
