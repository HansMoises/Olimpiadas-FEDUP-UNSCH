/**
 * Medallero y clasificación general (RF-017/018). Funciones puras sobre puestos ya publicados (RN-018).
 * La fórmula de puntaje la aporta FEDUP (PV-03): aquí solo se aplica la que se configure.
 */
export type Medalla = 'ORO' | 'PLATA' | 'BRONCE';
export const BRONCES_SIN_TERCER = ['AMBOS_SEMIFINALISTAS', 'NINGUNO'] as const;
export type BronceSinTercer = (typeof BRONCES_SIN_TERCER)[number];
export type TipoPodio = 'COLECTIVA' | 'INDIVIDUAL';

export interface Puesto {
  escuelaId: string;
  posicion: number;
}

export interface Podio {
  competenciaId: string;
  /** Null en colectivas (la competencia entera); la prueba en individuales. */
  pruebaId: string | null;
  tipo: TipoPodio;
  puestos: Puesto[];
  /** Hay semifinalistas sin bronce porque la regla aún no define el bronce sin tercer puesto. */
  bronceSinDefinir: boolean;
}

export function medallaDe(posicion: number): Medalla | null {
  return posicion === 1 ? 'ORO' : posicion === 2 ? 'PLATA' : posicion === 3 ? 'BRONCE' : null;
}

type Duelo = { ganadorId: string; perdedorId: string | null } | null;

/** Puestos de una llave colectiva a partir de la final, el tercer puesto y los semifinalistas perdedores. */
export function puestosLlave(
  l: { final: Duelo; tercer: Duelo; semifinalistasPerdedores: string[] },
  conTercerPuesto: boolean,
  bronce: BronceSinTercer | null,
): { puestos: Puesto[]; bronceSinDefinir: boolean } {
  const puestos: Puesto[] = [];
  if (l.final) {
    puestos.push({ escuelaId: l.final.ganadorId, posicion: 1 });
    if (l.final.perdedorId) puestos.push({ escuelaId: l.final.perdedorId, posicion: 2 });
  }
  let bronceSinDefinir = false;
  if (conTercerPuesto) {
    if (l.tercer) {
      puestos.push({ escuelaId: l.tercer.ganadorId, posicion: 3 });
      if (l.tercer.perdedorId) puestos.push({ escuelaId: l.tercer.perdedorId, posicion: 4 });
    }
  } else if (l.semifinalistasPerdedores.length > 0) {
    if (bronce === 'AMBOS_SEMIFINALISTAS') {
      puestos.push(...l.semifinalistasPerdedores.map((escuelaId) => ({ escuelaId, posicion: 3 })));
    } else if (bronce === null) {
      bronceSinDefinir = true;
    }
  }
  return { puestos, bronceSinDefinir };
}

export interface FilaMedallero {
  escuelaId: string;
  oro: number;
  plata: number;
  bronce: number;
  total: number;
  posicion: number;
}

const conteo = (podios: readonly Podio[]) => {
  const m = new Map<string, { oro: number; plata: number; bronce: number }>();
  for (const p of podios) {
    for (const x of p.puestos) {
      const medalla = medallaDe(x.posicion);
      if (!medalla) continue;
      const f = m.get(x.escuelaId) ?? { oro: 0, plata: 0, bronce: 0 };
      if (medalla === 'ORO') f.oro++;
      else if (medalla === 'PLATA') f.plata++;
      else f.bronce++;
      m.set(x.escuelaId, f);
    }
  }
  return m;
};

/** Posición compartida cuando la clave de orden coincide (1, 2, 2, 4). */
function conPosiciones<T>(
  filas: T[],
  igual: (a: T, b: T) => boolean,
): (T & { posicion: number })[] {
  const salida: (T & { posicion: number })[] = [];
  filas.forEach((f, i) => {
    const previa = salida[i - 1];
    salida.push({ ...f, posicion: previa && igual(filas[i - 1]!, f) ? previa.posicion : i + 1 });
  });
  return salida;
}

/** Medallero: oros, luego platas, luego bronces; empates comparten posición. Solo escuelas con medallas. */
export function calcularMedallero(podios: readonly Podio[]): FilaMedallero[] {
  const filas = [...conteo(podios)].map(([escuelaId, f]) => ({
    escuelaId,
    ...f,
    total: f.oro + f.plata + f.bronce,
  }));
  filas.sort(
    (a, b) =>
      b.oro - a.oro ||
      b.plata - a.plata ||
      b.bronce - a.bronce ||
      a.escuelaId.localeCompare(b.escuelaId),
  );
  return conPosiciones(
    filas,
    (a, b) => a.oro === b.oro && a.plata === b.plata && a.bronce === b.bronce,
  );
}

/** Puntos por puesto: `colectiva[0]` = puntos del 1.º en colectivas, etc. Los puestos sin valor suman 0. */
export interface ReglaPuntaje {
  colectiva: number[];
  individual: number[];
}

export interface FilaGeneral {
  escuelaId: string;
  puntos: number;
  posicion: number;
}

export class ErrorRegla extends Error {
  override readonly name = 'ErrorRegla';
}

export function validarReglaPuntaje(r: ReglaPuntaje): void {
  for (const lista of [r.colectiva, r.individual]) {
    if (lista.length > 32) throw new ErrorRegla('Máximo 32 puestos con puntaje');
    if (lista.some((n) => !Number.isSafeInteger(n) || n < 0 || n > 10_000)) {
      throw new ErrorRegla('Los puntos son enteros entre 0 y 10000');
    }
  }
}

/** Clasificación general (RF-017) con la regla configurada; el desempate oficial está pendiente (PV-03). */
export function calcularClasificacion(
  podios: readonly Podio[],
  regla: ReglaPuntaje,
): FilaGeneral[] {
  validarReglaPuntaje(regla);
  const puntos = new Map<string, number>();
  for (const p of podios) {
    const tabla = p.tipo === 'COLECTIVA' ? regla.colectiva : regla.individual;
    for (const x of p.puestos) {
      puntos.set(x.escuelaId, (puntos.get(x.escuelaId) ?? 0) + (tabla[x.posicion - 1] ?? 0));
    }
  }
  const filas = [...puntos]
    .filter(([, n]) => n > 0)
    .map(([escuelaId, n]) => ({ escuelaId, puntos: n }))
    .sort((a, b) => b.puntos - a.puntos || a.escuelaId.localeCompare(b.escuelaId));
  return conPosiciones(filas, (a, b) => a.puntos === b.puntos);
}
