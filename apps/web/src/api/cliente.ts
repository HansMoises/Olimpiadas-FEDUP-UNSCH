import type { z } from 'zod';

export const USUARIO_DEV_CLAVE = 'unsch-fedup:usuario-dev';

export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    readonly codigo: string,
    readonly mensajeServidor?: string,
  ) {
    super(mensajeServidor ?? `${estado} ${codigo}`);
  }
}

function cabeceras(): Headers {
  const headers = new Headers({ Accept: 'application/json' });
  // Solo en `vite dev`: identidad simulada que la API acepta únicamente con APP_ENV = local.
  if (import.meta.env.DEV) {
    const dev = localStorage.getItem(USUARIO_DEV_CLAVE);
    if (dev) headers.set('X-Dev-Usuario', dev);
  }
  return headers;
}

async function procesar<T>(res: Response, esquema: z.ZodType<T>): Promise<T> {
  const cuerpo: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const leer = (k: string) =>
      cuerpo && typeof cuerpo === 'object' && k in cuerpo
        ? String((cuerpo as Record<string, unknown>)[k])
        : undefined;
    throw new ErrorApi(res.status, leer('error') ?? 'error_desconocido', leer('mensaje'));
  }
  return esquema.parse(cuerpo);
}

/** GET tipado contra la API admin. En producción la identidad la aporta Cloudflare Access (cookie). */
export async function obtener<T>(
  ruta: string,
  esquema: z.ZodType<T>,
  senal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`/api/v1${ruta}`, {
    headers: cabeceras(),
    credentials: 'same-origin',
    signal: senal ?? null,
  });
  return procesar(res, esquema);
}

/**
 * Mutación idempotente (RN-029). La misma `clave` debe reutilizarse si se reintenta la misma acción,
 * para que un doble clic o un reintento por red no duplique el cambio.
 */
export async function enviar<T>(
  metodo: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  ruta: string,
  cuerpo: unknown,
  esquema: z.ZodType<T>,
  clave: string,
): Promise<T> {
  const headers = cabeceras();
  headers.set('Content-Type', 'application/json');
  headers.set('Idempotency-Key', clave);
  const res = await fetch(`/api/v1${ruta}`, {
    method: metodo,
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(cuerpo),
  });
  return procesar(res, esquema);
}
