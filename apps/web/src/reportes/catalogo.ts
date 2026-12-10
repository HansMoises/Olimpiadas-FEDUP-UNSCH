import type { DatosPublicos } from '@unsch/contracts';
import { SIN_DATOS, type Bloque, type Celda, type Documento, type TipoReporte } from './modelo';
import { ETIQUETA_METODO, ETIQUETA_RONDA, formatearMarca, formatearViento } from '../datos/marcas';

export type Filtro = 'fecha' | 'escuela' | 'competencia' | 'sede';
export interface Filtros {
  /** AAAA-MM-DD (día civil de Lima). */
  fecha?: string;
  escuelaId?: string;
  competenciaId?: string;
  sedeId?: string;
}
export interface Incidencia {
  instante: string;
  accion: string;
  entidad: string;
  motivo: string | null;
  usuario: string;
}
export interface ContextoReporte {
  datos: DatosPublicos;
  filtros: Filtros;
  /** Solo para el informe de incidencias (requiere `auditoria.ver`). */
  incidencias?: Incidencia[];
}
export interface DefReporte {
  id: string;
  numero: number;
  titulo: string;
  grupo: 'Programación' | 'Competencia' | 'Resultados' | 'Clasificaciones' | 'Informes';
  tipo: TipoReporte;
  /** Filtros que admite; los de `obligatorios` deben elegirse antes de generar. */
  filtros: Filtro[];
  obligatorios: Filtro[];
  usaAuditoria?: boolean;
  construir: (ctx: ContextoReporte) => Documento;
}

// ── Utilidades ──────────────────────────────────────────────────────────────

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const ESTADO: Record<string, string> = {
  SIN_PROGRAMAR: 'Sin programar',
  PROGRAMADO: 'Programado',
  REPROGRAMADO: 'Reprogramado',
  EN_CURSO: 'En curso',
  FINALIZADO: 'Finalizado',
  SUSPENDIDO: 'Suspendido',
};
const FIRMAS = ['Representante de FEDUP UNSCH', 'Dirección de Bienestar Universitario'];
const COMBATE = new Set(['Karate', 'Kickboxing', 'Wushu Sanda']);

const lima = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', ...o }).format(new Date(iso));
export const diaLima = (iso: string) => {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
  return p; // AAAA-MM-DD
};
const fecha = (iso: string | null) =>
  iso ? lima(iso, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const hora = (iso: string | null) =>
  iso ? lima(iso, { hour: '2-digit', minute: '2-digit', hour12: false }) : '—';
const diaLargo = (aaaammdd: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${aaaammdd}T12:00:00Z`));

function indices(d: DatosPublicos) {
  const escuela = new Map(d.escuelas.map((e) => [e.id, e.nombre]));
  const sede = new Map(d.sedes.map((s) => [s.id, s.nombre]));
  const comp = new Map(d.competencias.map((c) => [c.id, c]));
  return {
    escuela: (id: string | null | undefined) => (id ? (escuela.get(id) ?? id) : '—'),
    sede: (id: string | null) => (id ? (sede.get(id) ?? id) : 'Por confirmar'),
    comp: (id: string) => {
      const c = comp.get(id);
      return c ? [c.disciplina, RAMA[c.rama]].filter(Boolean).join(' ') : id;
    },
    disciplina: (id: string) => comp.get(id)?.disciplina ?? '',
  };
}

type Encuentro = DatosPublicos['encuentros'][number];
const marcador = (e: Encuentro) => {
  const m = e.marcador;
  if (!m) return '—';
  return `${m.local}–${m.visitante}${m.desempate ? ` (desemp. ${m.desempate[0]}–${m.desempate[1]})` : ''}`;
};
const porInicio = (a: Encuentro, b: Encuentro) => (a.inicio ?? '9').localeCompare(b.inicio ?? '9');
const tabla = (columnas: string[], filas: Celda[][], numericas?: number[]): Bloque =>
  filas.length
    ? { tipo: 'tabla', columnas, filas, ...(numericas ? { numericas } : {}) }
    : { tipo: 'parrafo', texto: SIN_DATOS };

function doc(
  def: Pick<DefReporte, 'titulo' | 'tipo'>,
  ctx: ContextoReporte,
  bloques: Bloque[],
  firmas = false,
): Documento {
  const ix = indices(ctx.datos);
  const filtros: [string, string][] = [];
  if (ctx.filtros.fecha) filtros.push(['Fecha', diaLargo(ctx.filtros.fecha)]);
  if (ctx.filtros.escuelaId) filtros.push(['Escuela', ix.escuela(ctx.filtros.escuelaId)]);
  if (ctx.filtros.competenciaId) filtros.push(['Competencia', ix.comp(ctx.filtros.competenciaId)]);
  if (ctx.filtros.sedeId) filtros.push(['Sede', ix.sede(ctx.filtros.sedeId)]);
  return {
    titulo: def.titulo,
    tipo: def.tipo,
    filtros,
    bloques: firmas ? [...bloques, { tipo: 'firmas', cargos: FIRMAS }] : bloques,
  };
}

/** Programación agrupada por día de Lima. */
function programacion(ctx: ContextoReporte, filtro: (e: Encuentro) => boolean): Bloque[] {
  const ix = indices(ctx.datos);
  const lista = ctx.datos.encuentros.filter((e) => e.inicio && filtro(e)).sort(porInicio);
  if (lista.length === 0)
    return [{ tipo: 'parrafo', texto: 'No hay encuentros programados para este filtro.' }];
  const dias = [...new Set(lista.map((e) => diaLima(e.inicio!)))];
  const bloques: Bloque[] = dias.flatMap((dia) => [
    { tipo: 'titulo', texto: diaLargo(dia) } as Bloque,
    tabla(
      ['Hora', 'Competencia', 'Fase', 'Local', 'Visitante', 'Sede', 'Estado'],
      lista
        .filter((e) => diaLima(e.inicio!) === dia)
        .map((e) => [
          hora(e.inicio),
          ix.comp(e.competenciaId),
          e.grupo ?? '—',
          ix.escuela(e.localId),
          ix.escuela(e.visitanteId),
          ix.sede(e.sedeId),
          ESTADO[e.estado] ?? e.estado,
        ]),
    ),
  ]);
  bloques.push({
    tipo: 'parrafo',
    texto:
      'Las series, finales y combates individuales figuran en los reportes de resultados individuales al publicarse.',
  });
  return bloques;
}

const deCompetencia = (ctx: ContextoReporte) => (id: string) =>
  !ctx.filtros.competenciaId || id === ctx.filtros.competenciaId;

function resultadosIndividuales(
  ctx: ContextoReporte,
  incluir: (p: DatosPublicos['individuales'][number]) => boolean,
): Bloque[] {
  const ix = indices(ctx.datos);
  const pruebas = ctx.datos.individuales.filter(
    (p) => incluir(p) && deCompetencia(ctx)(p.competenciaId),
  );
  if (pruebas.length === 0) return [{ tipo: 'parrafo', texto: SIN_DATOS }];
  return pruebas.flatMap((p) => [
    { tipo: 'titulo', texto: `${ix.comp(p.competenciaId)} · ${p.prueba}` } as Bloque,
    ...p.hojas.flatMap((h): Bloque[] => {
      const ent = new Map(h.entradas.map((e) => [e.participanteId, e]));
      const r = h.resultado;
      const sub: Bloque = {
        tipo: 'parrafo',
        texto: `${ETIQUETA_RONDA[h.ronda]} ${h.numero}${h.inicio ? ` · ${fecha(h.inicio)} ${hora(h.inicio)}` : ''}${r.tipo === 'MARCA' && r.precision ? ` · Cronometraje ${r.precision === 'MANUAL' ? 'manual' : 'electrónico'}` : ''}`,
      };
      if (r.tipo === 'COMBATE') {
        const rojo = h.entradas.find((e) => e.carril === 1);
        const azul = h.entradas.find((e) => e.carril === 2);
        return [
          sub,
          tabla(
            ['Rojo', 'Puntos', 'Azul', 'Método', 'Ganador'],
            [
              [
                ix.escuela(rojo?.escuelaId),
                `${r.rojo}–${r.azul}`,
                ix.escuela(azul?.escuelaId),
                ETIQUETA_METODO[r.metodo] ?? r.metodo,
                r.ganador === 'ROJO' ? 'Rojo' : 'Azul',
              ],
            ],
          ),
        ];
      }
      return [
        sub,
        tabla(
          ['Pos.', 'Escuela', 'Participante', 'Carril', 'Marca', 'Viento'],
          r.filas.map((f) => {
            const e = ent.get(f.participanteId);
            return [
              f.posicion ?? '—',
              ix.escuela(e?.escuelaId),
              e?.etiqueta ?? '',
              e?.carril ?? '',
              f.estado === 'NORMAL' ? formatearMarca(p.tipoMarca, f.marca) : f.estado,
              formatearViento(f.vientoDecimas),
            ];
          }),
          [0, 3],
        ),
      ];
    }),
  ]);
}

/** Ranking por prueba: mejor marca de cada participante en todas las hojas publicadas. */
function ranking(ctx: ContextoReporte, disciplina: string): Bloque[] {
  const ix = indices(ctx.datos);
  const pruebas = ctx.datos.individuales.filter(
    (p) => ix.disciplina(p.competenciaId) === disciplina && p.tipoMarca,
  );
  if (pruebas.length === 0) return [{ tipo: 'parrafo', texto: SIN_DATOS }];
  return pruebas.flatMap((p) => {
    const mejor = new Map<string, { escuela: string; etiqueta: string; marca: number }>();
    for (const h of p.hojas) {
      if (h.resultado.tipo !== 'MARCA') continue;
      const ent = new Map(h.entradas.map((e) => [e.participanteId, e]));
      for (const f of h.resultado.filas) {
        const e = ent.get(f.participanteId);
        if (!e || f.estado !== 'NORMAL' || f.marca === null) continue;
        const prev = mejor.get(f.participanteId);
        const mejora =
          !prev || (p.tipoMarca === 'TIEMPO' ? f.marca < prev.marca : f.marca > prev.marca);
        if (mejora)
          mejor.set(f.participanteId, {
            escuela: ix.escuela(e.escuelaId),
            etiqueta: e.etiqueta,
            marca: f.marca,
          });
      }
    }
    const filas = [...mejor.values()].sort((a, b) =>
      p.tipoMarca === 'TIEMPO' ? a.marca - b.marca : b.marca - a.marca,
    );
    return [
      { tipo: 'titulo', texto: `${ix.comp(p.competenciaId)} · ${p.prueba}` } as Bloque,
      tabla(
        ['#', 'Escuela', 'Participante', 'Mejor marca'],
        filas.map((f, i) => [i + 1, f.escuela, f.etiqueta, formatearMarca(p.tipoMarca, f.marca)]),
        [0],
      ),
    ];
  });
}

function medalleroTabla(ctx: ContextoReporte, limite?: number): Bloque[] {
  const ix = indices(ctx.datos);
  const filas = ctx.datos.medallero.slice(0, limite);
  if (filas.length === 0) return [{ tipo: 'parrafo', texto: 'Aún no hay medallas publicadas.' }];
  return [
    tabla(
      ['#', 'Escuela', 'Oro', 'Plata', 'Bronce', 'Total'],
      filas.map((f) => [f.posicion, ix.escuela(f.escuelaId), f.oro, f.plata, f.bronce, f.total]),
      [0, 2, 3, 4, 5],
    ),
    {
      tipo: 'barras',
      titulo: 'Medallas totales por escuela',
      datos: filas.slice(0, 10).map((f) => ({ etiqueta: ix.escuela(f.escuelaId), valor: f.total })),
    },
  ];
}

function clasificacionBloques(ctx: ContextoReporte): Bloque[] {
  const ix = indices(ctx.datos);
  const c = ctx.datos.clasificacion;
  if (!c) {
    return [
      {
        tipo: 'aviso',
        texto:
          'Pendiente de aprobación del reglamento: la clasificación general se emitirá cuando FEDUP UNSCH apruebe la fórmula oficial de puntaje (RN-019).',
      },
    ];
  }
  if (c.length === 0) return [{ tipo: 'parrafo', texto: SIN_DATOS }];
  return [
    tabla(
      ['#', 'Escuela', 'Puntos'],
      c.map((f) => [f.posicion, ix.escuela(f.escuelaId), f.puntos]),
      [0, 2],
    ),
    {
      tipo: 'barras',
      titulo: 'Puntaje por escuela',
      datos: c.slice(0, 10).map((f) => ({ etiqueta: ix.escuela(f.escuelaId), valor: f.puntos })),
    },
  ];
}

const MEDALLA = ['Oro', 'Plata', 'Bronce'];
function campeones(ctx: ContextoReporte): Bloque {
  const ix = indices(ctx.datos);
  return tabla(
    ['Competencia / prueba', 'Campeón', 'Participante'],
    ctx.datos.podios.flatMap((p) =>
      p.puestos
        .filter((x) => x.posicion === 1)
        .map((x) => [p.titulo, ix.escuela(x.escuelaId), x.etiqueta ?? '—']),
    ),
  );
}

function resumen(ctx: ContextoReporte): Bloque {
  const d = ctx.datos;
  const jugados = d.encuentros.filter((e) => e.marcador).length;
  const hojas = d.individuales.reduce((s, p) => s + p.hojas.length, 0);
  const activas = new Set([
    ...d.encuentros.flatMap((e) => [e.localId, e.visitanteId]),
    ...d.individuales.flatMap((p) => p.hojas.flatMap((h) => h.entradas.map((e) => e.escuelaId))),
  ]);
  const medallas = d.medallero.reduce((s, f) => s + f.total, 0);
  return tabla(
    ['Indicador', 'Valor'],
    [
      ['Escuelas con participación registrada', activas.size],
      ['Competencias en el catálogo', d.competencias.length],
      ['Encuentros programados', d.encuentros.filter((e) => e.inicio).length],
      ['Encuentros con resultado publicado', jugados],
      ['Series, finales y combates individuales publicados', hojas],
      ['Medallas entregadas', medallas],
    ],
    [1],
  );
}

// ── Catálogo ────────────────────────────────────────────────────────────────

const def = (
  numero: number,
  id: string,
  titulo: string,
  grupo: DefReporte['grupo'],
  tipo: TipoReporte,
  filtros: Filtro[],
  obligatorios: Filtro[],
  construir: (ctx: ContextoReporte, d: Pick<DefReporte, 'titulo' | 'tipo'>) => Documento,
  usaAuditoria = false,
): DefReporte => ({
  numero,
  id,
  titulo,
  grupo,
  tipo,
  filtros,
  obligatorios,
  usaAuditoria,
  construir: (ctx) => construir(ctx, { titulo, tipo }),
});

export const REPORTES: DefReporte[] = [
  def(
    1,
    'programacion-general',
    'Programación general de los ocho días',
    'Programación',
    'INFORMATIVO',
    [],
    [],
    (c, d) =>
      doc(
        d,
        c,
        programacion(c, () => true),
      ),
  ),
  def(
    2,
    'programacion-diaria',
    'Programación diaria',
    'Programación',
    'INFORMATIVO',
    ['fecha'],
    ['fecha'],
    (c, d) =>
      doc(
        d,
        c,
        programacion(c, (e) => diaLima(e.inicio!) === c.filtros.fecha),
      ),
  ),
  def(
    3,
    'programacion-escuela',
    'Programación por escuela',
    'Programación',
    'INFORMATIVO',
    ['escuela'],
    ['escuela'],
    (c, d) =>
      doc(
        d,
        c,
        programacion(
          c,
          (e) => e.localId === c.filtros.escuelaId || e.visitanteId === c.filtros.escuelaId,
        ),
      ),
  ),
  def(
    4,
    'programacion-disciplina',
    'Programación por disciplina',
    'Programación',
    'INFORMATIVO',
    ['competencia'],
    ['competencia'],
    (c, d) =>
      doc(
        d,
        c,
        programacion(c, (e) => e.competenciaId === c.filtros.competenciaId),
      ),
  ),
  def(
    5,
    'programacion-sede',
    'Programación por sede',
    'Programación',
    'INFORMATIVO',
    ['sede'],
    ['sede'],
    (c, d) =>
      doc(
        d,
        c,
        programacion(c, (e) => e.sedeId === c.filtros.sedeId),
      ),
  ),
  def(
    6,
    'fixture',
    'Fixture deportivo',
    'Competencia',
    'INFORMATIVO',
    ['competencia'],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const comps = [...new Set(c.datos.encuentros.map((e) => e.competenciaId))].filter(
        deCompetencia(c),
      );
      const bloques = comps.flatMap((id): Bloque[] => [
        { tipo: 'titulo', texto: ix.comp(id) },
        tabla(
          ['Fase', 'Ronda', 'Local', 'Visitante', 'Fecha', 'Hora', 'Sede', 'Resultado'],
          c.datos.encuentros
            .filter((e) => e.competenciaId === id)
            .sort((a, b) => (a.grupo ?? '').localeCompare(b.grupo ?? '') || a.ronda - b.ronda)
            .map((e) => [
              e.grupo ?? '—',
              e.ronda,
              ix.escuela(e.localId),
              ix.escuela(e.visitanteId),
              fecha(e.inicio),
              hora(e.inicio),
              ix.sede(e.sedeId),
              marcador(e),
            ]),
          [1],
        ),
      ]);
      return doc(d, c, bloques.length ? bloques : [{ tipo: 'parrafo', texto: SIN_DATOS }]);
    },
  ),
  def(
    7,
    'fase-grupos',
    'Fase de grupos',
    'Competencia',
    'INFORMATIVO',
    ['competencia'],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const tablas = c.datos.tablas.filter((t) => deCompetencia(c)(t.competenciaId));
      const bloques = tablas.flatMap((t): Bloque[] => [
        { tipo: 'titulo', texto: `${ix.comp(t.competenciaId)} · ${t.grupo}` },
        tabla(
          ['Escuela'],
          [...t.filas]
            .sort((a, b) => ix.escuela(a.escuelaId).localeCompare(ix.escuela(b.escuelaId)))
            .map((f) => [ix.escuela(f.escuelaId)]),
        ),
      ]);
      return doc(
        d,
        c,
        bloques.length
          ? bloques
          : [{ tipo: 'parrafo', texto: 'No hay grupos sorteados publicados.' }],
      );
    },
  ),
  def(
    8,
    'tablas-posiciones',
    'Tablas de posiciones',
    'Competencia',
    'OFICIAL',
    ['competencia'],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const tablas = c.datos.tablas.filter((t) => deCompetencia(c)(t.competenciaId));
      const bloques = tablas.flatMap((t): Bloque[] => [
        { tipo: 'titulo', texto: `${ix.comp(t.competenciaId)} · ${t.grupo}` },
        ...(t.reglaEstado === 'PROPUESTA'
          ? [
              {
                tipo: 'aviso',
                texto: 'Reglas de puntuación pendientes de validación por FEDUP.',
              } as Bloque,
            ]
          : []),
        tabla(
          ['#', 'Escuela', 'PJ', 'G', 'E', 'P', 'AF', 'EC', 'DIF', 'PTS'],
          t.filas.map((f) => [
            f.posicion,
            ix.escuela(f.escuelaId),
            f.pj,
            f.g,
            f.e,
            f.p,
            f.aFavor,
            f.enContra,
            f.diferencia,
            f.puntos,
          ]),
          [0, 2, 3, 4, 5, 6, 7, 8, 9],
        ),
      ]);
      return doc(d, c, bloques.length ? bloques : [{ tipo: 'parrafo', texto: SIN_DATOS }]);
    },
  ),
  def(
    9,
    'llaves',
    'Llaves eliminatorias',
    'Competencia',
    'OFICIAL',
    ['competencia'],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const enc = new Map(c.datos.encuentros.map((e) => [e.id, e]));
      const llaves = c.datos.llaves.filter((l) => deCompetencia(c)(l.competenciaId));
      const FASE: Record<string, string> = {
        OCTAVOS: 'Octavos',
        CUARTOS: 'Cuartos',
        SEMIFINAL: 'Semifinal',
        FINAL: 'Final',
        TERCER_PUESTO: 'Tercer puesto',
      };
      const bloques = llaves.flatMap((l): Bloque[] => [
        { tipo: 'titulo', texto: ix.comp(l.competenciaId) },
        tabla(
          ['Fase', 'Local', 'Visitante', 'Resultado', 'Ganador'],
          l.cruces
            .filter((x) => x.estado !== 'VACIO')
            .map((x) => {
              const e = x.encuentroId ? enc.get(x.encuentroId) : undefined;
              return [
                FASE[x.fase] ?? x.fase,
                ix.escuela(x.localId),
                ix.escuela(x.visitanteId),
                x.directo ? 'Pase directo' : e ? marcador(e) : '—',
                x.ganadorId ? ix.escuela(x.ganadorId) : 'Por definir',
              ];
            }),
        ),
        {
          tipo: 'parrafo',
          texto: `Campeón: ${l.campeonId ? ix.escuela(l.campeonId) : 'por definir'}.`,
        },
      ]);
      return doc(
        d,
        c,
        bloques.length
          ? bloques
          : [{ tipo: 'parrafo', texto: 'No hay llaves eliminatorias publicadas.' }],
      );
    },
  ),
  def(
    10,
    'resultados-colectivos',
    'Resultados colectivos',
    'Resultados',
    'OFICIAL',
    ['competencia'],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const filas = c.datos.encuentros
        .filter((e) => e.marcador && deCompetencia(c)(e.competenciaId))
        .sort(porInicio)
        .map((e) => [
          fecha(e.inicio),
          ix.comp(e.competenciaId),
          e.grupo ?? '—',
          ix.escuela(e.localId),
          marcador(e),
          ix.escuela(e.visitanteId),
          e.marcador!.parciales.map((p) => `${p[0]}–${p[1]}`).join(' · '),
        ]);
      return doc(d, c, [
        tabla(
          ['Fecha', 'Competencia', 'Fase', 'Local', 'Marcador', 'Visitante', 'Parciales'],
          filas,
        ),
      ]);
    },
  ),
  def(
    11,
    'resultados-individuales',
    'Resultados individuales',
    'Resultados',
    'OFICIAL',
    ['competencia'],
    [],
    (c, d) =>
      doc(
        d,
        c,
        resultadosIndividuales(c, () => true),
      ),
  ),
  def(
    12,
    'resultados-natacion',
    'Resultados de natación',
    'Resultados',
    'OFICIAL',
    [],
    [],
    (c, d) =>
      doc(
        d,
        c,
        resultadosIndividuales(
          c,
          (p) => indices(c.datos).disciplina(p.competenciaId) === 'Natación',
        ),
      ),
  ),
  def(
    13,
    'resultados-atletismo',
    'Resultados de atletismo',
    'Resultados',
    'OFICIAL',
    [],
    [],
    (c, d) =>
      doc(
        d,
        c,
        resultadosIndividuales(
          c,
          (p) => indices(c.datos).disciplina(p.competenciaId) === 'Atletismo',
        ),
      ),
  ),
  def(
    14,
    'resultados-combate',
    'Resultados de deportes de combate',
    'Resultados',
    'OFICIAL',
    [],
    [],
    (c, d) =>
      doc(
        d,
        c,
        resultadosIndividuales(c, (p) => COMBATE.has(indices(c.datos).disciplina(p.competenciaId))),
      ),
  ),
  def(
    15,
    'clasificacion-general',
    'Clasificación general',
    'Clasificaciones',
    'OFICIAL',
    [],
    [],
    (c, d) => doc(d, c, clasificacionBloques(c), c.datos.clasificacion !== null),
  ),
  def(16, 'medallero', 'Medallero', 'Clasificaciones', 'OFICIAL', [], [], (c, d) =>
    doc(d, c, medalleroTabla(c), true),
  ),
  def(17, 'campeones', 'Campeones por disciplina', 'Clasificaciones', 'OFICIAL', [], [], (c, d) =>
    doc(d, c, [campeones(c)], true),
  ),
  def(
    18,
    'mejores-deportistas',
    'Mejores deportistas',
    'Clasificaciones',
    'INFORMATIVO',
    [],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      const m = new Map<
        string,
        { escuela: string; etiqueta: string; o: number; p: number; b: number }
      >();
      for (const podio of c.datos.podios) {
        for (const x of podio.puestos) {
          if (!x.etiqueta || x.posicion > 3) continue;
          const k = `${x.escuelaId}|${x.etiqueta}`;
          const f = m.get(k) ?? {
            escuela: ix.escuela(x.escuelaId),
            etiqueta: x.etiqueta,
            o: 0,
            p: 0,
            b: 0,
          };
          if (x.posicion === 1) f.o++;
          else if (x.posicion === 2) f.p++;
          else f.b++;
          m.set(k, f);
        }
      }
      const filas = [...m.values()].sort((a, b) => b.o - a.o || b.p - a.p || b.b - a.b);
      return doc(d, c, [
        {
          tipo: 'aviso',
          texto:
            'Hasta las inscripciones (Ley 29733) los deportistas se identifican como participantes demostrativos de su escuela.',
        },
        tabla(
          ['#', 'Participante', 'Escuela', 'Oro', 'Plata', 'Bronce'],
          filas.map((f, i) => [i + 1, f.etiqueta, f.escuela, f.o, f.p, f.b]),
          [0, 3, 4, 5],
        ),
      ]);
    },
  ),
  def(
    19,
    'ranking-natacion',
    'Ranking de nadadores',
    'Clasificaciones',
    'INFORMATIVO',
    [],
    [],
    (c, d) => doc(d, c, ranking(c, 'Natación')),
  ),
  def(
    20,
    'ranking-atletismo',
    'Ranking de atletas',
    'Clasificaciones',
    'INFORMATIVO',
    [],
    [],
    (c, d) => doc(d, c, ranking(c, 'Atletismo')),
  ),
  def(
    21,
    'informe-escuela',
    'Informe por escuela',
    'Informes',
    'OFICIAL',
    ['escuela'],
    ['escuela'],
    (c, d) => {
      const ix = indices(c.datos);
      const id = c.filtros.escuelaId!;
      const est = c.datos.estadisticas.find((e) => e.escuelaId === id);
      const med = c.datos.medallero.find((f) => f.escuelaId === id);
      const partidos = c.datos.encuentros
        .filter((e) => e.localId === id || e.visitanteId === id)
        .sort(porInicio);
      const podios = c.datos.podios.flatMap((p) =>
        p.puestos
          .filter((x) => x.escuelaId === id && x.posicion <= 3)
          .map((x) => [p.titulo, MEDALLA[x.posicion - 1]!, x.etiqueta ?? '—']),
      );
      return doc(
        d,
        c,
        [
          { tipo: 'titulo', texto: 'Resumen' },
          tabla(
            ['PJ', 'G', 'E', 'P', 'AF', 'EC', 'Oro', 'Plata', 'Bronce', 'Puesto medallero'],
            [
              [
                est?.pj ?? 0,
                est?.g ?? 0,
                est?.e ?? 0,
                est?.p ?? 0,
                est?.aFavor ?? 0,
                est?.enContra ?? 0,
                med?.oro ?? 0,
                med?.plata ?? 0,
                med?.bronce ?? 0,
                med?.posicion ?? '—',
              ],
            ],
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
          ),
          { tipo: 'titulo', texto: 'Medallas' },
          tabla(['Competencia / prueba', 'Medalla', 'Participante'], podios),
          { tipo: 'titulo', texto: 'Encuentros' },
          tabla(
            ['Fecha', 'Hora', 'Competencia', 'Fase', 'Rival', 'Condición', 'Resultado'],
            partidos.map((e) => [
              fecha(e.inicio),
              hora(e.inicio),
              ix.comp(e.competenciaId),
              e.grupo ?? '—',
              ix.escuela(e.localId === id ? e.visitanteId : e.localId),
              e.localId === id ? 'Local' : 'Visitante',
              marcador(e),
            ]),
          ),
        ],
        true,
      );
    },
  ),
  def(22, 'participacion', 'Informe de participación', 'Informes', 'OFICIAL', [], [], (c, d) => {
    const ix = indices(c.datos);
    const m = new Map<string, { comps: Set<string>; partidos: number; entradas: number }>();
    const f = (id: string) => {
      const x = m.get(id) ?? { comps: new Set<string>(), partidos: 0, entradas: 0 };
      m.set(id, x);
      return x;
    };
    for (const e of c.datos.encuentros) {
      for (const id of [e.localId, e.visitanteId]) {
        f(id).comps.add(e.competenciaId);
        f(id).partidos++;
      }
    }
    for (const p of c.datos.individuales)
      for (const h of p.hojas)
        for (const e of h.entradas) {
          f(e.escuelaId).comps.add(p.competenciaId);
          f(e.escuelaId).entradas++;
        }
    const filas = [...m]
      .sort((a, b) => ix.escuela(a[0]).localeCompare(ix.escuela(b[0])))
      .map(([id, x]) => [ix.escuela(id), x.comps.size, x.partidos, x.entradas]);
    const sin = c.datos.escuelas.filter((e) => !m.has(e.id)).map((e) => e.nombre);
    return doc(
      d,
      c,
      [
        tabla(
          ['Escuela', 'Competencias', 'Encuentros', 'Participaciones individuales publicadas'],
          filas,
          [1, 2, 3],
        ),
        {
          tipo: 'parrafo',
          texto: `Escuelas con participación: ${m.size} de ${c.datos.escuelas.length}.${sin.length ? ` Sin participación registrada: ${sin.join(', ')}.` : ''}`,
        },
      ],
      true,
    );
  }),
  def(
    23,
    'incidencias',
    'Informe de incidencias',
    'Informes',
    'OFICIAL',
    [],
    [],
    (c, d) => {
      const lista = c.incidencias ?? [];
      return doc(
        d,
        c,
        [
          {
            tipo: 'parrafo',
            texto:
              'Reprogramaciones, rechazos y correcciones de resultados registrados en la auditoría inmutable del sistema.',
          },
          lista.length
            ? tabla(
                ['Fecha', 'Hora', 'Incidencia', 'Motivo', 'Registrado por'],
                lista.map((i) => [
                  fecha(i.instante),
                  hora(i.instante),
                  i.accion,
                  i.motivo ?? '—',
                  i.usuario,
                ]),
              )
            : { tipo: 'parrafo', texto: 'No se registraron incidencias.' },
        ],
        true,
      );
    },
    true,
  ),
  def(24, 'premiacion', 'Informe de premiación', 'Informes', 'OFICIAL', [], [], (c, d) => {
    const ix = indices(c.datos);
    const bloques = c.datos.podios.flatMap((p): Bloque[] => [
      { tipo: 'titulo', texto: p.titulo },
      tabla(
        ['Medalla', 'Escuela', 'Participante'],
        p.puestos
          .filter((x) => x.posicion <= 3)
          .map((x) => [MEDALLA[x.posicion - 1]!, ix.escuela(x.escuelaId), x.etiqueta ?? '—']),
      ),
      ...(p.bronceSinDefinir
        ? [
            {
              tipo: 'aviso',
              texto:
                'Bronce pendiente: el reglamento aún no define el bronce sin partido por el tercer puesto.',
            } as Bloque,
          ]
        : []),
    ]);
    return doc(d, c, bloques.length ? bloques : [{ tipo: 'parrafo', texto: SIN_DATOS }], true);
  }),
  def(25, 'clausura', 'Informe de clausura', 'Informes', 'OFICIAL', [], [], (c, d) =>
    doc(
      d,
      c,
      [
        { tipo: 'titulo', texto: 'Resumen de la edición' },
        resumen(c),
        { tipo: 'titulo', texto: 'Campeones' },
        campeones(c),
        { tipo: 'titulo', texto: 'Medallero (diez primeros)' },
        ...medalleroTabla(c, 10),
        { tipo: 'titulo', texto: 'Clasificación general' },
        ...clasificacionBloques(c),
      ],
      true,
    ),
  ),
  def(
    26,
    'informe-final',
    'Informe final de las olimpiadas',
    'Informes',
    'OFICIAL',
    [],
    [],
    (c, d) => {
      const ix = indices(c.datos);
      return doc(
        d,
        c,
        [
          { tipo: 'titulo', texto: '1. Resumen de la edición' },
          resumen(c),
          { tipo: 'titulo', texto: '2. Clasificación general' },
          ...clasificacionBloques(c),
          { tipo: 'titulo', texto: '3. Medallero' },
          ...medalleroTabla(c),
          { tipo: 'titulo', texto: '4. Campeones por disciplina' },
          campeones(c),
          { tipo: 'titulo', texto: '5. Mejores marcas de la edición (por validar)' },
          tabla(
            ['Prueba', 'Marca', 'Escuela', 'Participante'],
            c.datos.mejoresMarcas.map((m) => [
              `${ix.comp(m.competenciaId)} · ${m.prueba}`,
              formatearMarca(m.tipoMarca, m.marca),
              ix.escuela(m.escuelaId),
              m.etiqueta,
            ]),
          ),
          { tipo: 'titulo', texto: '6. Estadísticas por escuela' },
          tabla(
            ['Escuela', 'PJ', 'G', 'E', 'P', 'AF', 'EC'],
            c.datos.estadisticas.map((e) => [
              ix.escuela(e.escuelaId),
              e.pj,
              e.g,
              e.e,
              e.p,
              e.aFavor,
              e.enContra,
            ]),
            [1, 2, 3, 4, 5, 6],
          ),
        ],
        true,
      );
    },
  ),
];

export const reportePorId = (id: string) => REPORTES.find((r) => r.id === id);
