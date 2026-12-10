import { expect, test } from '@playwright/test';
import { api, sinDesbordeHorizontal, vigilarErrores } from './ayudas';

const RUTAS = ['/', '/programacion', '/resultados', '/medallero', '/clasificacion'];
const ANCHOS = [360, 390, 768, 1440];

test.beforeAll(async ({ request }) => {
  // Una publicación inicial para que las páginas públicas tengan datos.
  await api(request, 'POST', '/publicaciones/ed-2027', 'admin@fedup.demo', {
    motivo: 'Publicación E2E',
  });
});

test('la portada muestra el evento y el menú principal', async ({ page }) => {
  const sinErrores = vigilarErrores(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /inter escuelas/i }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /acceso organizadores/i })).toBeVisible();
  await page.getByRole('link', { name: 'Programación' }).first().click();
  await expect(page).toHaveURL(/\/programacion$/);
  await expect(page.getByRole('heading', { name: 'Programación', level: 1 })).toBeVisible();
  sinErrores();
});

test('resultados: pestañas colectivos, llaves e individuales', async ({ page }) => {
  await page.goto('/resultados');
  for (const pestaña of ['Llaves', 'Individuales', 'Colectivos']) {
    const tab = page.getByRole('tab', { name: pestaña });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }
});

test('medallero y clasificación sin regla aprobada', async ({ page }) => {
  await page.goto('/clasificacion');
  await expect(page.getByText('Pendiente de aprobación del reglamento')).toBeVisible();
  await page.goto('/medallero');
  await expect(page.getByRole('heading', { name: 'Medallero', level: 1 })).toBeVisible();
});

for (const ancho of ANCHOS) {
  test(`sin desborde horizontal a ${ancho}px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    for (const ruta of RUTAS) {
      await page.goto(ruta);
      await page.waitForLoadState('networkidle');
      await sinDesbordeHorizontal(page, `${ruta} @${ancho}`);
    }
  });
}
