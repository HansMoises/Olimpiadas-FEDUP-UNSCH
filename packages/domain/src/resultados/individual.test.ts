import { describe, expect, it } from 'vitest';
import { clasificar, ErrorIndividual, resolverCombate } from './individual';

describe('clasificar', () => {
  it('natación: menor tiempo primero, empates comparten posición y DQ al final (CA1)', () => {
    const f = clasificar('TIEMPO', [
      { participanteId: 'a', estado: 'NORMAL', marca: 3125 },
      { participanteId: 'b', estado: 'DQ', marca: null },
      { participanteId: 'c', estado: 'NORMAL', marca: 2998 },
      { participanteId: 'd', estado: 'NORMAL', marca: 3125 },
      { participanteId: 'e', estado: 'NORMAL', marca: 3300 },
    ]);
    expect(f.map((x) => [x.participanteId, x.posicion])).toEqual([
      ['c', 1],
      ['a', 2],
      ['d', 2],
      ['e', 4],
      ['b', null],
    ]);
  });

  it('marca incoherente con el estado → error (CA2)', () => {
    expect(() =>
      clasificar('TIEMPO', [{ participanteId: 'a', estado: 'DNS', marca: 3000 }]),
    ).toThrow(ErrorIndividual);
    expect(() =>
      clasificar('TIEMPO', [{ participanteId: 'a', estado: 'NORMAL', marca: null }]),
    ).toThrow(ErrorIndividual);
    expect(() =>
      clasificar('TIEMPO', [{ participanteId: 'a', estado: 'NORMAL', marca: 30.5 }]),
    ).toThrow(ErrorIndividual);
  });

  it('campo: mejor intento válido, mayor primero; todos nulos sin posición (CA3)', () => {
    const f = clasificar('DISTANCIA', [
      { participanteId: 'a', estado: 'NORMAL', marca: null, intentos: [5120, null, 5310] },
      { participanteId: 'b', estado: 'NORMAL', marca: null, intentos: [null, 5600, null] },
      { participanteId: 'c', estado: 'NORMAL', marca: null, intentos: [null, null, null] },
    ]);
    expect(f.map((x) => [x.participanteId, x.marca, x.posicion])).toEqual([
      ['b', 5600, 1],
      ['a', 5310, 2],
      ['c', null, null],
    ]);
    expect(f[1]!.intentos).toEqual([5120, null, 5310]);
  });

  it('participante repetido → error', () => {
    expect(() =>
      clasificar('PUNTOS', [
        { participanteId: 'a', estado: 'NORMAL', marca: 850 },
        { participanteId: 'a', estado: 'NORMAL', marca: 870 },
      ]),
    ).toThrow(ErrorIndividual);
  });
});

describe('resolverCombate (CA4)', () => {
  it('por puntos gana quien suma más', () => {
    expect(
      resolverCombate(
        [
          [3, 1],
          [0, 2],
          [4, 1],
        ],
        'PUNTOS',
      ),
    ).toEqual({ rojo: 7, azul: 4, metodo: 'PUNTOS', ganador: 'ROJO' });
  });
  it('empate a puntos exige DECISION', () => {
    expect(() => resolverCombate([[2, 2]], 'PUNTOS')).toThrow(/DECISION/);
    expect(resolverCombate([[2, 2]], 'DECISION', 'AZUL').ganador).toBe('AZUL');
  });
  it('KO requiere ganador declarado, aunque vaya perdiendo a puntos', () => {
    expect(() => resolverCombate([[0, 3]], 'KO')).toThrow(ErrorIndividual);
    expect(resolverCombate([[0, 3]], 'KO', 'ROJO').ganador).toBe('ROJO');
  });
});
