import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { api } from './ayudas';

/** La CSP exacta que publica Cloudflare (bloque /* de apps/web/public/_headers). */
const CSP = (() => {
  const texto = readFileSync(
    resolve(import.meta.dirname, '../../apps/web/public/_headers'),
    'utf-8',
  );
  const linea = texto.split('\n').find((l) => l.trim().startsWith('Content-Security-Policy:'));
  return linea!.split(':').slice(1).join(':').trim();
})();
const PREVIA = 'http://127.0.0.1:5175';

/** Inyecta la CSP en los documentos y la identidad de desarrollo solo en las llamadas a /api. */
async function prepararPagina(page: Page, correo: string | null) {
  const violaciones: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violaciones.push(m.text());
  });
  page.on('pageerror', (e) => violaciones.push(`pageerror: ${e.message}`));
  await page.route(`${PREVIA}/**`, async (route) => {
    const req = route.request();
    if (req.url().includes('/api/')) {
      await route.continue({
        headers: { ...req.headers(), ...(correo ? { 'x-dev-usuario': correo } : {}) },
      });
      return;
    }
    if (req.resourceType() === 'document') {
      const r = await route.fetch();
      await route.fulfill({
        response: r,
        headers: { ...r.headers(), 'content-security-policy': CSP },
      });
      return;
    }
    await route.continue();
  });
  return violaciones;
}

test.beforeAll(async ({ request }) => {
  await api(request, 'POST', '/publicaciones/ed-2027', 'admin@fedup.demo', {
    motivo: 'Publicación para CSP',
  });
});

test('el sitio público funciona con la CSP de producción', async ({ page }) => {
  const violaciones = await prepararPagina(page, null);
  // Control negativo: si la CSP no se aplicara, esta prueba no serviría.
  await page.goto(`${PREVIA}/`);
  // page.evaluate corre por DevTools y no está sujeto a la CSP: se inserta un <script> en línea, que sí lo está.
  const evaluacion = await page.evaluate(async () => {
    const w = window as unknown as { __cspPrueba?: number };
    const s = document.createElement('script');
    s.textContent = 'window.__cspPrueba = 1';
    document.head.appendChild(s);
    await new Promise((r) => setTimeout(r, 100));
    return w.__cspPrueba === 1 ? 'permitido' : 'bloqueado';
  });
  expect(evaluacion).toBe('bloqueado');
  await expect.poll(() => violaciones.length).toBeGreaterThan(0);
  violaciones.length = 0;
  for (const ruta of ['/', '/programacion', '/resultados', '/medallero', '/clasificacion']) {
    await page.goto(`${PREVIA}${ruta}`);
    await page.waitForLoadState('networkidle');
  }
  await expect(page.getByRole('heading', { name: /clasificación general/i })).toBeVisible();
  expect(violaciones).toEqual([]);
});

test('los reportes Word y PDF se generan con la CSP de producción', async ({ page }) => {
  const violaciones = await prepararPagina(page, 'admin@fedup.demo');
  await page.goto(`${PREVIA}/admin/reportes`);
  const medallero = page.getByRole('listitem').filter({ hasText: '16. Medallero' });
  const [pdf] = await Promise.all([
    page.waitForEvent('download'),
    medallero.getByRole('button', { name: 'PDF' }).click(),
  ]);
  expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
  const [docx] = await Promise.all([
    page.waitForEvent('download'),
    medallero.getByRole('button', { name: 'Word' }).click(),
  ]);
  expect(docx.suggestedFilename()).toMatch(/\.docx$/);
  expect(violaciones).toEqual([]);
});
