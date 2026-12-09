import { describe, expect, it } from 'vitest';
import { admiteMarca, ESTADOS_PARTICIPACION, etiquetaEstado } from './participacion';

describe('EstadoParticipacion (RN-034)', () => {
  it('solo NORMAL admite marca', () => {
    expect(admiteMarca('NORMAL')).toBe(true);
    for (const e of ['DNS', 'DNF', 'DQ', 'RET'] as const) expect(admiteMarca(e)).toBe(false);
  });

  it('cada estado tiene etiqueta de texto (no solo color)', () => {
    for (const e of ESTADOS_PARTICIPACION) expect(etiquetaEstado(e).length).toBeGreaterThan(2);
  });
});
