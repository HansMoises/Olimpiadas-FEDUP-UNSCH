import { describe, expect, it } from 'vitest';
import { CatalogoSchema, EscuelaSchema } from '@unsch/contracts';
import { crearApp, type Dependencias } from '../app';
import { reposEnMemoria } from '../adaptadores/memoria';
import { verificadorDesarrollo } from '../adaptadores/access';
import type { SemillaCatalogo } from '../adaptadores/memoriaCatalogo';

const env = { APP_ENV: 'local' } as unknown as Env;

function montar(estadoEdicion: 'BORRADOR' | 'CERRADA' = 'BORRADOR') {
  const catalogo: SemillaCatalogo = {
    ediciones: [
      {
        id: 'ed-2027',
        numero: 18,
        anio: 2027,
        nombre: '18° Juegos',
        estado: estadoEdicion,
        fechaInicio: null,
        fechaFin: null,
        esDemo: false,
      },
    ],
    escuelas: [
      { id: 'esc-derecho', codigo: 'derecho', nombre: 'Derecho', origen: 'APORTADA', activa: true },
    ],
    disciplinas: [
      { id: 'dis-natacion', nombre: 'Natación', tipo: 'INDIVIDUAL', tipoEncuentro: 'SERIE' },
    ],
    competencias: [
      {
        id: 'cmp-nat-m',
        edicionId: 'ed-2027',
        disciplinaId: 'dis-natacion',
        rama: 'MUJERES',
        categoria: 'Única',
      },
    ],
    pruebas: [],
  };
  const mem = reposEnMemoria({
    usuarios: [
      { id: 'u-org', correo: 'org@x.pe', nombre: null, activo: true },
      { id: 'u-reg', correo: 'reg@x.pe', nombre: null, activo: true },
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
        usuarioId: 'u-reg',
        rol: 'REGISTRADOR',
        alcance: { tipo: 'GLOBAL' },
        revocadaEn: null,
      },
    ],
    catalogo,
  });
  let n = 0;
  const deps: Dependencias = {
    ahora: () => new Date('2027-01-01T15:00:00Z'),
    generarId: () => `id-${++n}`,
    verificador: () => verificadorDesarrollo(),
    repos: () => mem.repos,
    almacen: () => null,
  };
  const app = crearApp(deps);
  const pedir = (
    metodo: string,
    ruta: string,
    cuerpo?: unknown,
    como = 'org@x.pe',
    clave = crypto.randomUUID(),
  ) =>
    app.request(
      `/api/v1/admin${ruta}`,
      {
        method: metodo,
        headers: {
          'X-Dev-Usuario': como,
          'Idempotency-Key': clave,
          'Content-Type': 'application/json',
        },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      },
      env,
    );
  return { mem, pedir };
}

describe('Ediciones (CA1)', () => {
  it('avanza un paso, rechaza saltos (422) y fechas invertidas', async () => {
    const { pedir } = montar();
    expect(
      (
        await pedir('PATCH', '/ediciones/ed-2027', {
          estado: 'ABIERTA',
          motivo: 'Inicio de inscripciones',
        })
      ).status,
    ).toBe(200);
    expect(
      (await pedir('PATCH', '/ediciones/ed-2027', { estado: 'CERRADA', motivo: 'Salto' })).status,
    ).toBe(422);
    expect(
      (
        await pedir('PATCH', '/ediciones/ed-2027', {
          fechaInicio: '2027-05-10',
          fechaFin: '2027-05-01',
          motivo: 'Fechas',
        })
      ).status,
    ).toBe(422);
  });

  it('una edición cerrada es de solo lectura (409), salvo archivarla', async () => {
    const { pedir } = montar('CERRADA');
    expect(
      (await pedir('PATCH', '/ediciones/ed-2027', { fechaInicio: '2027-05-01', motivo: 'Cambio' }))
        .status,
    ).toBe(409);
    expect(
      (
        await pedir('POST', '/competencias/cmp-nat-m/pruebas', {
          nombre: '50 m libre',
          tipoMarca: 'TIEMPO',
          motivo: 'Nueva',
        })
      ).status,
    ).toBe(409);
    expect(
      (await pedir('PATCH', '/ediciones/ed-2027', { estado: 'ARCHIVADA', motivo: 'Archivo' }))
        .status,
    ).toBe(200);
  });
});

describe('Escuelas (CA2, CA4)', () => {
  it('crea con código derivado y rechaza duplicados (409)', async () => {
    const { pedir } = montar();
    const r = await pedir('POST', '/escuelas', {
      nombre: 'Ingeniería de Sistemas',
      origen: 'APORTADA',
      motivo: 'Alta',
    });
    expect(r.status).toBe(201);
    expect(EscuelaSchema.parse(await r.json()).codigo).toBe('ingenieria-de-sistemas');
    expect(
      (
        await pedir('POST', '/escuelas', {
          nombre: 'Ingeniería  de Sistemas',
          origen: 'OFICIAL',
          motivo: 'Dup',
        })
      ).status,
    ).toBe(409);
  });

  it('marca una escuela como oficial y lo audita', async () => {
    const { pedir, mem } = montar();
    const r = await pedir('PATCH', '/escuelas/esc-derecho', {
      origen: 'OFICIAL',
      motivo: 'Validada por FEDUP',
    });
    expect(r.status).toBe(200);
    expect(mem.auditoria.at(-1)).toMatchObject({
      accion: 'ESCUELA_ACTUALIZADA',
      motivo: 'Validada por FEDUP',
    });
  });
});

describe('Pruebas (CA3, CA4, CA5, CA6)', () => {
  it('crea «200 m pecho», aparece en el catálogo y no admite duplicado normalizado', async () => {
    const { pedir } = montar();
    expect(
      (
        await pedir('POST', '/competencias/cmp-nat-m/pruebas', {
          nombre: '200 m pecho',
          tipoMarca: 'TIEMPO',
          motivo: 'Alta',
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await pedir('POST', '/competencias/cmp-nat-m/pruebas', {
          nombre: ' 200 M  PECHO',
          tipoMarca: 'TIEMPO',
          motivo: 'Dup',
        })
      ).status,
    ).toBe(409);
    const cat = CatalogoSchema.parse(await (await pedir('GET', '/catalogo/ed-2027')).json());
    expect(cat.disciplinas[0]?.competencias[0]?.pruebas.map((p) => p.nombre)).toEqual([
      '200 m pecho',
    ]);
  });

  it('repetir la clave no duplica la auditoría', async () => {
    const { pedir, mem } = montar();
    const k = crypto.randomUUID();
    const cuerpo = { nombre: '100 m libre', tipoMarca: 'TIEMPO', motivo: 'Alta' };
    await pedir('POST', '/competencias/cmp-nat-m/pruebas', cuerpo, 'org@x.pe', k);
    const r2 = await pedir('POST', '/competencias/cmp-nat-m/pruebas', cuerpo, 'org@x.pe', k);
    expect(r2.headers.get('Idempotent-Replayed')).toBe('true');
    expect(mem.auditoria.filter((a) => a.accion === 'PRUEBA_CREADA')).toHaveLength(1);
  });

  it('un REGISTRADOR no modifica el catálogo (403) pero sí lo consulta', async () => {
    const { pedir } = montar();
    expect(
      (
        await pedir(
          'POST',
          '/competencias/cmp-nat-m/pruebas',
          { nombre: '50 m', tipoMarca: 'TIEMPO', motivo: 'x x' },
          'reg@x.pe',
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await pedir(
          'POST',
          '/escuelas',
          { nombre: 'Biología', origen: 'APORTADA', motivo: 'Alta' },
          'reg@x.pe',
        )
      ).status,
    ).toBe(403);
    expect((await pedir('GET', '/catalogo/ed-2027', undefined, 'reg@x.pe')).status).toBe(200);
  });
});
