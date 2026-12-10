// Pruebas de humo tras un despliegue (Sprint 13). Uso: node scripts/humo.mjs <url-base> <entorno-esperado>
// Solo lecturas: no publica ni modifica nada. El panel debe exigir Cloudflare Access (redirección).
const [base, entorno] = process.argv.slice(2);
if (!base || !entorno) {
  console.error('Uso: node scripts/humo.mjs <url-base> <local|staging|production>');
  process.exit(1);
}
const pruebas = [];
const prueba = (nombre, fn) => pruebas.push({ nombre, fn });
const get = (ruta, init = {}) => fetch(`${base}${ruta}`, { redirect: 'manual', ...init });
const esperar = (cond, mensaje) => {
  if (!cond) throw new Error(mensaje);
};

prueba('portada 200 con el nombre del evento', async () => {
  const r = await get('/');
  esperar(r.status === 200, `estado ${r.status}`);
  esperar((await r.text()).includes('Juegos Inter Escuelas 2027'), 'sin el título del evento');
});
for (const ruta of ['/programacion', '/resultados', '/medallero', '/clasificacion']) {
  prueba(`${ruta} 200 (SPA)`, async () =>
    esperar((await get(ruta)).status === 200, 'no responde 200'),
  );
}
prueba('cabeceras de seguridad en la web', async () => {
  const h = (await get('/')).headers;
  esperar((h.get('content-security-policy') ?? '').includes("default-src 'self'"), 'sin CSP');
  esperar(h.get('strict-transport-security') === 'max-age=31536000', 'sin HSTS');
  esperar(h.get('x-frame-options') === 'DENY', 'sin X-Frame-Options');
});
prueba(`API /health en entorno ${entorno}`, async () => {
  const r = await get('/api/v1/health');
  esperar(r.status === 200, `estado ${r.status}`);
  const j = await r.json();
  esperar(j.entorno === entorno, `entorno ${j.entorno}`);
});
prueba('el panel exige Cloudflare Access', async () => {
  for (const ruta of ['/admin', '/api/v1/admin/yo']) {
    const r = await get(ruta);
    esperar(
      r.status === 302 && (r.headers.get('location') ?? '').includes('cloudflareaccess.com'),
      `${ruta} → ${r.status}`,
    );
  }
});
prueba('la cabecera de desarrollo no abre el panel', async () => {
  const r = await get('/api/v1/admin/yo', { headers: { 'X-Dev-Usuario': 'admin@fedup.demo' } });
  esperar(r.status === 302 || r.status === 401 || r.status === 403, `estado ${r.status}`);
});
prueba('lectura pública: manifiesto publicado o 404 si aún no hay publicación', async () => {
  const r = await get('/api/v1/publico/ed-2027/manifest.json');
  esperar(r.status === 200 || r.status === 404, `estado ${r.status}`);
});
if (entorno === 'production') {
  prueba('datos públicos desde R2 (dominio propio, CORS solo para el sitio)', async () => {
    const r = await fetch('https://datos-juegos.mesa-maestra.site/ed-2027/manifest.json', {
      headers: { Origin: base },
    });
    esperar(r.status === 200 || r.status === 404, `estado ${r.status}`);
    esperar(r.headers.get('access-control-allow-origin') === base, 'CORS no permite el sitio');
    const ajeno = await fetch('https://datos-juegos.mesa-maestra.site/ed-2027/manifest.json', {
      headers: { Origin: 'https://ejemplo.com' },
    });
    esperar(!ajeno.headers.get('access-control-allow-origin'), 'CORS abierto a otros orígenes');
  });
  prueba('caché del borde sobre los datos (regla de caché de datos-juegos)', async () => {
    // GET, no HEAD: con HEAD Cloudflare informa DYNAMIC aunque el objeto esté en caché.
    const m = await (
      await fetch('https://datos-juegos.mesa-maestra.site/ed-2027/manifest.json')
    ).json();
    const url = `https://datos-juegos.mesa-maestra.site/ed-2027/${m.archivo}`;
    await (await fetch(url)).arrayBuffer();
    const r = await fetch(url);
    await r.arrayBuffer();
    const estado = r.headers.get('cf-cache-status');
    esperar(estado === 'HIT', `cf-cache-status ${estado}`);
  });
}
prueba('PWA: sw.js y manifiesto web', async () => {
  esperar((await get('/sw.js')).headers.get('cache-control') === 'no-cache', 'sw.js sin no-cache');
  esperar((await get('/manifest.webmanifest')).status === 200, 'sin manifiesto web');
});

let fallas = 0;
for (const { nombre, fn } of pruebas) {
  try {
    await fn();
    console.log(`  ok    ${nombre}`);
  } catch (e) {
    fallas++;
    console.log(`  FALLA ${nombre}: ${e.message}`);
  }
}
console.log(
  fallas
    ? `✖ ${fallas} de ${pruebas.length} fallaron`
    : `✔ ${pruebas.length} pruebas de humo superadas`,
);
process.exit(fallas ? 1 : 0);
