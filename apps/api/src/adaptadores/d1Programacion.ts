import { and, asc, desc, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import { etiquetaFase, type Fase } from '@unsch/domain';
import { alias } from 'drizzle-orm/sqlite-core';
import {
  categoria,
  competencia,
  disciplina,
  edicion,
  encuentro,
  escuela,
  grupo,
  grupoParticipante,
  hoja,
  jornada,
  participacion,
  publicacion,
  reglaCompeticion,
  resultado,
  sede,
  sorteo,
} from '@unsch/database';
import {
  ErrorConflicto,
  type EncuentroGuardado,
  type ProgramacionRepo,
} from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

const local = alias(escuela, 'local');
const visitante = alias(escuela, 'visitante');

/** Programación sobre D1: el sorteo, sus grupos y su fixture se guardan en un único batch. */
export function programacionD1(db: Db): ProgramacionRepo {
  const columnasEncuentro = {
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
  };
  const baseEncuentros = () =>
    db
      .select(columnasEncuentro)
      .from(encuentro)
      .innerJoin(competencia, eq(competencia.id, encuentro.competenciaId))
      .innerJoin(edicion, eq(edicion.id, competencia.edicionId));

  return {
    async sedes() {
      return db.select({ id: sede.id, nombre: sede.nombre }).from(sede).orderBy(asc(sede.nombre));
    },
    async actualizarSede(id, cambios, e) {
      if (cambios.nombre) {
        const otra = await db
          .select({ id: sede.id })
          .from(sede)
          .where(and(eq(sede.nombre, cambios.nombre), ne(sede.id, id)))
          .get();
        if (otra) throw new ErrorConflicto('sede');
      }
      await lote(db, [
        db.update(sede).set(cambios).where(eq(sede.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async usosDeSede(id) {
      const [en, ho] = await Promise.all([
        db
          .select({ n: sql<number>`count(*)` })
          .from(encuentro)
          .where(eq(encuentro.sedeId, id))
          .get(),
        db
          .select({ n: sql<number>`count(*)` })
          .from(hoja)
          .where(eq(hoja.sedeId, id))
          .get(),
      ]);
      return (en?.n ?? 0) + (ho?.n ?? 0);
    },
    async eliminarSede(id, e) {
      await lote(db, [db.delete(sede).where(eq(sede.id, id)), ...insertsEscritura(db, e)]);
    },
    async sorteoDe(competenciaId) {
      return (
        (await db
          .select({
            semilla: sorteo.semilla,
            algoritmo: sorteo.algoritmo,
            numeroGrupos: sorteo.numeroGrupos,
            ejecutadoEn: sorteo.ejecutadoEn,
          })
          .from(sorteo)
          .where(eq(sorteo.competenciaId, competenciaId))
          .get()) ?? null
      );
    },
    async resultadosEnGrupos(competenciaId) {
      const f = await db
        .select({ n: sql<number>`count(*)` })
        .from(resultado)
        .innerJoin(encuentro, eq(encuentro.id, resultado.encuentroId))
        .where(and(eq(encuentro.competenciaId, competenciaId), eq(encuentro.fase, 'GRUPOS')))
        .get();
      return f?.n ?? 0;
    },
    async anularSorteo(competenciaId, e) {
      const deGrupos = and(
        eq(encuentro.competenciaId, competenciaId),
        eq(encuentro.fase, 'GRUPOS'),
      );
      const n =
        (
          await db
            .select({ n: sql<number>`count(*)` })
            .from(encuentro)
            .where(deGrupos)
            .get()
        )?.n ?? 0;
      const ids = (
        await db.select({ id: grupo.id }).from(grupo).where(eq(grupo.competenciaId, competenciaId))
      ).map((g) => g.id);
      await lote(db, [
        ...insertsEscritura(db, e),
        db.delete(encuentro).where(deGrupos),
        ...(ids.length
          ? [db.delete(grupoParticipante).where(inArray(grupoParticipante.grupoId, ids))]
          : []),
        db.delete(grupo).where(eq(grupo.competenciaId, competenciaId)),
        db.delete(sorteo).where(eq(sorteo.competenciaId, competenciaId)),
      ]);
      return n;
    },
    async crearSede(s, e) {
      const existe = await db
        .select({ id: sede.id })
        .from(sede)
        .where(eq(sede.nombre, s.nombre))
        .get();
      if (existe) throw new ErrorConflicto('sede');
      await lote(db, [db.insert(sede).values({ ...s, esDemo: false }), ...insertsEscritura(db, e)]);
    },
    async competencia(id) {
      const f = await db
        .select({
          id: competencia.id,
          edicionId: competencia.edicionId,
          edicionEstado: edicion.estado,
          tipo: disciplina.tipo,
        })
        .from(competencia)
        .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
        .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
        .where(eq(competencia.id, id))
        .get();
      return f ?? null;
    },
    async escuelasActivas(ids) {
      if (ids.length === 0) return [];
      const filas = await db
        .select({ id: escuela.id })
        .from(escuela)
        .where(and(inArray(escuela.id, ids), eq(escuela.activa, true)));
      return filas.map((f) => f.id);
    },
    async participantes(competenciaId) {
      const [filas, s] = await Promise.all([
        db
          .select({ id: participacion.escuelaId })
          .from(participacion)
          .where(eq(participacion.competenciaId, competenciaId)),
        db
          .select({ id: sorteo.id })
          .from(sorteo)
          .where(eq(sorteo.competenciaId, competenciaId))
          .get(),
      ]);
      return { sorteada: Boolean(s), escuelaIds: filas.map((f) => f.id).sort() };
    },
    async fijarParticipantes(competenciaId, escuelaIds, e) {
      await lote(db, [
        db.delete(participacion).where(eq(participacion.competenciaId, competenciaId)),
        // Una fila por sentencia: D1 admite como máximo 100 parámetros por sentencia.
        ...escuelaIds.map((escuelaId) =>
          db.insert(participacion).values({ competenciaId, escuelaId }),
        ),
        ...insertsEscritura(db, e),
      ]);
    },
    async guardarSorteo(s, e) {
      const sentencias = [
        db.insert(sorteo).values({
          id: s.id,
          competenciaId: s.competenciaId,
          semilla: s.semilla,
          algoritmo: s.algoritmo,
          numeroGrupos: s.numeroGrupos,
          participantes: s.participantes,
          resultado: s.resultado,
          ejecutadoPor: s.ejecutadoPor,
          ejecutadoEn: s.ejecutadoEn,
        }),
        ...s.grupos.map((g) =>
          db
            .insert(grupo)
            .values({ id: g.id, competenciaId: s.competenciaId, nombre: g.nombre, orden: g.orden }),
        ),
        // Una fila por sentencia (límite de 100 parámetros de D1); el batch sigue siendo atómico.
        ...s.grupos.flatMap((g) =>
          g.escuelaIds.map((escuelaId) =>
            db.insert(grupoParticipante).values({ grupoId: g.id, escuelaId }),
          ),
        ),
        ...s.encuentros.map((x) =>
          db.insert(encuentro).values({ ...x, competenciaId: s.competenciaId }),
        ),
        ...insertsEscritura(db, e),
      ];
      await lote(db, sentencias as unknown as Parameters<typeof lote>[1]);
    },
    async fixture(competenciaId) {
      const existe = await db
        .select({ id: competencia.id })
        .from(competencia)
        .where(eq(competencia.id, competenciaId))
        .get();
      if (!existe) return null;
      const [s, grupos, miembros, encuentros] = await Promise.all([
        db.select().from(sorteo).where(eq(sorteo.competenciaId, competenciaId)).get(),
        db
          .select()
          .from(grupo)
          .where(eq(grupo.competenciaId, competenciaId))
          .orderBy(asc(grupo.orden)),
        db
          .select({ grupoId: grupoParticipante.grupoId, id: escuela.id, nombre: escuela.nombre })
          .from(grupoParticipante)
          .innerJoin(grupo, eq(grupo.id, grupoParticipante.grupoId))
          .innerJoin(escuela, eq(escuela.id, grupoParticipante.escuelaId))
          .where(eq(grupo.competenciaId, competenciaId))
          .orderBy(asc(escuela.nombre)),
        db
          .select({
            id: encuentro.id,
            grupo: grupo.nombre,
            fase: encuentro.fase,
            ronda: encuentro.ronda,
            localId: local.id,
            localNombre: local.nombre,
            visitanteId: visitante.id,
            visitanteNombre: visitante.nombre,
            sedeId: encuentro.sedeId,
            inicio: encuentro.inicio,
            duracionMin: encuentro.duracionMin,
            estado: encuentro.estado,
            motivoReprogramacion: encuentro.motivoReprogramacion,
          })
          .from(encuentro)
          .leftJoin(grupo, eq(grupo.id, encuentro.grupoId))
          .innerJoin(local, eq(local.id, encuentro.localId))
          .innerJoin(visitante, eq(visitante.id, encuentro.visitanteId))
          .where(eq(encuentro.competenciaId, competenciaId))
          .orderBy(asc(grupo.orden), asc(encuentro.ronda)),
      ]);
      return {
        competenciaId,
        sorteo: s
          ? { semilla: s.semilla, algoritmo: s.algoritmo, ejecutadoEn: s.ejecutadoEn }
          : null,
        grupos: grupos.map((g) => ({
          nombre: g.nombre,
          escuelas: miembros
            .filter((m) => m.grupoId === g.id)
            .map(({ id, nombre }) => ({ id, nombre })),
        })),
        encuentros: encuentros.map((x) => ({
          id: x.id,
          grupo: x.grupo ?? etiquetaFase(x.fase as Fase),
          fase: x.fase as Fase,
          ronda: x.ronda,
          local: { id: x.localId, nombre: x.localNombre },
          visitante: { id: x.visitanteId, nombre: x.visitanteNombre },
          sedeId: x.sedeId,
          inicio: x.inicio,
          duracionMin: x.duracionMin,
          estado: x.estado,
          motivoReprogramacion: x.motivoReprogramacion,
        })),
      };
    },
    async encuentro(id) {
      return (
        ((await baseEncuentros().where(eq(encuentro.id, id)).get()) as
          EncuentroGuardado | undefined) ?? null
      );
    },
    async agenda(edicionId) {
      return (await baseEncuentros().where(
        and(eq(competencia.edicionId, edicionId), isNotNull(encuentro.inicio)),
      )) as EncuentroGuardado[];
    },
    async programar(id, cambios, e) {
      await lote(db, [
        db.update(encuentro).set(cambios).where(eq(encuentro.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async datosPublicos(edicionId) {
      const ed = await db.select().from(edicion).where(eq(edicion.id, edicionId)).get();
      if (!ed) return null;
      const [jornadas, escuelas, sedes, competencias, encuentros] = await Promise.all([
        db
          .select()
          .from(jornada)
          .where(eq(jornada.edicionId, edicionId))
          .orderBy(asc(jornada.numero)),
        db
          .select({ id: escuela.id, nombre: escuela.nombre, origen: escuela.origen })
          .from(escuela)
          .where(eq(escuela.activa, true))
          .orderBy(asc(escuela.nombre)),
        db.select({ id: sede.id, nombre: sede.nombre }).from(sede).orderBy(asc(sede.nombre)),
        db
          .select({
            id: competencia.id,
            disciplinaId: competencia.disciplinaId,
            disciplina: disciplina.nombre,
            tipo: disciplina.tipo,
            rama: competencia.rama,
            categoria: categoria.nombre,
          })
          .from(competencia)
          .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
          .innerJoin(categoria, eq(categoria.id, competencia.categoriaId))
          .where(and(eq(competencia.edicionId, edicionId), eq(competencia.activa, true))),
        db
          .select({
            id: encuentro.id,
            competenciaId: encuentro.competenciaId,
            grupo: grupo.nombre,
            fase: sql<Fase>`${encuentro.fase}`,
            ronda: encuentro.ronda,
            localId: encuentro.localId,
            visitanteId: encuentro.visitanteId,
            sedeId: encuentro.sedeId,
            inicio: encuentro.inicio,
            duracionMin: encuentro.duracionMin,
            estado: encuentro.estado,
          })
          .from(encuentro)
          .innerJoin(competencia, eq(competencia.id, encuentro.competenciaId))
          .leftJoin(grupo, eq(grupo.id, encuentro.grupoId))
          .where(eq(competencia.edicionId, edicionId))
          .orderBy(asc(encuentro.inicio)),
      ]);
      const [publicados, gruposComp, miembros, reglas] = await Promise.all([
        db
          .select({
            encuentroId: resultado.encuentroId,
            local: resultado.marcadorLocal,
            visitante: resultado.marcadorVisitante,
            parciales: resultado.parciales,
            desempate: resultado.desempate,
          })
          .from(resultado)
          .innerJoin(encuentro, eq(encuentro.id, resultado.encuentroId))
          .innerJoin(competencia, eq(competencia.id, encuentro.competenciaId))
          .where(and(eq(competencia.edicionId, edicionId), eq(resultado.estado, 'PUBLICADO'))),
        db
          .select({ id: grupo.id, competenciaId: grupo.competenciaId, nombre: grupo.nombre })
          .from(grupo)
          .innerJoin(competencia, eq(competencia.id, grupo.competenciaId))
          .where(eq(competencia.edicionId, edicionId))
          .orderBy(asc(grupo.orden)),
        db
          .select({ grupoId: grupoParticipante.grupoId, escuelaId: grupoParticipante.escuelaId })
          .from(grupoParticipante)
          .innerJoin(grupo, eq(grupo.id, grupoParticipante.grupoId))
          .innerJoin(competencia, eq(competencia.id, grupo.competenciaId))
          .where(eq(competencia.edicionId, edicionId)),
        db.select().from(reglaCompeticion).orderBy(desc(reglaCompeticion.version)),
      ]);
      const reglaVigente = (disciplinaId: string) => {
        const r = reglas.find((x) => x.disciplinaId === disciplinaId);
        return r
          ? {
              formato: r.formato,
              puntosVictoria: r.puntosVictoria,
              puntosEmpate: r.puntosEmpate,
              puntosDerrota: r.puntosDerrota,
              permiteEmpate: r.permiteEmpate,
              desempates: r.desempates as (
                'PUNTOS' | 'DIFERENCIA' | 'A_FAVOR' | 'ENFRENTAMIENTO_DIRECTO'
              )[],
              estado: r.estado,
            }
          : null;
      };
      return {
        demostrativo: ed.esDemo,
        edicion: {
          numero: ed.numero,
          anio: ed.anio,
          nombre: ed.nombre,
          fechaInicio: ed.fechaInicio,
          fechaFin: ed.fechaFin,
        },
        jornadas: jornadas.map(({ numero, fecha, descripcion }) => ({
          numero,
          fecha,
          descripcion,
        })),
        escuelas,
        sedes,
        competencias: competencias.map(({ disciplinaId: _d, ...c }) => c),
        encuentros: encuentros.map((e) => {
          const r = publicados.find((x) => x.encuentroId === e.id);
          return {
            ...e,
            grupo: e.grupo ?? (e.fase === 'GRUPOS' ? null : etiquetaFase(e.fase)),
            marcador: r
              ? {
                  local: r.local,
                  visitante: r.visitante,
                  parciales: r.parciales as [number, number][],
                  desempate: (r.desempate as [number, number] | null) ?? null,
                }
              : null,
          };
        }),
        grupos: gruposComp.map((g) => ({
          competenciaId: g.competenciaId,
          nombre: g.nombre,
          escuelaIds: miembros.filter((m) => m.grupoId === g.id).map((m) => m.escuelaId),
        })),
        reglas: Object.fromEntries(
          competencias.flatMap((c) => {
            const r = reglaVigente(c.disciplinaId);
            return r ? [[c.id, r]] : [];
          }),
        ),
      };
    },
    async ultimaPublicacion(edicionId) {
      const f = await db
        .select({
          version: publicacion.version,
          publicadoEn: publicacion.publicadoEn,
          encuentros: publicacion.encuentros,
        })
        .from(publicacion)
        .where(eq(publicacion.edicionId, edicionId))
        .orderBy(desc(publicacion.version))
        .limit(1)
        .get();
      return f ?? null;
    },
    async registrarPublicacion(p, e) {
      await lote(db, [db.insert(publicacion).values(p), ...insertsEscritura(db, e)]);
    },
  };
}
