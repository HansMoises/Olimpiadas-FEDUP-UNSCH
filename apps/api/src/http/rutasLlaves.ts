import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { CrearLlaveSchema, LlaveAdminSchema } from '@unsch/contracts';
import { edicionEditable, ErrorLlave, propagarLlave, type TamanoLlave } from '@unsch/domain';
import { derivar, planificarSincronizacion } from '../aplicacion/llaves';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import { sincronizarLlave } from './sincronizarLlave';
import type { Contexto, Dependencias } from './tipos';

/** Vista de administración: llave derivada con encuentros, marcadores y conflictos. */
async function vista(c: Context<Contexto>, competenciaId: string) {
  const repo = c.var.repos.llaves;
  const [equipos, l] = await Promise.all([repo.equipos(competenciaId), repo.llave(competenciaId)]);
  if (!l) return LlaveAdminSchema.parse({ competenciaId, equipos, llave: null });
  const encuentros = new Map(l.encuentros.map((e) => [e.id, e]));
  // Simulación sin escribir: solo interesan los conflictos.
  const { conflictos } = planificarSincronizacion(l, () => 'simulado');
  const cruces = derivar(l).map(({ guardado, ...d }) => {
    const e = guardado.encuentroId ? encuentros.get(guardado.encuentroId) : undefined;
    return {
      ...d,
      encuentroId: guardado.encuentroId,
      encuentro: e
        ? {
            estado: e.estado,
            inicio: e.inicio,
            marcador: e.publicado
              ? {
                  local: e.publicado.marcadorLocal,
                  visitante: e.publicado.marcadorVisitante,
                  desempate: e.publicado.desempate,
                }
              : null,
          }
        : null,
      conflicto: conflictos.get(guardado.id) ?? null,
    };
  });
  const final = cruces.find((x) => x.tipo === 'NORMAL' && x.fase === 'FINAL');
  return LlaveAdminSchema.parse({
    competenciaId,
    equipos,
    llave: {
      tamano: l.tamano,
      tercerPuesto: l.tercerPuesto,
      campeonId: final?.ganadorId ?? null,
      cruces,
    },
  });
}

export function rutasLlaves(deps: Dependencias) {
  const app = new Hono<Contexto>();

  app.get('/competencias/:id/llave', exigir('panel.ver'), async (c) =>
    c.json(await vista(c, c.req.param('id'))),
  );

  /** Crea la llave con los cruces de la primera ronda elegidos por la organización (sin siembra automática). */
  app.post(
    '/competencias/:id/llave',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, CrearLlaveSchema);
      if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
      const id = c.req.param('id');
      const comp = await c.var.repos.programacion.competencia(id);
      if (!comp) return c.json({ error: 'competencia_no_encontrada' }, 404);
      if (!edicionEditable(comp.edicionEstado)) return c.json({ error: 'edicion_cerrada' }, 409);
      const repo = c.var.repos.llaves;
      if (await repo.llave(id))
        return c.json({ error: 'ya_existe', mensaje: 'La competencia ya tiene llave.' }, 409);
      const equipos = new Set((await repo.equipos(id)).map((e) => e.id));
      const ids = datos.primera
        .flatMap((x) => [x.localId, x.visitanteId])
        .filter((x): x is string => x !== null);
      if (ids.some((x) => !equipos.has(x))) {
        return c.json(
          {
            error: 'equipo_invalido',
            mensaje: 'Solo pueden entrar equipos inscritos en la competencia.',
          },
          422,
        );
      }
      let estructura;
      try {
        estructura = propagarLlave(
          datos.tamano as TamanoLlave,
          datos.tercerPuesto,
          datos.primera,
          () => null,
        );
      } catch (e) {
        if (e instanceof ErrorLlave)
          return c.json({ error: 'llave_invalida', mensaje: e.message }, 422);
        throw e;
      }
      const llave = {
        id: deps.generarId(),
        competenciaId: id,
        tamano: datos.tamano,
        tercerPuesto: datos.tercerPuesto,
      };
      const cruces = estructura.map((x) => {
        const inicial = x.ronda === 1 && x.tipo === 'NORMAL' ? datos.primera[x.posicion]! : null;
        return {
          id: deps.generarId(),
          ronda: x.ronda,
          posicion: x.posicion,
          tipo: x.tipo,
          localId: inicial?.localId ?? null,
          visitanteId: inicial?.visitanteId ?? null,
          encuentroId: null,
        };
      });
      const cuerpo = { id: llave.id, cruces: cruces.length };
      await repo.crear(
        llave,
        cruces,
        crearEscritura(
          deps,
          c,
          {
            accion: 'LLAVE_CREADA',
            entidad: 'llave',
            entidadId: llave.id,
            antes: null,
            despues: { ...llave, primera: datos.primera },
            motivo: datos.motivo,
          },
          201,
          cuerpo,
        ),
      );
      await sincronizarLlave(deps, c, id, ':sync');
      return c.json(await vista(c, id), 201);
    },
  );

  /** Anula la llave para rehacerla (cruces equivocados). No se permite si algún partido de la llave tiene resultados. */
  app.delete(
    '/competencias/:id/llave',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, z.object({ motivo: z.string().trim().min(3).max(500) }));
      if (!datos)
        return c.json(
          { error: 'datos_invalidos', mensaje: 'Indica el motivo de la anulación.' },
          400,
        );
      const id = c.req.param('id');
      const l = await c.var.repos.llaves.llave(id);
      if (!l) return c.json({ error: 'sin_llave' }, 404);
      if (l.encuentros.some((e) => e.tieneResultados)) {
        return c.json(
          {
            error: 'con_resultados',
            mensaje: 'Algún partido de la llave ya tiene resultados: la llave no puede anularse.',
          },
          409,
        );
      }
      const cuerpo = {
        competenciaId: id,
        anulada: true,
        encuentrosEliminados: l.encuentros.length,
      };
      await c.var.repos.llaves.anular(
        l.id,
        l.encuentros.map((e) => e.id),
        crearEscritura(
          deps,
          c,
          {
            accion: 'LLAVE_ANULADA',
            entidad: 'llave',
            entidadId: l.id,
            antes: {
              tamano: l.tamano,
              tercerPuesto: l.tercerPuesto,
              primera: l.cruces.filter((x) => x.ronda === 1 && x.tipo === 'NORMAL'),
            },
            despues: null,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
      return c.json(cuerpo);
    },
  );

  app.post(
    '/competencias/:id/llave/sincronizar',
    exigir('programacion.gestionar'),
    idempotente(deps),
    async (c) => {
      const id = c.req.param('id');
      if (!(await c.var.repos.llaves.llave(id))) return c.json({ error: 'sin_llave' }, 404);
      await sincronizarLlave(deps, c, id);
      return c.json(await vista(c, id));
    },
  );

  return app;
}
