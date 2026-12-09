import { Hono } from 'hono';
import {
  ActualizarEdicionSchema,
  ActualizarEscuelaSchema,
  ActualizarPruebaSchema,
  CatalogoSchema,
  CrearEscuelaSchema,
  CrearPruebaSchema,
  EdicionSchema,
  EscuelaSchema,
} from '@unsch/contracts';
import {
  codigoEscuela,
  edicionEditable,
  nombrePruebaNormalizado,
  transicionEdicionValida,
} from '@unsch/domain';
import { sinIndefinidos } from '../aplicacion/utilidades';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import type { Contexto, Dependencias } from './tipos';

const SOLO_LECTURA = {
  error: 'edicion_cerrada',
  mensaje: 'La edición está cerrada: es de solo lectura (RN-022).',
};
const DATOS_INVALIDOS = { error: 'datos_invalidos' };

/** Rutas de ediciones, escuelas y catálogo deportivo (spec catálogo). Se montan tras el middleware de identidad. */
export function rutasCatalogo(deps: Dependencias) {
  const app = new Hono<Contexto>();

  // --- Ediciones ---
  app.get('/ediciones', exigir('panel.ver'), async (c) =>
    c.json(EdicionSchema.array().parse(await c.var.repos.catalogo.ediciones())),
  );

  app.patch('/ediciones/:id', exigir('edicion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, ActualizarEdicionSchema);
    if (!datos) return c.json(DATOS_INVALIDOS, 400);
    const actual = await c.var.repos.catalogo.edicion(c.req.param('id'));
    if (!actual) return c.json({ error: 'edicion_no_encontrada' }, 404);
    const soloEstado = datos.fechaInicio === undefined && datos.fechaFin === undefined;
    // Una edición cerrada solo admite avanzar a ARCHIVADA.
    if (!edicionEditable(actual.estado) && !(soloEstado && datos.estado === 'ARCHIVADA')) {
      return c.json(SOLO_LECTURA, 409);
    }
    if (
      datos.estado &&
      datos.estado !== actual.estado &&
      !transicionEdicionValida(actual.estado, datos.estado)
    ) {
      return c.json(
        {
          error: 'transicion_invalida',
          mensaje: `No se puede pasar de ${actual.estado} a ${datos.estado}.`,
        },
        422,
      );
    }
    const inicio = datos.fechaInicio === undefined ? actual.fechaInicio : datos.fechaInicio;
    const fin = datos.fechaFin === undefined ? actual.fechaFin : datos.fechaFin;
    if (inicio && fin && fin < inicio) {
      return c.json(
        { error: 'fechas_invalidas', mensaje: 'La fecha de fin es anterior a la de inicio.' },
        422,
      );
    }
    const { motivo, ...resto } = datos;
    const cambios = sinIndefinidos(resto);
    const despues = { ...actual, ...cambios };
    const cuerpo = EdicionSchema.parse(despues);
    await c.var.repos.catalogo.actualizarEdicion(
      actual.id,
      cambios,
      crearEscritura(
        deps,
        c,
        {
          accion: 'EDICION_ACTUALIZADA',
          entidad: 'edicion',
          entidadId: actual.id,
          antes: actual,
          despues: cuerpo,
          motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  // --- Escuelas ---
  app.get('/escuelas', exigir('panel.ver'), async (c) =>
    c.json(EscuelaSchema.array().parse(await c.var.repos.catalogo.escuelas())),
  );

  app.post('/escuelas', exigir('catalogo.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CrearEscuelaSchema);
    if (!datos) return c.json(DATOS_INVALIDOS, 400);
    const codigo = codigoEscuela(datos.nombre);
    const nueva = {
      id: `esc-${codigo}`,
      codigo,
      nombre: datos.nombre,
      origen: datos.origen,
      activa: true,
    };
    await c.var.repos.catalogo.crearEscuela(
      nueva,
      crearEscritura(
        deps,
        c,
        {
          accion: 'ESCUELA_CREADA',
          entidad: 'escuela',
          entidadId: nueva.id,
          antes: null,
          despues: nueva,
          motivo: datos.motivo,
        },
        201,
        nueva,
      ),
    );
    return c.json(nueva, 201);
  });

  app.patch('/escuelas/:id', exigir('catalogo.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, ActualizarEscuelaSchema);
    if (!datos) return c.json(DATOS_INVALIDOS, 400);
    const actual = await c.var.repos.catalogo.escuela(c.req.param('id'));
    if (!actual) return c.json({ error: 'escuela_no_encontrada' }, 404);
    // El código es estable aunque cambie el nombre: las referencias no se rompen.
    const { motivo, ...resto } = datos;
    const cambios = sinIndefinidos(resto);
    const cuerpo = EscuelaSchema.parse({ ...actual, ...cambios });
    await c.var.repos.catalogo.actualizarEscuela(
      actual.id,
      cambios,
      crearEscritura(
        deps,
        c,
        {
          accion: 'ESCUELA_ACTUALIZADA',
          entidad: 'escuela',
          entidadId: actual.id,
          antes: actual,
          despues: cuerpo,
          motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  // --- Catálogo y pruebas ---
  app.get('/catalogo/:edicionId', exigir('panel.ver'), async (c) => {
    const cat = await c.var.repos.catalogo.catalogo(c.req.param('edicionId'));
    return cat
      ? c.json(CatalogoSchema.parse(cat))
      : c.json({ error: 'edicion_no_encontrada' }, 404);
  });

  app.post(
    '/competencias/:id/pruebas',
    exigir('catalogo.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, CrearPruebaSchema);
      if (!datos) return c.json(DATOS_INVALIDOS, 400);
      const comp = await c.var.repos.catalogo.competencia(c.req.param('id'));
      if (!comp) return c.json({ error: 'competencia_no_encontrada' }, 404);
      if (!edicionEditable(comp.edicionEstado)) return c.json(SOLO_LECTURA, 409);
      const nueva = {
        id: deps.generarId(),
        nombre: datos.nombre,
        tipoMarca: datos.tipoMarca,
        orden: datos.orden,
        activa: true,
      };
      await c.var.repos.catalogo.crearPrueba(
        {
          ...nueva,
          competenciaId: comp.id,
          nombreNormalizado: nombrePruebaNormalizado(datos.nombre),
        },
        crearEscritura(
          deps,
          c,
          {
            accion: 'PRUEBA_CREADA',
            entidad: 'prueba',
            entidadId: nueva.id,
            antes: null,
            despues: { ...nueva, competenciaId: comp.id },
            motivo: datos.motivo,
          },
          201,
          nueva,
        ),
      );
      return c.json(nueva, 201);
    },
  );

  app.patch('/pruebas/:id', exigir('catalogo.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, ActualizarPruebaSchema);
    if (!datos) return c.json(DATOS_INVALIDOS, 400);
    const actual = await c.var.repos.catalogo.prueba(c.req.param('id'));
    if (!actual) return c.json({ error: 'prueba_no_encontrada' }, 404);
    if (!edicionEditable(actual.edicionEstado)) return c.json(SOLO_LECTURA, 409);
    const { motivo, ...resto } = datos;
    const cambios = sinIndefinidos(resto);
    const antes = {
      id: actual.id,
      nombre: actual.nombre,
      tipoMarca: actual.tipoMarca,
      orden: actual.orden,
      activa: actual.activa,
    };
    const cuerpo = { ...antes, ...cambios };
    await c.var.repos.catalogo.actualizarPrueba(
      actual.id,
      cambios.nombre
        ? { ...cambios, nombreNormalizado: nombrePruebaNormalizado(cambios.nombre) }
        : cambios,
      crearEscritura(
        deps,
        c,
        {
          accion: 'PRUEBA_ACTUALIZADA',
          entidad: 'prueba',
          entidadId: actual.id,
          antes,
          despues: cuerpo,
          motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  return app;
}
