export interface PartidoFixture {
  ronda: number;
  local: string;
  visitante: string;
}

/**
 * Todos contra todos por el método del círculo (RF-010). Con número impar se agrega un «descanso»
 * que no genera partido. Alterna la localía para repartirla.
 */
export function generarFixture(participantes: readonly string[]): PartidoFixture[] {
  const DESCANSA = '\u0000descansa';
  const lista: string[] = [...participantes];
  if (lista.length % 2 === 1) lista.push(DESCANSA);
  const n = lista.length;
  const partidos: PartidoFixture[] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = lista[i] as string;
      const b = lista[n - 1 - i] as string;
      if (a === DESCANSA || b === DESCANSA) continue;
      const [local, visitante] = (r + i) % 2 === 0 ? [a, b] : [b, a];
      partidos.push({ ronda: r + 1, local, visitante });
    }
    // Rotación: el primero queda fijo, el resto gira una posición.
    lista.splice(1, 0, lista.pop() as string);
  }
  return partidos;
}
