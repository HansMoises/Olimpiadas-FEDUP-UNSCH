import { Hono } from 'hono';
import {
  FijarParticipantesSchema,
  FixtureSchema,
  ParticipantesSchema,
  ProgramarEncuentroSchema,
  PublicacionSchema,
  SedeSchema,
  SortearSchema,
} from '@unsch/contracts';
import {
  detectarConflictos,
  edicionEditable,
  ejecutarSorteo,
  ErrorSorteo,
  generarFixture,
  limaAUtc,
} from '@unsch/domain';
import { z } from 'zod';
import { ErrorConflicto } from '../aplicacion/puertos';
import { crearEscritura, leerCuerpo } from './escritura';
import { ErrorPublicacion, publicarInstantanea } from './publicar';
import { exigir, idempotente } from './middlewares';
import type { Contexto, Dependencias } from './tipos';

/** Descanso mínimo entre encuentros de una misma escuela (RN-011); configurable cuando lo fije el reglamento. */
export const DESCANSO_MINIMO_MIN = 60;
const LETRAS = 'ABCDEFGHIJKLMNOP';
const SOLO_LECTURA = {
  error: 'edicion_cerrada',
  mensaje: 'La edición está cerrada: es de solo lectura (RN-022).',
};

export function rutasProgramacion(deps: Dependencias) {
  const app = new Hono<Contexto>();

  app.get('/sedes', exigir('panel.ver'), async (c) =>
    c.json(SedeSchema.array().parse(await c.var.repos.programacion.sedes())),
  );

  /** Alta de sede oficial (PV-06). En producción no hay sedes de ejemplo. */
  app.post('/sedes', exigir('programacion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(
      c,
      z.object({
        nombre: z.string().trim().min(3).max(80),
        direccion: z.string().trim().max(160).nullable().default(null),
        motivo: z.string().trim().min(3).max(500),
      }),
    );
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const sedeNueva = { id: deps.generarId(), nombre: datos.nombre, direccion: datos.direccion };
    const cuerpo = SedeSchema.parse({ id: sedeNueva.id, nombre: sedeNueva.nombre });
    try {
      await c.var.repos.programacion.crearSede(
        sedeNueva,
        crearEscritura(
          deps,
          c,
          {
            accion: 'SEDE_CREADA',
            entidad: 'sede',
            entidadId: sedeNueva.id,
            antes: null,
            despues: sedeNueva,
            motivo: datos.motivo,
          },
          201,
          cuerpo,
        ),
      );
    } catch (e) {
      if (e instanceof ErrorConflicto)
        return c.json(
          { error: 'sede_duplicada', mensaje: 'Ya existe una sede con ese nombre.' },
          409,
        );
      throw e;
    }
    return c.json(cuerpo, 201);
  });

  app.patch('/sedes/:id', exigir('programacion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(
      c,
      z
        .object({
          nombre: z.string().trim().min(3).max(80).optional(),
          direccion: z.string().trim().max(160).nullable().optional(),
          motivo: z.string().trim().min(3).max(500),
        })
        .refine((d) => d.nombre !== undefined || d.direccion !== undefined, {
          message: 'Indica un cambio',
        }),
    );
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const id = c.req.param('id');
    const actual = (await c.var.repos.programacion.sedes()).find((s) => s.id === id);
    if (!actual) return c.json({ error: 'sede_no_encontrada' }, 404);
    const cambios = {
      ...(datos.nombre !== undefined ? { nombre: datos.nombre } : {}),
      ...(datos.direccion !== undefined ? { direccion: datos.direccion } : {}),
    };
    const cuerpo = SedeSchema.parse({ id, nombre: datos.nombre ?? actual.nombre });
    try {
      await c.var.repos.programacion.actualizarSede(
        id,
        cambios,
        crearEscritura(
          deps,
          c,
          {
            accion: 'SEDE_ACTUALIZADA',
            entidad: 'sede',
            entidadId: id,
            antes: actual,
            despues: cambios,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
    } catch (e) {
      if (e instanceof ErrorConflicto)
        return c.json(
          { error: 'sede_duplicada', mensaje: 'Ya existe una sede con ese nombre.' },
          409,
        );
      throw e;
    }
    return c.json(cuerpo);
  });

  /** Solo se elimina una sede sin partidos ni hojas asignados (no deja programación huérfana). */
  app.delete('/sedes/:id', exigir('programacion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, z.object({ motivo: z.string().trim().min(3).max(500) }));
    if (!datos) return c.json({ error: 'datos_invalidos', mensaje: 'Indica el motivo.' }, 400);
    const id = c.req.param('id');
    const repo = c.var.repos.programacion;
    const actual = (await repo.sedes()).find((s) => s.id === id);
    if (!actual) return c.json({ error: 'sede_no_encontrada' }, 404);
    const usos = await repo.usosDeSede(id);
    if (usos > 0) {
      return c.json(
        {
          error: 'sede_en_uso',
          mensaje: `La sede tiene ${usos} partido(s) o serie(s) asignados: reprográmalos en otra sede antes de eliminarla, o corrige su nombre.`,
        },
        409,
      );
    }
    const cuerpo = { id, eliminada: true };
    await repo.eliminarSede(
      id,
      crearEscritura(
        deps,
        c,
        {
          accion: 'SEDE_ELIMINADA',
          entidad: 'sede',
          entidadId: id,
          antes: actual,
          despues: null,
          motivo: datos.motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  /**
   * Anula un sorteo para repetirlo (p. ej. número de grupos equivocado). Se audita con la semilla anterior
   * para conservar la trazabilidad (RN-033). No se permite si algún partido de grupos ya tiene resultados.
   */
  app.delete(
    '/competencias/:id/sorteo',
    exigir('sorteo.ejecutar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, z.object({ motivo: z.string().trim().min(3).max(500) }));
      if (!datos)
        return c.json(
          { error: 'datos_invalidos', mensaje: 'Indica el motivo de la anulación.' },
          400,
        );
      const id = c.req.param('id');
      const repo = c.var.repos.programacion;
      const comp = await repo.competencia(id);
      if (!comp) return c.json({ error: 'competencia_no_encontrada' }, 404);
      if (!edicionEditable(comp.edicionEstado)) return c.json(SOLO_LECTURA, 409);
      const anterior = await repo.sorteoDe(id);
      if (!anterior)
        return c.json({ error: 'sin_sorteo', mensaje: 'La competencia no tiene sorteo.' }, 404);
      const conResultados = await repo.resultadosEnGrupos(id);
      if (conResultados > 0) {
        return c.json(
          {
            error: 'con_resultados',
            mensaje:
              'Ya hay resultados registrados en la fase de grupos: el sorteo no puede anularse.',
          },
          409,
        );
      }
      const cuerpo = { competenciaId: id, anulado: true };
      const eliminados = await repo.anularSorteo(
        id,
        crearEscritura(
          deps,
          c,
          {
            accion: 'SORTEO_ANULADO',
            entidad: 'sorteo',
            entidadId: id,
            antes: anterior,
            despues: null,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
      return c.json({ ...cuerpo, encuentrosEliminados: eliminados });
    },
  );

  app.get('/competencias/:id/participantes', exigir('panel.ver'), async (c) => {
    const id = c.req.param('id');
    if (!(await c.var.repos.programacion.competencia(id)))
      return c.json({ error: 'competencia_no_encontrada' }, 404);
    const p = await c.var.repos.programacion.participantes(id);
    return c.json(ParticipantesSchema.parse({ competenciaId: id, ...p }));
  });

  app.put(
    '/competencias/:id/participantes',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, FijarParticipantesSchema);
      if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
      const repo = c.var.repos.programacion;
      const comp = await repo.competencia(c.req.param('id'));
      if (!comp) return c.json({ error: 'competencia_no_encontrada' }, 404);
      if (!edicionEditable(comp.edicionEstado)) return c.json(SOLO_LECTURA, 409);
      if (comp.tipo !== 'COLECTIVA') {
        return c.json(
          {
            error: 'solo_colectivas',
            mensaje: 'Las individuales se inscriben por deportista (Sprint 11).',
          },
          422,
        );
      }
      const actual = await repo.participantes(comp.id);
      if (actual.sorteada)
        return c.json({ error: 'ya_sorteada', mensaje: 'La competencia ya fue sorteada.' }, 409);
      const validas = await repo.escuelasActivas(datos.escuelaIds);
      if (validas.length !== datos.escuelaIds.length)
        return c.json({ error: 'escuelas_invalidas' }, 422);
      const cuerpo = {
        competenciaId: comp.id,
        sorteada: false,
        escuelaIds: [...datos.escuelaIds].sort(),
      };
      await repo.fijarParticipantes(
        comp.id,
        cuerpo.escuelaIds,
        crearEscritura(
          deps,
          c,
          {
            accion: 'PARTICIPANTES_FIJADOS',
            entidad: 'competencia',
            entidadId: comp.id,
            antes: actual.escuelaIds,
            despues: cuerpo.escuelaIds,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
      return c.json(cuerpo);
    },
  );

  app.post('/competencias/:id/sorteo', exigir('sorteo.ejecutar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, SortearSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.programacion;
    const comp = await repo.competencia(c.req.param('id'));
    if (!comp) return c.json({ error: 'competencia_no_encontrada' }, 404);
    if (!edicionEditable(comp.edicionEstado)) return c.json(SOLO_LECTURA, 409);
    const { sorteada, escuelaIds } = await repo.participantes(comp.id);
    if (sorteada)
      return c.json({ error: 'ya_sorteada', mensaje: 'La competencia ya fue sorteada.' }, 409);

    let resultado;
    try {
      resultado = ejecutarSorteo(escuelaIds, datos.numeroGrupos, datos.semilla);
    } catch (e) {
      if (e instanceof ErrorSorteo)
        return c.json({ error: 'sorteo_invalido', mensaje: e.message }, 422);
      throw e;
    }
    const grupos = resultado.grupos.map((miembros, i) => ({
      id: deps.generarId(),
      nombre: `Grupo ${LETRAS[i]}`,
      orden: i,
      escuelaIds: miembros,
    }));
    const encuentros = grupos.flatMap((g) =>
      generarFixture(g.escuelaIds).map((p) => ({
        id: deps.generarId(),
        grupoId: g.id,
        ronda: p.ronda,
        localId: p.local,
        visitanteId: p.visitante,
      })),
    );
    const cuerpo = {
      competenciaId: comp.id,
      semilla: resultado.semilla,
      algoritmo: resultado.algoritmo,
      grupos: grupos.map((g) => ({ nombre: g.nombre, escuelaIds: g.escuelaIds })),
      encuentros: encuentros.length,
    };
    await repo.guardarSorteo(
      {
        id: deps.generarId(),
        competenciaId: comp.id,
        semilla: resultado.semilla,
        algoritmo: resultado.algoritmo,
        numeroGrupos: datos.numeroGrupos,
        participantes: escuelaIds,
        resultado: resultado.grupos,
        ejecutadoPor: c.var.usuario.id,
        ejecutadoEn: deps.ahora().toISOString(),
        grupos,
        encuentros,
      },
      crearEscritura(
        deps,
        c,
        {
          accion: 'SORTEO_EJECUTADO',
          entidad: 'competencia',
          entidadId: comp.id,
          antes: null,
          despues: cuerpo,
          motivo: datos.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  app.get('/competencias/:id/fixture', exigir('panel.ver'), async (c) => {
    const f = await c.var.repos.programacion.fixture(c.req.param('id'));
    return f ? c.json(FixtureSchema.parse(f)) : c.json({ error: 'competencia_no_encontrada' }, 404);
  });

  app.patch(
    '/encuentros/:id/programacion',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, ProgramarEncuentroSchema);
      if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
      const repo = c.var.repos.programacion;
      const actual = await repo.encuentro(c.req.param('id'));
      if (!actual) return c.json({ error: 'encuentro_no_encontrado' }, 404);
      if (!edicionEditable(actual.edicionEstado)) return c.json(SOLO_LECTURA, 409);
      if (actual.estado === 'FINALIZADO' || actual.estado === 'EN_CURSO') {
        return c.json(
          { error: 'no_reprogramable', mensaje: 'El encuentro ya se jugó o está en curso.' },
          409,
        );
      }
      if (!(await repo.sedes()).some((s) => s.id === datos.sedeId))
        return c.json({ error: 'sede_invalida' }, 422);
      let inicio: string;
      try {
        inicio = limaAUtc(datos.inicioLima);
      } catch {
        return c.json({ error: 'fecha_invalida' }, 400);
      }
      const ms = Date.parse(inicio);
      const conflictos = detectarConflictos(
        (await repo.agenda(actual.edicionId)).flatMap((e) =>
          e.inicio && e.sedeId
            ? [
                {
                  id: e.id,
                  sedeId: e.sedeId,
                  inicio: Date.parse(e.inicio),
                  fin: Date.parse(e.inicio) + e.duracionMin * 60_000,
                  participantes: [e.localId, e.visitanteId],
                },
              ]
            : [],
        ),
        {
          id: actual.id,
          sedeId: datos.sedeId,
          inicio: ms,
          fin: ms + datos.duracionMin * 60_000,
          participantes: [actual.localId, actual.visitanteId],
        },
        DESCANSO_MINIMO_MIN,
      );
      if (conflictos.length > 0) {
        return c.json(
          {
            error: 'conflictos',
            mensaje: 'El horario choca con otros encuentros (RN-011).',
            conflictos,
          },
          409,
        );
      }
      const reprogramado = actual.inicio !== null;
      const cambios = {
        sedeId: datos.sedeId,
        inicio,
        duracionMin: datos.duracionMin,
        estado: reprogramado ? ('REPROGRAMADO' as const) : ('PROGRAMADO' as const),
        motivoReprogramacion: reprogramado ? datos.motivo : null,
      };
      const cuerpo = { id: actual.id, ...cambios };
      await repo.programar(
        actual.id,
        cambios,
        crearEscritura(
          deps,
          c,
          {
            accion: reprogramado ? 'ENCUENTRO_REPROGRAMADO' : 'ENCUENTRO_PROGRAMADO',
            entidad: 'encuentro',
            entidadId: actual.id,
            antes: {
              sedeId: actual.sedeId,
              inicio: actual.inicio,
              duracionMin: actual.duracionMin,
              estado: actual.estado,
            },
            despues: cambios,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
      return c.json(cuerpo);
    },
  );

  app.get('/publicaciones/:edicionId', exigir('panel.ver'), async (c) => {
    const u = await c.var.repos.programacion.ultimaPublicacion(c.req.param('edicionId'));
    return c.json(
      u ? PublicacionSchema.parse({ ...u, archivo: `datos.v${u.version}.json` }) : null,
    );
  });

  /** CU-12: genera la instantánea pública. */
  app.post(
    '/publicaciones/:edicionId',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, z.object({ motivo: z.string().trim().min(3).max(500) }));
      if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
      try {
        return c.json(
          await publicarInstantanea(deps, c, c.req.param('edicionId'), datos.motivo),
          201,
        );
      } catch (e) {
        if (e instanceof ErrorPublicacion) return c.json({ error: e.codigo }, e.estado);
        throw e;
      }
    },
  );

  return app;
}
