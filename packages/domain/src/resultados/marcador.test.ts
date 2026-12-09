import { describe, expect, it } from 'vitest';
import { calcularMarcador, ErrorMarcador } from './marcador';
import { calcularTabla, type ReglaTabla } from './tabla';

describe('Marcador por formato', () => {
  it('SETS: 3–1 en sets válidos (vóley)', () => {
    const m = calcularMarcador(
      'SETS',
      [
        [25, 20],
        [23, 25],
        [25, 18],
        [25, 22],
      ],
      false,
    );
    expect(m).toEqual({ local: 3, visitante: 1, ganador: 'LOCAL' });
  });

  it('SETS: rechaza un set empatado o un partido empatado en sets', () => {
    expect(() => calcularMarcador('SETS', [[25, 25]], false)).toThrow(ErrorMarcador);
    expect(() =>
      calcularMarcador(
        'SETS',
        [
          [25, 20],
          [20, 25],
        ],
        false,
      ),
    ).toThrow(ErrorMarcador);
  });

  it('GOLES: suma los tiempos y respeta si se permite empate', () => {
    expect(
      calcularMarcador(
        'GOLES',
        [
          [1, 0],
          [2, 2],
        ],
        true,
      ),
    ).toEqual({ local: 3, visitante: 2, ganador: 'LOCAL' });
    expect(
      calcularMarcador(
        'GOLES',
        [
          [1, 1],
          [0, 0],
        ],
        true,
      ),
    ).toEqual({ local: 1, visitante: 1, ganador: 'EMPATE' });
    expect(() => calcularMarcador('GOLES', [[1, 1]], false)).toThrow(ErrorMarcador);
  });

  it('PUNTOS: básquet sin empate', () => {
    expect(
      calcularMarcador(
        'PUNTOS',
        [
          [20, 18],
          [15, 22],
          [19, 10],
          [12, 14],
        ],
        false,
      ),
    ).toEqual({ local: 66, visitante: 64, ganador: 'LOCAL' });
  });

  it('rechaza vacíos, negativos y decimales', () => {
    expect(() => calcularMarcador('GOLES', [], true)).toThrow(ErrorMarcador);
    expect(() => calcularMarcador('GOLES', [[-1, 0]], true)).toThrow(ErrorMarcador);
    expect(() => calcularMarcador('PUNTOS', [[1.5, 0]], false)).toThrow(ErrorMarcador);
  });
});

describe('Tabla de grupo (RN-012/013)', () => {
  const regla: ReglaTabla = {
    puntosVictoria: 3,
    puntosEmpate: 1,
    puntosDerrota: 0,
    desempates: ['PUNTOS', 'DIFERENCIA', 'A_FAVOR', 'ENFRENTAMIENTO_DIRECTO'],
  };
  const partido = (local: string, visitante: string, l: number, v: number) => ({
    local,
    visitante,
    marcadorLocal: l,
    marcadorVisitante: v,
    ganador: l > v ? ('LOCAL' as const) : l < v ? ('VISITANTE' as const) : ('EMPATE' as const),
  });

  it('cuenta PJ/G/E/P, goles y puntos, y ordena por puntos y diferencia', () => {
    const t = calcularTabla(
      ['a', 'b', 'c'],
      [partido('a', 'b', 2, 0), partido('b', 'c', 1, 1), partido('c', 'a', 0, 1)],
      regla,
    );
    expect(t.map((f) => f.participante)).toEqual(['a', 'c', 'b']);
    expect(t[0]).toMatchObject({
      pj: 2,
      g: 2,
      e: 0,
      p: 0,
      aFavor: 3,
      enContra: 0,
      diferencia: 3,
      puntos: 6,
      posicion: 1,
    });
    expect(t[1]).toMatchObject({ pj: 2, e: 1, p: 1, puntos: 1, diferencia: -1 });
  });

  it('incluye a los participantes que aún no juegan', () => {
    const t = calcularTabla(['a', 'b', 'c'], [partido('a', 'b', 1, 0)], regla);
    expect(t.find((f) => f.participante === 'c')).toMatchObject({ pj: 0, puntos: 0 });
  });

  it('desempata por enfrentamiento directo cuando todo lo demás es igual', () => {
    // a y b: mismos puntos, diferencia y goles a favor; b ganó el duelo directo.
    const t = calcularTabla(
      ['a', 'b', 'c', 'd'],
      [
        partido('b', 'a', 1, 0),
        partido('a', 'c', 1, 0),
        partido('b', 'd', 0, 1),
        partido('a', 'd', 1, 1),
        partido('b', 'c', 1, 1),
      ],
      regla,
    );
    const ia = t.findIndex((f) => f.participante === 'a');
    const ib = t.findIndex((f) => f.participante === 'b');
    expect(t[ia]).toMatchObject({ puntos: 4, diferencia: 0, aFavor: 2 });
    expect(t[ib]).toMatchObject({ puntos: 4, diferencia: 0, aFavor: 2 });
    expect(ib).toBeLessThan(ia);
  });
});
