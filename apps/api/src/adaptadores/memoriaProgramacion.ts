import type { EstadoEdicion } from '@unsch/domain';
import type { ReglaPublica } from '@unsch/contracts';
import {
  ErrorConflicto,
  type ResultadoGuardado,
  type ResultadosRepo,
  type EncuentroGuardado,
  type Escritura,
  type InfoCompetencia,
  type ProgramacionRepo,
} from '../aplicacion/puertos';

export interface SemillaProgramacion {
  edicionEstado: EstadoEdicion;
  competencias: (Omit<InfoCompetencia, 'edicionEstado'> & { disciplinaId?: string })[];
  escuelas: { id: string; nombre: string }[];
  sedes: { id: string; nombre: string }[];
  /** Regla vigente por competencia (en D1 se resuelve por disciplina). */
  reglas?: Record<string, ReglaPublica & { id: string }>;
}

/** Programación en memoria para pruebas. */
export function programacionEnMemoria(
  s: SemillaProgramacion,
  registrar: (e: Escritura) => void,
  correo: (usuarioId: string) => string = (u) => u,
): { programacion: ProgramacionRepo; resultados: ResultadosRepo } {
  const resultados = new Map<string, ResultadoGuardado>();
  const participacion = new Map<string, string[]>();
  const sorteos = new Map<string, { semilla: string; algoritmo: string; ejecutadoEn: string }>();
  const grupos: {
    id: string;
    competenciaId: string;
    nombre: string;
    orden: number;
    escuelaIds: string[];
  }[] = [];
  const encuentros = new Map<
    string,
    Omit<EncuentroGuardado, 'edicionId' | 'edicionEstado'> & {
      grupoId: string;
      ronda: number;
      motivoReprogramacion: string | null;
    }
  >();
  const publicaciones: { version: number; publicadoEn: string; encuentros: number }[] = [];
  const nombre = (id: string) => s.escuelas.find((e) => e.id === id)?.nombre ?? id;
  const comp = (id: string) => s.competencias.find((c) => c.id === id);
  const completo = (e: ReturnType<typeof encuentros.get> & object): EncuentroGuardado => ({
    id: e.id,
    competenciaId: e.competenciaId,
    edicionId: comp(e.competenciaId)?.edicionId ?? '',
    edicionEstado: s.edicionEstado,
    localId: e.localId,
    visitanteId: e.visitanteId,
    sedeId: e.sedeId,
    inicio: e.inicio,
    duracionMin: e.duracionMin,
    estado: e.estado,
  });

  const programacion: ProgramacionRepo = {
    async sedes() {
      return s.sedes;
    },
    async competencia(id) {
      const c = comp(id);
      return c ? { ...c, edicionEstado: s.edicionEstado } : null;
    },
    async escuelasActivas(ids) {
      return ids.filter((id) => s.escuelas.some((e) => e.id === id));
    },
    async participantes(competenciaId) {
      return {
        sorteada: sorteos.has(competenciaId),
        escuelaIds: [...(participacion.get(competenciaId) ?? [])].sort(),
      };
    },
    async fijarParticipantes(competenciaId, escuelaIds, e) {
      participacion.set(competenciaId, [...escuelaIds]);
      registrar(e);
    },
    async guardarSorteo(x, e) {
      if (sorteos.has(x.competenciaId)) throw new ErrorConflicto('sorteo');
      sorteos.set(x.competenciaId, {
        semilla: x.semilla,
        algoritmo: x.algoritmo,
        ejecutadoEn: x.ejecutadoEn,
      });
      grupos.push(...x.grupos.map((g) => ({ ...g, competenciaId: x.competenciaId })));
      for (const en of x.encuentros) {
        encuentros.set(en.id, {
          ...en,
          competenciaId: x.competenciaId,
          sedeId: null,
          inicio: null,
          duracionMin: 60,
          estado: 'SIN_PROGRAMAR',
          motivoReprogramacion: null,
        });
      }
      registrar(e);
    },
    async fixture(competenciaId) {
      if (!comp(competenciaId)) return null;
      const s0 = sorteos.get(competenciaId) ?? null;
      const gs = grupos
        .filter((g) => g.competenciaId === competenciaId)
        .sort((a, b) => a.orden - b.orden);
      return {
        competenciaId,
        sorteo: s0,
        grupos: gs.map((g) => ({
          nombre: g.nombre,
          escuelas: g.escuelaIds.map((id) => ({ id, nombre: nombre(id) })),
        })),
        encuentros: [...encuentros.values()]
          .filter((x) => x.competenciaId === competenciaId)
          .map((x) => ({
            id: x.id,
            grupo: gs.find((g) => g.id === x.grupoId)?.nombre ?? null,
            ronda: x.ronda,
            local: { id: x.localId, nombre: nombre(x.localId) },
            visitante: { id: x.visitanteId, nombre: nombre(x.visitanteId) },
            sedeId: x.sedeId,
            inicio: x.inicio,
            duracionMin: x.duracionMin,
            estado: x.estado,
            motivoReprogramacion: x.motivoReprogramacion,
          })),
      };
    },
    async encuentro(id) {
      const e = encuentros.get(id);
      return e ? completo(e) : null;
    },
    async agenda(edicionId) {
      return [...encuentros.values()]
        .filter((e) => e.inicio && comp(e.competenciaId)?.edicionId === edicionId)
        .map(completo);
    },
    async programar(id, cambios, e) {
      Object.assign(encuentros.get(id) ?? {}, cambios);
      registrar(e);
    },
    async datosPublicos() {
      return {
        demostrativo: true,
        edicion: {
          numero: 18,
          anio: 2027,
          nombre: '18° Juegos',
          fechaInicio: null,
          fechaFin: null,
        },
        jornadas: [],
        escuelas: s.escuelas.map((e) => ({ ...e, origen: 'APORTADA' as const })),
        sedes: s.sedes,
        competencias: s.competencias.map((c) => ({
          id: c.id,
          disciplina: 'Futsal',
          tipo: c.tipo,
          rama: 'VARONES' as const,
          categoria: 'Única',
        })),
        encuentros: [...encuentros.values()].map((x) => ({
          id: x.id,
          competenciaId: x.competenciaId,
          grupo: grupos.find((g) => g.id === x.grupoId)?.nombre ?? null,
          ronda: x.ronda,
          localId: x.localId,
          visitanteId: x.visitanteId,
          sedeId: x.sedeId,
          inicio: x.inicio,
          duracionMin: x.duracionMin,
          estado: x.estado,
          marcador: (() => {
            const r = [...resultados.values()].find(
              (y) => y.encuentroId === x.id && y.estado === 'PUBLICADO',
            );
            return r
              ? {
                  local: r.marcadorLocal,
                  visitante: r.marcadorVisitante,
                  parciales: r.parciales.map(
                    (p: readonly [number, number]) => [p[0], p[1]] as [number, number],
                  ),
                }
              : null;
          })(),
        })),
        grupos: grupos.map((g) => ({
          competenciaId: g.competenciaId,
          nombre: g.nombre,
          escuelaIds: g.escuelaIds,
        })),
        reglas: Object.fromEntries(
          Object.entries(s.reglas ?? {}).map(([k, { id: _id, ...r }]) => [k, r]),
        ),
      };
    },
    async ultimaPublicacion() {
      return publicaciones.at(-1) ?? null;
    },
    async registrarPublicacion(p, e) {
      publicaciones.push({
        version: p.version,
        publicadoEn: p.publicadoEn,
        encuentros: p.encuentros,
      });
      registrar(e);
    },
  };

  const repoResultados: ResultadosRepo = {
    async contexto(encuentroId) {
      const e = encuentros.get(encuentroId);
      if (!e) return null;
      return {
        encuentro: completo(e),
        disciplinaId: comp(e.competenciaId)?.disciplinaId ?? 'dis',
        competencia: e.competenciaId,
        local: nombre(e.localId),
        visitante: nombre(e.visitanteId),
        regla: s.reglas?.[e.competenciaId] ?? null,
      };
    },
    async versiones(encuentroId) {
      return [...resultados.values()]
        .filter((r) => r.encuentroId === encuentroId)
        .sort((a, b) => a.version - b.version);
    },
    async resultado(id) {
      return resultados.get(id) ?? null;
    },
    async registrar(r, e) {
      resultados.set(r.id, { ...r, registradoPorCorreo: correo(r.registradoPor) });
      registrar(e);
    },
    async validarYPublicar(id, validadorId, _en, e) {
      const r = resultados.get(id);
      if (!r) return;
      for (const x of resultados.values())
        if (x.encuentroId === r.encuentroId && x.estado === 'PUBLICADO' && x.id !== id)
          x.estado = 'CORREGIDO';
      r.estado = 'PUBLICADO';
      r.validadoPor = validadorId;
      const en = encuentros.get(r.encuentroId);
      if (en) en.estado = 'FINALIZADO';
      registrar(e);
    },
    async rechazar(id, motivo, e) {
      const r = resultados.get(id);
      if (r) Object.assign(r, { estado: 'RECHAZADO', motivo });
      registrar(e);
    },
    async pendientes() {
      return [...resultados.values()]
        .filter((r) => r.estado === 'PENDIENTE')
        .map((r) => {
          const e = encuentros.get(r.encuentroId)!;
          return {
            ...r,
            competencia: e.competenciaId,
            local: nombre(e.localId),
            visitante: nombre(e.visitanteId),
            inicio: e.inicio,
            formato: s.reglas?.[e.competenciaId]?.formato ?? 'GOLES',
          };
        });
    },
  };
  return { programacion, resultados: repoResultados };
}
