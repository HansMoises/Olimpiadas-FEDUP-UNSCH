import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { api, comoUsuario } from './ayudas';

/** WCAG 2.2 AA (RNF-008): sin violaciones críticas ni graves. */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PUBLICAS = ['/', '/programacion', '/resultados', '/medallero', '/clasificacion'];
const PANEL = [
  '/admin',
  '/admin/resultados',
  '/admin/validacion',
  '/admin/reportes',
  '/admin/deportistas',
  '/admin/usuarios',
  '/admin/operacion',
];

test.beforeAll(async ({ request }) => {
  await api(request, 'POST', '/publicaciones/ed-2027', 'admin@fedup.demo', {
    motivo: 'Publicación para accesibilidad',
  });
});

async function auditar(page: import('@playwright/test').Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  const graves = r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  const detalle = graves.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} → ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );
  expect(detalle, `${ruta}`).toEqual([]);
}

for (const ruta of PUBLICAS) {
  test(`accesibilidad pública ${ruta}`, async ({ page }) => {
    await auditar(page, ruta);
  });
}

for (const ruta of PANEL) {
  test(`accesibilidad del panel ${ruta}`, async ({ page }) => {
    await comoUsuario(page, 'admin@fedup.demo');
    await auditar(page, ruta);
  });
}
