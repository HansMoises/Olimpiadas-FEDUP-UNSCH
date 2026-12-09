import { exigirEnteroNoNegativo } from './entero';

declare const marca: unique symbol;
/** Distancia en milímetros (entero). */
export type DistanciaMilimetros = number & { readonly [marca]: 'DistanciaMilimetros' };

export function distanciaMilimetros(valor: number): DistanciaMilimetros {
  return exigirEnteroNoNegativo(valor, 'La distancia') as DistanciaMilimetros;
}

/** Metros con dos decimales, p. ej. `5.42 m` (se trunca al centímetro). */
export function formatearDistancia(d: DistanciaMilimetros): string {
  const cm = Math.floor(d / 10);
  return `${Math.floor(cm / 100)}.${(cm % 100).toString().padStart(2, '0')} m`;
}

/** Parsea metros (`5.42`, `12`) sin aritmética de punto flotante. */
export function parsearDistancia(texto: string): DistanciaMilimetros {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(texto.trim());
  if (!m) throw new RangeError(`Distancia con formato inválido: "${texto}"`);
  const metros = Number(m[1]);
  const cm = Number((m[2] ?? '0').padEnd(2, '0'));
  return distanciaMilimetros(metros * 1000 + cm * 10);
}
