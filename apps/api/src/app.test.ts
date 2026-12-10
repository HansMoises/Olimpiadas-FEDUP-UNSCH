import { describe, expect, it } from 'vitest';
import { PanelSchema, SaludSchema, YoSchema } from '@unsch/contracts';
import { crearApp, dependenciasPorDefecto, type Dependencias } from './app';
import { reposEnMemoria } from './adaptadores/memoria';
import { verificadorDesarrollo } from './adaptadores/access';

const fijo = new Date('2027-01-01T15:00:00.000Z');
const env = { APP_ENV: 'local' } as unknown as Env;

function montar() {
  const mem = reposEnMemoria({
    usuarios: [
      { id: 'u-admin', correo: 'admin@unsch.edu.pe', nombre: 'Admin', activo: true },
      { id: 'u-reg', correo: 'registra@unsch.edu.pe', nombre: null, activo: true },
      { id: 'u-sin', correo: 'sinrol@unsch.edu.pe', nombre: null, activo: true },
    ],
    asignaciones: [
      {
        id: 'a-1',
        usuarioId: 'u-admin',
        rol: 'ADMIN',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
      {
        id: 'a-2',
        usuarioId: 'u-reg',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
  });
  let n = 0;
  const deps: Dependencias = {
    ahora: () => fijo,
    generarId: () => `id-${++n}`,
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => null,
  };
  const app = crearApp(deps);
  const pedir = (ruta: string, init: RequestInit & { como?: string } = {}) => {
    const headers = new Headers(init.headers);
    if (init.como) headers.set('X-Dev-Usuario', init.como);
    return app.request(`/api/v1${ruta}`, { ...init, headers }, env);
  };
  return { mem, pedir };
}

const clave = () => crypto.randomUUID();
const otorgar = { rol: 'VALIDADOR', alcance: { tipo: 'GLOBAL' }, motivo: 'Comisión de validación' };

describe('API pública', () => {
  it('GET /health cumple el contrato', async () => {
    const app = crearApp({ ...dependenciasPorDefecto, ahora: () => fijo });
    const res = await app.request('/api/v1/health', {}, env);
    expect(SaludSchema.parse(await res.json()).instante).toBe(fijo.toISOString());
  });
});

describe('Identidad (CA1, CA6)', () => {
  it('cabeceras de seguridad en todas las respuestas (RNF-006)', async () => {
    const { pedir } = montar();
    for (const ruta of ['/health', '/admin/yo']) {
      const r = await pedir(ruta);
      expect(r.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
      expect(r.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
      expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(r.headers.get('X-Frame-Options')).toBe('DENY');
      expect(r.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    }
  });

  it('401 sin identidad, 403 sin roles', async () => {
    const { pedir } = montar();
    expect((await pedir('/admin/yo')).status).toBe(401);
    expect((await pedir('/admin/yo', { como: 'desconocido@x.pe' })).status).toBe(403);
    expect((await pedir('/admin/yo', { como: 'sinrol@unsch.edu.pe' })).status).toBe(403);
  });

  it('GET /yo devuelve identidad y roles', async () => {
    const { pedir } = montar();
    const yo = YoSchema.parse(
      await (await pedir('/admin/yo', { como: 'ADMIN@unsch.edu.pe' })).json(),
    );
    expect(yo.asignaciones.map((a) => a.rol)).toEqual(['ADMIN']);
  });

  it('falla cerrada: sin verificador configurado responde 503', async () => {
    const app = crearApp({ ...dependenciasPorDefecto, verificador: () => null });
    const res = await app.request(
      '/api/v1/admin/yo',
      { headers: { 'X-Dev-Usuario': 'admin@unsch.edu.pe' } },
      env,
    );
    expect(res.status).toBe(503);
  });

  it('el atajo X-Dev-Usuario no existe fuera de local (CA2)', () => {
    for (const APP_ENV of ['staging', 'production']) {
      const v = dependenciasPorDefecto.verificador({ APP_ENV } as unknown as Env);
      expect(v, APP_ENV).toBeNull();
    }
  });

  it('solo ADMIN ve la auditoría', async () => {
    const { pedir } = montar();
    expect((await pedir('/admin/auditoria', { como: 'registra@unsch.edu.pe' })).status).toBe(403);
    expect((await pedir('/admin/auditoria', { como: 'admin@unsch.edu.pe' })).status).toBe(200);
  });

  it('el panel cumple el contrato y marca datos demostrativos', async () => {
    const { pedir } = montar();
    const panel = PanelSchema.parse(
      await (await pedir('/admin/panel', { como: 'registra@unsch.edu.pe' })).json(),
    );
    expect(panel.demostrativo).toBe(true);
  });
});

describe('Roles, auditoría e idempotencia (CA4, CA5)', () => {
  const post = (
    pedir: ReturnType<typeof montar>['pedir'],
    k: string,
    cuerpo: unknown,
    como = 'admin@unsch.edu.pe',
  ) =>
    pedir('/admin/usuarios/u-sin/roles', {
      method: 'POST',
      como,
      headers: { 'Idempotency-Key': k, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });

  it('otorgar un rol lo audita con antes/después y motivo', async () => {
    const { pedir, mem } = montar();
    const res = await post(pedir, clave(), otorgar);
    expect(res.status).toBe(201);
    expect(mem.auditoria).toHaveLength(1);
    expect(mem.auditoria[0]).toMatchObject({
      accion: 'ROL_OTORGADO',
      usuarioId: 'u-admin',
      antes: null,
      motivo: 'Comisión de validación',
    });
    expect((await pedir('/admin/yo', { como: 'sinrol@unsch.edu.pe' })).status).toBe(200);
  });

  it('repetir la misma clave no duplica y devuelve la misma respuesta', async () => {
    const { pedir, mem } = montar();
    const k = clave();
    const r1 = await post(pedir, k, otorgar);
    const r2 = await post(pedir, k, otorgar);
    expect(r2.status).toBe(201);
    expect(r2.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await r2.json()).toEqual(await r1.json());
    expect(mem.auditoria).toHaveLength(1);
  });

  it('la misma clave con otro cuerpo es un conflicto (409)', async () => {
    const { pedir } = montar();
    const k = clave();
    await post(pedir, k, otorgar);
    expect(
      (
        await post(pedir, k, {
          ...otorgar,
          rol: 'DELEGADO',
          alcance: { tipo: 'ESCUELA', escuelaId: 'is' },
        })
      ).status,
    ).toBe(409);
  });

  it('exige Idempotency-Key, permiso y datos válidos', async () => {
    const { pedir } = montar();
    expect((await post(pedir, 'no-uuid', otorgar)).status).toBe(400);
    expect((await post(pedir, clave(), otorgar, 'registra@unsch.edu.pe')).status).toBe(403);
    expect((await post(pedir, clave(), { ...otorgar, motivo: '' })).status).toBe(400);
  });

  it('revocar exige motivo, se audita y el admin no puede quitarse ADMIN', async () => {
    const { pedir, mem } = montar();
    const del = (ruta: string, cuerpo: unknown) =>
      pedir(ruta, {
        method: 'DELETE',
        como: 'admin@unsch.edu.pe',
        headers: { 'Idempotency-Key': clave(), 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
    expect((await del('/admin/usuarios/u-reg/roles/a-2', {})).status).toBe(400);
    expect((await del('/admin/usuarios/u-reg/roles/a-2', { motivo: 'Fin de turno' })).status).toBe(
      200,
    );
    expect(mem.asignaciones.get('a-2')?.revocadaEn).toBe(fijo.toISOString());
    expect(mem.auditoria.at(-1)).toMatchObject({ accion: 'ROL_REVOCADO', despues: null });
    expect((await pedir('/admin/yo', { como: 'registra@unsch.edu.pe' })).status).toBe(403);
    expect((await del('/admin/usuarios/u-admin/roles/a-1', { motivo: 'Prueba' })).status).toBe(422);
  });
});
