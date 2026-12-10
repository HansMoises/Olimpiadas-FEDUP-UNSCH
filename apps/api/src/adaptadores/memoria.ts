import type {
  AsignacionGuardada,
  Escritura,
  ReglaClasificacionGuardada,
  RegistroAuditoria,
  Repos,
  RespuestaIdempotente,
  Usuario,
} from '../aplicacion/puertos';
import { ErrorConflicto } from '../aplicacion/puertos';
import { catalogoEnMemoria, type SemillaCatalogo } from './memoriaCatalogo';
import { programacionEnMemoria, type SemillaProgramacion } from './memoriaProgramacion';
import { individualesEnMemoria, type SemillaIndividuales } from './memoriaIndividuales';
import { inscripcionesEnMemoria, type SemillaInscripciones } from './memoriaInscripciones';

const SEMILLA_VACIA: SemillaCatalogo = {
  ediciones: [],
  escuelas: [],
  disciplinas: [],
  competencias: [],
  pruebas: [],
};
const PROGRAMACION_VACIA: SemillaProgramacion = {
  edicionEstado: 'BORRADOR',
  competencias: [],
  escuelas: [],
  sedes: [],
};

/** Repositorios en memoria para pruebas. Imitan la atomicidad y la inmutabilidad de la auditoría. */
export function reposEnMemoria(
  inicial: {
    usuarios?: Usuario[];
    asignaciones?: AsignacionGuardada[];
    catalogo?: SemillaCatalogo;
    programacion?: SemillaProgramacion;
    individuales?: SemillaIndividuales;
    inscripciones?: SemillaInscripciones;
  } = {},
) {
  const usuarios = new Map((inicial.usuarios ?? []).map((u) => [u.id, u]));
  const asignaciones = new Map((inicial.asignaciones ?? []).map((a) => [a.id, { ...a }]));
  const auditoria: RegistroAuditoria[] = [];
  const idem = new Map<string, RespuestaIdempotente>();

  const aplicar = (e: Escritura) => {
    const autor = usuarios.get(e.evento.usuarioId);
    auditoria.push({
      ...e.evento,
      id: auditoria.length + 1,
      usuario: autor?.correo ?? e.evento.usuarioId,
    });
    idem.set(`${e.idempotencia.usuarioId}:${e.idempotencia.clave}`, e.idempotencia);
  };

  // Inscripciones e individuales se referencian mutuamente (deportista ↔ participante).
  const ins = inscripcionesEnMemoria(inicial.inscripciones ?? { competencias: [] }, aplicar, (d) =>
    ind.participanteDe(d),
  );
  const ind = individualesEnMemoria(
    inicial.individuales ?? { pruebas: [], escuelas: [] },
    aplicar,
    (id) => usuarios.get(id)?.correo ?? id,
    (id) => ins.publicables(id),
  );

  const repos: Repos = {
    catalogo: catalogoEnMemoria(inicial.catalogo ?? SEMILLA_VACIA, aplicar),
    ...programacionEnMemoria(
      inicial.programacion ?? PROGRAMACION_VACIA,
      aplicar,
      (id) => usuarios.get(id)?.correo ?? id,
    ),
    clasificacion: (() => {
      const reglas: ReglaClasificacionGuardada[] = [];
      return {
        async reglaVigente(edicionId: string) {
          return (
            reglas
              .filter((r) => r.edicionId === edicionId)
              .sort((a, b) => b.version - a.version)[0] ?? null
          );
        },
        async guardarRegla(r: ReglaClasificacionGuardada, e: Escritura) {
          reglas.push({ ...r });
          aplicar(e);
        },
        async aprobar(id: string, por: string, en: string, e: Escritura) {
          Object.assign(reglas.find((r) => r.id === id) ?? {}, {
            estado: 'APROBADA',
            aprobadaPor: por,
            aprobadaEn: en,
          });
          aplicar(e);
        },
      };
    })(),
    individuales: ind.repo,
    inscripciones: ins.repo,
    identidad: {
      async usuarioPorCorreo(correo) {
        return [...usuarios.values()].find((u) => u.correo === correo) ?? null;
      },
      async usuarioPorId(id) {
        return usuarios.get(id) ?? null;
      },
      async asignacionesVigentes(usuarioId) {
        return [...asignaciones.values()].filter((a) => a.usuarioId === usuarioId && !a.revocadaEn);
      },
      async asignacionPorId(id) {
        return asignaciones.get(id) ?? null;
      },
      async usuarios() {
        return [...usuarios.values()].map((u) => ({
          ...u,
          asignaciones: [...asignaciones.values()].filter(
            (a) => a.usuarioId === u.id && !a.revocadaEn,
          ),
        }));
      },
      async crearUsuario(u, a, e) {
        if ([...usuarios.values()].some((x) => x.correo === u.correo))
          throw new ErrorConflicto('correo');
        usuarios.set(u.id, { id: u.id, correo: u.correo, nombre: u.nombre, activo: u.activo });
        asignaciones.set(a.id, {
          id: a.id,
          usuarioId: a.usuarioId,
          rol: a.rol,
          alcance: a.alcance,
          revocadaEn: null,
        });
        aplicar(e);
      },
      async otorgarRol(a, e) {
        asignaciones.set(a.id, {
          id: a.id,
          usuarioId: a.usuarioId,
          rol: a.rol,
          alcance: a.alcance,
          revocadaEn: null,
        });
        aplicar(e);
      },
      async revocarRol(id, _por, en, e) {
        const a = asignaciones.get(id);
        if (a) a.revocadaEn = en;
        aplicar(e);
      },
    },
    auditoria: {
      async registrar(e) {
        aplicar(e);
      },
      async recientes(limite) {
        return auditoria.slice(-limite).reverse();
      },
      async pagina(antesDe, limite) {
        return auditoria
          .filter((r) => antesDe === null || r.id < antesDe)
          .slice(-limite)
          .reverse();
      },
    },
    idempotencia: {
      async buscar(usuarioId, clave, ahora) {
        const r = idem.get(`${usuarioId}:${clave}`);
        return r && r.caducaEn > ahora ? r : null;
      },
    },
    panel: {
      async operacion(desde, hasta) {
        const delDia = auditoria.filter((a) => a.instante >= desde && a.instante < hasta);
        return {
          eventosAuditoria: delDia.length,
          reportesEmitidos: delDia.filter((a) => a.accion === 'REPORTE_EMITIDO').length,
          publicaciones: delDia.filter((a) => a.accion === 'INSTANTANEA_PUBLICADA').length,
          pendientesValidacion: 0,
          ultima: null,
        };
      },
      async indicadores() {
        return {
          pendientesValidacion: 0,
          encuentrosHoy: 0,
          conflictosProgramacion: 0,
          ultimaPublicacion: null,
          demostrativo: true,
        };
      },
    },
  };
  return { repos, auditoria, asignaciones };
}
