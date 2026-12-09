import { desc, eq } from 'drizzle-orm';
import { reglaClasificacion } from '@unsch/database';
import type { ClasificacionRepo } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

/** Regla de clasificación versionada sobre D1 (Sprint 8B). */
export function clasificacionD1(db: Db): ClasificacionRepo {
  return {
    async reglaVigente(edicionId) {
      const f = await db
        .select()
        .from(reglaClasificacion)
        .where(eq(reglaClasificacion.edicionId, edicionId))
        .orderBy(desc(reglaClasificacion.version))
        .limit(1)
        .get();
      return f
        ? {
            ...f,
            puntosColectiva: f.puntosColectiva as number[],
            puntosIndividual: f.puntosIndividual as number[],
          }
        : null;
    },
    async guardarRegla(r, e) {
      await lote(db, [db.insert(reglaClasificacion).values(r), ...insertsEscritura(db, e)]);
    },
    async aprobar(id, por, en, e) {
      await lote(db, [
        db
          .update(reglaClasificacion)
          .set({ estado: 'APROBADA', aprobadaPor: por, aprobadaEn: en })
          .where(eq(reglaClasificacion.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
  };
}
