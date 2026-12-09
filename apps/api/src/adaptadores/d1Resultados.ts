import { and, asc, desc, eq, ne, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import {
  competencia,
  disciplina,
  edicion,
  encuentro,
  escuela,
  reglaCompeticion,
  resultado,
  usuario,
} from '@unsch/database';
import type { CriterioDesempate, Fase, Parcial } from '@unsch/domain';
import type { ResultadoGuardado, ResultadosRepo } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

const local = alias(escuela, 'r_local');
const visitante = alias(escuela, 'r_visitante');

const columnas = {
  id: resultado.id,
  encuentroId: resultado.encuentroId,
  version: resultado.version,
  estado: resultado.estado,
  parciales: resultado.parciales,
  marcadorLocal: resultado.marcadorLocal,
  marcadorVisitante: resultado.marcadorVisitante,
  ganador: resultado.ganador,
  desempate: resultado.desempate,
  reglaId: resultado.reglaId,
  registradoPor: resultado.registradoPor,
  registradoPorCorreo: usuario.correo,
  registradoEn: resultado.registradoEn,
  validadoPor: resultado.validadoPor,
  motivo: resultado.motivo,
};

const normalizar = (f: Record<string, unknown>) =>
  ({
    ...f,
    parciales: f['parciales'] as Parcial[],
    desempate: (f['desempate'] as Parcial | null) ?? null,
    registradoPorCorreo: (f['registradoPorCorreo'] as string | null) ?? String(f['registradoPor']),
  }) as ResultadoGuardado;

/** Resultados sobre D1. Validar y publicar es un único batch (RN-015: nunca se sobrescribe una versión). */
export function resultadosD1(db: Db): ResultadosRepo {
  const conAutor = () =>
    db.select(columnas).from(resultado).leftJoin(usuario, eq(usuario.id, resultado.registradoPor));

  return {
    async contexto(encuentroId) {
      const f = await db
        .select({
          id: encuentro.id,
          competenciaId: encuentro.competenciaId,
          edicionId: competencia.edicionId,
          edicionEstado: edicion.estado,
          localId: encuentro.localId,
          visitanteId: encuentro.visitanteId,
          sedeId: encuentro.sedeId,
          inicio: encuentro.inicio,
          duracionMin: encuentro.duracionMin,
          estado: encuentro.estado,
          fase: sql<Fase>`${encuentro.fase}`,
          disciplinaId: competencia.disciplinaId,
          disciplina: disciplina.nombre,
          rama: competencia.rama,
          local: local.nombre,
          visitante: visitante.nombre,
        })
        .from(encuentro)
        .innerJoin(competencia, eq(competencia.id, encuentro.competenciaId))
        .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
        .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
        .innerJoin(local, eq(local.id, encuentro.localId))
        .innerJoin(visitante, eq(visitante.id, encuentro.visitanteId))
        .where(eq(encuentro.id, encuentroId))
        .get();
      if (!f) return null;
      const r = await db
        .select()
        .from(reglaCompeticion)
        .where(eq(reglaCompeticion.disciplinaId, f.disciplinaId))
        .orderBy(desc(reglaCompeticion.version))
        .limit(1)
        .get();
      const {
        disciplinaId,
        disciplina: nombreDisciplina,
        rama,
        local: nl,
        visitante: nv,
        ...e
      } = f;
      return {
        encuentro: e,
        disciplinaId,
        competencia: `${nombreDisciplina} · ${rama}`,
        local: nl,
        visitante: nv,
        regla: r
          ? {
              id: r.id,
              formato: r.formato,
              puntosVictoria: r.puntosVictoria,
              puntosEmpate: r.puntosEmpate,
              puntosDerrota: r.puntosDerrota,
              permiteEmpate: r.permiteEmpate,
              desempates: r.desempates as CriterioDesempate[],
              estado: r.estado,
            }
          : null,
      };
    },
    async versiones(encuentroId) {
      return (
        await conAutor()
          .where(eq(resultado.encuentroId, encuentroId))
          .orderBy(asc(resultado.version))
      ).map(normalizar);
    },
    async resultado(id) {
      const f = await conAutor().where(eq(resultado.id, id)).get();
      return f ? normalizar(f) : null;
    },
    async registrar(r, e) {
      await lote(db, [db.insert(resultado).values(r), ...insertsEscritura(db, e)]);
    },
    async validarYPublicar(id, validadorId, en, e) {
      const r = await db
        .select({ encuentroId: resultado.encuentroId })
        .from(resultado)
        .where(eq(resultado.id, id))
        .get();
      if (!r) return;
      await lote(db, [
        db
          .update(resultado)
          .set({ estado: 'CORREGIDO' })
          .where(
            and(
              eq(resultado.encuentroId, r.encuentroId),
              eq(resultado.estado, 'PUBLICADO'),
              ne(resultado.id, id),
            ),
          ),
        db
          .update(resultado)
          .set({ estado: 'PUBLICADO', validadoPor: validadorId, validadoEn: en })
          .where(eq(resultado.id, id)),
        db.update(encuentro).set({ estado: 'FINALIZADO' }).where(eq(encuentro.id, r.encuentroId)),
        ...insertsEscritura(db, e),
      ]);
    },
    async rechazar(id, motivo, e) {
      await lote(db, [
        db.update(resultado).set({ estado: 'RECHAZADO', motivo }).where(eq(resultado.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async pendientes() {
      const filas = await db
        .select({
          ...columnas,
          competencia: disciplina.nombre,
          rama: competencia.rama,
          local: local.nombre,
          visitante: visitante.nombre,
          inicio: encuentro.inicio,
          formato: reglaCompeticion.formato,
        })
        .from(resultado)
        .leftJoin(usuario, eq(usuario.id, resultado.registradoPor))
        .innerJoin(encuentro, eq(encuentro.id, resultado.encuentroId))
        .innerJoin(competencia, eq(competencia.id, encuentro.competenciaId))
        .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
        .innerJoin(local, eq(local.id, encuentro.localId))
        .innerJoin(visitante, eq(visitante.id, encuentro.visitanteId))
        .innerJoin(reglaCompeticion, eq(reglaCompeticion.id, resultado.reglaId))
        .where(eq(resultado.estado, 'PENDIENTE'))
        .orderBy(asc(resultado.registradoEn));
      return filas.map(({ rama, competencia: c, ...f }) => ({
        ...f,
        ...normalizar(f),
        competencia: `${c} · ${rama}`,
      }));
    },
  };
}
