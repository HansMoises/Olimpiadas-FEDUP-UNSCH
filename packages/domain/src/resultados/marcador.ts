export const FORMATOS_MARCADOR = ['GOLES', 'PUNTOS', 'SETS'] as const;
export type FormatoMarcador = (typeof FORMATOS_MARCADOR)[number];
export type Ganador = 'LOCAL' | 'VISITANTE' | 'EMPATE';

/** Un parcial (tiempo, cuarto o set): [local, visitante]. */
export type Parcial = readonly [number, number];

export class ErrorMarcador extends Error {
  override readonly name = 'ErrorMarcador';
}

export interface Marcador {
  local: number;
  visitante: number;
  ganador: Ganador;
}

/**
 * Deriva el marcador final de los parciales: el total nunca se escribe a mano (HU-002 CA2).
 * - GOLES/PUNTOS: suma de parciales.
 * - SETS: cuenta de sets ganados; un set no puede quedar empatado.
 */
export function calcularMarcador(
  formato: FormatoMarcador,
  parciales: readonly Parcial[],
  permiteEmpate: boolean,
): Marcador {
  if (parciales.length === 0) throw new ErrorMarcador('Registra al menos un parcial');
  for (const [l, v] of parciales) {
    if (!Number.isSafeInteger(l) || !Number.isSafeInteger(v) || l < 0 || v < 0) {
      throw new ErrorMarcador('Los parciales deben ser enteros no negativos');
    }
  }
  let local = 0;
  let visitante = 0;
  if (formato === 'SETS') {
    for (const [l, v] of parciales) {
      if (l === v) throw new ErrorMarcador('Un set no puede terminar empatado');
      if (l > v) local++;
      else visitante++;
    }
    if (local === visitante)
      throw new ErrorMarcador('El partido no puede terminar empatado en sets');
  } else {
    for (const [l, v] of parciales) {
      local += l;
      visitante += v;
    }
  }
  const ganador: Ganador = local > visitante ? 'LOCAL' : local < visitante ? 'VISITANTE' : 'EMPATE';
  if (ganador === 'EMPATE' && !permiteEmpate)
    throw new ErrorMarcador('La regla de esta competencia no permite empate');
  return { local, visitante, ganador };
}
