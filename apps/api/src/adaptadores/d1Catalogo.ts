import { asc, eq } from 'drizzle-orm';
import {
  categoria,
  competencia,
  disciplina,
  edicion,
  escuela,
  jornada,
  prueba,
} from '@unsch/database';
import type { Catalogo, Edicion, Escuela } from '@unsch/contracts';
import type { CatalogoRepo } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

const filaEdicion = (f: typeof edicion.$inferSelect): Edicion => ({
  id: f.id,
  numero: f.numero,
  anio: f.anio,
  nombre: f.nombre,
  estado: f.estado,
  fechaInicio: f.fechaInicio,
  fechaFin: f.fechaFin,
  esDemo: f.esDemo,
});

const filaEscuela = (f: typeof escuela.$inferSelect): Escuela => ({
  id: f.id,
  codigo: f.codigo,
  nombre: f.nombre,
  origen: f.origen,
  activa: f.activa,
});

/** Catálogo sobre D1. Toda escritura va en un batch con su auditoría y su respuesta idempotente. */
export function catalogoD1(db: Db): CatalogoRepo {
  return {
    async ediciones() {
      return (await db.select().from(edicion).orderBy(asc(edicion.numero))).map(filaEdicion);
    },
    async edicion(id) {
      const f = await db.select().from(edicion).where(eq(edicion.id, id)).get();
      return f ? filaEdicion(f) : null;
    },
    async actualizarEdicion(id, cambios, e) {
      await lote(db, [
        db.update(edicion).set(cambios).where(eq(edicion.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async escuelas() {
      return (await db.select().from(escuela).orderBy(asc(escuela.nombre))).map(filaEscuela);
    },
    async escuela(id) {
      const f = await db.select().from(escuela).where(eq(escuela.id, id)).get();
      return f ? filaEscuela(f) : null;
    },
    async crearEscuela(n, e) {
      await lote(db, [db.insert(escuela).values(n), ...insertsEscritura(db, e)]);
    },
    async actualizarEscuela(id, cambios, e) {
      await lote(db, [
        db.update(escuela).set(cambios).where(eq(escuela.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async catalogo(edicionId) {
      const ed = await this.edicion(edicionId);
      if (!ed) return null;
      const [jornadas, disciplinas, competencias, pruebas] = await Promise.all([
        db
          .select()
          .from(jornada)
          .where(eq(jornada.edicionId, edicionId))
          .orderBy(asc(jornada.numero)),
        db.select().from(disciplina).orderBy(asc(disciplina.tipo), asc(disciplina.nombre)),
        db
          .select({
            id: competencia.id,
            disciplinaId: competencia.disciplinaId,
            rama: competencia.rama,
            categoria: categoria.nombre,
            activa: competencia.activa,
          })
          .from(competencia)
          .innerJoin(categoria, eq(categoria.id, competencia.categoriaId))
          .where(eq(competencia.edicionId, edicionId))
          .orderBy(asc(competencia.rama)),
        db
          .select({
            id: prueba.id,
            competenciaId: prueba.competenciaId,
            nombre: prueba.nombre,
            tipoMarca: prueba.tipoMarca,
            orden: prueba.orden,
            activa: prueba.activa,
          })
          .from(prueba)
          .innerJoin(competencia, eq(competencia.id, prueba.competenciaId))
          .where(eq(competencia.edicionId, edicionId))
          .orderBy(asc(prueba.orden), asc(prueba.nombre)),
      ]);
      const catalogo: Catalogo = {
        edicion: ed,
        jornadas: jornadas.map(({ numero, fecha, descripcion }) => ({
          numero,
          fecha,
          descripcion,
        })),
        disciplinas: disciplinas.map((d) => ({
          id: d.id,
          nombre: d.nombre,
          tipo: d.tipo,
          tipoEncuentro: d.tipoEncuentro,
          competencias: competencias
            .filter((c) => c.disciplinaId === d.id)
            .map((c) => ({
              id: c.id,
              rama: c.rama,
              categoria: c.categoria,
              activa: c.activa,
              pruebas: pruebas
                .filter((p) => p.competenciaId === c.id)
                .map(({ id, nombre, tipoMarca, orden, activa }) => ({
                  id,
                  nombre,
                  tipoMarca,
                  orden,
                  activa,
                })),
            })),
        })),
      };
      return catalogo;
    },
    async competencia(id) {
      const f = await db
        .select({ id: competencia.id, edicionEstado: edicion.estado })
        .from(competencia)
        .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
        .where(eq(competencia.id, id))
        .get();
      return f ?? null;
    },
    async prueba(id) {
      const f = await db
        .select({
          id: prueba.id,
          competenciaId: prueba.competenciaId,
          nombre: prueba.nombre,
          tipoMarca: prueba.tipoMarca,
          orden: prueba.orden,
          activa: prueba.activa,
          edicionEstado: edicion.estado,
        })
        .from(prueba)
        .innerJoin(competencia, eq(competencia.id, prueba.competenciaId))
        .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
        .where(eq(prueba.id, id))
        .get();
      return f ?? null;
    },
    async crearPrueba(p, e) {
      await lote(db, [db.insert(prueba).values(p), ...insertsEscritura(db, e)]);
    },
    async actualizarPrueba(id, cambios, e) {
      await lote(db, [
        db.update(prueba).set(cambios).where(eq(prueba.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
  };
}
