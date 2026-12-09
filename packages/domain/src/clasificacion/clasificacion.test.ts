import { describe, expect, it } from 'vitest';
import {
  calcularClasificacion,
  calcularMedallero,
  ErrorRegla,
  puestosLlave,
  type Podio,
} from './clasificacion';

const podio = (tipo: Podio['tipo'], puestos: [string, number][]): Podio => ({
  competenciaId: 'c',
  pruebaId: null,
  tipo,
  puestos: puestos.map(([escuelaId, posicion]) => ({ escuelaId, posicion })),
  bronceSinDefinir: false,
});

describe('puestosLlave (CA1)', () => {
  const base = {
    final: { ganadorId: 'a', perdedorId: 'b' },
    tercer: { ganadorId: 'c', perdedorId: 'd' },
    semifinalistasPerdedores: ['c', 'd'],
  };
  it('con tercer puesto: 1, 2, 3 y 4', () => {
    expect(puestosLlave(base, true, null).puestos).toEqual([
      { escuelaId: 'a', posicion: 1 },
      { escuelaId: 'b', posicion: 2 },
      { escuelaId: 'c', posicion: 3 },
      { escuelaId: 'd', posicion: 4 },
    ]);
  });
  it('sin tercer puesto el bronce depende de la regla', () => {
    expect(
      puestosLlave(base, false, 'AMBOS_SEMIFINALISTAS').puestos.filter((p) => p.posicion === 3),
    ).toHaveLength(2);
    expect(puestosLlave(base, false, 'NINGUNO').puestos).toHaveLength(2);
    expect(puestosLlave(base, false, null)).toMatchObject({ bronceSinDefinir: true });
  });
  it('sin final publicada no hay oro ni plata', () => {
    expect(
      puestosLlave({ ...base, final: null }, true, null).puestos.map((p) => p.posicion),
    ).toEqual([3, 4]);
  });
});

describe('calcularMedallero (CA2, CA3)', () => {
  it('ordena por oros, platas y bronces; empates comparten posición', () => {
    const m = calcularMedallero([
      podio('COLECTIVA', [
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ]),
      podio('INDIVIDUAL', [
        ['b', 1],
        ['a', 2],
        ['a', 2],
        ['d', 4],
      ]),
      podio('INDIVIDUAL', [
        ['c', 1],
        ['e', 3],
      ]),
    ]);
    expect(m.map((f) => [f.escuelaId, f.oro, f.plata, f.bronce, f.posicion])).toEqual([
      ['a', 1, 2, 0, 1],
      ['b', 1, 1, 0, 2],
      ['c', 1, 0, 1, 3],
      ['e', 0, 0, 1, 4],
    ]);
  });
  it('mismas medallas → misma posición', () => {
    const m = calcularMedallero([podio('INDIVIDUAL', [['x', 1]]), podio('INDIVIDUAL', [['y', 1]])]);
    expect(m.map((f) => f.posicion)).toEqual([1, 1]);
  });
});

describe('calcularClasificacion (CA4)', () => {
  it('aplica los puntos configurados por tipo y comparte posición en empate', () => {
    const r = calcularClasificacion(
      [
        podio('COLECTIVA', [
          ['a', 1],
          ['b', 2],
        ]),
        podio('INDIVIDUAL', [
          ['b', 1],
          ['c', 5],
        ]),
      ],
      { colectiva: [10, 6], individual: [4, 2, 1] },
    );
    expect(r).toEqual([
      { escuelaId: 'a', puntos: 10, posicion: 1 },
      { escuelaId: 'b', puntos: 10, posicion: 1 },
    ]);
  });
  it('rechaza puntos inválidos', () => {
    expect(() => calcularClasificacion([], { colectiva: [1.5], individual: [] })).toThrow(
      ErrorRegla,
    );
  });
});
