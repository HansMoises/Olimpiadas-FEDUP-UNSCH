import { Hono, type Context } from 'hono';
import {
  CrearUsuarioSchema,
  UsuarioAdminSchema,
  AsignarRolSchema,
  PaginaAuditoriaSchema,
  PanelSchema,
  RevocarRolSchema,
  YoSchema,
  type PaginaAuditoria,
} from '@unsch/contracts';
import type { RegistroAuditoria } from '../aplicacion/puertos';
import { fechaLima } from '../aplicacion/utilidades';
import { crearEscritura, leerCuerpo } from './escritura';
import { rutasCatalogo } from './rutasCatalogo';
import { rutasProgramacion } from './rutasProgramacion';
import { rutasResultados } from './rutasResultados';
import { rutasIndividuales } from './rutasIndividuales';
import { rutasLlaves } from './rutasLlaves';
import { rutasClasificacion } from './rutasClasificacion';
import { rutasReportes } from './rutasReportes';
import { rutasOperacion } from './rutasOperacion';
import { rutasInscripciones } from './rutasInscripciones';
import { exigir, identidad, idempotente } from './middlewares';
import type { Contexto, Dependencias } from './tipos';

const actividad = (r: RegistroAuditoria) => ({
  instante: r.instante,
  usuario: r.usuario,
  accion: r.accion,
  entidad: r.entidad,
  entidadId: r.entidadId,
});

export function rutasAdmin(deps: Dependencias) {
  const app = new Hono<Contexto>();
  app.use('*', identidad(deps));

  const escritura = (
    c: Context<Contexto>,
    evento: Parameters<typeof crearEscritura>[2],
    estadoHttp: number,
    cuerpo: unknown,
  ) => crearEscritura(deps, c, evento, estadoHttp, cuerpo);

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

  /** HU-011: usuarios con sus roles vigentes. */
  app.get('/usuarios', exigir('usuario.gestionar'), async (c) => {
    const lista = await c.var.repos.identidad.usuarios();
    return c.json(
      UsuarioAdminSchema.array().parse(
        lista.map((u) => ({
          ...u,
          asignaciones: u.asignaciones.map(({ id, rol, alcance }) => ({ id, rol, alcance })),
        })),
      ),
    );
  });

  /** Alta de cuenta con su primer rol (atómico). El correo también debe agregarse a Cloudflare Access. */
  app.post('/usuarios', exigir('usuario.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CrearUsuarioSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    if (await c.var.repos.identidad.usuarioPorCorreo(datos.correo)) {
      return c.json(
        {
          error: 'correo_existente',
          mensaje: 'Ya existe una cuenta con ese correo: asígnale un rol.',
        },
        409,
      );
    }
    const ahora = deps.ahora().toISOString();
    const u = {
      id: deps.generarId(),
      correo: datos.correo,
      nombre: datos.nombre,
      activo: true,
      creadoEn: ahora,
    };
    const a = {
      id: deps.generarId(),
      usuarioId: u.id,
      rol: datos.rol,
      alcance: datos.alcance,
      revocadaEn: null,
      otorgadaPor: c.var.usuario.id,
      otorgadaEn: ahora,
    };
    const cuerpo = UsuarioAdminSchema.parse({
      id: u.id,
      correo: u.correo,
      nombre: u.nombre,
      activo: true,
      asignaciones: [{ id: a.id, rol: a.rol, alcance: a.alcance }],
    });
    await c.var.repos.identidad.crearUsuario(
      u,
      a,
      escritura(
        c,
        {
          accion: 'USUARIO_CREADO',
          entidad: 'usuario',
          entidadId: u.id,
          antes: null,
          despues: { correo: u.correo, rol: a.rol, alcance: a.alcance },
          motivo: datos.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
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

  app.route('/', rutasCatalogo(deps));
  app.route('/', rutasProgramacion(deps));
  app.route('/', rutasResultados(deps));
  app.route('/', rutasIndividuales(deps));
  app.route('/', rutasLlaves(deps));
  app.route('/', rutasClasificacion(deps));
  app.route('/', rutasReportes(deps));
  app.route('/', rutasOperacion(deps));
  app.route('/', rutasInscripciones(deps));

  return app;
}
