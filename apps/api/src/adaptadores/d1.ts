import { and, desc, eq, gt, gte, isNull, lt, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import {
  asignacionRol,
  auditoria,
  edicion,
  encuentro,
  idempotencia,
  publicacion,
  resultado,
  resultadoIndividual,
  schema,
  usuario,
} from '@unsch/database';
import { insertsEscritura, lote } from './d1Comun';
import { catalogoD1 } from './d1Catalogo';
import { programacionD1 } from './d1Programacion';
import { resultadosD1 } from './d1Resultados';
import { individualesD1 } from './d1Individuales';
import { llavesD1 } from './d1Llaves';
import { clasificacionD1 } from './d1Clasificacion';
import { inscripcionesD1 } from './d1Inscripciones';
import type { Alcance } from '@unsch/domain';
import type { AsignacionGuardada, RegistroAuditoria, Repos } from '../aplicacion/puertos';

function alcanceDe(tipo: 'GLOBAL' | 'ESCUELA' | 'DISCIPLINA', id: string | null): Alcance {
  if (tipo === 'ESCUELA') return { tipo, escuelaId: id ?? '' };
  if (tipo === 'DISCIPLINA') return { tipo, disciplinaId: id ?? '' };
  return { tipo: 'GLOBAL' };
}

function idDeAlcance(a: Alcance): string | null {
  return a.tipo === 'ESCUELA' ? a.escuelaId : a.tipo === 'DISCIPLINA' ? a.disciplinaId : null;
}

const filaAsignacion = (f: typeof asignacionRol.$inferSelect): AsignacionGuardada => ({
  id: f.id,
  usuarioId: f.usuarioId,
  rol: f.rol,
  alcance: alcanceDe(f.alcanceTipo, f.alcanceId),
  revocadaEn: f.revocadaEn,
});

const columnasAuditoria = {
  id: auditoria.id,
  instante: auditoria.instante,
  usuarioId: auditoria.usuarioId,
  usuario: sql<string>`coalesce(${usuario.correo}, ${auditoria.usuarioId})`,
  accion: auditoria.accion,
  entidad: auditoria.entidad,
  entidadId: auditoria.entidadId,
  antes: auditoria.antes,
  despues: auditoria.despues,
  motivo: auditoria.motivo,
  ipTruncada: auditoria.ipTruncada,
  claveIdempotencia: auditoria.claveIdempotencia,
};

/** Repositorios sobre D1 con Drizzle. Las escrituras usan `batch`, que D1 ejecuta como transacción. */
export function reposD1(d1: D1Database): Repos {
  const db = drizzle(d1, { schema });

  const consultaAuditoria = (antesDe: number | null, limite: number) =>
    db
      .select(columnasAuditoria)
      .from(auditoria)
      .leftJoin(usuario, eq(usuario.id, auditoria.usuarioId))
      .where(antesDe === null ? undefined : lt(auditoria.id, antesDe))
      .orderBy(desc(auditoria.id))
      .limit(limite) as Promise<RegistroAuditoria[]>;

  return {
    catalogo: catalogoD1(db),
    programacion: programacionD1(db),
    resultados: resultadosD1(db),
    individuales: individualesD1(db),
    llaves: llavesD1(db),
    clasificacion: clasificacionD1(db),
    inscripciones: inscripcionesD1(db),
    identidad: {
      async usuarioPorCorreo(correo) {
        return (await db.select().from(usuario).where(eq(usuario.correo, correo)).get()) ?? null;
      },
      async usuarioPorId(id) {
        return (await db.select().from(usuario).where(eq(usuario.id, id)).get()) ?? null;
      },
      async asignacionesVigentes(usuarioId) {
        const filas = await db
          .select()
          .from(asignacionRol)
          .where(and(eq(asignacionRol.usuarioId, usuarioId), isNull(asignacionRol.revocadaEn)));
        return filas.map(filaAsignacion);
      },
      async asignacionPorId(id) {
        const f = await db.select().from(asignacionRol).where(eq(asignacionRol.id, id)).get();
        return f ? filaAsignacion(f) : null;
      },
      async otorgarRol(a, e) {
        await db.batch([
          db.insert(asignacionRol).values({
            id: a.id,
            usuarioId: a.usuarioId,
            rol: a.rol,
            alcanceTipo: a.alcance.tipo,
            alcanceId: idDeAlcance(a.alcance),
            otorgadaPor: a.otorgadaPor,
            otorgadaEn: a.otorgadaEn,
          }),
          ...insertsEscritura(db, e),
        ]);
      },
      async usuarios() {
        const [us, as] = await Promise.all([
          db.select().from(usuario).orderBy(usuario.correo),
          db.select().from(asignacionRol).where(isNull(asignacionRol.revocadaEn)),
        ]);
        return us.map((u) => ({
          id: u.id,
          correo: u.correo,
          nombre: u.nombre,
          activo: u.activo,
          asignaciones: as.filter((a) => a.usuarioId === u.id).map(filaAsignacion),
        }));
      },
      async crearUsuario(u, a, e) {
        await lote(db, [
          db.insert(usuario).values({
            id: u.id,
            correo: u.correo,
            nombre: u.nombre,
            activo: u.activo,
            creadoEn: u.creadoEn,
          }),
          db.insert(asignacionRol).values({
            id: a.id,
            usuarioId: a.usuarioId,
            rol: a.rol,
            alcanceTipo: a.alcance.tipo,
            alcanceId: idDeAlcance(a.alcance),
            otorgadaPor: a.otorgadaPor,
            otorgadaEn: a.otorgadaEn,
          }),
          ...insertsEscritura(db, e),
        ]);
      },
      async revocarRol(id, por, en, e) {
        await db.batch([
          db
            .update(asignacionRol)
            .set({ revocadaPor: por, revocadaEn: en })
            .where(and(eq(asignacionRol.id, id), isNull(asignacionRol.revocadaEn))),
          ...insertsEscritura(db, e),
        ]);
      },
    },
    auditoria: {
      recientes: (limite) => consultaAuditoria(null, limite),
      pagina: (antesDe, limite) => consultaAuditoria(antesDe, limite),
      registrar: (e) => lote(db, [...insertsEscritura(db, e)]),
    },
    idempotencia: {
      async buscar(usuarioId, clave, ahora) {
        return (
          (await db
            .select()
            .from(idempotencia)
            .where(
              and(
                eq(idempotencia.usuarioId, usuarioId),
                eq(idempotencia.clave, clave),
                gt(idempotencia.caducaEn, ahora),
              ),
            )
            .get()) ?? null
        );
      },
    },
    panel: {
      async operacion(desde, hasta) {
        const cuenta = sql<number>`count(*)`;
        const [aud, rep, pubs, pend, pendInd, ultima] = await Promise.all([
          db
            .select({ n: cuenta })
            .from(auditoria)
            .where(and(gte(auditoria.instante, desde), lt(auditoria.instante, hasta)))
            .get(),
          db
            .select({ n: cuenta })
            .from(auditoria)
            .where(
              and(
                eq(auditoria.accion, 'REPORTE_EMITIDO'),
                gte(auditoria.instante, desde),
                lt(auditoria.instante, hasta),
              ),
            )
            .get(),
          db
            .select({ n: cuenta })
            .from(publicacion)
            .where(and(gte(publicacion.publicadoEn, desde), lt(publicacion.publicadoEn, hasta)))
            .get(),
          db.select({ n: cuenta }).from(resultado).where(eq(resultado.estado, 'PENDIENTE')).get(),
          db
            .select({ n: cuenta })
            .from(resultadoIndividual)
            .where(eq(resultadoIndividual.estado, 'PENDIENTE'))
            .get(),
          db
            .select({
              version: publicacion.version,
              publicadoEn: publicacion.publicadoEn,
              bytes: publicacion.bytes,
              encuentros: publicacion.encuentros,
            })
            .from(publicacion)
            .orderBy(desc(publicacion.publicadoEn))
            .limit(1)
            .get(),
        ]);
        return {
          eventosAuditoria: aud?.n ?? 0,
          reportesEmitidos: rep?.n ?? 0,
          publicaciones: pubs?.n ?? 0,
          pendientesValidacion: (pend?.n ?? 0) + (pendInd?.n ?? 0),
          ultima: ultima ?? null,
        };
      },
      async indicadores(hoyLima) {
        // Día civil de Lima (UTC−5): de 05:00Z de hoy a 05:00Z de mañana.
        const desde = `${hoyLima}T05:00:00.000Z`;
        const hasta = new Date(Date.parse(desde) + 86_400_000).toISOString();
        const [ed, pend, hoy, pub] = await Promise.all([
          db.select({ esDemo: edicion.esDemo }).from(edicion).limit(1).get(),
          db
            .select({ n: sql<number>`count(*)` })
            .from(resultado)
            .where(eq(resultado.estado, 'PENDIENTE'))
            .get(),
          db
            .select({ n: sql<number>`count(*)` })
            .from(encuentro)
            .where(and(gte(encuentro.inicio, desde), lt(encuentro.inicio, hasta)))
            .get(),
          db
            .select({ version: publicacion.version, publicadoEn: publicacion.publicadoEn })
            .from(publicacion)
            .orderBy(desc(publicacion.publicadoEn))
            .limit(1)
            .get(),
        ]);
        return {
          pendientesValidacion: pend?.n ?? 0,
          encuentrosHoy: hoy?.n ?? 0,
          // Los conflictos se impiden al programar (RN-011), por eso no quedan pendientes.
          conflictosProgramacion: 0,
          ultimaPublicacion: pub ?? null,
          demostrativo: ed?.esDemo ?? true,
        };
      },
    },
  };
}
