import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema } from '@unsch/contracts';
import {
  ESPERA_MAX_MS,
  esperaTrasError,
  haceCuanto,
  intervaloConsulta,
  INTERVALO_REPOSO_MS,
  INTERVALO_VIVO_MS,
} from './sondeo';

const ahora = Date.parse('2027-05-10T15:00:00Z');
const datos = (estado: string, inicio: string | null) =>
  DatosPublicosSchema.parse({
    version: 1,
    publicadoEn: '2027-05-10T14:00:00.000Z',
    demostrativo: true,
    edicion: { numero: 18, anio: 2027, nombre: 'x', fechaInicio: null, fechaFin: null },
    jornadas: [],
    escuelas: [],
    sedes: [],
    competencias: [],
    encuentros: [
      {
        id: 'e',
        competenciaId: 'c',
        grupo: null,
        ronda: 1,
        localId: 'a',
        visitanteId: 'b',
        sedeId: null,
        inicio,
        duracionMin: 60,
        estado,
      },
    ],
  });

describe('Intervalo adaptativo (CA2)', () => {
  it('30 s con encuentros en curso o próximos; 2 min sin actividad', () => {
    expect(intervaloConsulta(datos('EN_CURSO', null), ahora)).toBe(INTERVALO_VIVO_MS);
    expect(intervaloConsulta(datos('PROGRAMADO', '2027-05-10T16:30:00.000Z'), ahora)).toBe(
      INTERVALO_VIVO_MS,
    );
    expect(intervaloConsulta(datos('PROGRAMADO', '2027-05-11T16:30:00.000Z'), ahora)).toBe(
      INTERVALO_REPOSO_MS,
    );
    expect(intervaloConsulta(datos('FINALIZADO', '2027-05-10T14:30:00.000Z'), ahora)).toBe(
      INTERVALO_REPOSO_MS,
    );
    expect(intervaloConsulta(null, ahora)).toBe(INTERVALO_REPOSO_MS);
  });

  it('la espera crece exponencialmente con jitter y se limita a 10 min', () => {
    expect(esperaTrasError(1, () => 0.5)).toBe(30_000);
    expect(esperaTrasError(3, () => 0.5)).toBe(120_000);
    expect(esperaTrasError(20, () => 0.5)).toBe(ESPERA_MAX_MS);
    expect(esperaTrasError(1, () => 0)).toBe(24_000);
    expect(esperaTrasError(1, () => 1)).toBe(36_000);
  });

  it('formatea la antigüedad', () => {
    expect(haceCuanto(new Date(ahora - 12_000), ahora)).toBe('hace 12 s');
    expect(haceCuanto(new Date(ahora - 180_000), ahora)).toBe('hace 3 min');
    expect(haceCuanto(new Date(ahora - 7_200_000), ahora)).toBe('hace 2 h');
  });
});
