import { and, asc, eq, inArray, ne, type SQL } from 'drizzle-orm';
import {
  competencia,
  deportista,
  disciplina,
  edicion,
  escuela,
  hoja,
  hojaEntrada,
  participante,
  prueba,
  resultadoIndividual,
  usuario,
} from '@unsch/database';
import type { CalculadoIndividual, EntradaHoja, IndividualPublico } from '@unsch/contracts';
import { etiquetaPublica } from '@unsch/domain';
import type { HojaConEntradas, IndividualesRepo, PruebaContexto } from '../aplicacion/puertos';
import { insertsEscritura, lote, type Db } from './d1Comun';

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
export const etiquetaCompetencia = (d: string, rama: string) =>
  RAMA[rama] ? `${d} · ${RAMA[rama]}` : d;
const marcaIndividual = (t: PruebaContexto['tipoMarca']) => (t === 'MARCADOR' ? null : t);

/** Resultados individuales sobre D1 (Sprint 7). Toda escritura es un único batch con su auditoría. */
export function individualesD1(db: Db): IndividualesRepo {
  const colResultado = {
    id: resultadoIndividual.id,
    hojaId: resultadoIndividual.hojaId,
    version: resultadoIndividual.version,
    estado: resultadoIndividual.estado,
    datos: resultadoIndividual.datos,
    registradoPor: resultadoIndividual.registradoPor,
    registradoPorCorreo: usuario.correo,
    registradoEn: resultadoIndividual.registradoEn,
    validadoPor: resultadoIndividual.validadoPor,
    motivo: resultadoIndividual.motivo,
  };
  const normalizar = <
    T extends { datos: unknown; registradoPor: string; registradoPorCorreo: string | null },
  >(
    f: T,
  ) => ({
    ...f,
    datos: f.datos as CalculadoIndividual,
    registradoPorCorreo: f.registradoPorCorreo ?? f.registradoPor,
  });

  async function contextoPrueba(where: SQL | undefined): Promise<PruebaContexto[]> {
    const filas = await db
      .select({
        id: prueba.id,
        nombre: prueba.nombre,
        competenciaId: prueba.competenciaId,
        disciplina: disciplina.nombre,
        rama: competencia.rama,
        edicionId: competencia.edicionId,
        edicionEstado: edicion.estado,
        disciplinaId: competencia.disciplinaId,
        tipoEncuentro: disciplina.tipoEncuentro,
        tipoMarca: prueba.tipoMarca,
      })
      .from(prueba)
      .innerJoin(competencia, eq(competencia.id, prueba.competenciaId))
      .innerJoin(disciplina, eq(disciplina.id, competencia.disciplinaId))
      .innerJoin(edicion, eq(edicion.id, competencia.edicionId))
      .where(where);
    return filas.map(({ disciplina: d, rama, ...f }) => ({
      ...f,
      competencia: etiquetaCompetencia(d, rama),
    }));
  }

  /** `publico`: etiqueta según el consentimiento (ADR-012); `admin`: nombre completo para el panel. */
  async function entradas(
    hojaIds: string[],
    modo: 'admin' | 'publico' = 'admin',
  ): Promise<Map<string, (EntradaHoja & { escuela: string })[]>> {
    const mapa = new Map<string, (EntradaHoja & { escuela: string })[]>();
    if (hojaIds.length === 0) return mapa;
    const filas = await db
      .select({
        hojaId: hojaEntrada.hojaId,
        participanteId: hojaEntrada.participanteId,
        carril: hojaEntrada.carril,
        etiqueta: participante.etiqueta,
        escuelaId: participante.escuelaId,
        escuela: escuela.nombre,
        dNombres: deportista.nombres,
        dApellidos: deportista.apellidos,
        dConsiente: deportista.consientePublicar,
        dAnonimizado: deportista.anonimizadoEn,
      })
      .from(hojaEntrada)
      .innerJoin(participante, eq(participante.id, hojaEntrada.participanteId))
      .innerJoin(escuela, eq(escuela.id, participante.escuelaId))
      .leftJoin(deportista, eq(deportista.id, participante.deportistaId))
      .where(inArray(hojaEntrada.hojaId, hojaIds))
      .orderBy(asc(hojaEntrada.carril));
    for (const { hojaId, dNombres, dApellidos, dConsiente, dAnonimizado, ...e } of filas) {
      const d =
        dNombres === null
          ? null
          : {
              nombres: dNombres,
              apellidos: dApellidos ?? '',
              consientePublicar: Boolean(dConsiente),
              anonimizado: dAnonimizado !== null,
            };
      const etiqueta =
        modo === 'publico'
          ? etiquetaPublica(d, e.escuela, e.etiqueta)
          : d
            ? `${d.nombres} ${d.apellidos}`.trim()
            : e.etiqueta;
      mapa.set(hojaId, [...(mapa.get(hojaId) ?? []), { ...e, etiqueta }]);
    }
    return mapa;
  }
  const sinEscuela = (es: (EntradaHoja & { escuela: string })[] = []): EntradaHoja[] =>
    es.map(({ escuela: _e, ...x }) => x);

  const colHoja = {
    id: hoja.id,
    pruebaId: hoja.pruebaId,
    ronda: hoja.ronda,
    numero: hoja.numero,
    sedeId: hoja.sedeId,
    inicio: hoja.inicio,
  };

  const repo: IndividualesRepo = {
    async prueba(id) {
      return (await contextoPrueba(eq(prueba.id, id)))[0] ?? null;
    },
    async escuelas() {
      return db
        .select({ id: escuela.id, nombre: escuela.nombre })
        .from(escuela)
        .where(eq(escuela.activa, true))
        .orderBy(asc(escuela.nombre));
    },
    async participantes(edicionId) {
      return db
        .select({
          id: participante.id,
          escuelaId: participante.escuelaId,
          etiqueta: participante.etiqueta,
          deportistaId: participante.deportistaId,
        })
        .from(participante)
        .where(eq(participante.edicionId, edicionId));
    },
    async hojas(pruebaId) {
      const hs = await db
        .select(colHoja)
        .from(hoja)
        .where(eq(hoja.pruebaId, pruebaId))
        .orderBy(asc(hoja.inicio), asc(hoja.ronda), asc(hoja.numero));
      const es = await entradas(hs.map((h) => h.id));
      return hs.map((h): HojaConEntradas => ({ ...h, entradas: sinEscuela(es.get(h.id)) }));
    },
    async hoja(id) {
      const h = await db.select(colHoja).from(hoja).where(eq(hoja.id, id)).get();
      if (!h) return null;
      const p = (await contextoPrueba(eq(prueba.id, h.pruebaId)))[0];
      if (!p) return null;
      return { ...h, entradas: sinEscuela((await entradas([h.id])).get(h.id)), prueba: p };
    },
    async crearHoja(h, e) {
      await lote(db, [db.insert(hoja).values(h), ...insertsEscritura(db, e)]);
    },
    async fijarEntradas(hojaId, nuevos, es, e) {
      await lote(db, [
        db.delete(hojaEntrada).where(eq(hojaEntrada.hojaId, hojaId)),
        ...nuevos.map((p) => db.insert(participante).values({ ...p, esDemo: true })),
        ...es.map((x) => db.insert(hojaEntrada).values({ hojaId, ...x })),
        ...insertsEscritura(db, e),
      ]);
    },
    async versiones(hojaId) {
      const filas = await db
        .select(colResultado)
        .from(resultadoIndividual)
        .leftJoin(usuario, eq(usuario.id, resultadoIndividual.registradoPor))
        .where(eq(resultadoIndividual.hojaId, hojaId))
        .orderBy(asc(resultadoIndividual.version));
      return filas.map(normalizar);
    },
    async resultado(id) {
      const f = await db
        .select(colResultado)
        .from(resultadoIndividual)
        .leftJoin(usuario, eq(usuario.id, resultadoIndividual.registradoPor))
        .where(eq(resultadoIndividual.id, id))
        .get();
      return f ? normalizar(f) : null;
    },
    async registrar(r, e) {
      await lote(db, [db.insert(resultadoIndividual).values(r), ...insertsEscritura(db, e)]);
    },
    async validarYPublicar(id, validadorId, en, e) {
      const r = await db
        .select({ hojaId: resultadoIndividual.hojaId })
        .from(resultadoIndividual)
        .where(eq(resultadoIndividual.id, id))
        .get();
      if (!r) return;
      await lote(db, [
        db
          .update(resultadoIndividual)
          .set({ estado: 'CORREGIDO' })
          .where(
            and(
              eq(resultadoIndividual.hojaId, r.hojaId),
              eq(resultadoIndividual.estado, 'PUBLICADO'),
              ne(resultadoIndividual.id, id),
            ),
          ),
        db
          .update(resultadoIndividual)
          .set({ estado: 'PUBLICADO', validadoPor: validadorId, validadoEn: en })
          .where(eq(resultadoIndividual.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async rechazar(id, motivo, e) {
      await lote(db, [
        db
          .update(resultadoIndividual)
          .set({ estado: 'RECHAZADO', motivo })
          .where(eq(resultadoIndividual.id, id)),
        ...insertsEscritura(db, e),
      ]);
    },
    async pendientes() {
      const filas = await db
        .select({
          ...colResultado,
          pruebaId: hoja.pruebaId,
          ronda: hoja.ronda,
          numero: hoja.numero,
        })
        .from(resultadoIndividual)
        .leftJoin(usuario, eq(usuario.id, resultadoIndividual.registradoPor))
        .innerJoin(hoja, eq(hoja.id, resultadoIndividual.hojaId))
        .where(eq(resultadoIndividual.estado, 'PENDIENTE'))
        .orderBy(asc(resultadoIndividual.registradoEn));
      if (filas.length === 0) return [];
      const ctx = new Map(
        (await contextoPrueba(inArray(prueba.id, [...new Set(filas.map((f) => f.pruebaId))]))).map(
          (p) => [p.id, p],
        ),
      );
      const es = await entradas(filas.map((f) => f.hojaId));
      return filas.map(({ pruebaId, ...f }) => {
        const p = ctx.get(pruebaId)!;
        return {
          ...normalizar(f),
          competencia: p.competencia,
          prueba: p.nombre,
          tipoMarca: p.tipoMarca,
          entradas: es.get(f.hojaId) ?? [],
        };
      });
    },
    async publicados(edicionId) {
      const filas = await db
        .select({
          ...colHoja,
          competenciaId: prueba.competenciaId,
          prueba: prueba.nombre,
          tipoMarca: prueba.tipoMarca,
          orden: prueba.orden,
          datos: resultadoIndividual.datos,
        })
        .from(resultadoIndividual)
        .innerJoin(hoja, eq(hoja.id, resultadoIndividual.hojaId))
        .innerJoin(prueba, eq(prueba.id, hoja.pruebaId))
        .innerJoin(competencia, eq(competencia.id, prueba.competenciaId))
        .where(
          and(eq(resultadoIndividual.estado, 'PUBLICADO'), eq(competencia.edicionId, edicionId)),
        )
        .orderBy(asc(prueba.orden), asc(hoja.inicio), asc(hoja.numero));
      const es = await entradas(
        filas.map((f) => f.id),
        'publico',
      );
      const porPrueba = new Map<string, IndividualPublico>();
      for (const f of filas) {
        const grupo = porPrueba.get(f.pruebaId) ?? {
          pruebaId: f.pruebaId,
          competenciaId: f.competenciaId,
          prueba: f.prueba,
          tipoMarca: marcaIndividual(f.tipoMarca),
          hojas: [],
        };
        grupo.hojas.push({
          id: f.id,
          ronda: f.ronda,
          numero: f.numero,
          sedeId: f.sedeId,
          inicio: f.inicio,
          entradas: sinEscuela(es.get(f.id)),
          resultado: f.datos as CalculadoIndividual,
        });
        porPrueba.set(f.pruebaId, grupo);
      }
      return [...porPrueba.values()];
    },
  };
  return repo;
}
