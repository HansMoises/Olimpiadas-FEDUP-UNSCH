import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import {
  competencia,
  deportista,
  disciplina,
  edicion,
  inscripcion,
  participante,
} from '@unsch/database';
import type { DeportistaConInscripciones, InscripcionesRepo } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';
import { etiquetaCompetencia } from './d1Individuales';

/** Deportistas e inscripciones sobre D1 (Sprint 11). Toda escritura en un lote con su auditoría. */
export function inscripcionesD1(db: Db): InscripcionesRepo {
  const colDeportista = {
    id: deportista.id,
    edicionId: deportista.edicionId,
    escuelaId: deportista.escuelaId,
    codigoMatricula: deportista.codigoMatricula,
    nombres: deportista.nombres,
    apellidos: deportista.apellidos,
    rama: deportista.rama,
    consientePublicar: deportista.consientePublicar,
    consentimientoEn: deportista.consentimientoEn,
    anonimizadoEn: deportista.anonimizadoEn,
  };
  const colInscripcion = {
    id: inscripcion.id,
    deportistaId: inscripcion.deportistaId,
    competenciaId: inscripcion.competenciaId,
    estado: inscripcion.estado,
    motivo: inscripcion.motivo,
  };

  async function conInscripciones(
    ds: Omit<DeportistaConInscripciones, 'inscripciones'>[],
  ): Promise<DeportistaConInscripciones[]> {
    if (ds.length === 0) return [];
    const is = await db
      .select(colInscripcion)
      .from(inscripcion)
      .where(
        inArray(
          inscripcion.deportistaId,
          ds.map((d) => d.id),
        ),
      );
    return ds.map((d) => ({ ...d, inscripciones: is.filter((i) => i.deportistaId === d.id) }));
  }

  return {
    async deportistas(edicionId, escuelaId) {
      const ds = await db
        .select(colDeportista)
        .from(deportista)
        .where(
          and(
            eq(deportista.edicionId, edicionId),
            escuelaId ? eq(deportista.escuelaId, escuelaId) : undefined,
          ),
        )
        .orderBy(asc(deportista.apellidos), asc(deportista.nombres));
      return conInscripciones(ds);
    },
    async deportista(id) {
      const d = await db.select(colDeportista).from(deportista).where(eq(deportista.id, id)).get();
      return d ? ((await conInscripciones([d]))[0] ?? null) : null;
    },
    async crearDeportista(d, e) {
      await lote(db, [db.insert(deportista).values(d), ...insertsEscritura(db, e)]);
    },
    async actualizarDeportista(id, cambios, e) {
      await lote(db, [
        db.update(deportista).set(cambios).where(eq(deportista.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async fijarConsentimiento(id, valor, por, en, e) {
      await lote(db, [
        db
          .update(deportista)
          .set({
            consientePublicar: valor,
            consentimientoEn: valor ? en : null,
            consentimientoPor: valor ? por : null,
          })
          .where(eq(deportista.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async competencia(id) {
      const f = await db
        .select({
          id: competencia.id,
          edicionId: competencia.edicionId,
          rama: competencia.rama,
          disciplina: disciplina.nombre,
          edicionEstado: edicion.estado,
        })
        .from(competencia)
        .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
        .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
        .where(eq(competencia.id, id))
        .get();
      return f
        ? {
            id: f.id,
            edicionId: f.edicionId,
            rama: f.rama,
            nombre: etiquetaCompetencia(f.disciplina, f.rama),
            edicionEstado: f.edicionEstado,
          }
        : null;
    },
    async inscribir(i, e) {
      await lote(db, [db.insert(inscripcion).values(i), ...insertsEscritura(db, e)]);
    },
    async inscripcion(id) {
      return (
        (await db
          .select({ ...colInscripcion, escuelaId: deportista.escuelaId })
          .from(inscripcion)
          .innerJoin(deportista, eq(deportista.id, inscripcion.deportistaId))
          .where(eq(inscripcion.id, id))
          .get()) ?? null
      );
    },
    async resolver(id, estado, motivo, por, en, e) {
      await lote(db, [
        db
          .update(inscripcion)
          .set({ estado, motivo, resueltaPor: por, resueltaEn: en })
          .where(eq(inscripcion.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async retirar(id, e) {
      await lote(db, [
        db.delete(inscripcion).where(eq(inscripcion.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async pendientes(edicionId) {
      const filas = await db
        .select({
          id: inscripcion.id,
          competenciaId: inscripcion.competenciaId,
          disciplina: disciplina.nombre,
          ramaCompetencia: competencia.rama,
          deportistaId: deportista.id,
          nombres: deportista.nombres,
          apellidos: deportista.apellidos,
          escuelaId: deportista.escuelaId,
          rama: deportista.rama,
          solicitadaEn: inscripcion.solicitadaEn,
        })
        .from(inscripcion)
        .innerJoin(deportista, eq(deportista.id, inscripcion.deportistaId))
        .innerJoin(competencia, eq(competencia.id, inscripcion.competenciaId))
        .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
        .where(
          and(
            eq(inscripcion.estado, 'PENDIENTE'),
            eq(deportista.edicionId, edicionId),
            isNull(deportista.anonimizadoEn),
          ),
        )
        .orderBy(asc(inscripcion.solicitadaEn));
      return filas.map(({ disciplina: d, ramaCompetencia, ...f }) => ({
        ...f,
        competencia: etiquetaCompetencia(d, ramaCompetencia),
      }));
    },
    async tieneParticipaciones(deportistaId) {
      return Boolean(
        await db
          .select({ id: participante.id })
          .from(participante)
          .where(eq(participante.deportistaId, deportistaId))
          .get(),
      );
    },
    async eliminar(id, e) {
      await lote(db, [
        ...insertsEscritura(db, e),
        db.delete(inscripcion).where(eq(inscripcion.deportistaId, id)),
        db.delete(deportista).where(eq(deportista.id, id)),
      ]);
    },
    async anonimizar(id, en, e) {
      await lote(db, [
        db
          .update(deportista)
          .set({
            nombres: 'Retirado',
            apellidos: '',
            codigoMatricula: null,
            consientePublicar: false,
            consentimientoEn: null,
            consentimientoPor: null,
            anonimizadoEn: en,
          })
          .where(eq(deportista.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async aprobados(competenciaId) {
      return db
        .select({
          deportistaId: deportista.id,
          escuelaId: deportista.escuelaId,
          nombres: deportista.nombres,
          apellidos: deportista.apellidos,
        })
        .from(inscripcion)
        .innerJoin(deportista, eq(deportista.id, inscripcion.deportistaId))
        .where(
          and(
            eq(inscripcion.competenciaId, competenciaId),
            eq(inscripcion.estado, 'APROBADA'),
            isNull(deportista.anonimizadoEn),
          ),
        )
        .orderBy(asc(deportista.apellidos));
    },
    async participanteDe(deportistaId) {
      return (
        (
          await db
            .select({ id: participante.id })
            .from(participante)
            .where(eq(participante.deportistaId, deportistaId))
            .get()
        )?.id ?? null
      );
    },
  };
}
