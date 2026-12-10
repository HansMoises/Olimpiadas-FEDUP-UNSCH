import { expect, test } from '@playwright/test';
import { comoUsuario, sinDesbordeHorizontal } from './ayudas';

const RUTAS_PANEL = [
  '/admin',
  '/admin/escuelas',
  '/admin/catalogo',
  '/admin/programacion',
  '/admin/resultados',
  '/admin/individuales',
  '/admin/validacion',
  '/admin/clasificacion',
  '/admin/reportes',
  '/admin/operacion',
  '/admin/usuarios',
  '/admin/deportistas',
  '/admin/inscripciones',
];

test('menú del panel en celular: se abre, navega y se cierra', async ({ page }) => {
  await comoUsuario(page, 'admin@fedup.demo');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  const menu = page.getByRole('dialog', { name: 'Menú administrativo' });
  await expect(menu).toBeVisible();
  await menu.getByRole('link', { name: 'Usuarios' }).click();
  await expect(page).toHaveURL(/\/admin\/usuarios$/);
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Abrir menú' }).click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
});

test('el delegado solo ve Panel y Deportistas', async ({ page }) => {
  await comoUsuario(page, 'delegado@fedup.demo');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/admin');
  const enlaces = page.getByRole('navigation', { name: 'Menú administrativo' }).getByRole('link');
  await expect(enlaces).toHaveText(['Panel', 'Deportistas']);
});

test('una cuenta sin roles ve el aviso de acceso', async ({ page }) => {
  await comoUsuario(page, 'nuevo@fedup.demo');
  await page.goto('/admin');
  await expect(page.getByText(/no tiene roles|sin acceso|no tienes acceso/i).first()).toBeVisible();
});

for (const ancho of [360, 768, 1440]) {
  test(`panel sin desborde horizontal a ${ancho}px`, async ({ page }) => {
    await comoUsuario(page, 'admin@fedup.demo');
    await page.setViewportSize({ width: ancho, height: 900 });
    for (const ruta of RUTAS_PANEL) {
      await page.goto(ruta);
      await page.waitForLoadState('networkidle');
      await sinDesbordeHorizontal(page, `${ruta} @${ancho}`);
    }
  });
}
