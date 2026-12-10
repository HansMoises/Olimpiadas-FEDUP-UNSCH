import type { EstadoEdicion } from '@unsch/domain';
import {
  ErrorConflicto,
  type DeportistaGuardado,
  type Escritura,
  type InscripcionGuardada,
  type InscripcionesRepo,
} from '../aplicacion/puertos';

export interface SemillaInscripciones {
  competencias: {
    id: string;
    edicionId: string;
    rama: string;
    nombre: string;
    edicionEstado: EstadoEdicion;
  }[];
}

/** Deportistas e inscripciones en memoria (pruebas). `participanteDe` lo aporta el repo de individuales. */
export function inscripcionesEnMemoria(
  s: SemillaInscripciones,
  registrar: (e: Escritura) => void,
  participanteDe: (deportistaId: string) => string | null,
) {
  const deportistas = new Map<string, DeportistaGuardado>();
  const inscripciones = new Map<string, InscripcionGuardada & { solicitadaEn: string }>();
  const con = (d: DeportistaGuardado) => ({
    ...d,
    inscripciones: [...inscripciones.values()]
      .filter((i) => i.deportistaId === d.id)
      .map(({ solicitadaEn: _s, ...i }) => i),
  });

  const repo: InscripcionesRepo = {
    async deportistas(edicionId, escuelaId) {
      return [...deportistas.values()]
        .filter((d) => d.edicionId === edicionId && (!escuelaId || d.escuelaId === escuelaId))
        .map(con);
    },
    async deportista(id) {
      const d = deportistas.get(id);
      return d ? con(d) : null;
    },
    async crearDeportista(d, e) {
      if (
        [...deportistas.values()].some(
          (x) => x.edicionId === d.edicionId && x.codigoMatricula === d.codigoMatricula,
        )
      )
        throw new ErrorConflicto('codigo');
      deportistas.set(d.id, {
        id: d.id,
        edicionId: d.edicionId,
        escuelaId: d.escuelaId,
        codigoMatricula: d.codigoMatricula,
        nombres: d.nombres,
        apellidos: d.apellidos,
        rama: d.rama,
        consientePublicar: d.consientePublicar,
        consentimientoEn: d.consentimientoEn,
        anonimizadoEn: null,
      });
      registrar(e);
    },
    async actualizarDeportista(id, cambios, e) {
      const d = deportistas.get(id)!;
      if (
        cambios.codigoMatricula &&
        [...deportistas.values()].some(
          (x) =>
            x.id !== id &&
            x.edicionId === d.edicionId &&
            x.codigoMatricula === cambios.codigoMatricula,
        )
      ) {
        throw new ErrorConflicto('codigo');
      }
      Object.assign(d, cambios);
      registrar(e);
    },
    async fijarConsentimiento(id, valor, _por, en, e) {
      Object.assign(deportistas.get(id) ?? {}, {
        consientePublicar: valor,
        consentimientoEn: valor ? en : null,
      });
      registrar(e);
    },
    async competencia(id) {
      return s.competencias.find((c) => c.id === id) ?? null;
    },
    async inscribir(i, e) {
      if (
        [...inscripciones.values()].some(
          (x) => x.deportistaId === i.deportistaId && x.competenciaId === i.competenciaId,
        )
      )
        throw new ErrorConflicto('inscripcion');
      inscripciones.set(i.id, {
        id: i.id,
        deportistaId: i.deportistaId,
        competenciaId: i.competenciaId,
        estado: i.estado,
        motivo: i.motivo,
        solicitadaEn: i.solicitadaEn,
      });
      registrar(e);
    },
    async inscripcion(id) {
      const i = inscripciones.get(id);
      if (!i) return null;
      const { solicitadaEn: _s, ...r } = i;
      return { ...r, escuelaId: deportistas.get(i.deportistaId)!.escuelaId };
    },
    async resolver(id, estado, motivo, _por, _en, e) {
      Object.assign(inscripciones.get(id) ?? {}, { estado, motivo });
      registrar(e);
    },
    async retirar(id, e) {
      inscripciones.delete(id);
      registrar(e);
    },
    async pendientes(edicionId) {
      return [...inscripciones.values()]
        .filter((i) => i.estado === 'PENDIENTE')
        .flatMap((i) => {
          const d = deportistas.get(i.deportistaId)!;
          if (d.edicionId !== edicionId || d.anonimizadoEn) return [];
          return [
            {
              id: i.id,
              competenciaId: i.competenciaId,
              competencia:
                s.competencias.find((c) => c.id === i.competenciaId)?.nombre ?? i.competenciaId,
              deportistaId: d.id,
              nombres: d.nombres,
              apellidos: d.apellidos,
              escuelaId: d.escuelaId,
              rama: d.rama,
              solicitadaEn: i.solicitadaEn,
            },
          ];
        });
    },
    async tieneParticipaciones(deportistaId) {
      return participanteDe(deportistaId) !== null;
    },
    async eliminar(id, e) {
      for (const [k, i] of inscripciones) if (i.deportistaId === id) inscripciones.delete(k);
      deportistas.delete(id);
      registrar(e);
    },
    async anonimizar(id, en, e) {
      Object.assign(deportistas.get(id) ?? {}, {
        nombres: 'Retirado',
        apellidos: '',
        codigoMatricula: null,
        consientePublicar: false,
        consentimientoEn: null,
        anonimizadoEn: en,
      });
      registrar(e);
    },
    async aprobados(competenciaId) {
      return [...inscripciones.values()]
        .filter((i) => i.competenciaId === competenciaId && i.estado === 'APROBADA')
        .flatMap((i) => {
          const d = deportistas.get(i.deportistaId)!;
          return d.anonimizadoEn
            ? []
            : [
                {
                  deportistaId: d.id,
                  escuelaId: d.escuelaId,
                  nombres: d.nombres,
                  apellidos: d.apellidos,
                },
              ];
        });
    },
    async participanteDe(deportistaId) {
      return participanteDe(deportistaId);
    },
  };
  /** Datos para la etiqueta pública (los usa el repo de individuales al publicar). */
  const publicables = (id: string) => {
    const d = deportistas.get(id);
    return d
      ? {
          nombres: d.nombres,
          apellidos: d.apellidos,
          consientePublicar: d.consientePublicar,
          anonimizado: d.anonimizadoEn !== null,
        }
      : null;
  };
  return { repo, publicables };
}
