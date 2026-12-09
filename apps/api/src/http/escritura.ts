import type { Context } from 'hono';
import type { EventoAuditoria, Escritura } from '../aplicacion/puertos';
import { truncarIp } from '../aplicacion/utilidades';
import type { Contexto, Dependencias } from './tipos';

const DIA_MS = 24 * 60 * 60 * 1000;

/** Evento de auditoría + respuesta idempotente que se guardan en la misma transacción que el cambio. */
export function crearEscritura(
  deps: Dependencias,
  c: Context<Contexto>,
  evento: Pick<
    EventoAuditoria,
    'accion' | 'entidad' | 'entidadId' | 'antes' | 'despues' | 'motivo'
  >,
  estadoHttp: number,
  cuerpo: unknown,
): Escritura {
  const ahora = deps.ahora();
  return {
    evento: {
      ...evento,
      instante: ahora.toISOString(),
      usuarioId: c.var.usuario.id,
      ipTruncada: truncarIp(c.req.header('CF-Connecting-IP')),
      claveIdempotencia: c.var.claveIdempotencia,
    },
    idempotencia: {
      usuarioId: c.var.usuario.id,
      clave: c.var.claveIdempotencia,
      huella: c.var.huella,
      estadoHttp,
      respuesta: JSON.stringify(cuerpo),
      caducaEn: new Date(ahora.getTime() + DIA_MS).toISOString(),
    },
  };
}

type Analizable<T> = { safeParse: (v: unknown) => { success: true; data: T } | { success: false } };

/** Lee y valida el cuerpo JSON; `null` si no es JSON o no cumple el contrato. */
export async function leerCuerpo<T>(
  c: Context<Contexto>,
  esquema: Analizable<T>,
): Promise<T | null> {
  let crudo: unknown;
  try {
    crudo = await c.req.json();
  } catch {
    return null;
  }
  const r = esquema.safeParse(crudo);
  return r.success ? r.data : null;
}
