import { describe, expect, it } from 'vitest';
import {
  DatosPublicosSchema,
  DeportistaSchema,
  HojasPruebaSchema,
  InscripcionPendienteSchema,
} from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { AlmacenInstantaneas } from '../aplicacion/puertos';

const env = { APP_ENV: 'local' } as unknown as Env;
const escuelas = [
  { id: 'a', nombre: 'Escuela A' },
  { id: 'b', nombre: 'Escuela B' },
];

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
    async eliminarAnteriores(ed, vigente) {
      let n = 0;
      for (const k of [...archivos.keys()]) {
        const v = Number(/datos\.v(\d+)\.json$/.exec(k)?.[1]);
        if (k.startsWith(`${ed}/`) && v < vigente) {
          archivos.delete(k);
          n++;
        }
      }
      return n;
    },
  };
  const g = { tipo: 'GLOBAL' as const };
  const mem = reposEnMemoria({
    usuarios: ['org', 'dela', 'delb', 'reg', 'val'].map((u) => ({
      id: `u-${u}`,
      correo: `${u}@x.pe`,
      nombre: null,
      activo: true,
    })),
    asignaciones: [
      { id: '1', usuarioId: 'u-org', rol: 'ORGANIZADOR', alcance: g, revocadaEn: null },
      {
        id: '2',
        usuarioId: 'u-dela',
        rol: 'DELEGADO',
        alcance: { tipo: 'ESCUELA', escuelaId: 'a' },
        revocadaEn: null,
      },
      {
        id: '3',
        usuarioId: 'u-delb',
        rol: 'DELEGADO',
        alcance: { tipo: 'ESCUELA', escuelaId: 'b' },
        revocadaEn: null,
      },
      { id: '4', usuarioId: 'u-reg', rol: 'REGISTRADOR', alcance: g, revocadaEn: null },
      { id: '5', usuarioId: 'u-val', rol: 'VALIDADOR', alcance: g, revocadaEn: null },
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
    programacion: { edicionEstado: 'ABIERTA', competencias: [], escuelas, sedes: [] },
    inscripciones: {
      competencias: [
        {
          id: 'nat-m',
          edicionId: 'ed-2027',
          rama: 'MUJERES',
          nombre: 'Natación · Mujeres',
          edicionEstado: 'ABIERTA',
        },
        {
          id: 'nat-v',
          edicionId: 'ed-2027',
          rama: 'VARONES',
          nombre: 'Natación · Varones',
          edicionEstado: 'ABIERTA',
        },
      ],
    },
    individuales: {
      escuelas,
      pruebas: [
        {
          id: 'p50',
          nombre: '50 m libre',
          competencia: 'Natación',
          competenciaId: 'nat-m',
          edicionId: 'ed-2027',
          edicionEstado: 'ABIERTA',
          disciplinaId: 'dis-natacion',
          tipoEncuentro: 'SERIE',
          tipoMarca: 'TIEMPO',
        },
      ],
    },
  });
  const deps: Dependencias = {
    ahora: () => new Date('2027-05-10T21:00:00Z'),
    generarId: () => crypto.randomUUID(),
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => almacen,
  };
  const app = crearApp(deps);
  const pedir = (metodo: string, ruta: string, cuerpo: unknown, como: string) =>
    app.request(
      `/api/v1/admin${ruta}`,
      {
        method: metodo,
        headers: {
          'X-Dev-Usuario': `${como}@x.pe`,
          'Idempotency-Key': crypto.randomUUID(),
          'Content-Type': 'application/json',
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      },
      env,
    );
  const crear = async (
    como: string,
    escuelaId: string,
    codigo: string,
    extra: Record<string, unknown> = {},
  ) =>
    pedir(
      'POST',
      '/deportistas',
      {
        edicionId: 'ed-2027',
        escuelaId,
        codigoMatricula: codigo,
        nombres: 'Ana',
        apellidos: 'Quispe Huamán',
        rama: 'MUJERES',
        consientePublicar: true,
        ...extra,
      },
      como,
    );
  return { mem, pedir, crear, archivos };
}

describe('Alcance del delegado (CA1)', () => {
  it('solo gestiona su escuela', async () => {
    const t = montar();
    expect((await t.crear('dela', 'a', '27190001')).status).toBe(201);
    expect((await t.crear('dela', 'b', '27190002')).status).toBe(403);
    expect((await t.pedir('GET', '/deportistas?escuela=b', undefined, 'dela')).status).toBe(403);
    expect((await t.pedir('GET', '/deportistas', undefined, 'dela')).status).toBe(400);
    const propios = DeportistaSchema.array().parse(
      await (await t.pedir('GET', '/deportistas?escuela=a', undefined, 'dela')).json(),
    );
    expect(propios).toHaveLength(1);
    expect((await t.pedir('GET', '/deportistas', undefined, 'org')).status).toBe(200);
    expect((await t.pedir('GET', '/deportistas', undefined, 'reg')).status).toBe(403);
  });
});

describe('Duplicados, aprobación y rama (CA2–CA4)', () => {
  it('código único por edición (normalizado), inscripción única, aprobación solo de la organización, rama compatible', async () => {
    const t = montar();
    const d = (await (await t.crear('dela', 'a', '2719 0001')).json()) as {
      id: string;
      codigoMatricula: string;
    };
    expect(d.codigoMatricula).toBe('27190001');
    expect((await t.crear('delb', 'b', '27190001')).status).toBe(409);

    expect(
      (
        await t.pedir(
          'POST',
          `/deportistas/${d.id}/inscripciones`,
          { competenciaId: 'nat-v' },
          'dela',
        )
      ).status,
    ).toBe(422);
    const i = (await (
      await t.pedir(
        'POST',
        `/deportistas/${d.id}/inscripciones`,
        { competenciaId: 'nat-m' },
        'dela',
      )
    ).json()) as { id: string };
    expect(
      (
        await t.pedir(
          'POST',
          `/deportistas/${d.id}/inscripciones`,
          { competenciaId: 'nat-m' },
          'dela',
        )
      ).status,
    ).toBe(409);

    expect(
      (await t.pedir('POST', `/inscripciones/${i.id}/resolver`, { aprobar: true }, 'dela')).status,
    ).toBe(403);
    const pend = InscripcionPendienteSchema.array().parse(
      await (await t.pedir('GET', '/inscripciones/pendientes', undefined, 'org')).json(),
    );
    expect(pend).toHaveLength(1);
    expect(
      (await t.pedir('POST', `/inscripciones/${i.id}/resolver`, { aprobar: false }, 'org')).status,
    ).toBe(400);
    expect(
      await (
        await t.pedir('POST', `/inscripciones/${i.id}/resolver`, { aprobar: true }, 'org')
      ).json(),
    ).toMatchObject({ estado: 'APROBADA' });
    expect((await t.pedir('DELETE', `/inscripciones/${i.id}`, undefined, 'dela')).status).toBe(409);
  });
});

describe('Publicación y privacidad (CA5, CA6, CA7)', () => {
  it('nombre solo con consentimiento; al retirarlo se republica y se borran versiones anteriores; la auditoría no guarda datos personales', async () => {
    const t = montar();
    const d = (await (await t.crear('dela', 'a', '27190001')).json()) as { id: string };
    const i = (await (
      await t.pedir(
        'POST',
        `/deportistas/${d.id}/inscripciones`,
        { competenciaId: 'nat-m' },
        'dela',
      )
    ).json()) as { id: string };
    await t.pedir('POST', `/inscripciones/${i.id}/resolver`, { aprobar: true }, 'org');

    const h = (await (
      await t.pedir(
        'POST',
        '/pruebas/p50/hojas',
        { ronda: 'FINAL', numero: 1, motivo: 'Final' },
        'org',
      )
    ).json()) as { id: string };
    // Un deportista no aprobado (de otra escuela) no entra.
    expect(
      (
        await t.pedir(
          'PUT',
          `/hojas/${h.id}/entradas`,
          { entradas: [{ escuelaId: 'b', carril: 1, deportistaId: d.id }], motivo: 'Prueba' },
          'org',
        )
      ).status,
    ).toBe(422);
    expect(
      (
        await t.pedir(
          'PUT',
          `/hojas/${h.id}/entradas`,
          {
            entradas: [
              { escuelaId: 'a', carril: 1, deportistaId: d.id },
              { escuelaId: 'b', carril: 2 },
            ],
            motivo: 'Final',
          },
          'org',
        )
      ).status,
    ).toBe(200);
    const hp = HojasPruebaSchema.parse(
      await (await t.pedir('GET', '/pruebas/p50/hojas', undefined, 'org')).json(),
    );
    expect(hp.inscritos).toEqual([
      { deportistaId: d.id, escuelaId: 'a', nombre: 'Ana Quispe Huamán' },
    ]);
    expect(hp.hojas[0]!.entradas.map((e) => e.etiqueta)).toEqual([
      'Ana Quispe Huamán',
      'Deportista demostrativo 1',
    ]);
    const [p1, p2] = hp.hojas[0]!.entradas.map((e) => e.participanteId);
    const r = (await (
      await t.pedir(
        'POST',
        `/hojas/${h.id}/resultados`,
        {
          datos: {
            tipo: 'MARCA',
            precision: 'MANUAL',
            entradas: [
              { participanteId: p1, estado: 'NORMAL', marca: 3000 },
              { participanteId: p2, estado: 'NORMAL', marca: 3100 },
            ],
          },
          enviar: true,
        },
        'reg',
      )
    ).json()) as { id: string };
    await t.pedir('POST', `/resultados-individuales/${r.id}/validar`, {}, 'val');

    const ultima = () => {
      const k = [...t.archivos.keys()]
        .filter((x) => /datos\.v\d+/.test(x))
        .sort((a, b) => Number(/v(\d+)/.exec(a)![1]) - Number(/v(\d+)/.exec(b)![1]))
        .at(-1)!;
      return { k, texto: t.archivos.get(k)! };
    };
    const v1 = ultima();
    expect(
      DatosPublicosSchema.parse(JSON.parse(v1.texto)).individuales[0]!.hojas[0]!.entradas[0]!
        .etiqueta,
    ).toBe('Ana Quispe Huamán');
    expect(v1.texto).not.toMatch(/27190001/);

    expect(
      (
        await t.pedir(
          'PUT',
          `/deportistas/${d.id}/consentimiento`,
          { consientePublicar: false },
          'dela',
        )
      ).status,
    ).toBe(200);
    const v2 = ultima();
    expect(v2.k).not.toBe(v1.k);
    expect(v2.texto).not.toMatch(/Quispe/);
    expect(
      DatosPublicosSchema.parse(JSON.parse(v2.texto)).individuales[0]!.hojas[0]!.entradas[0]!
        .etiqueta,
    ).toBe('Deportista de Escuela A');
    expect(t.archivos.has(v1.k)).toBe(false); // versión anterior con el nombre, borrada

    const auditoria = JSON.stringify(t.mem.auditoria);
    expect(auditoria).not.toMatch(/Quispe|27190001/);

    // Baja con resultados → anonimiza; sin resultados → elimina.
    const baja = await t.pedir(
      'DELETE',
      `/deportistas/${d.id}`,
      { motivo: 'Se retiró de la universidad' },
      'dela',
    );
    expect(await baja.json()).toMatchObject({ resultado: 'ANONIMIZADO' });
    const lista = DeportistaSchema.array().parse(
      await (await t.pedir('GET', '/deportistas?escuela=a', undefined, 'dela')).json(),
    );
    expect(lista[0]).toMatchObject({
      anonimizado: true,
      codigoMatricula: null,
      nombres: 'Retirado',
    });
    const otro = (await (await t.crear('dela', 'a', '27190009')).json()) as { id: string };
    expect(
      await (
        await t.pedir('DELETE', `/deportistas/${otro.id}`, { motivo: 'Error de registro' }, 'dela')
      ).json(),
    ).toMatchObject({ resultado: 'ELIMINADO' });
  });
});
