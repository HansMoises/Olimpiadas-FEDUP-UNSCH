/** Garantiza un entero no negativo; el dominio nunca usa float para marcas (RN-027). */
export function exigirEnteroNoNegativo(valor: number, nombre: string): number {
  if (!Number.isSafeInteger(valor) || valor < 0) {
    throw new RangeError(`${nombre} debe ser un entero no negativo; recibido: ${valor}`);
  }
  return valor;
}
