import { Hono, type Context } from 'hono';
import {
  AsignarRolSchema,
  PaginaAuditoriaSchema,
  PanelSchema,
  RevocarRolSchema,
  YoSchema,
  type PaginaAuditoria,
} from '@unsch/contracts';
import type { EventoAuditoria, RegistroAuditoria } from '../aplicacion/puertos';
import { fechaLima, truncarIp } from '../aplicacion/utilidades';
import { exigir, identidad, idempotente } from './middlewares';
import type { Contexto, Dependencias } from './tipos';

const DIA_MS = 24 * 60 * 60 * 1000;

const actividad = (r: RegistroAuditoria) => ({
  instante: r.instante,
  usuario: r.usuario,
  accion: r.accion,
  entidad: r.entidad,
  entidadId: r.entidadId,
});

async function leerCuerpo<T>(
  c: Context<Contexto>,
  esquema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false } },
) {
  let crudo: unknown;
  try {
    crudo = await c.req.json();
  } catch {
    return null;
  }
  const r = esquema.safeParse(crudo);
  return r.success ? r.data : null;
}

export function rutasAdmin(deps: Dependencias) {
  const app = new Hono<Contexto>();
  app.use('*', identidad(deps));

  /** Construye el evento de auditoría y la respuesta idempotente que se guardan con el cambio. */
  const escritura = (
    c: Context<Contexto>,
    evento: Pick<
      EventoAuditoria,
      'accion' | 'entidad' | 'entidadId' | 'antes' | 'despues' | 'motivo'
    >,
    estadoHttp: number,
    cuerpo: unknown,
  ) => {
    const ahora = deps.ahora();
    return {
      evento: {
        ...evento,
        instante: ahora.toISOString(),
        usuarioId: c.var.usuario.id,
        ipTruncada: truncarIp(c.req.header('CF-Connecting-IP')),
        claveIdempotencia: c.var.claveIdempotencia,
      },
      idempotencia: {
        usuarioId: c.var.usuario.id,
        clave: c.var.claveIdempotencia,
        huella: c.var.huella,
        estadoHttp,
        respuesta: JSON.stringify(cuerpo),
        caducaEn: new Date(ahora.getTime() + DIA_MS).toISOString(),
      },
    };
  };

  app.get('/yo', (c) => {
    const { usuario, asignaciones } = c.var;
    return c.json(
      YoSchema.parse({
        usuarioId: usuario.id,
        correo: usuario.correo,
        nombre: usuario.nombre,
        asignaciones,
      }),
    );
  });

  app.get('/panel', exigir('panel.ver'), async (c) => {
    const ind = await c.var.repos.panel.indicadores(fechaLima(deps.ahora()));
    const recientes = await c.var.repos.auditoria.recientes(8);
    return c.json(PanelSchema.parse({ ...ind, actividadReciente: recientes.map(actividad) }));
  });

  app.get('/auditoria', exigir('auditoria.ver'), async (c) => {
    const antes = Number(c.req.query('antesDe'));
    const limite = 50;
    const filas = await c.var.repos.auditoria.pagina(
      Number.isSafeInteger(antes) ? antes : null,
      limite + 1,
    );
    const pagina: PaginaAuditoria = {
      registros: filas.slice(0, limite).map((r) => ({
        ...actividad(r),
        id: r.id,
        motivo: r.motivo,
        antes: r.antes,
        despues: r.despues,
      })),
      siguiente: filas.length > limite ? (filas[limite - 1]?.id ?? null) : null,
    };
    return c.json(PaginaAuditoriaSchema.parse(pagina));
  });

  app.post('/usuarios/:id/roles', exigir('usuario.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, AsignarRolSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const destino = await c.var.repos.identidad.usuarioPorId(c.req.param('id'));
    if (!destino) return c.json({ error: 'usuario_no_encontrado' }, 404);

    const asignacion = {
      id: deps.generarId(),
      usuarioId: destino.id,
      rol: datos.rol,
      alcance: datos.alcance,
    };
    const cuerpo = {
      asignacion: { id: asignacion.id, rol: asignacion.rol, alcance: asignacion.alcance },
    };
    await c.var.repos.identidad.otorgarRol(
      {
        ...asignacion,
        revocadaEn: null,
        otorgadaPor: c.var.usuario.id,
        otorgadaEn: deps.ahora().toISOString(),
      },
      escritura(
        c,
        {
          accion: 'ROL_OTORGADO',
          entidad: 'asignacion_rol',
          entidadId: asignacion.id,
          antes: null,
          despues: { usuario: destino.correo, rol: datos.rol, alcance: datos.alcance },
          motivo: datos.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  app.delete(
    '/usuarios/:id/roles/:asignacionId',
    exigir('usuario.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, RevocarRolSchema);
      if (!datos) return c.json({ error: 'datos_invalidos', mensaje: 'Indica el motivo.' }, 400);
      const a = await c.var.repos.identidad.asignacionPorId(c.req.param('asignacionId'));
      if (!a || a.usuarioId !== c.req.param('id') || a.revocadaEn) {
        return c.json({ error: 'asignacion_no_encontrada' }, 404);
      }
      // Evita que un administrador se bloquee a sí mismo.
      if (a.usuarioId === c.var.usuario.id && a.rol === 'ADMIN') {
        return c.json(
          { error: 'operacion_no_permitida', mensaje: 'No puedes revocar tu propio rol ADMIN.' },
          422,
        );
      }
      const cuerpo = { revocada: a.id };
      await c.var.repos.identidad.revocarRol(
        a.id,
        c.var.usuario.id,
        deps.ahora().toISOString(),
        escritura(
          c,
          {
            accion: 'ROL_REVOCADO',
            entidad: 'asignacion_rol',
            entidadId: a.id,
            antes: { rol: a.rol, alcance: a.alcance },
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

  return app;
}
