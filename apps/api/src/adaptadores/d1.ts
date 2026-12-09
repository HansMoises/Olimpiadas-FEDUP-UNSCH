import { and, desc, eq, gt, isNull, lt, lte, sql } from 'drizzle-orm';
import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import { asignacionRol, auditoria, edicion, idempotencia, schema, usuario } from '@unsch/database';
import type { Alcance } from '@unsch/domain';
import type {
  AsignacionGuardada,
  Escritura,
  RegistroAuditoria,
  Repos,
} from '../aplicacion/puertos';

type Db = DrizzleD1Database<typeof schema>;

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

function insertsEscritura(db: Db, e: Escritura) {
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
      async indicadores() {
        const ed = await db.select({ esDemo: edicion.esDemo }).from(edicion).limit(1).get();
        return {
          // Las tablas de encuentros y resultados llegan con EP-05/EP-07; hasta entonces, 0.
          pendientesValidacion: 0,
          encuentrosHoy: 0,
          conflictosProgramacion: 0,
          ultimaPublicacion: null,
          demostrativo: ed?.esDemo ?? true,
        };
      },
    },
  };
}
