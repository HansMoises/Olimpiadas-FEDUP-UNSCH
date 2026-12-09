import { Hono, type Context } from 'hono';
import {
  GuardarReglaClasificacionSchema,
  MotivoSchema,
  ReglaClasificacionSchema,
  VistaClasificacionSchema,
} from '@unsch/contracts';
import { edicionEditable, ErrorRegla, validarReglaPuntaje } from '@unsch/domain';
import type { ReglaClasificacionGuardada } from '../aplicacion/puertos';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import { armarInstantanea, ErrorPublicacion, publicarInstantanea } from './publicar';
import type { Contexto, Dependencias } from './tipos';

const publica = (r: ReglaClasificacionGuardada) => ReglaClasificacionSchema.parse(r);

async function vista(c: Context<Contexto>, deps: Dependencias, edicionId: string) {
  const armado = await armarInstantanea(c, edicionId, 1, deps.ahora().toISOString());
  if (!armado) return null;
  const regla = await c.var.repos.clasificacion.reglaVigente(edicionId);
  return VistaClasificacionSchema.parse({
    regla: regla ? publica(regla) : null,
    escuelas: armado.datos.escuelas.map(({ id, nombre }) => ({ id, nombre })),
    medallero: armado.datos.medallero,
    podios: armado.datos.podios,
    vistaPrevia: armado.vistaPrevia,
  });
}

export function rutasClasificacion(deps: Dependencias) {
  const app = new Hono<Contexto>();

  /** Regla vigente y vista previa con los resultados publicados (aunque la regla no esté aprobada). */
  app.get('/clasificacion/:edicion', exigir('panel.ver'), async (c) => {
    const v = await vista(c, deps, c.req.param('edicion'));
    return v ? c.json(v) : c.json({ error: 'edicion_no_encontrada' }, 404);
  });

  /** Nueva versión PROPUESTA de la regla: los puntos los aporta FEDUP (PV-03); nunca se precargan. */
  app.put(
    '/clasificacion/:edicion/regla',
    exigir('edicion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, GuardarReglaClasificacionSchema);
      if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
      const edicionId = c.req.param('edicion');
      const ed = await c.var.repos.catalogo.edicion(edicionId);
      if (!ed) return c.json({ error: 'edicion_no_encontrada' }, 404);
      if (!edicionEditable(ed.estado)) return c.json({ error: 'edicion_cerrada' }, 409);
      try {
        validarReglaPuntaje({
          colectiva: datos.puntosColectiva,
          individual: datos.puntosIndividual,
        });
      } catch (e) {
        if (e instanceof ErrorRegla)
          return c.json({ error: 'regla_invalida', mensaje: e.message }, 422);
        throw e;
      }
      const repo = c.var.repos.clasificacion;
      const actual = await repo.reglaVigente(edicionId);
      const r: ReglaClasificacionGuardada = {
        id: deps.generarId(),
        edicionId,
        version: (actual?.version ?? 0) + 1,
        puntosColectiva: datos.puntosColectiva,
        puntosIndividual: datos.puntosIndividual,
        bronceSinTercer: datos.bronceSinTercer,
        estado: 'PROPUESTA',
        creadoPor: c.var.usuario.id,
        creadoEn: deps.ahora().toISOString(),
        aprobadaPor: null,
        aprobadaEn: null,
      };
      const cuerpo = publica(r);
      await repo.guardarRegla(
        r,
        crearEscritura(
          deps,
          c,
          {
            accion: 'REGLA_CLASIFICACION_GUARDADA',
            entidad: 'regla_clasificacion',
            entidadId: r.id,
            antes: actual ? publica(actual) : null,
            despues: cuerpo,
            motivo: datos.motivo,
          },
          201,
          cuerpo,
        ),
      );
      return c.json(cuerpo, 201);
    },
  );

  /** Aprobación (solo ADMIN): habilita la publicación de la clasificación general (RN-019). */
  app.post(
    '/clasificacion/:edicion/aprobar',
    exigir('usuario.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, MotivoSchema);
      if (!datos)
        return c.json(
          { error: 'datos_invalidos', mensaje: 'Indica el acta o documento de aprobación.' },
          400,
        );
      const edicionId = c.req.param('edicion');
      const repo = c.var.repos.clasificacion;
      const r = await repo.reglaVigente(edicionId);
      if (!r)
        return c.json(
          { error: 'sin_regla', mensaje: 'Primero registra la regla de puntaje.' },
          409,
        );
      if (r.estado === 'APROBADA') return c.json({ error: 'ya_aprobada' }, 409);
      if (r.puntosColectiva.length + r.puntosIndividual.length === 0) {
        return c.json(
          { error: 'regla_vacia', mensaje: 'La regla no asigna puntos a ningún puesto.' },
          422,
        );
      }
      const en = deps.ahora().toISOString();
      const cuerpo = { version: r.version, estado: 'APROBADA' as const };
      await repo.aprobar(
        r.id,
        c.var.usuario.id,
        en,
        crearEscritura(
          deps,
          c,
          {
            accion: 'REGLA_CLASIFICACION_APROBADA',
            entidad: 'regla_clasificacion',
            entidadId: r.id,
            antes: { estado: r.estado },
            despues: cuerpo,
            motivo: datos.motivo,
          },
          200,
          cuerpo,
        ),
      );
      try {
        const pub = await publicarInstantanea(
          deps,
          c,
          edicionId,
          'Regla de clasificación aprobada',
          ':pub',
        );
        return c.json({ ...cuerpo, publicacion: pub });
      } catch (e) {
        if (e instanceof ErrorPublicacion)
          return c.json({ ...cuerpo, publicacion: null, aviso: e.codigo });
        throw e;
      }
    },
  );

  return app;
}
