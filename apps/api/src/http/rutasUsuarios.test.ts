import { describe, expect, it } from 'vitest';
import { UsuarioAdminSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';

const env = { APP_ENV: 'local' } as unknown as Env;

function montar() {
  const mem = reposEnMemoria({
    usuarios: [
      { id: 'u-adm', correo: 'adm@x.pe', nombre: null, activo: true },
      { id: 'u-org', correo: 'org@x.pe', nombre: null, activo: true },
    ],
    asignaciones: [
      { id: 'a1', usuarioId: 'u-adm', rol: 'ADMIN', alcance: { tipo: 'GLOBAL' }, revocadaEn: null },
      {
        id: 'a2',
        usuarioId: 'u-org',
        rol: 'ORGANIZADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
  });
  const deps: Dependencias = {
    ahora: () => new Date('2027-05-10T21:00:00Z'),
    generarId: () => crypto.randomUUID(),
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => null,
  };
  const app = crearApp(deps);
  const pedir = (metodo: string, ruta: string, cuerpo: unknown, como: string) =>
    app.request(
      `/api/v1/admin${ruta}`,
      {
        method: metodo,
        headers: {
          'X-Dev-Usuario': como,
          'Idempotency-Key': crypto.randomUUID(),
          'Content-Type': 'application/json',
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      },
      env,
    );
  return { mem, pedir };
}
const delegado = {
  correo: '  Delegada.Civil@UNSCH.edu.pe ',
  nombre: 'Delegada de Civil',
  rol: 'DELEGADO',
  alcance: { tipo: 'ESCUELA', escuelaId: 'esc-civil' },
  motivo: 'Delegada 2027',
};

describe('Usuarios y roles (CA8)', () => {
  it('el ADMIN crea una cuenta con su primer rol; el correo se normaliza y es único', async () => {
    const { pedir, mem } = montar();
    const r = await pedir('POST', '/usuarios', delegado, 'adm@x.pe');
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({
      correo: 'delegada.civil@unsch.edu.pe',
      asignaciones: [{ rol: 'DELEGADO', alcance: { tipo: 'ESCUELA', escuelaId: 'esc-civil' } }],
    });
    expect((await pedir('POST', '/usuarios', delegado, 'adm@x.pe')).status).toBe(409);
    const lista = UsuarioAdminSchema.array().parse(
      await (await pedir('GET', '/usuarios', undefined, 'adm@x.pe')).json(),
    );
    expect(lista.map((u) => u.correo)).toContain('delegada.civil@unsch.edu.pe');
    expect(mem.auditoria.at(-1)).toMatchObject({ accion: 'USUARIO_CREADO' });
    // La nueva cuenta ya puede entrar con su rol.
    expect((await pedir('GET', '/yo', undefined, 'delegada.civil@unsch.edu.pe')).status).toBe(200);
  });

  it('un organizador no gestiona usuarios (403)', async () => {
    const { pedir } = montar();
    expect((await pedir('GET', '/usuarios', undefined, 'org@x.pe')).status).toBe(403);
    expect((await pedir('POST', '/usuarios', delegado, 'org@x.pe')).status).toBe(403);
  });
});
