import { Hono, type Context } from 'hono';
import {
  ActualizarDeportistaSchema,
  BajaDeportistaSchema,
  ConsentimientoSchema,
  CrearDeportistaSchema,
  DeportistaSchema,
  InscribirSchema,
  InscripcionPendienteSchema,
  ResolverInscripcionSchema,
} from '@unsch/contracts';
import {
  edicionEditable,
  ErrorInscripcion,
  normalizarCodigo,
  normalizarNombre,
  puede,
  ramaCompatible,
} from '@unsch/domain';
import { ErrorConflicto, type DeportistaConInscripciones } from '../aplicacion/puertos';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import { ErrorPublicacion, publicarInstantanea } from './publicar';
import type { Contexto, Dependencias } from './tipos';

const vista = (d: DeportistaConInscripciones) =>
  DeportistaSchema.parse({ ...d, anonimizado: d.anonimizadoEn !== null });

/** ¿El usuario gestiona inscripciones de esta escuela? (GLOBAL o alcance ESCUELA). */
const gestiona = (c: Context<Contexto>, escuelaId: string) =>
  puede(c.var.asignaciones, 'inscripcion.gestionar', { escuelaId });

/**
 * Deportistas e inscripciones (Sprint 11, ADR-012). La auditoría registra ids y nombres de campos,
 * nunca nombres ni códigos de matrícula.
 */
export function rutasInscripciones(deps: Dependencias) {
  const app = new Hono<Contexto>();
  const error = (
    c: Context<Contexto>,
    estado: 400 | 403 | 404 | 409 | 422,
    codigo: string,
    mensaje?: string,
  ) => c.json({ error: codigo, ...(mensaje ? { mensaje } : {}) }, estado);

  app.get('/deportistas', exigir('inscripcion.gestionar'), async (c) => {
    const edicionId = c.req.query('edicion') ?? 'ed-2027';
    const escuelaId = c.req.query('escuela') ?? null;
    const global = puede(c.var.asignaciones, 'inscripcion.gestionar', { escuelaId: '__todas__' });
    if (escuelaId && !gestiona(c, escuelaId))
      return error(c, 403, 'prohibido', 'Solo puedes ver tu escuela.');
    if (!escuelaId && !global) return error(c, 400, 'escuela_requerida', 'Indica tu escuela.');
    const lista = await c.var.repos.inscripciones.deportistas(edicionId, escuelaId);
    return c.json(DeportistaSchema.array().parse(lista.map(vista)));
  });

  app.post('/deportistas', exigir('inscripcion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, CrearDeportistaSchema);
    if (!datos) return error(c, 400, 'datos_invalidos');
    if (!gestiona(c, datos.escuelaId))
      return error(c, 403, 'prohibido', 'Solo puedes inscribir deportistas de tu escuela.');
    const ed = await c.var.repos.catalogo.edicion(datos.edicionId);
    if (!ed) return error(c, 404, 'edicion_no_encontrada');
    if (!edicionEditable(ed.estado)) return error(c, 409, 'edicion_cerrada');
    let codigo: string, nombres: string, apellidos: string;
    try {
      codigo = normalizarCodigo(datos.codigoMatricula);
      nombres = normalizarNombre(datos.nombres);
      apellidos = normalizarNombre(datos.apellidos);
    } catch (e) {
      if (e instanceof ErrorInscripcion) return error(c, 422, 'datos_invalidos', e.message);
      throw e;
    }
    const ahora = deps.ahora().toISOString();
    const d = {
      id: deps.generarId(),
      edicionId: datos.edicionId,
      escuelaId: datos.escuelaId,
      codigoMatricula: codigo,
      nombres,
      apellidos,
      rama: datos.rama,
      consientePublicar: datos.consientePublicar,
      consentimientoEn: datos.consientePublicar ? ahora : null,
      consentimientoPor: datos.consientePublicar ? c.var.usuario.id : null,
      anonimizadoEn: null,
      creadoPor: c.var.usuario.id,
      creadoEn: ahora,
    };
    const cuerpo = vista({ ...d, inscripciones: [] });
    try {
      await c.var.repos.inscripciones.crearDeportista(
        d,
        crearEscritura(
          deps,
          c,
          {
            accion: 'DEPORTISTA_REGISTRADO',
            entidad: 'deportista',
            entidadId: d.id,
            antes: null,
            despues: {
              escuelaId: d.escuelaId,
              rama: d.rama,
              consientePublicar: d.consientePublicar,
            },
            motivo: null,
          },
          201,
          cuerpo,
        ),
      );
    } catch (e) {
      if (e instanceof ErrorConflicto)
        return error(
          c,
          409,
          'codigo_duplicado',
          'Ese código de matrícula ya está inscrito en la edición (RN-007).',
        );
      throw e;
    }
    return c.json(cuerpo, 201);
  });

  /** Carga el deportista y comprueba el alcance; los anonimizados no se modifican. */
  async function cargar(c: Context<Contexto>) {
    const d = await c.var.repos.inscripciones.deportista(c.req.param('id') ?? '');
    if (!d) return { r: error(c, 404, 'deportista_no_encontrado') };
    if (!gestiona(c, d.escuelaId)) return { r: error(c, 403, 'prohibido') };
    if (d.anonimizadoEn)
      return { r: error(c, 409, 'anonimizado', 'El deportista fue dado de baja.') };
    return { d };
  }

  app.patch('/deportistas/:id', exigir('inscripcion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, ActualizarDeportistaSchema);
    if (!datos) return error(c, 400, 'datos_invalidos');
    const x = await cargar(c);
    if (!x.d) return x.r;
    let cambios;
    try {
      cambios = {
        ...(datos.codigoMatricula
          ? { codigoMatricula: normalizarCodigo(datos.codigoMatricula) }
          : {}),
        ...(datos.nombres ? { nombres: normalizarNombre(datos.nombres) } : {}),
        ...(datos.apellidos ? { apellidos: normalizarNombre(datos.apellidos) } : {}),
        ...(datos.rama ? { rama: datos.rama } : {}),
      };
    } catch (e) {
      if (e instanceof ErrorInscripcion) return error(c, 422, 'datos_invalidos', e.message);
      throw e;
    }
    const cuerpo = vista({ ...x.d, ...cambios });
    try {
      await c.var.repos.inscripciones.actualizarDeportista(
        x.d.id,
        cambios,
        crearEscritura(
          deps,
          c,
          {
            accion: 'DEPORTISTA_ACTUALIZADO',
            entidad: 'deportista',
            entidadId: x.d.id,
            antes: null,
            despues: { campos: Object.keys(cambios) },
            motivo: null,
          },
          200,
          cuerpo,
        ),
      );
    } catch (e) {
      if (e instanceof ErrorConflicto)
        return error(
          c,
          409,
          'codigo_duplicado',
          'Ese código de matrícula ya está inscrito en la edición (RN-007).',
        );
      throw e;
    }
    return c.json(cuerpo);
  });

  /** Consentimiento de publicación del nombre; al retirarlo se republica y se borran versiones anteriores. */
  app.put(
    '/deportistas/:id/consentimiento',
    exigir('inscripcion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, ConsentimientoSchema);
      if (!datos) return error(c, 400, 'datos_invalidos');
      const x = await cargar(c);
      if (!x.d) return x.r;
      const ahora = deps.ahora().toISOString();
      const cuerpo = vista({
        ...x.d,
        consientePublicar: datos.consientePublicar,
        consentimientoEn: datos.consientePublicar ? ahora : null,
      });
      await c.var.repos.inscripciones.fijarConsentimiento(
        x.d.id,
        datos.consientePublicar,
        c.var.usuario.id,
        ahora,
        crearEscritura(
          deps,
          c,
          {
            accion: datos.consientePublicar ? 'CONSENTIMIENTO_OTORGADO' : 'CONSENTIMIENTO_RETIRADO',
            entidad: 'deportista',
            entidadId: x.d.id,
            antes: { consientePublicar: x.d.consientePublicar },
            despues: { consientePublicar: datos.consientePublicar },
            motivo: null,
          },
          200,
          cuerpo,
        ),
      );
      if (
        x.d.consientePublicar &&
        !datos.consientePublicar &&
        (await c.var.repos.inscripciones.tieneParticipaciones(x.d.id))
      ) {
        await retirarDePublicaciones(c, x.d.edicionId, 'Retiro de consentimiento');
      }
      return c.json(cuerpo);
    },
  );

  /** Republica sin el nombre y borra las versiones anteriores que lo contenían (derecho de cancelación). */
  async function retirarDePublicaciones(c: Context<Contexto>, edicionId: string, motivo: string) {
    try {
      const pub = await publicarInstantanea(deps, c, edicionId, motivo, ':pub');
      await deps.almacen(c.env)?.eliminarAnteriores?.(edicionId, pub.version);
    } catch (e) {
      if (!(e instanceof ErrorPublicacion)) throw e;
    }
  }

  /** Baja: sin participaciones se elimina; con participaciones se anonimiza para conservar los resultados. */
  app.delete('/deportistas/:id', exigir('inscripcion.gestionar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, BajaDeportistaSchema);
    if (!datos) return error(c, 400, 'datos_invalidos', 'Indica el motivo de la baja.');
    const x = await cargar(c);
    if (!x.d) return x.r;
    const repo = c.var.repos.inscripciones;
    const conResultados = await repo.tieneParticipaciones(x.d.id);
    const cuerpo = {
      id: x.d.id,
      resultado: conResultados ? ('ANONIMIZADO' as const) : ('ELIMINADO' as const),
    };
    const e = crearEscritura(
      deps,
      c,
      {
        accion: conResultados ? 'DEPORTISTA_ANONIMIZADO' : 'DEPORTISTA_ELIMINADO',
        entidad: 'deportista',
        entidadId: x.d.id,
        antes: null,
        despues: cuerpo,
        motivo: datos.motivo,
      },
      200,
      cuerpo,
    );
    if (conResultados) {
      await repo.anonimizar(x.d.id, deps.ahora().toISOString(), e);
      await retirarDePublicaciones(c, x.d.edicionId, 'Baja de deportista');
    } else {
      await repo.eliminar(x.d.id, e);
    }
    return c.json(cuerpo);
  });

  app.post(
    '/deportistas/:id/inscripciones',
    exigir('inscripcion.gestionar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, InscribirSchema);
      if (!datos) return error(c, 400, 'datos_invalidos');
      const x = await cargar(c);
      if (!x.d) return x.r;
      const comp = await c.var.repos.inscripciones.competencia(datos.competenciaId);
      if (!comp || comp.edicionId !== x.d.edicionId)
        return error(c, 404, 'competencia_no_encontrada');
      if (!edicionEditable(comp.edicionEstado)) return error(c, 409, 'edicion_cerrada');
      if (!ramaCompatible(x.d.rama, comp.rama)) {
        return error(
          c,
          422,
          'rama_incompatible',
          `La competencia ${comp.nombre} no corresponde a la rama del deportista.`,
        );
      }
      const i = {
        id: deps.generarId(),
        deportistaId: x.d.id,
        competenciaId: comp.id,
        estado: 'PENDIENTE' as const,
        motivo: null,
        solicitadaPor: c.var.usuario.id,
        solicitadaEn: deps.ahora().toISOString(),
      };
      const cuerpo = { id: i.id, competenciaId: i.competenciaId, estado: i.estado, motivo: null };
      try {
        await c.var.repos.inscripciones.inscribir(
          i,
          crearEscritura(
            deps,
            c,
            {
              accion: 'INSCRIPCION_SOLICITADA',
              entidad: 'inscripcion',
              entidadId: i.id,
              antes: null,
              despues: { deportistaId: i.deportistaId, competenciaId: i.competenciaId },
              motivo: null,
            },
            201,
            cuerpo,
          ),
        );
      } catch (e) {
        if (e instanceof ErrorConflicto)
          return error(
            c,
            409,
            'inscripcion_duplicada',
            'El deportista ya está inscrito en esa competencia (RN-010).',
          );
        throw e;
      }
      return c.json(cuerpo, 201);
    },
  );

  /** El delegado retira una inscripción pendiente o rechazada; las aprobadas solo las cambia la organización. */
  app.delete(
    '/inscripciones/:id',
    exigir('inscripcion.gestionar'),
    idempotente(deps),
    async (c) => {
      const i = await c.var.repos.inscripciones.inscripcion(c.req.param('id'));
      if (!i) return error(c, 404, 'inscripcion_no_encontrada');
      if (!gestiona(c, i.escuelaId)) return error(c, 403, 'prohibido');
      if (i.estado === 'APROBADA' && !puede(c.var.asignaciones, 'inscripcion.aprobar')) {
        return error(
          c,
          409,
          'aprobada',
          'La inscripción ya fue aprobada: solicita el cambio a la organización.',
        );
      }
      const cuerpo = { id: i.id, retirada: true };
      await c.var.repos.inscripciones.retirar(
        i.id,
        crearEscritura(
          deps,
          c,
          {
            accion: 'INSCRIPCION_RETIRADA',
            entidad: 'inscripcion',
            entidadId: i.id,
            antes: { estado: i.estado },
            despues: null,
            motivo: null,
          },
          200,
          cuerpo,
        ),
      );
      return c.json(cuerpo);
    },
  );

  app.get('/inscripciones/pendientes', exigir('inscripcion.aprobar'), async (c) => {
    const lista = await c.var.repos.inscripciones.pendientes(c.req.query('edicion') ?? 'ed-2027');
    return c.json(InscripcionPendienteSchema.array().parse(lista));
  });

  app.post(
    '/inscripciones/:id/resolver',
    exigir('inscripcion.aprobar'),
    idempotente(deps),
    async (c) => {
      const datos = await leerCuerpo(c, ResolverInscripcionSchema);
      if (!datos) return error(c, 400, 'datos_invalidos', 'Indica el motivo del rechazo.');
      const i = await c.var.repos.inscripciones.inscripcion(c.req.param('id'));
      if (!i) return error(c, 404, 'inscripcion_no_encontrada');
      if (i.estado !== 'PENDIENTE') return error(c, 409, 'ya_resuelta');
      const estado = datos.aprobar ? ('APROBADA' as const) : ('RECHAZADA' as const);
      const motivo = datos.aprobar ? null : (datos.motivo ?? null);
      const cuerpo = { id: i.id, competenciaId: i.competenciaId, estado, motivo };
      await c.var.repos.inscripciones.resolver(
        i.id,
        estado,
        motivo,
        c.var.usuario.id,
        deps.ahora().toISOString(),
        crearEscritura(
          deps,
          c,
          {
            accion: datos.aprobar ? 'INSCRIPCION_APROBADA' : 'INSCRIPCION_RECHAZADA',
            entidad: 'inscripcion',
            entidadId: i.id,
            antes: { estado: i.estado },
            despues: { estado },
            motivo,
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
