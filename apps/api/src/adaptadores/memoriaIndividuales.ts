import type { EntradaHoja, IndividualPublico } from '@unsch/contracts';
import { etiquetaPublica, type DatosPublicables } from '@unsch/domain';
import type {
  Escritura,
  HojaConEntradas,
  HojaGuardada,
  IndividualesRepo,
  PruebaContexto,
  ResultadoIndividualGuardado,
} from '../aplicacion/puertos';

export interface SemillaIndividuales {
  pruebas: PruebaContexto[];
  escuelas: { id: string; nombre: string }[];
}

/** Resultados individuales en memoria para las pruebas. */
export function individualesEnMemoria(
  s: SemillaIndividuales,
  registrar: (e: Escritura) => void,
  correo: (usuarioId: string) => string = (u) => u,
  /** Datos del deportista vinculado (Sprint 11), para la etiqueta del panel y la pública. */
  deportista: (id: string) => DatosPublicables | null = () => null,
): { repo: IndividualesRepo; participanteDe: (deportistaId: string) => string | null } {
  const hojas = new Map<string, HojaGuardada>();
  const entradas = new Map<string, { participanteId: string; carril: number }[]>();
  const participantes = new Map<
    string,
    {
      id: string;
      edicionId: string;
      escuelaId: string;
      etiqueta: string;
      deportistaId?: string | null;
    }
  >();
  const resultados = new Map<string, ResultadoIndividualGuardado>();
  const prueba = (id: string) => s.pruebas.find((p) => p.id === id) ?? null;
  const nombre = (id: string) => s.escuelas.find((e) => e.id === id)?.nombre ?? id;
  /** `publico`: etiqueta según consentimiento (ADR-012); `admin`: nombre completo para el panel. */
  const deHoja = (hojaId: string, modo: 'admin' | 'publico' = 'admin'): EntradaHoja[] =>
    (entradas.get(hojaId) ?? [])
      .map((x) => {
        const p = participantes.get(x.participanteId)!;
        const d = p.deportistaId ? deportista(p.deportistaId) : null;
        return {
          participanteId: p.id,
          etiqueta:
            modo === 'publico'
              ? etiquetaPublica(d, nombre(p.escuelaId), p.etiqueta)
              : d
                ? `${d.nombres} ${d.apellidos}`.trim()
                : p.etiqueta,
          escuelaId: p.escuelaId,
          carril: x.carril,
        };
      })
      .sort((a, b) => a.carril - b.carril);
  const conEntradas = (h: HojaGuardada): HojaConEntradas => ({ ...h, entradas: deHoja(h.id) });

  const repo: IndividualesRepo = {
    async prueba(id) {
      return prueba(id);
    },
    async escuelas() {
      return s.escuelas;
    },
    async participantes(edicionId) {
      return [...participantes.values()].filter((p) => p.edicionId === edicionId);
    },
    async hojas(pruebaId) {
      return [...hojas.values()].filter((h) => h.pruebaId === pruebaId).map(conEntradas);
    },
    async hoja(id) {
      const h = hojas.get(id);
      const p = h && prueba(h.pruebaId);
      return h && p ? { ...conEntradas(h), prueba: p } : null;
    },
    async crearHoja(h, e) {
      hojas.set(h.id, { ...h });
      registrar(e);
    },
    async fijarEntradas(hojaId, nuevos, es, e) {
      for (const p of nuevos) participantes.set(p.id, p);
      entradas.set(hojaId, es);
      registrar(e);
    },
    async versiones(hojaId) {
      return [...resultados.values()]
        .filter((r) => r.hojaId === hojaId)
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
      for (const x of resultados.values()) {
        if (x.hojaId === r.hojaId && x.estado === 'PUBLICADO' && x.id !== id)
          x.estado = 'CORREGIDO';
      }
      Object.assign(r, { estado: 'PUBLICADO', validadoPor: validadorId });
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
          const h = hojas.get(r.hojaId)!;
          const p = prueba(h.pruebaId)!;
          return {
            ...r,
            competencia: p.competencia,
            prueba: p.nombre,
            ronda: h.ronda,
            numero: h.numero,
            tipoMarca: p.tipoMarca,
            entradas: deHoja(h.id).map((x) => ({ ...x, escuela: nombre(x.escuelaId) })),
          };
        });
    },
    async publicados(edicionId) {
      const porPrueba = new Map<string, IndividualPublico>();
      for (const r of resultados.values()) {
        if (r.estado !== 'PUBLICADO') continue;
        const h = hojas.get(r.hojaId)!;
        const p = prueba(h.pruebaId)!;
        if (p.edicionId !== edicionId) continue;
        const g = porPrueba.get(p.id) ?? {
          pruebaId: p.id,
          competenciaId: p.competenciaId,
          prueba: p.nombre,
          tipoMarca: p.tipoMarca === 'MARCADOR' ? null : p.tipoMarca,
          hojas: [],
        };
        g.hojas.push({
          id: h.id,
          ronda: h.ronda,
          numero: h.numero,
          sedeId: h.sedeId,
          inicio: h.inicio,
          entradas: deHoja(h.id, 'publico'),
          resultado: r.datos,
        });
        porPrueba.set(p.id, g);
      }
      return [...porPrueba.values()];
    },
  };
  const participanteDe = (deportistaId: string) =>
    [...participantes.values()].find((p) => p.deportistaId === deportistaId)?.id ?? null;
  return { repo, participanteDe };
}
