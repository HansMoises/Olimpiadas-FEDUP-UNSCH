import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema, LlaveAdminSchema, VistaClasificacionSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { AlmacenInstantaneas } from '../aplicacion/puertos';

const env = { APP_ENV: 'local' } as unknown as Env;
const desempates = ['PUNTOS', 'DIFERENCIA', 'A_FAVOR', 'ENFRENTAMIENTO_DIRECTO'] as (
  'PUNTOS' | 'DIFERENCIA' | 'A_FAVOR' | 'ENFRENTAMIENTO_DIRECTO'
)[];
const escuelas = ['a', 'b', 'c', 'd'].map((id) => ({ id, nombre: id.toUpperCase() }));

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
    usuarios: ['org', 'reg', 'val', 'coord'].map((u) => ({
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
        usuarioId: 'u-coord',
        rol: 'ORGANIZADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
    catalogo: {
      ediciones: [
        {
          id: 'ed-2027',
          numero: 18,
          anio: 2027,
          nombre: '18° Juegos',
          estado: 'ABIERTA',
          fechaInicio: null,
          fechaFin: null,
          esDemo: false,
        },
      ],
      escuelas: [],
      disciplinas: [],
      competencias: [],
      pruebas: [],
    },
    programacion: {
      edicionEstado: 'ABIERTA',
      competencias: [
        { id: 'cmp', edicionId: 'ed-2027', tipo: 'COLECTIVA', disciplinaId: 'dis-futsal' },
      ],
      escuelas,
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
    individuales: {
      escuelas,
      pruebas: [
        {
          id: 'p-50',
          nombre: '50 m libre',
          competencia: 'Natación',
          competenciaId: 'cmp-nat',
          edicionId: 'ed-2027',
          edicionEstado: 'ABIERTA',
          disciplinaId: 'dis-natacion',
          tipoEncuentro: 'SERIE',
          tipoMarca: 'TIEMPO',
        },
      ],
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
  const ultima = () => {
    const k = [...archivos.keys()]
      .filter((x) => x.includes('datos.v'))
      .sort((a, b) => Number(a.match(/v(\d+)/)![1]) - Number(b.match(/v(\d+)/)![1]))
      .at(-1)!;
    return DatosPublicosSchema.parse(JSON.parse(archivos.get(k)!));
  };
  return { mem, pedir, ultima };
}

let hora = 7;
async function jugarLlave(t: ReturnType<typeof montar>, tercerPuesto: boolean) {
  await t.pedir(
    'PUT',
    '/competencias/cmp/participantes',
    { escuelaIds: ['a', 'b', 'c', 'd'], motivo: 'Equipos' },
    'org',
  );
  await t.pedir(
    'POST',
    '/competencias/cmp/llave',
    {
      tamano: 4,
      tercerPuesto,
      primera: [
        { localId: 'a', visitanteId: 'b' },
        { localId: 'c', visitanteId: 'd' },
      ],
      motivo: 'Llave',
    },
    'org',
  );
  const jugar = async (fase: string, parciales: [number, number][]) => {
    const l = LlaveAdminSchema.parse(
      await (await t.pedir('GET', '/competencias/cmp/llave', undefined, 'org')).json(),
    ).llave!;
    const id = l.cruces.find(
      (c) => c.fase === fase && c.encuentroId && !c.encuentro?.marcador,
    )!.encuentroId!;
    await t.pedir(
      'PATCH',
      `/encuentros/${id}/programacion`,
      {
        sedeId: 'sede-a',
        inicioLima: `2027-05-11T${String((hora = (hora % 20) + 2)).padStart(2, '0')}:00`,
        duracionMin: 60,
        motivo: 'Prog',
      },
      'org',
    );
    const r = (await (
      await t.pedir('POST', `/encuentros/${id}/resultados`, { parciales, enviar: true }, 'reg')
    ).json()) as { id: string };
    expect((await t.pedir('POST', `/resultados/${r.id}/validar`, {}, 'val')).status).toBe(200);
  };
  await jugar('SEMIFINAL', [[2, 0]]); // a
  await jugar('SEMIFINAL', [[0, 1]]); // d
  await jugar('FINAL', [[2, 1]]); // a campeón, d plata
  if (tercerPuesto) await jugar('TERCER_PUESTO', [[3, 1]]); // b bronce, c cuarto
}

async function finalNatacion(t: ReturnType<typeof montar>, publicar = true) {
  const h = (await (
    await t.pedir(
      'POST',
      '/pruebas/p-50/hojas',
      { ronda: 'FINAL', numero: 1, motivo: 'Final' },
      'org',
    )
  ).json()) as { id: string };
  await t.pedir(
    'PUT',
    `/hojas/${h.id}/entradas`,
    {
      entradas: ['a', 'b', 'c', 'd'].map((escuelaId, i) => ({ escuelaId, carril: i + 1 })),
      motivo: 'Entradas',
    },
    'org',
  );
  const hojas = (await (await t.pedir('GET', '/pruebas/p-50/hojas', undefined, 'org')).json()) as {
    hojas: { entradas: { participanteId: string }[] }[];
  };
  const p = hojas.hojas[0]!.entradas.map((e) => e.participanteId);
  // b gana; c y d empatan el 2.º puesto; a queda 4.º
  const marcas = [3100, 2900, 3000, 3000];
  const r = (await (
    await t.pedir(
      'POST',
      `/hojas/${h.id}/resultados`,
      {
        datos: {
          tipo: 'MARCA',
          precision: 'ELECTRONICA',
          entradas: p.map((participanteId, i) => ({
            participanteId,
            estado: 'NORMAL',
            marca: marcas[i],
          })),
        },
        enviar: true,
      },
      'reg',
    )
  ).json()) as { id: string };
  if (publicar) await t.pedir('POST', `/resultados-individuales/${r.id}/validar`, {}, 'val');
}

describe('Medallero y podios (CA1–CA3, CA5)', () => {
  it('llave con tercer puesto y final de natación con empate', async () => {
    const t = montar();
    await jugarLlave(t, true);
    await finalNatacion(t);
    const d = t.ultima();
    const futsal = d.podios.find((p) => p.tipo === 'COLECTIVA')!;
    expect(futsal.puestos.map((p) => [p.escuelaId, p.posicion])).toEqual([
      ['a', 1],
      ['d', 2],
      ['b', 3],
      ['c', 4],
    ]);
    const nat = d.podios.find((p) => p.tipo === 'INDIVIDUAL')!;
    expect(nat.titulo).toMatch(/50 m libre/);
    expect(nat.puestos.map((p) => [p.escuelaId, p.posicion])).toEqual([
      ['b', 1],
      ['c', 2],
      ['d', 2],
      ['a', 4],
    ]);
    // a: oro; b: oro + bronce; d: plata + plata; c: plata
    expect(d.medallero.map((f) => [f.escuelaId, f.oro, f.plata, f.bronce, f.posicion])).toEqual([
      ['b', 1, 0, 1, 1],
      ['a', 1, 0, 0, 2],
      ['d', 0, 2, 0, 3],
      ['c', 0, 1, 0, 4],
    ]);
    expect(d.mejoresMarcas).toEqual([
      expect.objectContaining({
        pruebaId: 'p-50',
        marca: 2900,
        escuelaId: 'b',
        estado: 'POR_VALIDAR',
        precision: 'ELECTRONICA',
      }),
    ]);
    const a = d.estadisticas.find((e) => e.escuelaId === 'a')!;
    expect(a).toMatchObject({ pj: 2, g: 2, p: 0, aFavor: 4, enContra: 1, oro: 1 });
  });

  it('sin tercer puesto el bronce queda pendiente hasta que la regla lo defina; un resultado pendiente no da medalla', async () => {
    const t = montar();
    await jugarLlave(t, false);
    await finalNatacion(t, false);
    let d = t.ultima();
    expect(d.podios).toHaveLength(1);
    expect(d.podios[0]).toMatchObject({ bronceSinDefinir: true });
    expect(d.podios[0]!.puestos).toHaveLength(2);

    await t.pedir(
      'PUT',
      '/clasificacion/ed-2027/regla',
      {
        puntosColectiva: [],
        puntosIndividual: [],
        bronceSinTercer: 'AMBOS_SEMIFINALISTAS',
        motivo: 'Bronce compartido',
      },
      'org',
    );
    const v = VistaClasificacionSchema.parse(
      await (await t.pedir('GET', '/clasificacion/ed-2027', undefined, 'org')).json(),
    );
    expect(
      v.podios[0]!.puestos.filter((p) => p.posicion === 3)
        .map((p) => p.escuelaId)
        .sort(),
    ).toEqual(['b', 'c']);
    d = t.ultima();
    expect(d.reglaClasificacion).toBe('SIN_REGLA');
  });
});

describe('Clasificación general (CA4, CA7)', () => {
  it('no se publica sin aprobación; solo ADMIN aprueba; al aprobar se publica con los puntos configurados', async () => {
    const t = montar();
    await jugarLlave(t, true);
    expect(
      (await t.pedir('POST', '/clasificacion/ed-2027/aprobar', { motivo: 'Acta 1' }, 'org')).status,
    ).toBe(409);
    expect(
      (
        await t.pedir(
          'PUT',
          '/clasificacion/ed-2027/regla',
          { puntosColectiva: [1.5], puntosIndividual: [], bronceSinTercer: null, motivo: 'Mala' },
          'org',
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await t.pedir(
          'PUT',
          '/clasificacion/ed-2027/regla',
          {
            puntosColectiva: [10, 7, 5, 3],
            puntosIndividual: [],
            bronceSinTercer: null,
            motivo: 'Fórmula FEDUP',
          },
          'reg',
        )
      ).status,
    ).toBe(403);
    const g = await t.pedir(
      'PUT',
      '/clasificacion/ed-2027/regla',
      {
        puntosColectiva: [10, 7, 5, 3],
        puntosIndividual: [],
        bronceSinTercer: null,
        motivo: 'Fórmula de prueba',
      },
      'coord',
    );
    expect(g.status).toBe(201);
    expect(await g.json()).toMatchObject({ version: 1, estado: 'PROPUESTA' });

    const v = VistaClasificacionSchema.parse(
      await (await t.pedir('GET', '/clasificacion/ed-2027', undefined, 'org')).json(),
    );
    expect(v.vistaPrevia.map((f) => [f.escuelaId, f.puntos])).toEqual([
      ['a', 10],
      ['d', 7],
      ['b', 5],
      ['c', 3],
    ]);
    expect(
      (await t.pedir('POST', '/clasificacion/ed-2027/aprobar', { motivo: 'Acta 1' }, 'coord'))
        .status,
    ).toBe(403);

    const ap = await t.pedir(
      'POST',
      '/clasificacion/ed-2027/aprobar',
      { motivo: 'Acta FEDUP de prueba' },
      'org',
    );
    expect(await ap.json()).toMatchObject({
      estado: 'APROBADA',
      publicacion: { version: expect.any(Number) },
    });
    const d = t.ultima();
    expect(d.reglaClasificacion).toBe('APROBADA');
    expect(d.clasificacion!.map((f) => [f.escuelaId, f.posicion])).toEqual([
      ['a', 1],
      ['d', 2],
      ['b', 3],
      ['c', 4],
    ]);
    expect(t.mem.auditoria.map((a) => a.accion)).toEqual(
      expect.arrayContaining(['REGLA_CLASIFICACION_GUARDADA', 'REGLA_CLASIFICACION_APROBADA']),
    );
  });

  it('antes de aprobar, la instantánea no trae clasificación', async () => {
    const t = montar();
    await t.pedir(
      'PUT',
      '/clasificacion/ed-2027/regla',
      { puntosColectiva: [10], puntosIndividual: [], bronceSinTercer: null, motivo: 'Propuesta' },
      'org',
    );
    await jugarLlave(t, true);
    const d = t.ultima();
    expect(d.reglaClasificacion).toBe('PROPUESTA');
    expect(d.clasificacion).toBeNull();
    expect(d.medallero.length).toBeGreaterThan(0);
  });
});
