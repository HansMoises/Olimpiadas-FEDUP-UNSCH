import { etiquetaFase, type EstadoEdicion } from '@unsch/domain';
import type { ReglaPublica } from '@unsch/contracts';
import {
  ErrorConflicto,
  type ResultadoGuardado,
  type ResultadosRepo,
  type CruceGuardado,
  type EncuentroDeLlave,
  type LlaveGuardada,
  type LlavesRepo,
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
): { programacion: ProgramacionRepo; resultados: ResultadosRepo; llaves: LlavesRepo } {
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
      grupoId: string | null;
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
    fase: e.fase,
  });

  const programacion: ProgramacionRepo = {
    async sedes() {
      return s.sedes;
    },
    async actualizarSede(id, cambios, e) {
      if (cambios.nombre && s.sedes.some((y) => y.nombre === cambios.nombre && y.id !== id))
        throw new ErrorConflicto('sede');
      const x = s.sedes.find((y) => y.id === id);
      if (x && cambios.nombre) x.nombre = cambios.nombre;
      registrar(e);
    },
    async usosDeSede(id) {
      return [...encuentros.values()].filter((x) => x.sedeId === id).length;
    },
    async eliminarSede(id, e) {
      s.sedes.splice(
        s.sedes.findIndex((y) => y.id === id),
        1,
      );
      registrar(e);
    },
    async sorteoDe(competenciaId) {
      const x = sorteos.get(competenciaId);
      return x
        ? { ...x, numeroGrupos: grupos.filter((g) => g.competenciaId === competenciaId).length }
        : null;
    },
    async resultadosEnGrupos(competenciaId) {
      const ids = new Set(
        [...encuentros.values()]
          .filter((x) => x.competenciaId === competenciaId && x.fase === 'GRUPOS')
          .map((x) => x.id),
      );
      return [...resultados.values()].filter((r) => ids.has(r.encuentroId)).length;
    },
    async anularSorteo(competenciaId, e) {
      let n = 0;
      for (const [k, x] of encuentros) {
        if (x.competenciaId === competenciaId && x.fase === 'GRUPOS') {
          encuentros.delete(k);
          n++;
        }
      }
      for (let i = grupos.length - 1; i >= 0; i--)
        if (grupos[i]!.competenciaId === competenciaId) grupos.splice(i, 1);
      sorteos.delete(competenciaId);
      registrar(e);
      return n;
    },
    async crearSede(x, e) {
      if (s.sedes.some((y) => y.nombre === x.nombre)) throw new ErrorConflicto('sede');
      s.sedes.push({ id: x.id, nombre: x.nombre });
      registrar(e);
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
          fase: 'GRUPOS',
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
            grupo:
              gs.find((g) => g.id === x.grupoId)?.nombre ??
              (x.fase === 'GRUPOS' ? null : etiquetaFase(x.fase)),
            fase: x.fase,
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
          grupo:
            grupos.find((g) => g.id === x.grupoId)?.nombre ??
            (x.fase === 'GRUPOS' ? null : etiquetaFase(x.fase)),
          fase: x.fase,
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
                  desempate: r.desempate
                    ? ([r.desempate[0], r.desempate[1]] as [number, number])
                    : null,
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
  const llavesMem = new Map<
    string,
    { id: string; competenciaId: string; tamano: number; tercerPuesto: boolean }
  >();
  const cruces = new Map<string, CruceGuardado & { llaveId: string }>();
  const completar = (l: {
    id: string;
    competenciaId: string;
    tamano: number;
    tercerPuesto: boolean;
  }): LlaveGuardada => {
    const propios = [...cruces.values()].filter((c) => c.llaveId === l.id);
    const encs: EncuentroDeLlave[] = propios.flatMap((c) => {
      const e = c.encuentroId ? encuentros.get(c.encuentroId) : undefined;
      if (!e) return [];
      const vs = [...resultados.values()].filter((r) => r.encuentroId === e.id);
      const p = vs.find((r) => r.estado === 'PUBLICADO');
      return [
        {
          id: e.id,
          localId: e.localId,
          visitanteId: e.visitanteId,
          estado: e.estado,
          inicio: e.inicio,
          tieneResultados: vs.length > 0,
          publicado: p
            ? {
                marcadorLocal: p.marcadorLocal,
                marcadorVisitante: p.marcadorVisitante,
                ganador: p.ganador,
                desempate: p.desempate,
              }
            : null,
        },
      ];
    });
    return { ...l, cruces: propios.map(({ llaveId: _l, ...c }) => c), encuentros: encs };
  };
  const llaves: LlavesRepo = {
    async llave(competenciaId) {
      const l = [...llavesMem.values()].find((x) => x.competenciaId === competenciaId);
      return l ? completar(l) : null;
    },
    async llavesDeEdicion(edicionId) {
      return [...llavesMem.values()]
        .filter((l) => comp(l.competenciaId)?.edicionId === edicionId)
        .map(completar);
    },
    async equipos(competenciaId) {
      return (participacion.get(competenciaId) ?? []).map((id) => ({ id, nombre: nombre(id) }));
    },
    async crear(l, cs, e) {
      if ([...llavesMem.values()].some((x) => x.competenciaId === l.competenciaId))
        throw new ErrorConflicto('llave');
      llavesMem.set(l.id, l);
      for (const c of cs) cruces.set(c.id, { ...c, llaveId: l.id });
      registrar(e);
    },
    async anular(llaveId, encuentroIds, e) {
      for (const [k, c] of cruces) if (c.llaveId === llaveId) cruces.delete(k);
      for (const id of encuentroIds) encuentros.delete(id);
      llavesMem.delete(llaveId);
      registrar(e);
    },
    async aplicar(cambios, e) {
      for (const id of cambios.eliminados) encuentros.delete(id);
      for (const n of cambios.nuevos) {
        encuentros.set(n.id, {
          ...n,
          grupoId: null,
          sedeId: null,
          inicio: null,
          duracionMin: 60,
          estado: 'SIN_PROGRAMAR',
          motivoReprogramacion: null,
        });
      }
      for (const a of cambios.actualizados) Object.assign(encuentros.get(a.id) ?? {}, a);
      for (const c of cambios.cruces) Object.assign(cruces.get(c.id) ?? {}, c);
      registrar(e);
    },
  };
  return { programacion, resultados: repoResultados, llaves };
}
