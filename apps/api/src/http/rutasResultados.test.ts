import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema, FixtureSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { AlmacenInstantaneas } from '../aplicacion/puertos';

const env = { APP_ENV: 'local' } as unknown as Env;
const desempates = ['PUNTOS', 'DIFERENCIA', 'A_FAVOR', 'ENFRENTAMIENTO_DIRECTO'] as (
  'PUNTOS' | 'DIFERENCIA' | 'A_FAVOR' | 'ENFRENTAMIENTO_DIRECTO'
)[];

function montar() {
  const archivos = new Map<string, string>();
  const almacen: AlmacenInstantaneas = {
    async guardar(k, v) {
      archivos.set(k, v);
    },
    async leer(k) {
      const v = archivos.get(k);
      return v ? { cuerpo: v, etag: '"e"' } : null;
    },
  };
  const usuarios = ['org', 'reg', 'val', 'regnat'].map((u) => ({
    id: `u-${u}`,
    correo: `${u}@x.pe`,
    nombre: null,
    activo: true,
  }));
  const mem = reposEnMemoria({
    usuarios,
    asignaciones: [
      { id: 'a1', usuarioId: 'u-org', rol: 'ADMIN', alcance: { tipo: 'GLOBAL' }, revocadaEn: null },
      {
        id: 'a2',
        usuarioId: 'u-reg',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
      {
        id: 'a3',
        usuarioId: 'u-val',
        rol: 'VALIDADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
      {
        id: 'a4',
        usuarioId: 'u-regnat',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'DISCIPLINA', disciplinaId: 'dis-natacion' },
        revocadaEn: null,
      },
    ],
    programacion: {
      edicionEstado: 'ABIERTA',
      competencias: [
        { id: 'cmp-voley', edicionId: 'ed-2027', tipo: 'COLECTIVA', disciplinaId: 'dis-voley' },
        { id: 'cmp-futsal', edicionId: 'ed-2027', tipo: 'COLECTIVA', disciplinaId: 'dis-futsal' },
      ],
      escuelas: ['a', 'b', 'c', 'd'].map((id) => ({ id, nombre: id.toUpperCase() })),
      sedes: [{ id: 'sede-a', nombre: 'Sede A' }],
      reglas: {
        'cmp-voley': {
          id: 'r-voley',
          formato: 'SETS',
          puntosVictoria: 2,
          puntosEmpate: 0,
          puntosDerrota: 1,
          permiteEmpate: false,
          desempates,
          estado: 'PROPUESTA',
        },
        'cmp-futsal': {
          id: 'r-futsal',
          formato: 'GOLES',
          puntosVictoria: 3,
          puntosEmpate: 1,
          puntosDerrota: 0,
          permiteEmpate: true,
          desempates,
          estado: 'PROPUESTA',
        },
      },
    },
  });
  let n = 0;
  const deps: Dependencias = {
    ahora: () => new Date('2027-05-10T21:00:00Z'),
    generarId: () => `id-${++n}`,
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => almacen,
  };
  const app = crearApp(deps);
  const pedir = (
    metodo: string,
    ruta: string,
    cuerpo: unknown,
    como: string,
    clave = crypto.randomUUID(),
  ) =>
    app.request(
      `/api/v1/admin${ruta}`,
      {
        method: metodo,
        headers: {
          'X-Dev-Usuario': `${como}@x.pe`,
          'Idempotency-Key': clave,
          'Content-Type': 'application/json',
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      },
      env,
    );
  return { mem, pedir, archivos };
}

/** Sortea la competencia en 1 grupo y programa todos sus encuentros. Devuelve los ids. */
async function preparar(pedir: ReturnType<typeof montar>['pedir'], comp: string) {
  await pedir(
    'PUT',
    `/competencias/${comp}/participantes`,
    { escuelaIds: ['a', 'b', 'c'], motivo: 'Equipos' },
    'org',
  );
  await pedir(
    'POST',
    `/competencias/${comp}/sorteo`,
    { numeroGrupos: 1, semilla: 's', motivo: 'Sorteo' },
    'org',
  );
  const fx = FixtureSchema.parse(
    await (await pedir('GET', `/competencias/${comp}/fixture`, undefined, 'org')).json(),
  );
  let h = 8;
  for (const e of fx.encuentros) {
    await pedir(
      'PATCH',
      `/encuentros/${e.id}/programacion`,
      {
        sedeId: 'sede-a',
        inicioLima: `2027-05-10T${String((h += 2)).padStart(2, '0')}:00`,
        duracionMin: 60,
        motivo: 'Prog',
      },
      'org',
    );
  }
  return fx.encuentros;
}

describe('Registro con marcador derivado (CA1, CA2)', () => {
  it('vóley 3–1 válido; set empatado o 2–2 en sets → 422', async () => {
    const { pedir } = montar();
    const [e] = await preparar(pedir, 'cmp-voley');
    expect(
      (
        await pedir(
          'POST',
          `/encuentros/${e!.id}/resultados`,
          { parciales: [[25, 25]], enviar: true },
          'reg',
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await pedir(
          'POST',
          `/encuentros/${e!.id}/resultados`,
          {
            parciales: [
              [25, 20],
              [20, 25],
            ],
            enviar: true,
          },
          'reg',
        )
      ).status,
    ).toBe(422);
    const r = await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      {
        parciales: [
          [25, 20],
          [23, 25],
          [25, 18],
          [25, 22],
        ],
        enviar: true,
      },
      'reg',
    );
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({
      estado: 'PENDIENTE',
      marcadorLocal: 3,
      marcadorVisitante: 1,
      ganador: 'LOCAL',
      registradoPor: 'reg@x.pe',
    });
  });

  it('futsal permite empate según la regla', async () => {
    const { pedir } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    const r = await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      {
        parciales: [
          [1, 1],
          [0, 0],
        ],
        enviar: true,
      },
      'reg',
    );
    expect(await r.json()).toMatchObject({ ganador: 'EMPATE' });
  });

  it('un registrador de otra disciplina no puede registrar (403)', async () => {
    const { pedir } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    expect(
      (
        await pedir(
          'POST',
          `/encuentros/${e!.id}/resultados`,
          { parciales: [[1, 0]], enviar: true },
          'regnat',
        )
      ).status,
    ).toBe(403);
  });
});

describe('Validación, publicación y tabla (CA3, CA4, CA5)', () => {
  it('el autor no valida; otro validador publica y la instantánea trae marcador y tabla', async () => {
    const { pedir, archivos, mem } = montar();
    const [e1, e2] = await preparar(pedir, 'cmp-futsal');
    const r1 = (await (
      await pedir(
        'POST',
        `/encuentros/${e1!.id}/resultados`,
        {
          parciales: [
            [2, 0],
            [1, 0],
          ],
          enviar: true,
        },
        'org',
      )
    ).json()) as { id: string };

    const propio = await pedir('POST', `/resultados/${r1.id}/validar`, {}, 'org');
    expect(propio.status).toBe(403);
    expect(await propio.json()).toMatchObject({ error: 'separacion_de_funciones' });

    const ok = await pedir('POST', `/resultados/${r1.id}/validar`, {}, 'val');
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ estado: 'PUBLICADO', publicacion: { version: 1 } });

    const datos = DatosPublicosSchema.parse(JSON.parse(archivos.get('ed-2027/datos.v1.json')!));
    const enc = datos.encuentros.find((x) => x.id === e1!.id)!;
    expect(enc).toMatchObject({ estado: 'FINALIZADO', marcador: { local: 3, visitante: 0 } });
    const tabla = datos.tablas.find((t) => t.competenciaId === 'cmp-futsal')!;
    expect(tabla.reglaEstado).toBe('PROPUESTA');
    expect(tabla.filas[0]).toMatchObject({
      escuelaId: enc.localId,
      puntos: 3,
      diferencia: 3,
      posicion: 1,
    });
    expect(datos.encuentros.find((x) => x.id === e2!.id)?.marcador).toBeNull();
    expect(mem.auditoria.map((a) => a.accion)).toEqual(
      expect.arrayContaining([
        'RESULTADO_ENVIADO',
        'RESULTADO_VALIDADO_Y_PUBLICADO',
        'INSTANTANEA_PUBLICADA',
      ]),
    );
  });

  it('rechazar exige motivo y deja registrar una nueva versión', async () => {
    const { pedir } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    const r = (await (
      await pedir(
        'POST',
        `/encuentros/${e!.id}/resultados`,
        { parciales: [[1, 0]], enviar: true },
        'reg',
      )
    ).json()) as { id: string };
    expect((await pedir('POST', `/resultados/${r.id}/rechazar`, {}, 'val')).status).toBe(400);
    expect(
      (await pedir('POST', `/resultados/${r.id}/rechazar`, { motivo: 'Faltó un gol' }, 'val'))
        .status,
    ).toBe(200);
    const v2 = await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      { parciales: [[2, 0]], enviar: true },
      'reg',
    );
    expect(await v2.json()).toMatchObject({ version: 2, estado: 'PENDIENTE' });
  });
});

describe('Corrección versionada (CA6) e idempotencia (CA7)', () => {
  it('corregir crea v2; al validarla, v1 queda CORREGIDO y se publica el nuevo marcador', async () => {
    const { pedir, archivos } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    const r1 = (await (
      await pedir(
        'POST',
        `/encuentros/${e!.id}/resultados`,
        { parciales: [[1, 0]], enviar: true },
        'reg',
      )
    ).json()) as { id: string };
    await pedir('POST', `/resultados/${r1.id}/validar`, {}, 'val');
    expect(
      (
        await pedir(
          'POST',
          `/encuentros/${e!.id}/resultados`,
          { parciales: [[2, 0]], enviar: true },
          'reg',
        )
      ).status,
    ).toBe(409);

    const r2 = (await (
      await pedir(
        'POST',
        `/resultados/${r1.id}/corregir`,
        { parciales: [[1, 1]], motivo: 'Gol anulado por el árbitro' },
        'org',
      )
    ).json()) as { id: string; version: number };
    expect(r2.version).toBe(2);
    await pedir('POST', `/resultados/${r2.id}/validar`, {}, 'val');
    const versiones = (await (
      await pedir('GET', `/encuentros/${e!.id}/resultados`, undefined, 'org')
    ).json()) as { estado: string }[];
    expect(versiones.map((v) => v.estado)).toEqual(['CORREGIDO', 'PUBLICADO']);
    const datos = DatosPublicosSchema.parse(JSON.parse(archivos.get('ed-2027/datos.v2.json')!));
    expect(datos.encuentros.find((x) => x.id === e!.id)?.marcador).toMatchObject({
      local: 1,
      visitante: 1,
    });
  });

  it('repetir la clave al registrar no duplica la versión', async () => {
    const { pedir, mem } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    const k = crypto.randomUUID();
    await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      { parciales: [[1, 0]], enviar: true },
      'reg',
      k,
    );
    const r = await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      { parciales: [[1, 0]], enviar: true },
      'reg',
      k,
    );
    expect(r.headers.get('Idempotent-Replayed')).toBe('true');
    expect(mem.auditoria.filter((a) => a.accion === 'RESULTADO_ENVIADO')).toHaveLength(1);
  });
});

describe('Anulación de sorteo con resultados', () => {
  it('no se anula si un partido de grupos ya tiene resultado registrado', async () => {
    const { pedir } = montar();
    const [e] = await preparar(pedir, 'cmp-futsal');
    await pedir(
      'POST',
      `/encuentros/${e!.id}/resultados`,
      { parciales: [[1, 0]], enviar: true },
      'reg',
    );
    const r = await pedir(
      'DELETE',
      '/competencias/cmp-futsal/sorteo',
      { motivo: 'Intento tardío' },
      'org',
    );
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ error: 'con_resultados' });
  });
});
