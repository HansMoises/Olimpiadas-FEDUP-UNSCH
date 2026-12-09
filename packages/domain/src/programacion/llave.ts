/** Llaves eliminatorias (RF-013). Sin siembra: la organización fija la primera ronda (PV-02). */
export const TAMANOS_LLAVE = [2, 4, 8, 16] as const;
export type TamanoLlave = (typeof TAMANOS_LLAVE)[number];
export const FASES = [
  'GRUPOS',
  'OCTAVOS',
  'CUARTOS',
  'SEMIFINAL',
  'FINAL',
  'TERCER_PUESTO',
] as const;
export type Fase = (typeof FASES)[number];
export type TipoCruce = 'NORMAL' | 'TERCER_PUESTO';
export type EstadoCruce = 'VACIO' | 'PENDIENTE' | 'DECIDIDO';

const ETIQUETAS_FASE: Record<Fase, string> = {
  GRUPOS: 'Fase de grupos',
  OCTAVOS: 'Octavos de final',
  CUARTOS: 'Cuartos de final',
  SEMIFINAL: 'Semifinal',
  FINAL: 'Final',
  TERCER_PUESTO: 'Tercer puesto',
};
export const etiquetaFase = (f: Fase) => ETIQUETAS_FASE[f];

export class ErrorLlave extends Error {
  override readonly name = 'ErrorLlave';
}

export interface Cruce {
  ronda: number;
  posicion: number;
  tipo: TipoCruce;
  localId: string | null;
  visitanteId: string | null;
}

export interface CruceDerivado extends Cruce {
  fase: Fase;
  estado: EstadoCruce;
  ganadorId: string | null;
  perdedorId: string | null;
  /** Avanzó sin jugar (pase directo). */
  directo: boolean;
}

/** Ganador y perdedor de un cruce con ambos rivales, o null si aún no hay resultado publicado. */
export type Desenlace = (c: Cruce) => { ganadorId: string } | null;

export const rondasDe = (tamano: TamanoLlave) => Math.log2(tamano);

export function faseDe(tamano: TamanoLlave, ronda: number, tipo: TipoCruce = 'NORMAL'): Fase {
  if (tipo === 'TERCER_PUESTO') return 'TERCER_PUESTO';
  const partidos = tamano / 2 ** ronda;
  if (partidos === 1) return 'FINAL';
  if (partidos === 2) return 'SEMIFINAL';
  if (partidos === 4) return 'CUARTOS';
  return 'OCTAVOS';
}

/** Lado de un cruce: equipo, por definir (null) o vacío definitivo (sin equipo posible). */
type Lado = { id: string | null; vacio: boolean };

/**
 * Deriva la llave completa desde la primera ronda y los resultados publicados (función pura e idempotente).
 * El ganador de (r, p) pasa a (r+1, ⌊p/2⌋): local si p es par, visitante si es impar.
 * Con tercer puesto, los perdedores de las semifinales se enfrentan en la última ronda.
 */
export function propagarLlave(
  tamano: TamanoLlave,
  tercerPuesto: boolean,
  primera: readonly { localId: string | null; visitanteId: string | null }[],
  desenlace: Desenlace,
): CruceDerivado[] {
  if (!TAMANOS_LLAVE.includes(tamano))
    throw new ErrorLlave('El tamaño de la llave debe ser 2, 4, 8 o 16');
  if (primera.length !== tamano / 2)
    throw new ErrorLlave(`La primera ronda tiene ${tamano / 2} cruces`);
  const ids = primera
    .flatMap((c) => [c.localId, c.visitanteId])
    .filter((x): x is string => x !== null);
  if (new Set(ids).size !== ids.length)
    throw new ErrorLlave('Un equipo aparece dos veces en la llave');
  if (ids.length < 2) throw new ErrorLlave('La llave necesita al menos dos equipos');

  const rondas = rondasDe(tamano);
  const salida: CruceDerivado[] = [];
  const resolver = (base: Cruce, l: Lado, v: Lado): CruceDerivado => {
    const fase = faseDe(tamano, base.ronda, base.tipo);
    const c = { ...base, localId: l.id, visitanteId: v.id, fase };
    if (l.vacio && v.vacio)
      return { ...c, estado: 'VACIO', ganadorId: null, perdedorId: null, directo: false };
    if (l.vacio || v.vacio) {
      const unico = l.vacio ? v.id : l.id;
      return unico
        ? { ...c, estado: 'DECIDIDO', ganadorId: unico, perdedorId: null, directo: true }
        : { ...c, estado: 'PENDIENTE', ganadorId: null, perdedorId: null, directo: false };
    }
    if (l.id && v.id) {
      const d = desenlace(c);
      if (d && (d.ganadorId === l.id || d.ganadorId === v.id)) {
        const perdedorId = d.ganadorId === l.id ? v.id : l.id;
        return { ...c, estado: 'DECIDIDO', ganadorId: d.ganadorId, perdedorId, directo: false };
      }
    }
    return { ...c, estado: 'PENDIENTE', ganadorId: null, perdedorId: null, directo: false };
  };
  const ganadorDe = (c: CruceDerivado): Lado =>
    c.estado === 'VACIO' ? { id: null, vacio: true } : { id: c.ganadorId, vacio: false };
  const perdedorDe = (c: CruceDerivado): Lado =>
    c.estado === 'VACIO' || (c.estado === 'DECIDIDO' && c.perdedorId === null)
      ? { id: null, vacio: true }
      : { id: c.perdedorId, vacio: false };

  let anterior = primera.map((p, posicion) =>
    resolver(
      { ronda: 1, posicion, tipo: 'NORMAL', localId: null, visitanteId: null },
      { id: p.localId, vacio: p.localId === null },
      { id: p.visitanteId, vacio: p.visitanteId === null },
    ),
  );
  salida.push(...anterior);
  for (let ronda = 2; ronda <= rondas; ronda++) {
    const previa = anterior;
    anterior = Array.from({ length: previa.length / 2 }, (_, posicion) =>
      resolver(
        { ronda, posicion, tipo: 'NORMAL', localId: null, visitanteId: null },
        ganadorDe(previa[2 * posicion]!),
        ganadorDe(previa[2 * posicion + 1]!),
      ),
    );
    salida.push(...anterior);
    if (tercerPuesto && ronda === rondas) {
      salida.push(
        resolver(
          { ronda, posicion: 0, tipo: 'TERCER_PUESTO', localId: null, visitanteId: null },
          perdedorDe(previa[0]!),
          perdedorDe(previa[1]!),
        ),
      );
    }
  }
  return salida;
}
