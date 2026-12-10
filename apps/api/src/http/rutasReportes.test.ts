import { describe, expect, it } from 'vitest';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';

const env = { APP_ENV: 'local' } as unknown as Env;

function montar() {
  const mem = reposEnMemoria({
    usuarios: ['org', 'reg'].map((u) => ({
      id: `u-${u}`,
      correo: `${u}@x.pe`,
      nombre: null,
      activo: true,
    })),
    asignaciones: [
      {
        id: 'a1',
        usuarioId: 'u-org',
        rol: 'ORGANIZADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
      {
        id: 'a2',
        usuarioId: 'u-reg',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
  });
  const deps: Dependencias = {
    ahora: () => new Date('2027-05-11T03:00:00Z'), // 10/05 22:00 en Lima
    generarId: () => 'abcdef12-3456-7890-abcd-ef1234567890',
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => null,
  };
  const app = crearApp(deps);
  const pedir = (cuerpo: unknown, como: string, clave = crypto.randomUUID()) =>
    app.request(
      '/api/v1/admin/reportes/emisiones',
      {
        method: 'POST',
        headers: {
          'X-Dev-Usuario': `${como}@x.pe`,
          'Idempotency-Key': clave,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cuerpo),
      },
      env,
    );
  return { mem, pedir };
}
const cuerpo = {
  reporteId: 'medallero',
  titulo: 'Medallero',
  formato: 'pdf',
  tipo: 'OFICIAL',
  filtros: [],
  versionDatos: 7,
};

describe('Emisión de reportes (CA6)', () => {
  it('asigna código con la fecha de Lima, devuelve el responsable y audita', async () => {
    const { pedir, mem } = montar();
    const r = await pedir(cuerpo, 'org');
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({
      codigo: 'REP-20270510-abcdef',
      emisor: 'org@x.pe',
      emitidoEn: '2027-05-11T03:00:00.000Z',
    });
    expect(mem.auditoria.at(-1)).toMatchObject({
      accion: 'REPORTE_EMITIDO',
      entidadId: 'REP-20270510-abcdef',
    });
  });

  it('sin reporte.generar → 403; datos inválidos → 400; la clave repetida no duplica', async () => {
    const { pedir, mem } = montar();
    expect((await pedir(cuerpo, 'reg')).status).toBe(403);
    expect((await pedir({ ...cuerpo, formato: 'xls' }, 'org')).status).toBe(400);
    const k = crypto.randomUUID();
    await pedir(cuerpo, 'org', k);
    await pedir(cuerpo, 'org', k);
    expect(mem.auditoria.filter((a) => a.accion === 'REPORTE_EMITIDO')).toHaveLength(1);
  });
});
