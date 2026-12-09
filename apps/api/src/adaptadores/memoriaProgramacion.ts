import type { EstadoEdicion } from '@unsch/domain';
import {
  ErrorConflicto,
  type EncuentroGuardado,
  type Escritura,
  type InfoCompetencia,
  type ProgramacionRepo,
} from '../aplicacion/puertos';

export interface SemillaProgramacion {
  edicionEstado: EstadoEdicion;
  competencias: Omit<InfoCompetencia, 'edicionEstado'>[];
  escuelas: { id: string; nombre: string }[];
  sedes: { id: string; nombre: string }[];
}

/** Programación en memoria para pruebas. */
export function programacionEnMemoria(
  s: SemillaProgramacion,
  registrar: (e: Escritura) => void,
): ProgramacionRepo {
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

  return {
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
        })),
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
}
