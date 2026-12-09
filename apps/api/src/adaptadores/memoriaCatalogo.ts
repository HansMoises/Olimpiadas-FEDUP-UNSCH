import type { Catalogo, Edicion, Escuela } from '@unsch/contracts';
import type { Rama, TipoMarca } from '@unsch/domain';
import {
  ErrorConflicto,
  type CatalogoRepo,
  type Escritura,
  type PruebaGuardada,
} from '../aplicacion/puertos';

export interface SemillaCatalogo {
  ediciones: Edicion[];
  escuelas: Escuela[];
  disciplinas: {
    id: string;
    nombre: string;
    tipo: 'COLECTIVA' | 'INDIVIDUAL';
    tipoEncuentro: Catalogo['disciplinas'][number]['tipoEncuentro'];
  }[];
  competencias: {
    id: string;
    edicionId: string;
    disciplinaId: string;
    rama: Rama;
    categoria: string;
  }[];
  pruebas: (Omit<PruebaGuardada, 'edicionEstado'> & {
    nombreNormalizado: string;
    tipoMarca: TipoMarca;
  })[];
}

/** Catálogo en memoria para pruebas; `registrar` aplica auditoría e idempotencia como el adaptador real. */
export function catalogoEnMemoria(
  s: SemillaCatalogo,
  registrar: (e: Escritura) => void,
): CatalogoRepo {
  const ediciones = new Map(s.ediciones.map((e) => [e.id, { ...e }]));
  const escuelas = new Map(s.escuelas.map((e) => [e.id, { ...e }]));
  const pruebas = new Map(s.pruebas.map((p) => [p.id, { ...p }]));
  const comp = (id: string) => s.competencias.find((c) => c.id === id);

  return {
    async ediciones() {
      return [...ediciones.values()];
    },
    async edicion(id) {
      return ediciones.get(id) ?? null;
    },
    async actualizarEdicion(id, cambios, e) {
      Object.assign(ediciones.get(id) ?? {}, cambios);
      registrar(e);
    },
    async escuelas() {
      return [...escuelas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    },
    async escuela(id) {
      return escuelas.get(id) ?? null;
    },
    async crearEscuela(nueva, e) {
      if ([...escuelas.values()].some((x) => x.codigo === nueva.codigo))
        throw new ErrorConflicto('codigo');
      escuelas.set(nueva.id, nueva);
      registrar(e);
    },
    async actualizarEscuela(id, cambios, e) {
      Object.assign(escuelas.get(id) ?? {}, cambios);
      registrar(e);
    },
    async catalogo(edicionId) {
      const edicion = ediciones.get(edicionId);
      if (!edicion) return null;
      return {
        edicion,
        jornadas: [],
        disciplinas: s.disciplinas.map((d) => ({
          ...d,
          competencias: s.competencias
            .filter((c) => c.disciplinaId === d.id && c.edicionId === edicionId)
            .map((c) => ({
              id: c.id,
              rama: c.rama,
              categoria: c.categoria,
              activa: true,
              pruebas: [...pruebas.values()]
                .filter((p) => p.competenciaId === c.id)
                .map(({ id, nombre, tipoMarca, orden, activa }) => ({
                  id,
                  nombre,
                  tipoMarca,
                  orden,
                  activa,
                })),
            })),
        })),
      };
    },
    async competencia(id) {
      const c = comp(id);
      const ed = c && ediciones.get(c.edicionId);
      return c && ed ? { id: c.id, edicionEstado: ed.estado } : null;
    },
    async prueba(id) {
      const p = pruebas.get(id);
      const c = p && comp(p.competenciaId);
      const ed = c && ediciones.get(c.edicionId);
      return p && ed ? { ...p, edicionEstado: ed.estado } : null;
    },
    async crearPrueba(p, e) {
      const dup = [...pruebas.values()].some(
        (x) => x.competenciaId === p.competenciaId && x.nombreNormalizado === p.nombreNormalizado,
      );
      if (dup) throw new ErrorConflicto('prueba');
      pruebas.set(p.id, { ...p });
      registrar(e);
    },
    async actualizarPrueba(id, cambios, e) {
      const p = pruebas.get(id);
      if (p && cambios.nombreNormalizado) {
        const dup = [...pruebas.values()].some(
          (x) =>
            x.id !== id &&
            x.competenciaId === p.competenciaId &&
            x.nombreNormalizado === cambios.nombreNormalizado,
        );
        if (dup) throw new ErrorConflicto('prueba');
      }
      Object.assign(p ?? {}, cambios);
      registrar(e);
    },
  };
}
