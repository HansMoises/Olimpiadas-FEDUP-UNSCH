import type { Ganador } from './marcador';

export const CRITERIOS_DESEMPATE = [
  'PUNTOS',
  'DIFERENCIA',
  'A_FAVOR',
  'ENFRENTAMIENTO_DIRECTO',
] as const;
export type CriterioDesempate = (typeof CRITERIOS_DESEMPATE)[number];

/** Regla versionada (RN-012/013). Los valores concretos dependen del reglamento (PV-04). */
export interface ReglaTabla {
  puntosVictoria: number;
  puntosEmpate: number;
  puntosDerrota: number;
  desempates: readonly CriterioDesempate[];
}

export interface PartidoJugado {
  local: string;
  visitante: string;
  marcadorLocal: number;
  marcadorVisitante: number;
  ganador: Ganador;
}

export interface FilaTabla {
  posicion: number;
  participante: string;
  pj: number;
  g: number;
  e: number;
  p: number;
  aFavor: number;
  enContra: number;
  diferencia: number;
  puntos: number;
}

function acumular(
  participantes: readonly string[],
  partidos: readonly PartidoJugado[],
  regla: ReglaTabla,
) {
  const filas = new Map<string, Omit<FilaTabla, 'posicion'>>(
    participantes.map((p) => [
      p,
      {
        participante: p,
        pj: 0,
        g: 0,
        e: 0,
        p: 0,
        aFavor: 0,
        enContra: 0,
        diferencia: 0,
        puntos: 0,
      },
    ]),
  );
  for (const m of partidos) {
    const l = filas.get(m.local);
    const v = filas.get(m.visitante);
    if (!l || !v) continue;
    l.pj++;
    v.pj++;
    l.aFavor += m.marcadorLocal;
    l.enContra += m.marcadorVisitante;
    v.aFavor += m.marcadorVisitante;
    v.enContra += m.marcadorLocal;
    if (m.ganador === 'EMPATE') {
      l.e++;
      v.e++;
      l.puntos += regla.puntosEmpate;
      v.puntos += regla.puntosEmpate;
    } else {
      const [gana, pierde] = m.ganador === 'LOCAL' ? [l, v] : [v, l];
      gana.g++;
      pierde.p++;
      gana.puntos += regla.puntosVictoria;
      pierde.puntos += regla.puntosDerrota;
    }
  }
  for (const f of filas.values()) f.diferencia = f.aFavor - f.enContra;
  return filas;
}

/**
 * Tabla de grupo (RF-008): solo con resultados válidos (RN-017). Aplica los criterios en orden;
 * el enfrentamiento directo se evalúa con los partidos entre los empatados. Último recurso: orden estable
 * por identificador (el reglamento puede exigir sorteo, PV-04).
 */
export function calcularTabla(
  participantes: readonly string[],
  partidos: readonly PartidoJugado[],
  regla: ReglaTabla,
): FilaTabla[] {
  const filas = [...acumular(participantes, partidos, regla).values()];
  const directo = (a: string, b: string) => {
    const entre = partidos.filter(
      (m) => [m.local, m.visitante].includes(a) && [m.local, m.visitante].includes(b),
    );
    const t = acumular([a, b], entre, regla);
    const fa = t.get(a)!;
    const fb = t.get(b)!;
    return fb.puntos - fa.puntos || fb.diferencia - fa.diferencia;
  };
  const comparar = (a: (typeof filas)[number], b: (typeof filas)[number]) => {
    for (const c of regla.desempates) {
      const d =
        c === 'PUNTOS'
          ? b.puntos - a.puntos
          : c === 'DIFERENCIA'
            ? b.diferencia - a.diferencia
            : c === 'A_FAVOR'
              ? b.aFavor - a.aFavor
              : directo(a.participante, b.participante);
      if (d !== 0) return d;
    }
    return a.participante.localeCompare(b.participante);
  };
  return filas.sort(comparar).map((f, i) => ({ ...f, posicion: i + 1 }));
}
