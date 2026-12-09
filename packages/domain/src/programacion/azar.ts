/** Hash FNV-1a de 32 bits sobre las unidades UTF-16 del texto: convierte la semilla en un entero estable. */
export function hashSemilla(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    for (const byte of [c >>> 8, c & 0xff]) {
      h ^= byte;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  }
  return h >>> 0;
}

/** PRNG mulberry32: determinista, rápido y suficiente para sorteos auditables (no criptográfico). */
export function mulberry32(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
