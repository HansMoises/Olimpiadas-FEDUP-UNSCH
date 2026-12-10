import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema, FixtureSchema, ManifiestoSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { AlmacenInstantaneas } from '../aplicacion/puertos';

const env = { APP_ENV: 'local' } as unknown as Env;
const escuelas = ['ag', 'de', 'ec', 'ic', 'is', 'mh'].map((id) => ({
  id,
  nombre: id.toUpperCase(),
}));

function montar() {
  const archivos = new Map<string, string>();
  const almacen: AlmacenInstantaneas = {
    async guardar(clave, cuerpo) {
      archivos.set(clave, cuerpo);
    },
    async leer(clave) {
      const c = archivos.get(clave);
      return c ? { cuerpo: c, etag: '"x"' } : null;
    },
  };
  const mem = reposEnMemoria({
    usuarios: [
      { id: 'u-org', correo: 'org@x.pe', nombre: null, activo: true },
      { id: 'u-del', correo: 'del@x.pe', nombre: null, activo: true },
    ],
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
        usuarioId: 'u-del',
        rol: 'DELEGADO',
        alcance: { tipo: 'ESCUELA', escuelaId: 'is' },
        revocadaEn: null,
      },
    ],
    programacion: {
      edicionEstado: 'ABIERTA',
      competencias: [
        { id: 'cmp-futsal-v', edicionId: 'ed-2027', tipo: 'COLECTIVA' },
        { id: 'cmp-natacion', edicionId: 'ed-2027', tipo: 'INDIVIDUAL' },
      ],
      escuelas,
      sedes: [
        { id: 'sede-a', nombre: 'Sede A' },
        { id: 'sede-b', nombre: 'Sede B' },
      ],
    },
  });
  let n = 0;
  const deps: Dependencias = {
    ahora: () => new Date('2027-01-01T15:00:00Z'),
    generarId: () => `id-${++n}`,
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => almacen,
  };
  const app = crearApp(deps);
  const pedir = (metodo: string, ruta: string, cuerpo?: unknown, como = 'org@x.pe') =>
    app.request(
      `/api/v1${ruta}`,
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
  return { mem, pedir, archivos };
}

async function sortear(pedir: ReturnType<typeof montar>['pedir']) {
  await pedir('PUT', '/admin/competencias/cmp-futsal-v/participantes', {
    escuelaIds: escuelas.map((e) => e.id),
    motivo: 'Inscripción de equipos',
  });
  return pedir('POST', '/admin/competencias/cmp-futsal-v/sorteo', {
    numeroGrupos: 2,
    semilla: 'acta-2027-001',
    motivo: 'Sorteo público',
  });
}

describe('Participantes y sorteo (CA1, CA4)', () => {
  it('sortea en 2 grupos con fixture completo (2 × 3 partidos)', async () => {
    const { pedir } = montar();
    expect((await sortear(pedir)).status).toBe(201);
    const fx = FixtureSchema.parse(
      await (await pedir('GET', '/admin/competencias/cmp-futsal-v/fixture')).json(),
    );
    expect(fx.grupos.map((g) => g.escuelas.length)).toEqual([3, 3]);
    expect(fx.encuentros).toHaveLength(6);
    expect(fx.sorteo?.semilla).toBe('acta-2027-001');
  });

  it('no permite repetir el sorteo ni cambiar participantes después (409)', async () => {
    const { pedir } = montar();
    await sortear(pedir);
    expect(
      (
        await pedir('POST', '/admin/competencias/cmp-futsal-v/sorteo', {
          numeroGrupos: 2,
          semilla: 'otra',
          motivo: 'Repetir',
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await pedir('PUT', '/admin/competencias/cmp-futsal-v/participantes', {
          escuelaIds: ['ag', 'de'],
          motivo: 'Cambio',
        })
      ).status,
    ).toBe(409);
  });

  it('rechaza individuales, escuelas inexistentes y grupos imposibles', async () => {
    const { pedir } = montar();
    expect(
      (
        await pedir('PUT', '/admin/competencias/cmp-natacion/participantes', {
          escuelaIds: ['ag', 'de'],
          motivo: 'x x x',
        })
      ).status,
    ).toBe(422);
    expect(
      (
        await pedir('PUT', '/admin/competencias/cmp-futsal-v/participantes', {
          escuelaIds: ['ag', 'zz'],
          motivo: 'x x x',
        })
      ).status,
    ).toBe(422);
    await pedir('PUT', '/admin/competencias/cmp-futsal-v/participantes', {
      escuelaIds: ['ag', 'de', 'ec'],
      motivo: 'x x x',
    });
    expect(
      (
        await pedir('POST', '/admin/competencias/cmp-futsal-v/sorteo', {
          numeroGrupos: 2,
          semilla: 's',
          motivo: 'x x x',
        })
      ).status,
    ).toBe(422);
  });

  it('un delegado no puede sortear (403)', async () => {
    const { pedir } = montar();
    expect(
      (
        await pedir(
          'POST',
          '/admin/competencias/cmp-futsal-v/sorteo',
          { numeroGrupos: 1, semilla: 's', motivo: 'x x x' },
          'del@x.pe',
        )
      ).status,
    ).toBe(403);
  });
});

describe('Programar y reprogramar (CA3)', () => {
  it('programa, detecta choques de sede y de escuela, y marca la reprogramación', async () => {
    const { pedir, mem } = montar();
    await sortear(pedir);
    const fx = FixtureSchema.parse(
      await (await pedir('GET', '/admin/competencias/cmp-futsal-v/fixture')).json(),
    );
    const [e1, e2] = fx.encuentros;
    const programar = (
      id: string,
      sedeId: string,
      inicioLima: string,
      motivo = 'Programación inicial',
    ) =>
      pedir('PATCH', `/admin/encuentros/${id}/programacion`, {
        sedeId,
        inicioLima,
        duracionMin: 60,
        motivo,
      });

    expect((await programar(e1!.id, 'sede-a', '2027-05-10T15:00')).status).toBe(200);
    const choqueSede = await programar(e2!.id, 'sede-a', '2027-05-10T15:30');
    expect(choqueSede.status).toBe(409);
    expect(((await choqueSede.json()) as { conflictos: unknown[] }).conflictos).toContainEqual({
      tipo: 'SEDE',
      encuentroId: e1!.id,
    });

    const r = await programar(e1!.id, 'sede-b', '2027-05-10T18:00', 'Lluvia en la sede A');
    expect(await r.json()).toMatchObject({
      estado: 'REPROGRAMADO',
      inicio: '2027-05-10T23:00:00.000Z',
      motivoReprogramacion: 'Lluvia en la sede A',
    });
    expect(mem.auditoria.at(-1)).toMatchObject({ accion: 'ENCUENTRO_REPROGRAMADO' });
  });
});

describe('Publicación (CA5) y lectura pública', () => {
  it('publica v1 y v2, el manifiesto apunta a la última y el JSON no tiene datos de usuarios', async () => {
    const { pedir, archivos } = montar();
    await sortear(pedir);
    expect(
      (await pedir('POST', '/admin/publicaciones/ed-2027', { motivo: 'Primera publicación' }))
        .status,
    ).toBe(201);
    const r2 = await pedir('POST', '/admin/publicaciones/ed-2027', { motivo: 'Segunda' });
    expect(await r2.json()).toMatchObject({ version: 2, archivo: 'datos.v2.json', encuentros: 6 });

    const manifiesto = ManifiestoSchema.parse(JSON.parse(archivos.get('ed-2027/manifest.json')!));
    expect(manifiesto.version).toBe(2);
    const datosTexto = archivos.get('ed-2027/datos.v2.json')!;
    expect(DatosPublicosSchema.parse(JSON.parse(datosTexto)).encuentros).toHaveLength(6);
    expect(datosTexto).not.toMatch(/@|u-org|correo/);

    const pub = await pedir('GET', '/publico/ed-2027/manifest.json');
    expect(pub.status).toBe(200);
    expect(pub.headers.get('Cache-Control')).toBe('public, max-age=15');
    expect((await pedir('GET', '/publico/ed-2027/secreto.txt')).status).toBe(404);
    expect((await pedir('GET', '/publico/ed-2027/datos.v9.json')).status).toBe(404);
  });
});

describe('Sedes (Sprint 13, PV-06)', () => {
  it('la organización crea una sede y el nombre es único', async () => {
    const { pedir } = montar();
    const r = await pedir('POST', '/admin/sedes', {
      nombre: 'Coliseo Universitario',
      direccion: null,
      motivo: 'Sede oficial',
    });
    expect(r.status).toBe(201);
    expect(
      (
        await pedir('POST', '/admin/sedes', {
          nombre: 'Coliseo Universitario',
          direccion: null,
          motivo: 'Repetida',
        })
      ).status,
    ).toBe(409);
    const lista = (await (await pedir('GET', '/admin/sedes')).json()) as { nombre: string }[];
    expect(lista.map((s) => s.nombre)).toContain('Coliseo Universitario');
  });
});

describe('Correcciones de configuración (observaciones del solicitante, 2026-12-10)', () => {
  it('editar y eliminar una sede; no se elimina si tiene partidos', async () => {
    const { pedir, mem } = montar();
    const nueva = (await (
      await pedir('POST', '/admin/sedes', {
        nombre: 'Colisio mal escrito',
        direccion: null,
        motivo: 'Alta',
      })
    ).json()) as { id: string };
    const r = await pedir('PATCH', `/admin/sedes/${nueva.id}`, {
      nombre: 'Coliseo Universitario',
      motivo: 'Corregir nombre',
    });
    expect(await r.json()).toMatchObject({ nombre: 'Coliseo Universitario' });
    expect(
      (await pedir('PATCH', `/admin/sedes/${nueva.id}`, { nombre: 'Sede A', motivo: 'Duplicada' }))
        .status,
    ).toBe(409);
    expect((await pedir('DELETE', `/admin/sedes/${nueva.id}`, { motivo: 'Sobra' })).status).toBe(
      200,
    );

    await sortear(pedir);
    const fx = (await (await pedir('GET', '/admin/competencias/cmp-futsal-v/fixture')).json()) as {
      encuentros: { id: string }[];
    };
    await pedir('PATCH', `/admin/encuentros/${fx.encuentros[0]!.id}/programacion`, {
      sedeId: 'sede-a',
      inicioLima: '2027-05-10T09:00',
      duracionMin: 60,
      motivo: 'Prog',
    });
    const enUso = await pedir('DELETE', '/admin/sedes/sede-a', { motivo: 'Intento' });
    expect(enUso.status).toBe(409);
    expect(await enUso.json()).toMatchObject({ error: 'sede_en_uso' });
    expect(mem.auditoria.map((a) => a.accion)).toEqual(
      expect.arrayContaining(['SEDE_ACTUALIZADA', 'SEDE_ELIMINADA']),
    );
  });

  it('anular el sorteo (auditado con la semilla anterior) y repetirlo con otro número de grupos', async () => {
    const { pedir, mem } = montar();
    await sortear(pedir);
    expect((await pedir('DELETE', '/admin/competencias/cmp-futsal-v/sorteo', {})).status).toBe(400);
    const r = await pedir('DELETE', '/admin/competencias/cmp-futsal-v/sorteo', {
      motivo: 'Eran 3 grupos, no 2',
    });
    expect(await r.json()).toMatchObject({ anulado: true, encuentrosEliminados: 6 });
    const vacio = (await (
      await pedir('GET', '/admin/competencias/cmp-futsal-v/fixture')
    ).json()) as { sorteo: unknown; encuentros: unknown[] };
    expect(vacio).toMatchObject({ sorteo: null, encuentros: [] });
    const auditoria = mem.auditoria.find((a) => a.accion === 'SORTEO_ANULADO')!;
    expect(JSON.stringify(auditoria.antes)).toContain('acta-2027-001');

    const otro = await pedir('POST', '/admin/competencias/cmp-futsal-v/sorteo', {
      numeroGrupos: 3,
      semilla: 'acta-2027-002',
      motivo: 'Sorteo corregido',
    });
    expect(otro.status).toBe(201);
    const fx = (await (await pedir('GET', '/admin/competencias/cmp-futsal-v/fixture')).json()) as {
      grupos: unknown[];
    };
    expect(fx.grupos).toHaveLength(3);
  });
});
