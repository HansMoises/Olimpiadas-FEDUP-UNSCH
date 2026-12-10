import { describe, expect, it } from 'vitest';
import { OperacionSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import { clienteAnaliticas } from '../adaptadores/analiticas';
import { medir, rangoDiaLima } from '../aplicacion/operacion';

const env = { APP_ENV: 'local' } as unknown as Env;

function montar(analiticas?: Dependencias['analiticas']) {
  const mem = reposEnMemoria({
    usuarios: [{ id: 'u', correo: 'org@x.pe', nombre: null, activo: true }],
    asignaciones: [
      {
        id: 'a',
        usuarioId: 'u',
        rol: 'ORGANIZADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
  });
  const deps: Dependencias = {
    ahora: () => new Date('2027-05-10T21:30:00Z'),
    generarId: () => crypto.randomUUID(),
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => null,
    ...(analiticas ? { analiticas } : {}),
  };
  const app = crearApp(deps);
  return () =>
    app.request('/api/v1/admin/operacion', { headers: { 'X-Dev-Usuario': 'org@x.pe' } }, env);
}

describe('Umbrales (CA6)', () => {
  it('clasifica 50/75/90 % y calcula el día de Lima en UTC', () => {
    expect(medir(49_999, 100_000).nivel).toBe('NORMAL');
    expect(medir(50_000, 100_000)).toMatchObject({ porcentaje: 50, nivel: 'AVISO' });
    expect(medir(75_000, 100_000).nivel).toBe('ALERTA');
    expect(medir(90_000, 100_000).nivel).toBe('CRITICO');
    expect(rangoDiaLima('2027-05-10')).toEqual({
      desde: '2027-05-10T05:00:00.000Z',
      hasta: '2027-05-11T05:00:00.000Z',
    });
  });
});

describe('GET /admin/operacion', () => {
  it('sin token devuelve cuotas null con el motivo', async () => {
    const r = OperacionSchema.parse(await (await montar()()).json());
    expect(r).toMatchObject({
      cuotas: null,
      motivoSinCuotas: 'sin_token',
      hoy: { fechaLima: '2027-05-10' },
    });
  });

  it('con analíticas calcula porcentajes; si fallan, lo informa', async () => {
    const falsoFetch = (async () =>
      new Response(
        JSON.stringify({
          data: {
            viewer: {
              accounts: [
                {
                  workersInvocationsAdaptive: [
                    { sum: { requests: 60_000 } },
                    { sum: { requests: 20_000 } },
                  ],
                  d1AnalyticsAdaptiveGroups: [
                    { sum: { rowsRead: 1_000_000, rowsWritten: 95_000 } },
                  ],
                },
              ],
            },
          },
          errors: null,
        }),
      )) as unknown as typeof fetch;
    const r = OperacionSchema.parse(
      await (await montar(() => clienteAnaliticas('t', 'cuenta', falsoFetch))()).json(),
    );
    expect(r.cuotas).toMatchObject({
      diaUtc: '2027-05-10',
      workersSolicitudes: { uso: 80_000, porcentaje: 80, nivel: 'ALERTA' },
      d1FilasLeidas: { porcentaje: 20, nivel: 'NORMAL' },
      d1FilasEscritas: { porcentaje: 95, nivel: 'CRITICO' },
    });
    const caido = (async () => new Response('x', { status: 500 })) as unknown as typeof fetch;
    const r2 = OperacionSchema.parse(
      await (await montar(() => clienteAnaliticas('t', 'c', caido))()).json(),
    );
    expect(r2).toMatchObject({ cuotas: null, motivoSinCuotas: 'analiticas_no_disponibles' });
  });
});
