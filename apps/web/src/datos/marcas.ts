import {
  formatearDistancia,
  formatearTiempo,
  parsearDistancia,
  parsearTiempo,
  type DistanciaMilimetros,
  type TiempoCentesimas,
  type TipoMarcaIndividual,
} from '@unsch/domain';

/** Ayuda de formato que se muestra en cada campo de marca. */
export const FORMATO_MARCA: Record<TipoMarcaIndividual, string> = {
  TIEMPO: 'm:ss.cc',
  DISTANCIA: 'metros (5.42)',
  PUNTOS: 'puntos (8.75)',
};

const dos = (n: number) => n.toString().padStart(2, '0');

/** Muestra una marca entera: tiempo en centésimas, distancia en mm o puntos en centésimas de punto. */
export function formatearMarca(tipo: TipoMarcaIndividual | null, valor: number | null): string {
  if (valor === null || tipo === null) return '—';
  if (tipo === 'TIEMPO') return formatearTiempo(valor as TiempoCentesimas);
  if (tipo === 'DISTANCIA') return formatearDistancia(valor as DistanciaMilimetros);
  return `${Math.floor(valor / 100)}.${dos(valor % 100)}`;
}

/** Convierte el texto del formulario en entero sin aritmética de punto flotante (RN-027). */
export function parsearMarca(tipo: TipoMarcaIndividual, texto: string): number {
  if (tipo === 'TIEMPO') return parsearTiempo(texto);
  if (tipo === 'DISTANCIA') return parsearDistancia(texto);
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(texto.trim());
  if (!m) throw new RangeError(`Puntuación con formato inválido: "${texto}"`);
  return Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0'));
}

/** Viento «+1.2» o «-0.3» → décimas de m/s; vacío → null. */
export function parsearViento(texto: string): number | null {
  const t = texto.trim();
  if (!t) return null;
  const m = /^([+-]?)(\d{1,2})(?:\.(\d))?$/.exec(t);
  if (!m) throw new RangeError(`Viento con formato inválido: "${texto}"`);
  const v = Number(m[2]) * 10 + Number(m[3] ?? '0');
  return m[1] === '-' ? -v : v;
}

export function formatearViento(d: number | null | undefined): string {
  if (d === null || d === undefined) return '';
  const signo = d < 0 ? '-' : '+';
  const a = Math.abs(d);
  return `${signo}${Math.floor(a / 10)}.${a % 10}`;
}

export const ETIQUETA_RONDA: Record<string, string> = {
  SERIE: 'Serie',
  SEMIFINAL: 'Semifinal',
  FINAL: 'Final',
  UNICA: 'Combate',
};

export const ETIQUETA_ESTADO_PART: Record<string, string> = {
  NORMAL: '',
  DNS: 'DNS',
  DNF: 'DNF',
  DQ: 'DQ',
  RET: 'RET',
};

export const ETIQUETA_METODO: Record<string, string> = {
  PUNTOS: 'por puntos',
  KO: 'por KO',
  DESCALIFICACION: 'por descalificación',
  ABANDONO: 'por abandono',
  DECISION: 'por decisión',
};
