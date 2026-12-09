import { describe, expect, it } from 'vitest';
import { ErrorLlave, faseDe, propagarLlave, type Cruce } from './llave';

const sin = () => null;
const gana = (mapa: Record<string, string>) => (c: Cruce) => {
  const g = mapa[`${c.tipo}:${c.ronda}:${c.posicion}`];
  return g ? { ganadorId: g } : null;
};
const corto = (cs: ReturnType<typeof propagarLlave>) =>
  cs.map(
    (c) =>
      `${c.fase}:${c.localId ?? '·'}-${c.visitanteId ?? '·'}:${c.estado}${c.ganadorId ? `>${c.ganadorId}` : ''}`,
  );

describe('faseDe', () => {
  it('nombra las rondas por los partidos restantes', () => {
    expect([1, 2, 3, 4].map((r) => faseDe(16, r))).toEqual([
      'OCTAVOS',
      'CUARTOS',
      'SEMIFINAL',
      'FINAL',
    ]);
    expect(faseDe(2, 1)).toBe('FINAL');
    expect(faseDe(4, 2, 'TERCER_PUESTO')).toBe('TERCER_PUESTO');
  });
});

describe('propagarLlave', () => {
  const primera = [
    { localId: 'a', visitanteId: 'b' },
    { localId: 'c', visitanteId: 'd' },
  ];

  it('sin resultados solo la primera ronda tiene rivales (CA1)', () => {
    expect(corto(propagarLlave(4, true, primera, sin))).toEqual([
      'SEMIFINAL:a-b:PENDIENTE',
      'SEMIFINAL:c-d:PENDIENTE',
      'FINAL:·-·:PENDIENTE',
      'TERCER_PUESTO:·-·:PENDIENTE',
    ]);
  });

  it('con las semifinales decididas arma la final y el tercer puesto (CA1)', () => {
    const r = propagarLlave(
      4,
      true,
      primera,
      gana({ 'NORMAL:1:0': 'b', 'NORMAL:1:1': 'c', 'NORMAL:2:0': 'c' }),
    );
    expect(corto(r)).toEqual([
      'SEMIFINAL:a-b:DECIDIDO>b',
      'SEMIFINAL:c-d:DECIDIDO>c',
      'FINAL:b-c:DECIDIDO>c',
      'TERCER_PUESTO:a-d:PENDIENTE',
    ]);
  });

  it('pase directo: un cruce con un solo equipo avanza sin partido (CA2)', () => {
    const r = propagarLlave(
      8,
      true,
      [
        { localId: 'a', visitanteId: null },
        { localId: 'b', visitanteId: 'c' },
        { localId: 'd', visitanteId: 'e' },
        { localId: null, visitanteId: 'f' },
      ],
      gana({ 'NORMAL:1:1': 'c' }),
    );
    expect(corto(r).slice(0, 7)).toEqual([
      'CUARTOS:a-·:DECIDIDO>a',
      'CUARTOS:b-c:DECIDIDO>c',
      'CUARTOS:d-e:PENDIENTE',
      'CUARTOS:·-f:DECIDIDO>f',
      'SEMIFINAL:a-c:PENDIENTE',
      'SEMIFINAL:·-f:PENDIENTE',
      'FINAL:·-·:PENDIENTE',
    ]);
    expect(r.filter((c) => c.directo).map((c) => c.ganadorId)).toEqual(['a', 'f']);
  });

  it('un cruce vacío deja pasar directo al rival de la ronda siguiente', () => {
    const r = propagarLlave(
      8,
      false,
      [
        { localId: 'a', visitanteId: 'b' },
        { localId: null, visitanteId: null },
        { localId: 'c', visitanteId: 'd' },
        { localId: 'e', visitanteId: 'f' },
      ],
      gana({ 'NORMAL:1:0': 'a' }),
    );
    expect(corto(r)[4]).toBe('SEMIFINAL:a-·:DECIDIDO>a');
  });

  it('un ganador que no es rival del cruce se ignora', () => {
    expect(
      propagarLlave(2, false, [{ localId: 'a', visitanteId: 'b' }], () => ({ ganadorId: 'z' }))[0]!
        .estado,
    ).toBe('PENDIENTE');
  });

  it('valida tamaño, cantidad de cruces y equipos repetidos', () => {
    expect(() => propagarLlave(4, false, [{ localId: 'a', visitanteId: 'b' }], sin)).toThrow(
      ErrorLlave,
    );
    expect(() =>
      propagarLlave(
        4,
        false,
        [
          { localId: 'a', visitanteId: 'b' },
          { localId: 'a', visitanteId: 'c' },
        ],
        sin,
      ),
    ).toThrow(/dos veces/);
    expect(() => propagarLlave(6 as 4, false, [], sin)).toThrow(ErrorLlave);
  });
});
