import { describe, expect, it } from 'vitest';
import {
  DatosPublicosSchema,
  FixtureSchema,
  LlaveAdminSchema,
  type LlaveAdmin,
} from '@unsch/contracts';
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
  const mem = reposEnMemoria({
    usuarios: ['org', 'reg', 'val'].map((u) => ({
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
    ],
    programacion: {
      edicionEstado: 'ABIERTA',
      competencias: [
        { id: 'cmp', edicionId: 'ed-2027', tipo: 'COLECTIVA', disciplinaId: 'dis-futsal' },
      ],
      escuelas: ['a', 'b', 'c', 'd'].map((id) => ({ id, nombre: id.toUpperCase() })),
      sedes: [{ id: 'sede-a', nombre: 'Sede A' }],
      reglas: {
        cmp: {
          id: 'r',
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
  let hora = 7;
  const programar = (id: string) =>
    pedir(
      'PATCH',
      `/encuentros/${id}/programacion`,
      {
        sedeId: 'sede-a',
        inicioLima: `2027-05-11T${String((hora += 2)).padStart(2, '0')}:00`,
        duracionMin: 60,
        motivo: 'Prog',
      },
      'org',
    );
  /** Registra (como registrador) y valida (como validador) un resultado. */
  const jugar = async (id: string, parciales: [number, number][], desempate?: [number, number]) => {
    const r = await pedir(
      'POST',
      `/encuentros/${id}/resultados`,
      { parciales, enviar: true, ...(desempate ? { desempate } : {}) },
      'reg',
    );
    expect(r.status).toBe(201);
    const { id: rid } = (await r.json()) as { id: string };
    expect((await pedir('POST', `/resultados/${rid}/validar`, {}, 'val')).status).toBe(200);
    return rid;
  };
  const llave = async (): Promise<NonNullable<LlaveAdmin['llave']>> =>
    LlaveAdminSchema.parse(
      await (await pedir('GET', '/competencias/cmp/llave', undefined, 'org')).json(),
    ).llave!;
  const cruce = (l: NonNullable<LlaveAdmin['llave']>, fase: string, posicion = 0) =>
    l.cruces.find((c) => c.fase === fase && c.posicion === posicion)!;
  return { mem, pedir, archivos, programar, jugar, llave, cruce };
}

async function preparar(t: ReturnType<typeof montar>) {
  await t.pedir(
    'PUT',
    '/competencias/cmp/participantes',
    { escuelaIds: ['a', 'b', 'c', 'd'], motivo: 'Equipos' },
    'org',
  );
  const r = await t.pedir(
    'POST',
    '/competencias/cmp/llave',
    {
      tamano: 4,
      tercerPuesto: true,
      primera: [
        { localId: 'a', visitanteId: 'b' },
        { localId: 'c', visitanteId: 'd' },
      ],
      motivo: 'Llave',
    },
    'org',
  );
  expect(r.status).toBe(201);
  const l = await t.llave();
  const s1 = t.cruce(l, 'SEMIFINAL', 0).encuentroId!;
  const s2 = t.cruce(l, 'SEMIFINAL', 1).encuentroId!;
  await t.programar(s1);
  await t.programar(s2);
  return { s1, s2 };
}

describe('Creación y avance (CA1, CA3)', () => {
  it('crea las semifinales; al publicarlas arma la final y el tercer puesto', async () => {
    const t = montar();
    const { s1, s2 } = await preparar(t);
    let l = await t.llave();
    expect(t.cruce(l, 'FINAL')).toMatchObject({
      localId: null,
      visitanteId: null,
      encuentroId: null,
      estado: 'PENDIENTE',
    });

    const fx = FixtureSchema.parse(
      await (await t.pedir('GET', '/competencias/cmp/fixture', undefined, 'org')).json(),
    );
    expect(fx.encuentros.map((e) => e.grupo)).toEqual(['Semifinal', 'Semifinal']);

    // Empate en eliminatoria: exige desempate.
    const sin = await t.pedir(
      'POST',
      `/encuentros/${s1}/resultados`,
      { parciales: [[1, 1]], enviar: true },
      'reg',
    );
    expect(sin.status).toBe(422);
    expect(await sin.json()).toMatchObject({ error: 'desempate_requerido' });
    const sobra = await t.pedir(
      'POST',
      `/encuentros/${s2}/resultados`,
      { parciales: [[2, 0]], enviar: true, desempate: [3, 2] },
      'reg',
    );
    expect(await sobra.json()).toMatchObject({ error: 'desempate_innecesario' });

    await t.jugar(s1, [[1, 1]], [4, 3]);
    l = await t.llave();
    expect(t.cruce(l, 'FINAL')).toMatchObject({
      localId: 'a',
      visitanteId: null,
      encuentroId: null,
    });

    await t.jugar(s2, [[0, 2]]);
    l = await t.llave();
    expect(t.cruce(l, 'FINAL')).toMatchObject({
      localId: 'a',
      visitanteId: 'd',
      estado: 'PENDIENTE',
    });
    expect(t.cruce(l, 'FINAL').encuentroId).not.toBeNull();
    expect(t.cruce(l, 'TERCER_PUESTO')).toMatchObject({ localId: 'b', visitanteId: 'c' });
    expect(t.cruce(l, 'SEMIFINAL', 0).encuentro?.marcador).toEqual({
      local: 1,
      visitante: 1,
      desempate: [4, 3],
    });

    const f = t.cruce(l, 'FINAL').encuentroId!;
    await t.programar(f);
    await t.jugar(f, [[0, 1]]);
    l = await t.llave();
    expect(l.campeonId).toBe('d');

    const ultima = [...t.archivos.keys()]
      .filter((k) => k.includes('datos.v'))
      .sort()
      .at(-1)!;
    const datos = DatosPublicosSchema.parse(JSON.parse(t.archivos.get(ultima)!));
    expect(datos.llaves[0]).toMatchObject({
      competenciaId: 'cmp',
      campeonId: 'd',
      tercerPuesto: true,
    });
    expect(datos.encuentros.find((e) => e.id === s1)).toMatchObject({
      fase: 'SEMIFINAL',
      grupo: 'Semifinal',
      marcador: { desempate: [4, 3] },
    });
  });
});

describe('Pase directo (CA2) y validaciones', () => {
  it('un cruce con un solo equipo avanza sin partido; equipos ajenos o repetidos → 422', async () => {
    const t = montar();
    await t.pedir(
      'PUT',
      '/competencias/cmp/participantes',
      { escuelaIds: ['a', 'b', 'c'], motivo: 'Equipos' },
      'org',
    );
    expect(
      (
        await t.pedir(
          'POST',
          '/competencias/cmp/llave',
          {
            tamano: 4,
            tercerPuesto: false,
            primera: [
              { localId: 'a', visitanteId: 'z' },
              { localId: 'c', visitanteId: null },
            ],
            motivo: 'Llave',
          },
          'org',
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await t.pedir(
          'POST',
          '/competencias/cmp/llave',
          {
            tamano: 4,
            tercerPuesto: false,
            primera: [
              { localId: 'a', visitanteId: 'b' },
              { localId: 'a', visitanteId: null },
            ],
            motivo: 'Llave',
          },
          'org',
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await t.pedir(
          'POST',
          '/competencias/cmp/llave',
          {
            tamano: 4,
            tercerPuesto: false,
            primera: [
              { localId: 'a', visitanteId: 'b' },
              { localId: 'c', visitanteId: null },
            ],
            motivo: 'Llave',
          },
          'reg',
        )
      ).status,
    ).toBe(403);
    const ok = await t.pedir(
      'POST',
      '/competencias/cmp/llave',
      {
        tamano: 4,
        tercerPuesto: false,
        primera: [
          { localId: 'a', visitanteId: 'b' },
          { localId: 'c', visitanteId: null },
        ],
        motivo: 'Llave',
      },
      'org',
    );
    expect(ok.status).toBe(201);
    const l = await t.llave();
    expect(t.cruce(l, 'SEMIFINAL', 1)).toMatchObject({
      directo: true,
      ganadorId: 'c',
      encuentroId: null,
    });
    expect(t.cruce(l, 'FINAL')).toMatchObject({ localId: null, visitanteId: 'c' });
    expect(
      (
        await t.pedir(
          'POST',
          '/competencias/cmp/llave',
          {
            tamano: 2,
            tercerPuesto: false,
            primera: [{ localId: 'a', visitanteId: 'b' }],
            motivo: 'Otra',
          },
          'org',
        )
      ).status,
    ).toBe(409);
  });
});

describe('Correcciones (CA4) y tablas (CA5)', () => {
  it('cambiar al ganador actualiza la final sin resultados; con resultados marca conflicto', async () => {
    const t = montar();
    const { s1, s2 } = await preparar(t);
    const r1 = await t.jugar(s1, [[2, 0]]);
    await t.jugar(s2, [[1, 0]]);
    let l = await t.llave();
    expect(t.cruce(l, 'FINAL')).toMatchObject({ localId: 'a', visitanteId: 'c' });
    const final = t.cruce(l, 'FINAL').encuentroId!;

    // Corrección antes de jugar la final: b pasa a la final en el mismo encuentro.
    const c1 = (await (
      await t.pedir(
        'POST',
        `/resultados/${r1}/corregir`,
        { parciales: [[0, 2]], motivo: 'Marcador invertido' },
        'org',
      )
    ).json()) as { id: string };
    await t.pedir('POST', `/resultados/${c1.id}/validar`, {}, 'val');
    l = await t.llave();
    expect(t.cruce(l, 'FINAL')).toMatchObject({
      localId: 'b',
      visitanteId: 'c',
      encuentroId: final,
      conflicto: null,
    });
    expect(t.cruce(l, 'TERCER_PUESTO')).toMatchObject({ localId: 'a', visitanteId: 'd' });

    // Con la final ya registrada, otra corrección que cambia al ganador deja un conflicto visible.
    await t.programar(final);
    const rf = await t.pedir(
      'POST',
      `/encuentros/${final}/resultados`,
      { parciales: [[1, 0]], enviar: true },
      'reg',
    );
    expect(rf.status).toBe(201);
    const c2 = (await (
      await t.pedir(
        'POST',
        `/resultados/${c1.id}/corregir`,
        { parciales: [[3, 0]], motivo: 'Otra corrección' },
        'org',
      )
    ).json()) as { id: string };
    await t.pedir('POST', `/resultados/${c2.id}/validar`, {}, 'val');
    l = await t.llave();
    expect(t.cruce(l, 'FINAL').conflicto).toMatch(/resultados/);
    expect(t.cruce(l, 'FINAL').encuentroId).toBe(final);
  });

  it('en grupos el desempate no aplica y los partidos de la llave no suman a la tabla', async () => {
    const t = montar();
    await t.pedir(
      'PUT',
      '/competencias/cmp/participantes',
      { escuelaIds: ['a', 'b', 'c', 'd'], motivo: 'Equipos' },
      'org',
    );
    await t.pedir(
      'POST',
      '/competencias/cmp/sorteo',
      { numeroGrupos: 1, semilla: 's', motivo: 'Sorteo' },
      'org',
    );
    const fx = FixtureSchema.parse(
      await (await t.pedir('GET', '/competencias/cmp/fixture', undefined, 'org')).json(),
    );
    const g = fx.encuentros[0]!;
    await t.programar(g.id);
    const r = await t.pedir(
      'POST',
      `/encuentros/${g.id}/resultados`,
      { parciales: [[1, 1]], enviar: true, desempate: [5, 4] },
      'reg',
    );
    expect(await r.json()).toMatchObject({ error: 'desempate_no_aplica' });

    await t.pedir(
      'POST',
      '/competencias/cmp/llave',
      {
        tamano: 2,
        tercerPuesto: false,
        primera: [{ localId: 'a', visitanteId: 'b' }],
        motivo: 'Final directa',
      },
      'org',
    );
    const fin = (await t.llave()).cruces[0]!.encuentroId!;
    await t.programar(fin);
    await t.jugar(fin, [[3, 0]]);
    const ultima = [...t.archivos.keys()]
      .filter((k) => k.includes('datos.v'))
      .sort()
      .at(-1)!;
    const datos = DatosPublicosSchema.parse(JSON.parse(t.archivos.get(ultima)!));
    expect(datos.tablas[0]!.filas.every((f) => f.pj === 0)).toBe(true);
    expect(datos.llaves[0]!.campeonId).toBe('a');
  });
});

describe('Anular llave', () => {
  it('se anula y se rehace si no hay resultados; con resultados, no', async () => {
    const t = montar();
    const { s1 } = await preparar(t);
    // Con un resultado registrado (aunque esté pendiente), la llave queda protegida.
    await t.pedir(
      'POST',
      `/encuentros/${s1}/resultados`,
      { parciales: [[1, 0]], enviar: true },
      'reg',
    );
    const bloqueo = await t.pedir(
      'DELETE',
      '/competencias/cmp/llave',
      { motivo: 'Intento' },
      'org',
    );
    expect(bloqueo.status).toBe(409);

    const u = montar();
    await preparar(u);
    const r = await u.pedir(
      'DELETE',
      '/competencias/cmp/llave',
      { motivo: 'Cruces equivocados' },
      'org',
    );
    expect(await r.json()).toMatchObject({ anulada: true, encuentrosEliminados: 2 });
    expect(
      LlaveAdminSchema.parse(
        await (await u.pedir('GET', '/competencias/cmp/llave', undefined, 'org')).json(),
      ).llave,
    ).toBeNull();
    const fx = FixtureSchema.parse(
      await (await u.pedir('GET', '/competencias/cmp/fixture', undefined, 'org')).json(),
    );
    expect(fx.encuentros).toHaveLength(0);
    const otra = await u.pedir(
      'POST',
      '/competencias/cmp/llave',
      {
        tamano: 2,
        tercerPuesto: false,
        primera: [{ localId: 'a', visitanteId: 'c' }],
        motivo: 'Llave corregida',
      },
      'org',
    );
    expect(otra.status).toBe(201);
  });
});
