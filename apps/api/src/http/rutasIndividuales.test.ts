import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema, HojasPruebaSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { AlmacenInstantaneas, PruebaContexto } from '../aplicacion/puertos';

const env = { APP_ENV: 'local' } as unknown as Env;
const base = { competenciaId: 'cmp', edicionId: 'ed-2027', edicionEstado: 'ABIERTA' as const };
const pruebas: PruebaContexto[] = [
  {
    ...base,
    id: 'p-50l',
    nombre: '50 m libre',
    competencia: 'Natación',
    disciplinaId: 'dis-natacion',
    tipoEncuentro: 'SERIE',
    tipoMarca: 'TIEMPO',
  },
  {
    ...base,
    id: 'p-largo',
    nombre: 'Salto largo',
    competencia: 'Atletismo',
    disciplinaId: 'dis-atletismo',
    tipoEncuentro: 'SERIE',
    tipoMarca: 'DISTANCIA',
  },
  {
    ...base,
    id: 'p-kata',
    nombre: '-60 kg',
    competencia: 'Karate',
    disciplinaId: 'dis-karate',
    tipoEncuentro: 'COMBATE',
    tipoMarca: 'PUNTOS',
  },
];
const escuelas = ['a', 'b', 'c', 'd'].map((id) => ({ id, nombre: `Escuela ${id.toUpperCase()}` }));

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
  const mem = reposEnMemoria({
    usuarios: ['org', 'reg', 'val', 'regfut'].map((u) => ({
      id: `u-${u}`,
      correo: `${u}@x.pe`,
      nombre: null,
      activo: true,
    })),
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
        usuarioId: 'u-regfut',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'DISCIPLINA', disciplinaId: 'dis-futsal' },
        revocadaEn: null,
      },
    ],
    programacion: {
      edicionEstado: 'ABIERTA',
      competencias: [],
      escuelas,
      sedes: [{ id: 'sede-a', nombre: 'Piscina demo' }],
    },
    individuales: { pruebas, escuelas },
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

/** Crea una hoja con las escuelas dadas y devuelve sus participantes en orden de carril. */
async function hoja(
  pedir: ReturnType<typeof montar>['pedir'],
  pruebaId: string,
  escuelasIds: string[],
) {
  const h = (await (
    await pedir(
      'POST',
      `/pruebas/${pruebaId}/hojas`,
      {
        ronda: 'FINAL',
        numero: 1,
        sedeId: 'sede-a',
        inicioLima: '2027-05-10T10:00',
        motivo: 'Final',
      },
      'org',
    )
  ).json()) as { id: string };
  const r = await pedir(
    'PUT',
    `/hojas/${h.id}/entradas`,
    {
      entradas: escuelasIds.map((escuelaId, i) => ({ escuelaId, carril: i + 1 })),
      motivo: 'Entradas',
    },
    'org',
  );
  expect(r.status).toBe(200);
  const lista = HojasPruebaSchema.parse(
    await (await pedir('GET', `/pruebas/${pruebaId}/hojas`, undefined, 'org')).json(),
  );
  return {
    id: h.id,
    p: lista.hojas.find((x) => x.id === h.id)!.entradas.map((e) => e.participanteId),
    lista,
  };
}

describe('Hojas y participantes demostrativos', () => {
  it('genera etiquetas sin datos personales y numera por escuela', async () => {
    const { pedir } = montar();
    const { lista } = await hoja(pedir, 'p-50l', ['a', 'b', 'a']);
    expect(lista.hojas[0]!.entradas.map((e) => [e.escuelaId, e.etiqueta])).toEqual([
      ['a', 'Deportista demostrativo 1'],
      ['b', 'Deportista demostrativo 1'],
      ['a', 'Deportista demostrativo 2'],
    ]);
    expect(lista.prueba).toMatchObject({ formato: 'MARCA', tipoMarca: 'TIEMPO' });
  });

  it('un combate exige dos esquinas', async () => {
    const { pedir } = montar();
    const h = (await (
      await pedir(
        'POST',
        '/pruebas/p-kata/hojas',
        { ronda: 'UNICA', numero: 1, motivo: 'Combate' },
        'org',
      )
    ).json()) as { id: string };
    const r = await pedir(
      'PUT',
      `/hojas/${h.id}/entradas`,
      {
        entradas: [
          { escuelaId: 'a', carril: 1 },
          { escuelaId: 'b', carril: 2 },
          { escuelaId: 'c', carril: 3 },
        ],
        motivo: 'Mal',
      },
      'org',
    );
    expect(r.status).toBe(422);
  });
});

describe('Registro de marcas (CA1–CA3)', () => {
  it('natación: clasifica por tiempo y DQ al final; estado incoherente → 422', async () => {
    const { pedir } = montar();
    const { id, p } = await hoja(pedir, 'p-50l', ['a', 'b', 'c']);
    const mal = await pedir(
      'POST',
      `/hojas/${id}/resultados`,
      {
        datos: {
          tipo: 'MARCA',
          precision: 'MANUAL',
          entradas: [
            { participanteId: p[0], estado: 'DQ', marca: 3000 },
            { participanteId: p[1], estado: 'NORMAL', marca: 2950 },
            { participanteId: p[2], estado: 'NORMAL', marca: 3100 },
          ],
        },
        enviar: true,
      },
      'reg',
    );
    expect(mal.status).toBe(422);
    const ok = await pedir(
      'POST',
      `/hojas/${id}/resultados`,
      {
        datos: {
          tipo: 'MARCA',
          precision: 'ELECTRONICA',
          entradas: [
            { participanteId: p[0], estado: 'DQ', marca: null },
            { participanteId: p[1], estado: 'NORMAL', marca: 2950 },
            { participanteId: p[2], estado: 'NORMAL', marca: 2899 },
          ],
        },
        enviar: true,
      },
      'reg',
    );
    expect(ok.status).toBe(201);
    const r = (await ok.json()) as {
      estado: string;
      datos: { precision: string; filas: { participanteId: string; posicion: number | null }[] };
    };
    expect(r.estado).toBe('PENDIENTE');
    expect(r.datos.precision).toBe('ELECTRONICA');
    expect(r.datos.filas.map((f) => [f.participanteId, f.posicion])).toEqual([
      [p[2], 1],
      [p[1], 2],
      [p[0], null],
    ]);
  });

  it('falta un participante → 422; registrador de otra disciplina → 403', async () => {
    const { pedir } = montar();
    const { id, p } = await hoja(pedir, 'p-50l', ['a', 'b']);
    const datos = {
      tipo: 'MARCA',
      precision: 'MANUAL',
      entradas: [{ participanteId: p[0], estado: 'NORMAL', marca: 3000 }],
    };
    expect(
      (await pedir('POST', `/hojas/${id}/resultados`, { datos, enviar: true }, 'reg')).status,
    ).toBe(422);
    expect(
      (await pedir('POST', `/hojas/${id}/resultados`, { datos, enviar: true }, 'regfut')).status,
    ).toBe(403);
  });

  it('salto largo: mejor intento válido y nulos conservados', async () => {
    const { pedir } = montar();
    const { id, p } = await hoja(pedir, 'p-largo', ['a', 'b']);
    const r = await pedir(
      'POST',
      `/hojas/${id}/resultados`,
      {
        datos: {
          tipo: 'MARCA',
          precision: null,
          entradas: [
            {
              participanteId: p[0],
              estado: 'NORMAL',
              marca: null,
              intentos: [5120, null, 5310],
              vientoDecimas: 12,
            },
            {
              participanteId: p[1],
              estado: 'NORMAL',
              marca: null,
              intentos: [null, 5600, null],
              vientoDecimas: -3,
            },
          ],
        },
        enviar: true,
      },
      'reg',
    );
    const d = (
      (await r.json()) as {
        datos: { filas: { participanteId: string; marca: number; intentos: (number | null)[] }[] };
      }
    ).datos;
    expect(d.filas.map((f) => [f.participanteId, f.marca])).toEqual([
      [p[1], 5600],
      [p[0], 5310],
    ]);
    expect(d.filas[1]!.intentos).toEqual([5120, null, 5310]);
  });
});

describe('Combate (CA4)', () => {
  it('por puntos, empate sin decisión y KO declarado', async () => {
    const { pedir } = montar();
    const h = (await (
      await pedir(
        'POST',
        '/pruebas/p-kata/hojas',
        { ronda: 'UNICA', numero: 1, motivo: 'Combate' },
        'org',
      )
    ).json()) as { id: string };
    await pedir(
      'PUT',
      `/hojas/${h.id}/entradas`,
      {
        entradas: [
          { escuelaId: 'a', carril: 1 },
          { escuelaId: 'b', carril: 2 },
        ],
        motivo: 'Combate',
      },
      'org',
    );
    expect(
      (
        await pedir(
          'POST',
          `/hojas/${h.id}/resultados`,
          { datos: { tipo: 'MARCA', precision: null, entradas: [] }, enviar: true },
          'reg',
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await pedir(
          'POST',
          `/hojas/${h.id}/resultados`,
          {
            datos: { tipo: 'COMBATE', asaltos: [[2, 2]], metodo: 'PUNTOS', ganador: null },
            enviar: true,
          },
          'reg',
        )
      ).status,
    ).toBe(422);
    const r = await pedir(
      'POST',
      `/hojas/${h.id}/resultados`,
      {
        datos: { tipo: 'COMBATE', asaltos: [[0, 3]], metodo: 'KO', ganador: 'ROJO' },
        enviar: true,
      },
      'reg',
    );
    expect(await r.json()).toMatchObject({
      datos: { tipo: 'COMBATE', ganador: 'ROJO', rojo: 0, azul: 3, metodo: 'KO' },
    });
  });
});

describe('Validación, publicación y corrección (CA5–CA7)', () => {
  it('el autor no valida; otro publica; la instantánea trae la clasificación sin datos personales', async () => {
    const { pedir, archivos, mem } = montar();
    const { id, p } = await hoja(pedir, 'p-50l', ['a', 'b']);
    const r1 = (await (
      await pedir(
        'POST',
        `/hojas/${id}/resultados`,
        {
          datos: {
            tipo: 'MARCA',
            precision: 'MANUAL',
            entradas: [
              { participanteId: p[0], estado: 'NORMAL', marca: 3010 },
              { participanteId: p[1], estado: 'NORMAL', marca: 2990 },
            ],
          },
          enviar: true,
        },
        'reg',
      )
    ).json()) as { id: string };

    const cola = (await (
      await pedir('GET', '/resultados-individuales', undefined, 'reg')
    ).json()) as { esPropio: boolean; entradas: { escuela: string }[] }[];
    expect(cola[0]).toMatchObject({ esPropio: true });
    expect(cola[0]!.entradas[0]!.escuela).toBe('Escuela A');

    expect(
      (await pedir('POST', `/resultados-individuales/${r1.id}/validar`, {}, 'reg')).status,
    ).toBe(403);
    const ok = await pedir('POST', `/resultados-individuales/${r1.id}/validar`, {}, 'val');
    expect(await ok.json()).toMatchObject({ estado: 'PUBLICADO', publicacion: { version: 1 } });

    const texto = archivos.get('ed-2027/datos.v1.json')!;
    expect(texto).not.toMatch(/@x\.pe/);
    const datos = DatosPublicosSchema.parse(JSON.parse(texto));
    const ind = datos.individuales.find((x) => x.pruebaId === 'p-50l')!;
    expect(ind.hojas[0]!.entradas.map((e) => e.etiqueta)).toEqual([
      'Deportista demostrativo 1',
      'Deportista demostrativo 1',
    ]);
    expect(ind.hojas[0]!.resultado).toMatchObject({
      tipo: 'MARCA',
      filas: [
        { participanteId: p[1], posicion: 1 },
        { participanteId: p[0], posicion: 2 },
      ],
    });

    // Corrección: v2 pendiente; al validarla, v1 queda CORREGIDO.
    expect(
      (
        await pedir(
          'POST',
          `/hojas/${id}/resultados`,
          { datos: { tipo: 'MARCA', precision: 'MANUAL', entradas: [] }, enviar: true },
          'reg',
        )
      ).status,
    ).toBe(400);
    const r2 = (await (
      await pedir(
        'POST',
        `/resultados-individuales/${r1.id}/corregir`,
        {
          datos: {
            tipo: 'MARCA',
            precision: 'MANUAL',
            entradas: [
              { participanteId: p[0], estado: 'NORMAL', marca: 2980 },
              { participanteId: p[1], estado: 'NORMAL', marca: 2990 },
            ],
          },
          motivo: 'Error de transcripción',
        },
        'org',
      )
    ).json()) as { id: string; version: number };
    expect(r2.version).toBe(2);
    await pedir('POST', `/resultados-individuales/${r2.id}/validar`, {}, 'val');
    const hojas = HojasPruebaSchema.parse(
      await (await pedir('GET', '/pruebas/p-50l/hojas', undefined, 'org')).json(),
    );
    expect(hojas.hojas[0]!.versiones.map((v) => v.estado)).toEqual(['CORREGIDO', 'PUBLICADO']);
    expect(mem.auditoria.map((a) => a.accion)).toEqual(
      expect.arrayContaining([
        'HOJA_CREADA',
        'HOJA_ENTRADAS_FIJADAS',
        'RESULTADO_IND_ENVIADO',
        'RESULTADO_IND_VALIDADO_Y_PUBLICADO',
        'RESULTADO_IND_CORRECCION',
      ]),
    );
  });

  it('no se cambian las entradas de una hoja con resultados; la clave repetida no duplica', async () => {
    const { pedir, mem } = montar();
    const { id, p } = await hoja(pedir, 'p-50l', ['a', 'b']);
    const k = crypto.randomUUID();
    const cuerpo = {
      datos: {
        tipo: 'MARCA',
        precision: 'MANUAL',
        entradas: [
          { participanteId: p[0], estado: 'NORMAL', marca: 3010 },
          { participanteId: p[1], estado: 'DNS', marca: null },
        ],
      },
      enviar: true,
    };
    await pedir('POST', `/hojas/${id}/resultados`, cuerpo, 'reg', k);
    const rep = await pedir('POST', `/hojas/${id}/resultados`, cuerpo, 'reg', k);
    expect(rep.headers.get('Idempotent-Replayed')).toBe('true');
    expect(mem.auditoria.filter((a) => a.accion === 'RESULTADO_IND_ENVIADO')).toHaveLength(1);
    expect(
      (
        await pedir(
          'PUT',
          `/hojas/${id}/entradas`,
          { entradas: [{ escuelaId: 'c', carril: 1 }], motivo: 'Cambio' },
          'org',
        )
      ).status,
    ).toBe(409);
  });
});
