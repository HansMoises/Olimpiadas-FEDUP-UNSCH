import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const API = 'http://127.0.0.1:8788/api/v1/admin';

/** Identidad de desarrollo: el panel envía X-Dev-Usuario con el correo guardado (solo APP_ENV=local). */
export async function comoUsuario(page: Page, correo: string) {
  await page.addInitScript((c) => localStorage.setItem('unsch-fedup:usuario-dev', c), correo);
}

/** Llamada directa a la API aislada para preparar datos. */
export async function api(
  request: APIRequestContext,
  metodo: 'GET' | 'POST' | 'PUT' | 'PATCH',
  ruta: string,
  como: string,
  cuerpo?: unknown,
) {
  const r = await request.fetch(`${API}${ruta}`, {
    method: metodo,
    headers: {
      'X-Dev-Usuario': como,
      'Idempotency-Key': crypto.randomUUID(),
      'Content-Type': 'application/json',
    },
    ...(cuerpo === undefined ? {} : { data: cuerpo }),
  });
  expect(r.ok(), `${metodo} ${ruta} → ${r.status()} ${await r.text()}`).toBeTruthy();
  return r.json();
}

/** Ningún elemento puede forzar el desplazamiento horizontal de la página. */
export async function sinDesbordeHorizontal(page: Page, contexto: string) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  expect(m.sw, `${contexto}: ancho ${m.sw} > ${m.cw}`).toBeLessThanOrEqual(m.cw + 1);
}

/** Los errores de JavaScript de la página fallan la prueba. */
export function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  return () => expect(errores, 'errores de JavaScript').toEqual([]);
}
