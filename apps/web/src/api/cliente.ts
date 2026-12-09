import type { z } from 'zod';

export const USUARIO_DEV_CLAVE = 'unsch-fedup:usuario-dev';

export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string,
  ) {
    super(`${estado} ${codigo}`);
  }
}

/** GET tipado contra la API admin. En producción la identidad la aporta Cloudflare Access (cookie). */
export async function obtener<T>(
  ruta: string,
  esquema: z.ZodType<T>,
  senal?: AbortSignal,
): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });
  // Solo en `vite dev`: identidad simulada que la API acepta únicamente con APP_ENV = local.
  if (import.meta.env.DEV) {
    const dev = localStorage.getItem(USUARIO_DEV_CLAVE);
    if (dev) headers.set('X-Dev-Usuario', dev);
  }
  const res = await fetch(`/api/v1${ruta}`, {
    headers,
    credentials: 'same-origin',
    signal: senal ?? null,
  });
  const cuerpo: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const codigo =
      cuerpo && typeof cuerpo === 'object' && 'error' in cuerpo
        ? String(cuerpo.error)
        : 'error_desconocido';
    throw new ErrorApi(res.status, codigo);
  }
  return esquema.parse(cuerpo);
}
