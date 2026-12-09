import { hashSemilla, mulberry32 } from './azar';

/** Versión del algoritmo: si cambia, los sorteos antiguos siguen siendo reproducibles con su versión. */
export const ALGORITMO_SORTEO = 'fisher-yates-mulberry32-v1';

export class ErrorSorteo extends Error {
  override readonly name = 'ErrorSorteo';
}

export interface ResultadoSorteo {
  algoritmo: typeof ALGORITMO_SORTEO;
  semilla: string;
  /** Grupos en orden A, B, C…; cada uno con los ids de los participantes. */
  grupos: string[][];
}

/**
 * Sorteo reproducible (RN-033): ordena los participantes de forma canónica, los baraja con Fisher-Yates
 * usando un PRNG sembrado y los reparte en serpentina por los grupos (tamaños equilibrados).
 */
export function ejecutarSorteo(
  participantes: readonly string[],
  numeroGrupos: number,
  semilla: string,
): ResultadoSorteo {
  if (!Number.isInteger(numeroGrupos) || numeroGrupos < 1)
    throw new ErrorSorteo('El número de grupos debe ser ≥ 1');
  if (new Set(participantes).size !== participantes.length)
    throw new ErrorSorteo('Hay participantes duplicados');
  if (participantes.length < numeroGrupos * 2)
    throw new ErrorSorteo('Cada grupo necesita al menos 2 participantes');
  if (!semilla.trim()) throw new ErrorSorteo('La semilla no puede estar vacía');

  const orden = [...participantes].sort();
  const azar = mulberry32(hashSemilla(semilla));
  for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [orden[i], orden[j]] = [orden[j] as string, orden[i] as string];
  }
  const grupos: string[][] = Array.from({ length: numeroGrupos }, () => []);
  orden.forEach((p, i) => {
    const vuelta = Math.floor(i / numeroGrupos);
    const pos = i % numeroGrupos;
    grupos[vuelta % 2 === 0 ? pos : numeroGrupos - 1 - pos]?.push(p);
  });
  return { algoritmo: ALGORITMO_SORTEO, semilla, grupos };
}
