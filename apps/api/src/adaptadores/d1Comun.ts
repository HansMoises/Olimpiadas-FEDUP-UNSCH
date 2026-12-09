import { and, eq, lte } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import { auditoria, idempotencia, schema } from '@unsch/database';
import { ErrorConflicto, type Escritura } from '../aplicacion/puertos';

export type Db = DrizzleD1Database<typeof schema>;

export function insertsEscritura(db: Db, e: Escritura) {
  return [
    db.insert(auditoria).values({
      instante: e.evento.instante,
      usuarioId: e.evento.usuarioId,
      accion: e.evento.accion,
      entidad: e.evento.entidad,
      entidadId: e.evento.entidadId,
      antes: e.evento.antes as never,
      despues: e.evento.despues as never,
      motivo: e.evento.motivo,
      ipTruncada: e.evento.ipTruncada,
      claveIdempotencia: e.evento.claveIdempotencia,
    }),
    // Una clave caducada puede reutilizarse: se elimina antes de guardar la nueva respuesta.
    db
      .delete(idempotencia)
      .where(
        and(
          eq(idempotencia.usuarioId, e.idempotencia.usuarioId),
          eq(idempotencia.clave, e.idempotencia.clave),
          lte(idempotencia.caducaEn, e.evento.instante),
        ),
      ),
    db.insert(idempotencia).values(e.idempotencia),
  ] as const;
}

/** Ejecuta un batch (transacción en D1) y traduce las violaciones de unicidad a ErrorConflicto. */
export async function lote(db: Db, sentencias: Parameters<Db['batch']>[0]): Promise<void> {
  try {
    await db.batch(sentencias);
  } catch (err) {
    const texto = err instanceof Error ? `${err.message} ${String(err.cause ?? '')}` : String(err);
    if (/UNIQUE constraint failed/i.test(texto)) throw new ErrorConflicto('unicidad');
    throw err;
  }
}
