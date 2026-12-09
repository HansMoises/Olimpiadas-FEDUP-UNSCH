import { admiteMarca, type EstadoParticipacion } from '../valores/participacion';
import type { Parcial } from './marcador';

/** Tipos de marca individuales (los del catálogo menos MARCADOR). */
export const TIPOS_MARCA_INDIVIDUAL = ['TIEMPO', 'DISTANCIA', 'PUNTOS'] as const;
export type TipoMarcaIndividual = (typeof TIPOS_MARCA_INDIVIDUAL)[number];

export class ErrorIndividual extends Error {
  override readonly name = 'ErrorIndividual';
}

/** Entrada de una hoja de marcas. `marca` en centésimas (TIEMPO, PUNTOS) o milímetros (DISTANCIA). */
export interface EntradaMarca {
  participanteId: string;
  estado: EstadoParticipacion;
  marca: number | null;
  /** Solo campo (DISTANCIA): cada intento en mm; `null` = nulo («X»). */
  intentos?: (number | null)[] | undefined;
  /** Viento en décimas de m/s (puede ser negativo). */
  vientoDecimas?: number | null | undefined;
}

export interface FilaClasificacion extends EntradaMarca {
  /** Nula si la entrada no tiene marca válida (DNS, DNF, DQ, RET o sin intentos válidos). */
  posicion: number | null;
}

const entero = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n);

/** Valida la entrada y, en campo con intentos, deriva la marca del mejor intento válido (HU-061). */
export function normalizarEntrada(tipo: TipoMarcaIndividual, e: EntradaMarca): EntradaMarca {
  if (e.vientoDecimas != null && (!entero(e.vientoDecimas) || Math.abs(e.vientoDecimas) > 999)) {
    throw new ErrorIndividual('El viento debe ser un entero en décimas de m/s');
  }
  if (e.intentos && e.intentos.length > 0) {
    if (tipo !== 'DISTANCIA')
      throw new ErrorIndividual('Solo las pruebas de distancia tienen intentos');
    if (e.intentos.length > 6) throw new ErrorIndividual('Máximo 6 intentos');
    for (const i of e.intentos) {
      if (i !== null && (!entero(i) || i <= 0))
        throw new ErrorIndividual('Cada intento es un entero positivo en milímetros o nulo');
    }
    if (!admiteMarca(e.estado)) {
      if (e.marca !== null)
        throw new ErrorIndividual(`Con estado ${e.estado} no se registra marca`);
      return { ...e, marca: null };
    }
    const validos = e.intentos.filter((i): i is number => i !== null);
    return { ...e, marca: validos.length ? Math.max(...validos) : null };
  }
  if (!admiteMarca(e.estado)) {
    if (e.marca !== null) throw new ErrorIndividual(`Con estado ${e.estado} no se registra marca`);
    return e;
  }
  if (!entero(e.marca) || e.marca <= 0)
    throw new ErrorIndividual('Con estado NORMAL la marca es un entero positivo');
  return e;
}

/**
 * Clasifica las entradas (CA1): TIEMPO de menor a mayor; DISTANCIA y PUNTOS de mayor a menor.
 * Las marcas iguales comparten posición (1, 2, 2, 4); las entradas sin marca válida van al final, sin posición.
 */
export function clasificar(
  tipo: TipoMarcaIndividual,
  entradas: readonly EntradaMarca[],
): FilaClasificacion[] {
  const ids = new Set<string>();
  const norm = entradas.map((e) => {
    if (ids.has(e.participanteId)) throw new ErrorIndividual('Un participante aparece dos veces');
    ids.add(e.participanteId);
    return normalizarEntrada(tipo, e);
  });
  const conMarca = norm.filter((e) => e.marca !== null);
  const sinMarca = norm.filter((e) => e.marca === null);
  const signo = tipo === 'TIEMPO' ? 1 : -1;
  conMarca.sort((a, b) => signo * (a.marca! - b.marca!));
  const filas: FilaClasificacion[] = [];
  conMarca.forEach((e, i) => {
    const anterior = filas[i - 1];
    const posicion = anterior && anterior.marca === e.marca ? anterior.posicion : i + 1;
    filas.push({ ...e, posicion });
  });
  return [...filas, ...sinMarca.map((e) => ({ ...e, posicion: null }))];
}

export const METODOS_COMBATE = ['PUNTOS', 'KO', 'DESCALIFICACION', 'ABANDONO', 'DECISION'] as const;
export type MetodoCombate = (typeof METODOS_COMBATE)[number];
export type Esquina = 'ROJO' | 'AZUL';

export interface Combate {
  rojo: number;
  azul: number;
  metodo: MetodoCombate;
  ganador: Esquina;
}

/**
 * Resuelve un combate (HU-062). Cada asalto es [rojo, azul].
 * - PUNTOS: gana quien suma más; un empate exige el método DECISION con ganador declarado.
 * - KO, DESCALIFICACION, ABANDONO, DECISION: el ganador se declara.
 * El reglamento de cada disciplina (PV-02) decide cómo se puntúa cada asalto; aquí solo se suman.
 */
export function resolverCombate(
  asaltos: readonly Parcial[],
  metodo: MetodoCombate,
  declarado?: Esquina | null,
): Combate {
  if (asaltos.length > 9) throw new ErrorIndividual('Máximo 9 asaltos');
  for (const [r, a] of asaltos) {
    if (!entero(r) || !entero(a) || r < 0 || a < 0)
      throw new ErrorIndividual('Los puntos son enteros no negativos');
  }
  const rojo = asaltos.reduce((s, p) => s + p[0], 0);
  const azul = asaltos.reduce((s, p) => s + p[1], 0);
  if (metodo === 'PUNTOS') {
    if (asaltos.length === 0) throw new ErrorIndividual('Registra al menos un asalto');
    if (rojo === azul)
      throw new ErrorIndividual('Empate a puntos: registra el método DECISION y el ganador');
    const ganador: Esquina = rojo > azul ? 'ROJO' : 'AZUL';
    if (declarado && declarado !== ganador)
      throw new ErrorIndividual('El ganador declarado no coincide con los puntos');
    return { rojo, azul, metodo, ganador };
  }
  if (!declarado) throw new ErrorIndividual(`Con el método ${metodo} indica el ganador`);
  return { rojo, azul, metodo, ganador: declarado };
}
