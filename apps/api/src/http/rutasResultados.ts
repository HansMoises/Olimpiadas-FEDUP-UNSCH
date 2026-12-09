import { Hono, type Context } from 'hono';
import {
  CorregirResultadoSchema,
  ItemColaSchema,
  MotivoSchema,
  RegistrarResultadoSchema,
  ResultadoSchema,
} from '@unsch/contracts';
import {
  aplicarTransicion,
  calcularMarcador,
  edicionEditable,
  ErrorMarcador,
  puede,
  TransicionInvalida,
  type Parcial,
} from '@unsch/domain';
import type { ContextoEncuentro, ResultadoGuardado } from '../aplicacion/puertos';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import { ErrorPublicacion, publicarInstantanea } from './publicar';
import { sincronizarLlave } from './sincronizarLlave';
import type { Contexto, Dependencias } from './tipos';

const publico = (r: ResultadoGuardado) =>
  ResultadoSchema.parse({ ...r, registradoPor: r.registradoPorCorreo, parciales: r.parciales });

/** Calcula el marcador con la regla vigente o devuelve la respuesta de error adecuada. */
function marcadorO422(
  c: Context<Contexto>,
  ctx: ContextoEncuentro,
  parciales: Parcial[],
  desempate: Parcial | null | undefined,
) {
  const error = (codigo: string, mensaje: string) => ({
    error: c.json({ error: codigo, mensaje }, 422),
  });
  if (!ctx.regla) return error('sin_regla', 'La competencia no tiene regla de puntuación.');
  const eliminatoria = ctx.encuentro.fase !== 'GRUPOS';
  let marcador;
  try {
    // En eliminatoria el marcador puede terminar igualado: lo resuelve el desempate.
    marcador = calcularMarcador(
      ctx.regla.formato,
      parciales,
      eliminatoria || ctx.regla.permiteEmpate,
    );
  } catch (e) {
    if (e instanceof ErrorMarcador) return error('marcador_invalido', e.message);
    throw e;
  }
  if (!eliminatoria) {
    if (desempate)
      return error('desempate_no_aplica', 'El desempate solo se usa en la fase eliminatoria.');
    return { marcador, regla: ctx.regla, desempate: null };
  }
  if (marcador.ganador === 'EMPATE') {
    if (!desempate || desempate[0] === desempate[1]) {
      return error(
        'desempate_requerido',
        'En eliminatoria el partido necesita un ganador: registra el desempate.',
      );
    }
    return { marcador, regla: ctx.regla, desempate };
  }
  if (desempate)
    return error('desempate_innecesario', 'El partido ya tiene ganador: no registres desempate.');
  return { marcador, regla: ctx.regla, desempate: null };
}

export function rutasResultados(deps: Dependencias) {
  const app = new Hono<Contexto>();

  /** Cola de validación (P10/P11). */
  app.get('/resultados', exigir('panel.ver'), async (c) => {
    const lista = await c.var.repos.resultados.pendientes();
    return c.json(
      ItemColaSchema.array().parse(
        lista.map((r) => ({
          ...publico(r),
          competencia: r.competencia,
          local: r.local,
          visitante: r.visitante,
          inicio: r.inicio,
          formato: r.formato,
          esPropio: r.registradoPor === c.var.usuario.id,
        })),
      ),
    );
  });

  app.get('/encuentros/:id/resultados', exigir('panel.ver'), async (c) =>
    c.json(
      ResultadoSchema.array().parse(
        (await c.var.repos.resultados.versiones(c.req.param('id'))).map(publico),
      ),
    ),
  );

  /** CU-10: registra una versión nueva (BORRADOR o PENDIENTE). */
  app.post('/encuentros/:id/resultados', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, RegistrarResultadoSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.resultados;
    const ctx = await repo.contexto(c.req.param('id'));
    if (!ctx) return c.json({ error: 'encuentro_no_encontrado' }, 404);
    if (!puede(c.var.asignaciones, 'resultado.registrar', { disciplinaId: ctx.disciplinaId })) {
      return c.json(
        { error: 'prohibido', mensaje: 'No tienes permiso sobre esta disciplina.' },
        403,
      );
    }
    if (!edicionEditable(ctx.encuentro.edicionEstado))
      return c.json({ error: 'edicion_cerrada' }, 409);
    if (!ctx.encuentro.inicio)
      return c.json(
        { error: 'sin_programar', mensaje: 'El encuentro aún no está programado.' },
        409,
      );
    const versiones = await repo.versiones(ctx.encuentro.id);
    if (versiones.some((v) => v.estado === 'PUBLICADO')) {
      return c.json(
        { error: 'ya_publicado', mensaje: 'El resultado ya está publicado: usa «Corregir».' },
        409,
      );
    }
    if (versiones.some((v) => v.estado === 'PENDIENTE')) {
      return c.json(
        { error: 'pendiente', mensaje: 'Ya hay una versión pendiente de validación.' },
        409,
      );
    }
    const m = marcadorO422(c, ctx, datos.parciales, datos.desempate);
    if ('error' in m) return m.error;
    const nuevo = {
      id: deps.generarId(),
      encuentroId: ctx.encuentro.id,
      version: (versiones.at(-1)?.version ?? 0) + 1,
      estado: datos.enviar ? ('PENDIENTE' as const) : ('BORRADOR' as const),
      parciales: datos.parciales,
      marcadorLocal: m.marcador.local,
      marcadorVisitante: m.marcador.visitante,
      ganador: m.marcador.ganador,
      desempate: m.desempate,
      reglaId: m.regla.id,
      registradoPor: c.var.usuario.id,
      registradoEn: deps.ahora().toISOString(),
      validadoPor: null,
      motivo: datos.motivo?.trim() || null,
    };
    const cuerpo = publico({ ...nuevo, registradoPorCorreo: c.var.usuario.correo });
    await repo.registrar(
      nuevo,
      crearEscritura(
        deps,
        c,
        {
          accion: datos.enviar ? 'RESULTADO_ENVIADO' : 'RESULTADO_BORRADOR',
          entidad: 'resultado',
          entidadId: nuevo.id,
          antes: null,
          despues: {
            encuentroId: nuevo.encuentroId,
            version: nuevo.version,
            parciales: nuevo.parciales,
          },
          motivo: nuevo.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  /** CU-11 (+ CU-12): valida, publica el resultado y regenera la instantánea. */
  app.post('/resultados/:id/validar', idempotente(deps), async (c) => {
    const repo = c.var.repos.resultados;
    const r = await repo.resultado(c.req.param('id'));
    if (!r) return c.json({ error: 'resultado_no_encontrado' }, 404);
    const ctx = await repo.contexto(r.encuentroId);
    if (!ctx) return c.json({ error: 'encuentro_no_encontrado' }, 404);
    if (!puede(c.var.asignaciones, 'resultado.validar', { disciplinaId: ctx.disciplinaId })) {
      return c.json(
        { error: 'prohibido', mensaje: 'No tienes permiso para validar esta disciplina.' },
        403,
      );
    }
    try {
      aplicarTransicion(r.estado, 'VALIDAR', {
        actorId: c.var.usuario.id,
        registradoPor: r.registradoPor,
      });
    } catch (e) {
      if (e instanceof TransicionInvalida) {
        const propio = r.registradoPor === c.var.usuario.id;
        return c.json(
          { error: propio ? 'separacion_de_funciones' : 'transicion_invalida', mensaje: e.message },
          propio ? 403 : 409,
        );
      }
      throw e;
    }
    const ahora = deps.ahora().toISOString();
    const cuerpo = { id: r.id, estado: 'PUBLICADO' as const };
    await repo.validarYPublicar(
      r.id,
      c.var.usuario.id,
      ahora,
      crearEscritura(
        deps,
        c,
        {
          accion: 'RESULTADO_VALIDADO_Y_PUBLICADO',
          entidad: 'resultado',
          entidadId: r.id,
          antes: { estado: r.estado },
          despues: { estado: 'PUBLICADO', marcador: [r.marcadorLocal, r.marcadorVisitante] },
          motivo: null,
        },
        200,
        cuerpo,
      ),
    );
    // Eliminatoria: el ganador avanza en la llave antes de publicar la instantánea.
    if (ctx.encuentro.fase !== 'GRUPOS')
      await sincronizarLlave(deps, c, ctx.encuentro.competenciaId, ':llave');
    try {
      const pub = await publicarInstantanea(
        deps,
        c,
        ctx.encuentro.edicionId,
        `Resultado validado: ${ctx.local} vs ${ctx.visitante}`,
        ':pub',
      );
      return c.json({ ...cuerpo, publicacion: pub });
    } catch (e) {
      // El resultado queda validado aunque falle la publicación; se puede volver a publicar desde el panel.
      if (e instanceof ErrorPublicacion)
        return c.json({ ...cuerpo, publicacion: null, aviso: e.codigo });
      throw e;
    }
  });

  app.post('/resultados/:id/rechazar', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, MotivoSchema);
    if (!datos)
      return c.json({ error: 'datos_invalidos', mensaje: 'Indica el motivo del rechazo.' }, 400);
    const repo = c.var.repos.resultados;
    const r = await repo.resultado(c.req.param('id'));
    if (!r) return c.json({ error: 'resultado_no_encontrado' }, 404);
    const ctx = await repo.contexto(r.encuentroId);
    if (
      !ctx ||
      !puede(c.var.asignaciones, 'resultado.validar', { disciplinaId: ctx.disciplinaId })
    ) {
      return c.json({ error: 'prohibido' }, 403);
    }
    try {
      aplicarTransicion(r.estado, 'RECHAZAR', {
        actorId: c.var.usuario.id,
        registradoPor: r.registradoPor,
        motivo: datos.motivo,
      });
    } catch (e) {
      if (e instanceof TransicionInvalida)
        return c.json({ error: 'transicion_invalida', mensaje: e.message }, 409);
      throw e;
    }
    const cuerpo = { id: r.id, estado: 'RECHAZADO' as const };
    await repo.rechazar(
      r.id,
      datos.motivo,
      crearEscritura(
        deps,
        c,
        {
          accion: 'RESULTADO_RECHAZADO',
          entidad: 'resultado',
          entidadId: r.id,
          antes: { estado: r.estado },
          despues: cuerpo,
          motivo: datos.motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  /** CU-13: corrección de un resultado publicado → nueva versión PENDIENTE; la publicada sigue vigente. */
  app.post('/resultados/:id/corregir', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CorregirResultadoSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.resultados;
    const r = await repo.resultado(c.req.param('id'));
    if (!r) return c.json({ error: 'resultado_no_encontrado' }, 404);
    if (r.estado !== 'PUBLICADO')
      return c.json(
        { error: 'no_publicado', mensaje: 'Solo se corrige un resultado publicado.' },
        409,
      );
    const ctx = await repo.contexto(r.encuentroId);
    if (
      !ctx ||
      !puede(c.var.asignaciones, 'resultado.corregir', { disciplinaId: ctx.disciplinaId })
    ) {
      return c.json({ error: 'prohibido' }, 403);
    }
    const versiones = await repo.versiones(r.encuentroId);
    if (versiones.some((v) => v.estado === 'PENDIENTE'))
      return c.json({ error: 'pendiente', mensaje: 'Ya hay una corrección pendiente.' }, 409);
    const m = marcadorO422(c, ctx, datos.parciales, datos.desempate);
    if ('error' in m) return m.error;
    const nuevo = {
      id: deps.generarId(),
      encuentroId: r.encuentroId,
      version: (versiones.at(-1)?.version ?? 0) + 1,
      estado: 'PENDIENTE' as const,
      parciales: datos.parciales,
      marcadorLocal: m.marcador.local,
      marcadorVisitante: m.marcador.visitante,
      ganador: m.marcador.ganador,
      desempate: m.desempate,
      reglaId: m.regla.id,
      registradoPor: c.var.usuario.id,
      registradoEn: deps.ahora().toISOString(),
      validadoPor: null,
      motivo: datos.motivo,
    };
    const cuerpo = publico({ ...nuevo, registradoPorCorreo: c.var.usuario.correo });
    await repo.registrar(
      nuevo,
      crearEscritura(
        deps,
        c,
        {
          accion: 'RESULTADO_CORRECCION',
          entidad: 'resultado',
          entidadId: nuevo.id,
          antes: { version: r.version, marcador: [r.marcadorLocal, r.marcadorVisitante] },
          despues: {
            version: nuevo.version,
            marcador: [nuevo.marcadorLocal, nuevo.marcadorVisitante],
          },
          motivo: datos.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  return app;
}
