import { Hono, type Context } from 'hono';
import {
  CorregirIndividualSchema,
  CrearHojaSchema,
  FijarEntradasSchema,
  HojasPruebaSchema,
  ItemColaIndividualSchema,
  MotivoSchema,
  RegistrarIndividualSchema,
  ResultadoIndividualSchema,
  type CalculadoIndividual,
  type DatosIndividual,
} from '@unsch/contracts';
import {
  aplicarTransicion,
  clasificar,
  edicionEditable,
  ErrorIndividual,
  limaAUtc,
  puede,
  resolverCombate,
  TransicionInvalida,
} from '@unsch/domain';
import type {
  HojaConEntradas,
  PruebaContexto,
  ResultadoIndividualGuardado,
} from '../aplicacion/puertos';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import { ErrorPublicacion, publicarInstantanea } from './publicar';
import type { Contexto, Dependencias } from './tipos';

const formatoDe = (p: PruebaContexto) =>
  p.tipoEncuentro === 'COMBATE' ? ('COMBATE' as const) : ('MARCA' as const);
const marcaDe = (p: PruebaContexto) => (p.tipoMarca === 'MARCADOR' ? null : p.tipoMarca);
const publico = (r: ResultadoIndividualGuardado) =>
  ResultadoIndividualSchema.parse({ ...r, registradoPor: r.registradoPorCorreo });

/** Valida los datos contra la hoja y calcula la clasificación o el combate en el dominio. */
function calcular(
  c: Context<Contexto>,
  h: HojaConEntradas & { prueba: PruebaContexto },
  datos: DatosIndividual,
): { calculado: CalculadoIndividual } | { error: Response } {
  const error = (mensaje: string) => ({
    error: c.json({ error: 'datos_invalidos', mensaje }, 422),
  });
  if (h.entradas.length === 0) return error('La hoja no tiene participantes.');
  if (datos.tipo !== formatoDe(h.prueba))
    return error(`Esta prueba usa el formato ${formatoDe(h.prueba)}.`);
  try {
    if (datos.tipo === 'COMBATE') {
      if (h.entradas.length !== 2) return error('Un combate tiene exactamente dos participantes.');
      return {
        calculado: {
          tipo: 'COMBATE',
          asaltos: datos.asaltos,
          ...resolverCombate(datos.asaltos, datos.metodo, datos.ganador),
        },
      };
    }
    const tipo = marcaDe(h.prueba);
    if (!tipo)
      return error('La prueba no tiene un tipo de marca individual (tiempo, distancia o puntos).');
    const esperados = new Set(h.entradas.map((e) => e.participanteId));
    const recibidos = new Set(datos.entradas.map((e) => e.participanteId));
    if (esperados.size !== recibidos.size || [...esperados].some((id) => !recibidos.has(id))) {
      return error('Registra una línea por cada participante de la hoja.');
    }
    return {
      calculado: {
        tipo: 'MARCA',
        precision: tipo === 'TIEMPO' ? datos.precision : null,
        filas: clasificar(tipo, datos.entradas),
      },
    };
  } catch (e) {
    if (e instanceof ErrorIndividual) return error(e.message);
    throw e;
  }
}

export function rutasIndividuales(deps: Dependencias) {
  const app = new Hono<Contexto>();

  app.get('/pruebas/:id/hojas', exigir('panel.ver'), async (c) => {
    const repo = c.var.repos.individuales;
    const p = await repo.prueba(c.req.param('id'));
    if (!p) return c.json({ error: 'prueba_no_encontrada' }, 404);
    const hojas = await repo.hojas(p.id);
    const versiones = await Promise.all(hojas.map((h) => repo.versiones(h.id)));
    return c.json(
      HojasPruebaSchema.parse({
        prueba: {
          id: p.id,
          nombre: p.nombre,
          competencia: p.competencia,
          tipoMarca: marcaDe(p),
          formato: formatoDe(p),
        },
        escuelas: await repo.escuelas(),
        inscritos: (await c.var.repos.inscripciones.aprobados(p.competenciaId)).map((a) => ({
          deportistaId: a.deportistaId,
          escuelaId: a.escuelaId,
          nombre: `${a.nombres} ${a.apellidos}`,
        })),
        hojas: hojas.map((h, i) => ({ ...h, versiones: versiones[i]!.map(publico) })),
      }),
    );
  });

  app.post('/pruebas/:id/hojas', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CrearHojaSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.individuales;
    const p = await repo.prueba(c.req.param('id'));
    if (!p) return c.json({ error: 'prueba_no_encontrada' }, 404);
    if (!puede(c.var.asignaciones, 'programacion.gestionar', { disciplinaId: p.disciplinaId })) {
      return c.json(
        { error: 'prohibido', mensaje: 'No tienes permiso para programar esta disciplina.' },
        403,
      );
    }
    if (p.tipoEncuentro === 'PARTIDO')
      return c.json({ error: 'no_individual', mensaje: 'Esta prueba se juega por partidos.' }, 422);
    if (!edicionEditable(p.edicionEstado)) return c.json({ error: 'edicion_cerrada' }, 409);
    if (
      datos.sedeId &&
      !(await c.var.repos.programacion.sedes()).some((s) => s.id === datos.sedeId)
    ) {
      return c.json({ error: 'sede_invalida' }, 422);
    }
    let inicio: string | null = null;
    if (datos.inicioLima) {
      try {
        inicio = limaAUtc(datos.inicioLima);
      } catch {
        return c.json({ error: 'fecha_invalida' }, 400);
      }
    }
    const h = {
      id: deps.generarId(),
      pruebaId: p.id,
      ronda: datos.ronda,
      numero: datos.numero,
      sedeId: datos.sedeId,
      inicio,
    };
    const cuerpo = { ...h, entradas: [], versiones: [] };
    await repo.crearHoja(
      h,
      crearEscritura(
        deps,
        c,
        {
          accion: 'HOJA_CREADA',
          entidad: 'hoja',
          entidadId: h.id,
          antes: null,
          despues: h,
          motivo: datos.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  /** Fija las entradas por escuela; reutiliza o crea participantes demostrativos (sin datos personales). */
  app.put('/hojas/:id/entradas', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, FijarEntradasSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.individuales;
    const h = await repo.hoja(c.req.param('id'));
    if (!h) return c.json({ error: 'hoja_no_encontrada' }, 404);
    if (
      !puede(c.var.asignaciones, 'programacion.gestionar', { disciplinaId: h.prueba.disciplinaId })
    ) {
      return c.json({ error: 'prohibido' }, 403);
    }
    if (!edicionEditable(h.prueba.edicionEstado)) return c.json({ error: 'edicion_cerrada' }, 409);
    if ((await repo.versiones(h.id)).length > 0) {
      return c.json(
        { error: 'con_resultados', mensaje: 'La hoja ya tiene resultados registrados.' },
        409,
      );
    }
    if (new Set(datos.entradas.map((e) => e.carril)).size !== datos.entradas.length) {
      return c.json(
        { error: 'carril_repetido', mensaje: 'Cada carril u orden se usa una sola vez.' },
        422,
      );
    }
    if (
      formatoDe(h.prueba) === 'COMBATE' &&
      (datos.entradas.length !== 2 || datos.entradas.some((e) => e.carril > 2))
    ) {
      return c.json(
        {
          error: 'combate_invalido',
          mensaje: 'Un combate tiene dos esquinas: 1 = rojo, 2 = azul.',
        },
        422,
      );
    }
    const escuelas = new Set((await repo.escuelas()).map((e) => e.id));
    if (datos.entradas.some((e) => !escuelas.has(e.escuelaId)))
      return c.json({ error: 'escuela_invalida' }, 422);

    // Sprint 11: un deportista solo entra si tiene inscripción APROBADA en la competencia y es de esa escuela.
    const aprobados = await c.var.repos.inscripciones.aprobados(h.prueba.competenciaId);
    const conDeportista = datos.entradas.filter((e) => e.deportistaId);
    if (new Set(conDeportista.map((e) => e.deportistaId)).size !== conDeportista.length) {
      return c.json(
        { error: 'deportista_repetido', mensaje: 'Un deportista aparece dos veces en la hoja.' },
        422,
      );
    }
    for (const e of conDeportista) {
      if (
        !aprobados.some((a) => a.deportistaId === e.deportistaId && a.escuelaId === e.escuelaId)
      ) {
        return c.json(
          {
            error: 'deportista_no_aprobado',
            mensaje:
              'El deportista no tiene una inscripción aprobada en esta competencia por esa escuela.',
          },
          422,
        );
      }
    }

    type Part = { id: string; escuelaId: string; etiqueta: string; deportistaId?: string | null };
    // Los participantes vinculados a deportistas reales no se reutilizan como demostrativos.
    const existentes: Part[] = (await repo.participantes(h.prueba.edicionId)).filter(
      (p) => !p.deportistaId,
    );
    const nuevos: (Part & { edicionId: string })[] = [];
    const usados = new Set<string>();
    const entradas: { participanteId: string; carril: number }[] = [];
    for (const e of datos.entradas) {
      if (e.deportistaId) {
        let pid = await c.var.repos.inscripciones.participanteDe(e.deportistaId);
        if (!pid) {
          pid = deps.generarId();
          nuevos.push({
            id: pid,
            edicionId: h.prueba.edicionId,
            escuelaId: e.escuelaId,
            etiqueta: `Inscrito ${e.deportistaId.slice(0, 8)}`,
            deportistaId: e.deportistaId,
          });
        }
        entradas.push({ participanteId: pid, carril: e.carril });
        continue;
      }
      const deEscuela: Part[] = [...existentes, ...nuevos.filter((n) => !n.deportistaId)].filter(
        (p) => p.escuelaId === e.escuelaId,
      );
      let p: Part | undefined = deEscuela.find((x) => !usados.has(x.id));
      if (!p) {
        const n = {
          id: deps.generarId(),
          edicionId: h.prueba.edicionId,
          escuelaId: e.escuelaId,
          etiqueta: `Deportista demostrativo ${deEscuela.length + 1}`,
        };
        nuevos.push(n);
        p = n;
      }
      usados.add(p.id);
      entradas.push({ participanteId: p.id, carril: e.carril });
    }
    const cuerpo = { id: h.id, entradas: entradas.length, participantesNuevos: nuevos.length };
    await repo.fijarEntradas(
      h.id,
      nuevos,
      entradas,
      crearEscritura(
        deps,
        c,
        {
          accion: 'HOJA_ENTRADAS_FIJADAS',
          entidad: 'hoja',
          entidadId: h.id,
          antes: { entradas: h.entradas.length },
          despues: { entradas, nuevos: nuevos.length },
          motivo: datos.motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  app.post('/hojas/:id/resultados', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, RegistrarIndividualSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const repo = c.var.repos.individuales;
    const h = await repo.hoja(c.req.param('id'));
    if (!h) return c.json({ error: 'hoja_no_encontrada' }, 404);
    if (
      !puede(c.var.asignaciones, 'resultado.registrar', { disciplinaId: h.prueba.disciplinaId })
    ) {
      return c.json(
        { error: 'prohibido', mensaje: 'No tienes permiso sobre esta disciplina.' },
        403,
      );
    }
    if (!edicionEditable(h.prueba.edicionEstado)) return c.json({ error: 'edicion_cerrada' }, 409);
    const versiones = await repo.versiones(h.id);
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
    const r = calcular(c, h, datos.datos);
    if ('error' in r) return r.error;
    const nuevo = {
      id: deps.generarId(),
      hojaId: h.id,
      version: (versiones.at(-1)?.version ?? 0) + 1,
      estado: datos.enviar ? ('PENDIENTE' as const) : ('BORRADOR' as const),
      datos: r.calculado,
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
          accion: datos.enviar ? 'RESULTADO_IND_ENVIADO' : 'RESULTADO_IND_BORRADOR',
          entidad: 'resultado_individual',
          entidadId: nuevo.id,
          antes: null,
          despues: { hojaId: h.id, version: nuevo.version, datos: nuevo.datos },
          motivo: nuevo.motivo,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  app.get('/resultados-individuales', exigir('panel.ver'), async (c) => {
    const lista = await c.var.repos.individuales.pendientes();
    return c.json(
      ItemColaIndividualSchema.array().parse(
        lista.map((r) => ({
          ...publico(r),
          competencia: r.competencia,
          prueba: r.prueba,
          ronda: r.ronda,
          numero: r.numero,
          tipoMarca: r.tipoMarca === 'MARCADOR' ? null : r.tipoMarca,
          entradas: r.entradas,
          esPropio: r.registradoPor === c.var.usuario.id,
        })),
      ),
    );
  });

  /** Carga el resultado, su hoja y comprueba el permiso con alcance de disciplina. */
  async function cargar(c: Context<Contexto>, permiso: 'resultado.validar' | 'resultado.corregir') {
    const repo = c.var.repos.individuales;
    const r = await repo.resultado(c.req.param('id') ?? '');
    if (!r) return { error: c.json({ error: 'resultado_no_encontrado' }, 404) };
    const h = await repo.hoja(r.hojaId);
    if (!h) return { error: c.json({ error: 'hoja_no_encontrada' }, 404) };
    if (!puede(c.var.asignaciones, permiso, { disciplinaId: h.prueba.disciplinaId })) {
      return {
        error: c.json(
          { error: 'prohibido', mensaje: 'No tienes permiso sobre esta disciplina.' },
          403,
        ),
      };
    }
    return { r, h };
  }

  app.post('/resultados-individuales/:id/validar', idempotente(deps), async (c) => {
    const x = await cargar(c, 'resultado.validar');
    if ('error' in x) return x.error;
    const { r, h } = x;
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
    const cuerpo = { id: r.id, estado: 'PUBLICADO' as const };
    await c.var.repos.individuales.validarYPublicar(
      r.id,
      c.var.usuario.id,
      deps.ahora().toISOString(),
      crearEscritura(
        deps,
        c,
        {
          accion: 'RESULTADO_IND_VALIDADO_Y_PUBLICADO',
          entidad: 'resultado_individual',
          entidadId: r.id,
          antes: { estado: r.estado },
          despues: { estado: 'PUBLICADO' },
          motivo: null,
        },
        200,
        cuerpo,
      ),
    );
    try {
      const pub = await publicarInstantanea(
        deps,
        c,
        h.prueba.edicionId,
        `Resultado validado: ${h.prueba.nombre} · ${h.ronda} ${h.numero}`,
        ':pub',
      );
      return c.json({ ...cuerpo, publicacion: pub });
    } catch (e) {
      if (e instanceof ErrorPublicacion)
        return c.json({ ...cuerpo, publicacion: null, aviso: e.codigo });
      throw e;
    }
  });

  app.post('/resultados-individuales/:id/rechazar', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, MotivoSchema);
    if (!datos)
      return c.json({ error: 'datos_invalidos', mensaje: 'Indica el motivo del rechazo.' }, 400);
    const x = await cargar(c, 'resultado.validar');
    if ('error' in x) return x.error;
    try {
      aplicarTransicion(x.r.estado, 'RECHAZAR', {
        actorId: c.var.usuario.id,
        registradoPor: x.r.registradoPor,
        motivo: datos.motivo,
      });
    } catch (e) {
      if (e instanceof TransicionInvalida)
        return c.json({ error: 'transicion_invalida', mensaje: e.message }, 409);
      throw e;
    }
    const cuerpo = { id: x.r.id, estado: 'RECHAZADO' as const };
    await c.var.repos.individuales.rechazar(
      x.r.id,
      datos.motivo,
      crearEscritura(
        deps,
        c,
        {
          accion: 'RESULTADO_IND_RECHAZADO',
          entidad: 'resultado_individual',
          entidadId: x.r.id,
          antes: { estado: x.r.estado },
          despues: cuerpo,
          motivo: datos.motivo,
        },
        200,
        cuerpo,
      ),
    );
    return c.json(cuerpo);
  });

  app.post('/resultados-individuales/:id/corregir', idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CorregirIndividualSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const x = await cargar(c, 'resultado.corregir');
    if ('error' in x) return x.error;
    const { r, h } = x;
    if (r.estado !== 'PUBLICADO')
      return c.json(
        { error: 'no_publicado', mensaje: 'Solo se corrige un resultado publicado.' },
        409,
      );
    const repo = c.var.repos.individuales;
    const versiones = await repo.versiones(h.id);
    if (versiones.some((v) => v.estado === 'PENDIENTE'))
      return c.json({ error: 'pendiente', mensaje: 'Ya hay una corrección pendiente.' }, 409);
    const calc = calcular(c, h, datos.datos);
    if ('error' in calc) return calc.error;
    const nuevo = {
      id: deps.generarId(),
      hojaId: h.id,
      version: (versiones.at(-1)?.version ?? 0) + 1,
      estado: 'PENDIENTE' as const,
      datos: calc.calculado,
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
          accion: 'RESULTADO_IND_CORRECCION',
          entidad: 'resultado_individual',
          entidadId: nuevo.id,
          antes: { version: r.version },
          despues: { version: nuevo.version, datos: nuevo.datos },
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
