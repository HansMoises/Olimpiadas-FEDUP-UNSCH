import { createMiddleware } from 'hono/factory';
import { puede, type Permiso, type Recurso } from '@unsch/domain';
import { sha256 } from '../aplicacion/utilidades';
import type { Contexto, Dependencias } from './tipos';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Identifica al usuario y carga sus asignaciones vigentes. 401 sin identidad, 403 sin roles, 503 sin configuración. */
export function identidad(deps: Dependencias) {
  return createMiddleware<Contexto>(async (c, next) => {
    const verificador = deps.verificador(c.env);
    if (!verificador) {
      return c.json(
        { error: 'identidad_no_configurada', mensaje: 'Acceso administrativo no disponible.' },
        503,
      );
    }
    const id = await verificador.verificar(c.req.raw);
    if (!id) {
      return c.json(
        { error: 'no_autenticado', mensaje: 'Se requiere identidad (Cloudflare Access).' },
        401,
      );
    }
    const repos = deps.repos(c.env);
    const usuario = await repos.identidad.usuarioPorCorreo(id.correo);
    const asignaciones = usuario?.activo
      ? await repos.identidad.asignacionesVigentes(usuario.id)
      : [];
    if (!usuario || asignaciones.length === 0) {
      return c.json({ error: 'sin_acceso', mensaje: 'Tu cuenta no tiene roles asignados.' }, 403);
    }
    c.set('repos', repos);
    c.set('usuario', usuario);
    c.set('asignaciones', asignaciones);
    await next();
  });
}

/** Exige un permiso sobre el recurso (RN-021: siempre en el backend). */
export function exigir(
  permiso: Permiso,
  recurso?: (c: { req: { param: (k: string) => string | undefined } }) => Recurso,
) {
  return createMiddleware<Contexto>(async (c, next) => {
    if (!puede(c.var.asignaciones, permiso, recurso?.(c))) {
      return c.json({ error: 'prohibido', mensaje: 'No tienes permiso para esta acción.' }, 403);
    }
    await next();
  });
}

/**
 * RN-029: exige `Idempotency-Key`. Si la clave ya se usó con el mismo cuerpo, devuelve la respuesta guardada;
 * con otro cuerpo, 409. El handler guarda la respuesta en la misma escritura atómica que el cambio.
 */
export function idempotente(deps: Dependencias) {
  return createMiddleware<Contexto>(async (c, next) => {
    const clave = c.req.header('Idempotency-Key')?.trim() ?? '';
    if (!UUID.test(clave)) {
      return c.json(
        { error: 'idempotencia_requerida', mensaje: 'Envía Idempotency-Key con un UUID.' },
        400,
      );
    }
    const cuerpo = await c.req.raw.clone().text();
    const huella = await sha256(`${c.req.method} ${c.req.path}\n${cuerpo}`);
    const previa = await c.var.repos.idempotencia.buscar(
      c.var.usuario.id,
      clave,
      deps.ahora().toISOString(),
    );
    if (previa) {
      if (previa.huella !== huella) {
        return c.json(
          { error: 'conflicto_idempotencia', mensaje: 'La clave ya se usó con otra solicitud.' },
          409,
        );
      }
      return new Response(previa.respuesta, {
        status: previa.estadoHttp,
        headers: { 'Content-Type': 'application/json', 'Idempotent-Replayed': 'true' },
      });
    }
    c.set('claveIdempotencia', clave);
    c.set('huella', huella);
    await next();
  });
}
