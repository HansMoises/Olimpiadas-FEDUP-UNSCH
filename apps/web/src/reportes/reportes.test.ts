import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DatosPublicosSchema, type DatosPublicos } from '@unsch/contracts';
import { REPORTES, reportePorId, type ContextoReporte } from './catalogo';
import { renderPdf } from './pdf';
import { renderWord } from './word';
import type { Emision } from './modelo';

const logos = {
  unsch: new Uint8Array(readFileSync(new URL('../../public/logos/unsch.png', import.meta.url))),
  fedup: new Uint8Array(
    readFileSync(new URL('../../public/logos/fedup-unsch.png', import.meta.url)),
  ),
};
const emision: Emision = {
  codigo: 'REP-20270510-ab12cd',
  emisor: 'organizador@ejemplo.pe',
  emitidoEn: '2027-05-10T21:00:00.000Z',
  edicion: '18° Juegos Inter Escuelas 2027',
  versionDatos: 7,
  publicadoEn: '2027-05-10T20:58:00.000Z',
  demostrativo: true,
};

/** Instantánea de prueba con grupos, llave, natación, salto, combate, medallero y estadísticas. */
function datos(aprobada: boolean): DatosPublicos {
  const escuelas = ['a', 'b', 'c', 'd'].map((id) => ({
    id,
    nombre: `Escuela ${id.toUpperCase()}`,
    origen: 'APORTADA' as const,
  }));
  const enc = (
    id: string,
    l: string,
    v: string,
    inicio: string,
    grupo: string,
    fase: string,
    m: [number, number] | null,
    desempate: [number, number] | null = null,
  ) => ({
    id,
    competenciaId: 'futsal',
    grupo,
    fase,
    ronda: 1,
    localId: l,
    visitanteId: v,
    sedeId: 's1',
    inicio,
    duracionMin: 60,
    estado: m ? 'FINALIZADO' : 'PROGRAMADO',
    marcador: m ? { local: m[0], visitante: m[1], parciales: [m], desempate } : null,
  });
  const hoja = (id: string, entradas: [string, string, number][]) =>
    entradas.map(([p, e, c]) => ({
      participanteId: p,
      etiqueta: `Deportista demostrativo ${c}`,
      escuelaId: e,
      carril: c,
    }));
  return DatosPublicosSchema.parse({
    version: 7,
    publicadoEn: emision.publicadoEn,
    demostrativo: true,
    edicion: { numero: 18, anio: 2027, nombre: '18° Juegos', fechaInicio: null, fechaFin: null },
    jornadas: [],
    escuelas,
    sedes: [{ id: 's1', nombre: 'Sede demostrativa A' }],
    competencias: [
      {
        id: 'futsal',
        disciplina: 'Futsal',
        tipo: 'COLECTIVA',
        rama: 'VARONES',
        categoria: 'Única',
      },
      {
        id: 'nat',
        disciplina: 'Natación',
        tipo: 'INDIVIDUAL',
        rama: 'MUJERES',
        categoria: 'Única',
      },
      {
        id: 'atl',
        disciplina: 'Atletismo',
        tipo: 'INDIVIDUAL',
        rama: 'VARONES',
        categoria: 'Única',
      },
      {
        id: 'kar',
        disciplina: 'Karate',
        tipo: 'INDIVIDUAL',
        rama: 'POR_DEFINIR',
        categoria: 'Única',
      },
    ],
    encuentros: [
      enc('g1', 'a', 'b', '2027-05-10T14:00:00.000Z', 'Grupo A', 'GRUPOS', [2, 1]),
      enc('g2', 'c', 'd', '2027-05-10T16:00:00.000Z', 'Grupo A', 'GRUPOS', [0, 0]),
      enc('f1', 'a', 'c', '2027-05-11T15:00:00.000Z', 'Final', 'FINAL', [1, 1], [4, 3]),
      enc('g3', 'b', 'd', '2027-05-12T15:00:00.000Z', 'Grupo A', 'GRUPOS', null),
    ],
    tablas: [
      {
        competenciaId: 'futsal',
        grupo: 'Grupo A',
        reglaEstado: 'PROPUESTA',
        filas: ['a', 'c', 'd', 'b'].map((escuelaId, i) => ({
          posicion: i + 1,
          escuelaId,
          pj: 1,
          g: i === 0 ? 1 : 0,
          e: i === 1 || i === 2 ? 1 : 0,
          p: i === 3 ? 1 : 0,
          aFavor: 1,
          enContra: 1,
          diferencia: 0,
          puntos: 3 - i,
        })),
      },
    ],
    llaves: [
      {
        competenciaId: 'futsal',
        tamano: 2,
        tercerPuesto: false,
        campeonId: 'a',
        cruces: [
          {
            ronda: 1,
            posicion: 0,
            tipo: 'NORMAL',
            fase: 'FINAL',
            estado: 'DECIDIDO',
            localId: 'a',
            visitanteId: 'c',
            ganadorId: 'a',
            directo: false,
            encuentroId: 'f1',
          },
        ],
      },
    ],
    individuales: [
      {
        pruebaId: 'p50',
        competenciaId: 'nat',
        prueba: '50 m libre',
        tipoMarca: 'TIEMPO',
        hojas: [
          {
            id: 'h1',
            ronda: 'FINAL',
            numero: 1,
            sedeId: 's1',
            inicio: '2027-05-11T13:00:00.000Z',
            entradas: hoja('h1', [
              ['p1', 'a', 1],
              ['p2', 'b', 2],
              ['p3', 'c', 3],
            ]),
            resultado: {
              tipo: 'MARCA',
              precision: 'ELECTRONICA',
              filas: [
                { participanteId: 'p2', estado: 'NORMAL', marca: 2988, posicion: 1 },
                { participanteId: 'p1', estado: 'NORMAL', marca: 3125, posicion: 2 },
                { participanteId: 'p3', estado: 'DQ', marca: null, posicion: null },
              ],
            },
          },
        ],
      },
      {
        pruebaId: 'largo',
        competenciaId: 'atl',
        prueba: 'Salto largo',
        tipoMarca: 'DISTANCIA',
        hojas: [
          {
            id: 'h2',
            ronda: 'FINAL',
            numero: 1,
            sedeId: null,
            inicio: null,
            entradas: hoja('h2', [
              ['q1', 'd', 1],
              ['q2', 'a', 2],
            ]),
            resultado: {
              tipo: 'MARCA',
              precision: null,
              filas: [
                {
                  participanteId: 'q1',
                  estado: 'NORMAL',
                  marca: 5600,
                  intentos: [null, 5600],
                  vientoDecimas: 12,
                  posicion: 1,
                },
                {
                  participanteId: 'q2',
                  estado: 'NORMAL',
                  marca: 5310,
                  intentos: [5310, null],
                  vientoDecimas: -3,
                  posicion: 2,
                },
              ],
            },
          },
        ],
      },
      {
        pruebaId: 'k60',
        competenciaId: 'kar',
        prueba: '-60 kg',
        tipoMarca: 'PUNTOS',
        hojas: [
          {
            id: 'h3',
            ronda: 'FINAL',
            numero: 1,
            sedeId: 's1',
            inicio: '2027-05-12T20:00:00.000Z',
            entradas: hoja('h3', [
              ['k1', 'b', 1],
              ['k2', 'c', 2],
            ]),
            resultado: {
              tipo: 'COMBATE',
              asaltos: [[3, 1]],
              metodo: 'PUNTOS',
              ganador: 'ROJO',
              rojo: 3,
              azul: 1,
            },
          },
        ],
      },
    ],
    medallero: [
      { escuelaId: 'a', oro: 1, plata: 1, bronce: 0, total: 2, posicion: 1 },
      { escuelaId: 'b', oro: 2, plata: 0, bronce: 0, total: 2, posicion: 1 },
    ],
    podios: [
      {
        competenciaId: 'futsal',
        pruebaId: null,
        titulo: 'Futsal Varones',
        tipo: 'COLECTIVA',
        puestos: [
          { escuelaId: 'a', posicion: 1, etiqueta: null },
          { escuelaId: 'c', posicion: 2, etiqueta: null },
        ],
        bronceSinDefinir: true,
      },
      {
        competenciaId: 'nat',
        pruebaId: 'p50',
        titulo: 'Natación Mujeres · 50 m libre',
        tipo: 'INDIVIDUAL',
        puestos: [
          { escuelaId: 'b', posicion: 1, etiqueta: 'Deportista demostrativo 2' },
          { escuelaId: 'a', posicion: 2, etiqueta: 'Deportista demostrativo 1' },
        ],
        bronceSinDefinir: false,
      },
    ],
    clasificacion: aprobada
      ? [
          { escuelaId: 'a', puntos: 17, posicion: 1 },
          { escuelaId: 'b', puntos: 12, posicion: 2 },
        ]
      : null,
    reglaClasificacion: aprobada ? 'APROBADA' : 'PROPUESTA',
    mejoresMarcas: [
      {
        pruebaId: 'p50',
        competenciaId: 'nat',
        prueba: '50 m libre',
        tipoMarca: 'TIEMPO',
        marca: 2988,
        escuelaId: 'b',
        etiqueta: 'Deportista demostrativo 2',
        precision: 'ELECTRONICA',
        vientoDecimas: null,
        estado: 'POR_VALIDAR',
      },
    ],
    estadisticas: [
      {
        escuelaId: 'a',
        pj: 2,
        g: 2,
        e: 0,
        p: 0,
        aFavor: 3,
        enContra: 2,
        oro: 1,
        plata: 1,
        bronce: 0,
      },
    ],
  });
}

const ctx = (filtros: ContextoReporte['filtros'] = {}, aprobada = false): ContextoReporte => ({
  datos: datos(aprobada),
  filtros,
  incidencias: [
    {
      instante: '2027-05-10T18:00:00.000Z',
      accion: 'Reprogramación',
      entidad: 'encuentro',
      motivo: 'Lluvia en la sede',
      usuario: 'org@ejemplo.pe',
    },
  ],
});
const filtrosDe = { fecha: '2027-05-10', escuelaId: 'a', competenciaId: 'futsal', sedeId: 's1' };
const textos = (d: ReturnType<(typeof REPORTES)[number]['construir']>) => JSON.stringify(d.bloques);

describe('Catálogo de reportes', () => {
  it('tiene los 26 reportes del encargo, numerados y con id único', () => {
    expect(REPORTES.map((r) => r.numero)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
    expect(new Set(REPORTES.map((r) => r.id)).size).toBe(26);
  });

  it('los oficiales de informe llevan firmas rotuladas; los informativos, no (CA2)', () => {
    const premiacion = reportePorId('premiacion')!.construir(ctx());
    expect(premiacion.tipo).toBe('OFICIAL');
    expect(premiacion.bloques.at(-1)).toMatchObject({ tipo: 'firmas' });
    const general = reportePorId('programacion-general')!.construir(ctx());
    expect(general.tipo).toBe('INFORMATIVO');
    expect(general.bloques.some((b) => b.tipo === 'firmas')).toBe(false);
  });

  it('clasificación sin regla aprobada → aviso y sin puntajes ni firmas (CA3)', () => {
    const d = reportePorId('clasificacion-general')!.construir(ctx());
    expect(textos(d)).toMatch(/Pendiente de aprobación del reglamento/);
    expect(d.bloques.some((b) => b.tipo === 'tabla' || b.tipo === 'firmas')).toBe(false);
    const ok = reportePorId('clasificacion-general')!.construir(ctx({}, true));
    expect(ok.bloques.some((b) => b.tipo === 'tabla')).toBe(true);
  });

  it('aplica filtros y los muestra (CA4)', () => {
    const diaria = reportePorId('programacion-diaria')!.construir(ctx({ fecha: '2027-05-10' }));
    expect(diaria.filtros[0]![0]).toBe('Fecha');
    // 14:00Z y 16:00Z del 10/05 son 09:00 y 11:00 en Lima; la final del 11/05 no aparece.
    expect(textos(diaria)).toMatch(/09:00/);
    expect(textos(diaria)).toMatch(/11:00/);
    expect(textos(diaria)).not.toMatch(/"10:00"/);
    const escuela = reportePorId('informe-escuela')!.construir(ctx({ escuelaId: 'b' }));
    expect(escuela.filtros).toEqual([['Escuela', 'Escuela B']]);
    expect(textos(escuela)).toMatch(/Oro/);
  });

  it('el desempate y los nulos de campo aparecen; los reportes sin datos lo dicen', () => {
    expect(textos(reportePorId('resultados-colectivos')!.construir(ctx()))).toMatch(/desemp\. 4–3/);
    expect(textos(reportePorId('ranking-atletismo')!.construir(ctx()))).toMatch(/5\.60 m/);
    const vacio = datos(false);
    vacio.individuales = [];
    expect(
      textos(reportePorId('resultados-natacion')!.construir({ datos: vacio, filtros: {} })),
    ).toMatch(/Sin resultados publicados/);
  });
});

describe('Renderizadores (CA1, CA5)', () => {
  it('generan los 26 reportes en Word y PDF', async () => {
    for (const r of REPORTES) {
      const d = r.construir(
        ctx(
          Object.fromEntries(
            r.filtros.map((f) => [
              f === 'fecha' ? 'fecha' : `${f}Id`,
              (filtrosDe as Record<string, string>)[f === 'fecha' ? 'fecha' : `${f}Id`],
            ]),
          ),
        ),
      );
      const word = (await renderWord(d, emision, logos)) as Uint8Array;
      const pdf = renderPdf(d, emision, logos) as Uint8Array;
      expect(word.length, r.id).toBeGreaterThan(5000);
      expect(String.fromCharCode(...word.slice(0, 2))).toBe('PK'); // .docx = zip
      expect(String.fromCharCode(...pdf.slice(0, 5))).toBe('%PDF-');
      if (process.env['GUARDAR_REPORTES']) {
        writeFileSync(
          `${process.env['GUARDAR_REPORTES']}/${String(r.numero).padStart(2, '0')}-${r.id}.pdf`,
          pdf,
        );
        writeFileSync(
          `${process.env['GUARDAR_REPORTES']}/${String(r.numero).padStart(2, '0')}-${r.id}.docx`,
          word,
        );
      }
    }
  }, 60_000);

  it('el PDF lleva la leyenda demostrativa y la numeración', () => {
    const pdf = renderPdf(reportePorId('medallero')!.construir(ctx()), emision, null) as Uint8Array;
    const txt = new TextDecoder('latin1').decode(pdf);
    expect(txt).toMatch(/DATOS DEMOSTRATIVOS/);
    expect(txt).toMatch(/P.gina 1 de 1/);
    expect(txt).toMatch(/Espacio para firma/);
  });
});
