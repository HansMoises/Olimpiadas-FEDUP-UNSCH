import { expect, test } from '@playwright/test';

/**
 * Verificación de staging (opcional): solo corre con STAGING_URL definida. Comprueba las cabeceras reales de
 * Cloudflare y que el sitio público no tenga violaciones de CSP. No toca el panel (protegido por Access).
 *   STAGING_URL=https://unsch-fedup-api-staging.hans-garcia-27.workers.dev npx playwright test 06-staging
 */
const STAGING = process.env['STAGING_URL'];
test.skip(!STAGING, 'Define STAGING_URL para verificar staging.');

test('cabeceras de seguridad y CSP sin violaciones en staging', async ({ page }) => {
  const violaciones: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violaciones.push(m.text());
  });
  const hosts = new Set<string>();
  page.on('request', (q) => {
    if (q.url().includes('manifest.json')) hosts.add(new URL(q.url()).host);
  });
  const r = await page.goto(`${STAGING}/`);
  const h = r!.headers();
  expect(h['content-security-policy']).toContain("default-src 'self'");
  expect(h['strict-transport-security']).toBe('max-age=31536000');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  for (const ruta of ['/programacion', '/resultados', '/medallero', '/clasificacion']) {
    await page.goto(`${STAGING}${ruta}`);
    await page.waitForLoadState('networkidle');
  }
  // En producción la zona mesa-maestra.site (compartida, no se modifica) inyecta scripts de Cloudflare:
  // detección de bots (inline, cambia en cada respuesta) y el beacon de Web Analytics. La CSP los bloquea a
  // propósito y no afectan al sitio. Solo se toleran si la página realmente trae esa inyección.
  const html = await page.content();
  const inyectada = html.includes('__CF$cv$params') || html.includes('cloudflareinsights');
  const propias = violaciones.filter(
    (v) =>
      !(
        inyectada &&
        (/static\.cloudflareinsights\.com/.test(v) || /^Executing inline script/.test(v))
      ),
  );
  expect(propias).toEqual([]);
  // DATOS_HOST (producción): las instantáneas deben leerse del dominio propio de R2, no del Worker.
  const esperado = process.env['DATOS_HOST'];
  if (esperado) expect([...hosts]).toContain(esperado);
});
