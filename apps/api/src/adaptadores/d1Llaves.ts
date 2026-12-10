import { asc, desc, eq, inArray } from 'drizzle-orm';
import {
  competencia,
  encuentro,
  escuela,
  llave,
  llaveCruce,
  participacion,
  resultado,
} from '@unsch/database';
import type { Parcial } from '@unsch/domain';
import type { EncuentroDeLlave, LlaveGuardada, LlavesRepo } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

/** Llaves eliminatorias sobre D1 (Sprint 8A). */
export function llavesD1(db: Db): LlavesRepo {
  async function completar(filas: (typeof llave.$inferSelect)[]): Promise<LlaveGuardada[]> {
    if (filas.length === 0) return [];
    const cruces = await db
      .select()
      .from(llaveCruce)
      .where(
        inArray(
          llaveCruce.llaveId,
          filas.map((f) => f.id),
        ),
      )
      .orderBy(asc(llaveCruce.ronda), asc(llaveCruce.posicion));
    const ids = cruces.flatMap((c) => (c.encuentroId ? [c.encuentroId] : []));
    const encs = ids.length
      ? await db
          .select({
            id: encuentro.id,
            localId: encuentro.localId,
            visitanteId: encuentro.visitanteId,
            estado: encuentro.estado,
            inicio: encuentro.inicio,
          })
          .from(encuentro)
          .where(inArray(encuentro.id, ids))
      : [];
    const res = ids.length
      ? await db
          .select({
            encuentroId: resultado.encuentroId,
            estado: resultado.estado,
            marcadorLocal: resultado.marcadorLocal,
            marcadorVisitante: resultado.marcadorVisitante,
            ganador: resultado.ganador,
            desempate: resultado.desempate,
          })
          .from(resultado)
          .where(inArray(resultado.encuentroId, ids))
          .orderBy(desc(resultado.version))
      : [];
    const encuentros: EncuentroDeLlave[] = encs.map((e) => {
      const p = res.find((r) => r.encuentroId === e.id && r.estado === 'PUBLICADO');
      return {
        ...e,
        tieneResultados: res.some((r) => r.encuentroId === e.id),
        publicado: p
          ? {
              marcadorLocal: p.marcadorLocal,
              marcadorVisitante: p.marcadorVisitante,
              ganador: p.ganador,
              desempate: (p.desempate as Parcial | null) ?? null,
            }
          : null,
      };
    });
    return filas.map((f) => {
      const propios = cruces.filter((c) => c.llaveId === f.id);
      const mios = new Set(propios.map((c) => c.encuentroId));
      return {
        id: f.id,
        competenciaId: f.competenciaId,
        tamano: f.tamano,
        tercerPuesto: f.tercerPuesto,
        cruces: propios.map(({ llaveId: _l, ...c }) => c),
        encuentros: encuentros.filter((e) => mios.has(e.id)),
      };
    });
  }

  return {
    async llave(competenciaId) {
      const f = await db.select().from(llave).where(eq(llave.competenciaId, competenciaId)).get();
      return f ? ((await completar([f]))[0] ?? null) : null;
    },
    async llavesDeEdicion(edicionId) {
      const filas = await db
        .select({ l: llave })
        .from(llave)
        .innerJoin(competencia, eq(competencia.id, llave.competenciaId))
        .where(eq(competencia.edicionId, edicionId));
      return completar(filas.map((x) => x.l));
    },
    async equipos(competenciaId) {
      return db
        .select({ id: escuela.id, nombre: escuela.nombre })
        .from(participacion)
        .innerJoin(escuela, eq(escuela.id, participacion.escuelaId))
        .where(eq(participacion.competenciaId, competenciaId))
        .orderBy(asc(escuela.nombre));
    },
    async crear(l, cruces, e) {
      await lote(db, [
        db.insert(llave).values(l),
        ...cruces.map((c) => db.insert(llaveCruce).values({ ...c, llaveId: l.id })),
        ...insertsEscritura(db, e),
      ]);
    },
    async anular(llaveId, encuentroIds, e) {
      await lote(db, [
        ...insertsEscritura(db, e),
        db.delete(llaveCruce).where(eq(llaveCruce.llaveId, llaveId)),
        ...(encuentroIds.length
          ? [db.delete(encuentro).where(inArray(encuentro.id, encuentroIds))]
          : []),
        db.delete(llave).where(eq(llave.id, llaveId)),
      ]);
    },
    async aplicar(cambios, e) {
      await lote(db, [
        ...insertsEscritura(db, e),
        // Primero se sueltan las referencias de los cruces, luego se borran los encuentros que sobran.
        ...cambios.cruces
          .filter((c) => c.encuentroId === null)
          .map((c) =>
            db.update(llaveCruce).set({ encuentroId: null }).where(eq(llaveCruce.id, c.id)),
          ),
        ...cambios.eliminados.map((id) => db.delete(encuentro).where(eq(encuentro.id, id))),
        ...cambios.nuevos.map((n) => db.insert(encuentro).values({ ...n, grupoId: null })),
        ...cambios.actualizados.map((a) =>
          db
            .update(encuentro)
            .set({ localId: a.localId, visitanteId: a.visitanteId })
            .where(eq(encuentro.id, a.id)),
        ),
        ...cambios.cruces.map((c) =>
          db
            .update(llaveCruce)
            .set({ localId: c.localId, visitanteId: c.visitanteId, encuentroId: c.encuentroId })
            .where(eq(llaveCruce.id, c.id)),
        ),
      ]);
    },
  };
}
