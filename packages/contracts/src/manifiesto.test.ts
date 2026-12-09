import { describe, expect, it } from 'vitest';
import { ManifiestoSchema } from './manifiesto';

describe('ManifiestoSchema', () => {
  const valido = {
    edicion: '2027',
    version: 142,
    publicadoEn: '2027-01-01T15:00:00.000Z',
    archivo: 'datos.v142.json',
    demostrativo: true,
  };

  it('acepta un manifiesto válido', () => {
    expect(ManifiestoSchema.parse(valido)).toEqual(valido);
  });

  it('rechaza versiones no enteras y archivos fuera del patrón', () => {
    expect(ManifiestoSchema.safeParse({ ...valido, version: 1.5 }).success).toBe(false);
    expect(ManifiestoSchema.safeParse({ ...valido, archivo: '../secreto.json' }).success).toBe(
      false,
    );
  });
});
