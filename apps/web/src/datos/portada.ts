/**
 * Datos de la portada mientras no existan las instantáneas públicas (EP-06, Sprint 5).
 * - ESCUELAS y DISCIPLINAS: aportados por el solicitante (00_Contexto_Maestro §4–5), pendientes de validación.
 * - Todo lo marcado como DEMO es ficticio y se muestra con la etiqueta «Datos demostrativos» (RN-026).
 */

export const ESCUELAS = [
  'Administración de Empresas',
  'Agronomía',
  'Antropología Social',
  'Arqueología e Historia',
  'Arquitectura',
  'Biología',
  'Ciencias de la Comunicación',
  'Ciencias Físico-Matemáticas',
  'Contabilidad y Auditoría',
  'Derecho',
  'Economía',
  'Educación Física',
  'Educación Inicial',
  'Educación Primaria',
  'Educación Secundaria',
  'Enfermería',
  'Farmacia y Bioquímica',
  'Ingeniería Agrícola',
  'Ingeniería Agroforestal',
  'Ingeniería Agroindustrial',
  'Ingeniería Ambiental',
  'Ingeniería Civil',
  'Ingeniería de Minas',
  'Ingeniería de Sistemas',
  'Ingeniería en Industrias Alimentarias',
  'Ingeniería Química',
  'Medicina Humana',
  'Medicina Veterinaria',
  'Obstetricia',
  'Psicología',
  'Trabajo Social',
] as const;

const MENORES = new Set(['de', 'del', 'en', 'e', 'y', 'la', 'las', 'los']);

/** Iniciales para el distintivo circular (no son siglas oficiales). */
export function iniciales(nombre: string): string {
  const palabras = nombre.split(/[\s-]+/).filter((p) => p && !MENORES.has(p.toLowerCase()));
  if (palabras.length === 1) return (palabras[0] ?? '').slice(0, 2).toUpperCase();
  return palabras
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export interface DisciplinaPortada {
  nombre: string;
  tipo: 'Colectiva' | 'Individual';
  ramas: string;
  imagen?: string;
}

export const DISCIPLINAS: DisciplinaPortada[] = [
  {
    nombre: 'Vóley',
    tipo: 'Colectiva',
    ramas: 'Varones y mujeres',
    imagen: '/img/disciplina-voley.webp',
  },
  {
    nombre: 'Futsal',
    tipo: 'Colectiva',
    ramas: 'Varones y mujeres',
    imagen: '/img/disciplina-futsal.webp',
  },
  {
    nombre: 'Básquetbol',
    tipo: 'Colectiva',
    ramas: 'Varones y mujeres',
    imagen: '/img/disciplina-basquetbol.webp',
  },
  { nombre: 'Fútbol', tipo: 'Colectiva', ramas: 'Varones' },
  { nombre: 'Frontón', tipo: 'Individual', ramas: 'Damas y varones' },
  { nombre: 'Atletismo', tipo: 'Individual', ramas: 'Por definir' },
  { nombre: 'Natación', tipo: 'Individual', ramas: 'Por definir' },
  { nombre: 'Karate', tipo: 'Individual', ramas: 'Por definir' },
  { nombre: 'Kickboxing', tipo: 'Individual', ramas: 'Por definir' },
  { nombre: 'Wushu Taolu', tipo: 'Individual', ramas: 'Por definir' },
  { nombre: 'Wushu Sanda', tipo: 'Individual', ramas: 'Por definir' },
];

export const JORNADAS = [
  { dia: 'D1', texto: 'Inauguración' },
  { dia: 'D2', texto: 'Inicio de la fase de grupos' },
  { dia: 'D3–D7', texto: 'Competencias' },
  { dia: 'D8', texto: 'Finales, premiación y clausura' },
];

// ---------------------------------------------------------------- DEMO (ficticio)

export type EstadoEncuentro = 'EN_VIVO' | 'PROGRAMADO' | 'FINALIZADO';

export interface EncuentroDemo {
  disciplina: string;
  estado: EstadoEncuentro;
  detalle: string;
  local: string;
  visitante: string;
  marcador?: [number, number];
  pie: string;
}

export const EN_VIVO_DEMO: EncuentroDemo[] = [
  {
    disciplina: 'Futsal · Varones',
    estado: 'EN_VIVO',
    detalle: '2.º tiempo · 14’',
    local: 'Ingeniería de Sistemas',
    visitante: 'Derecho',
    marcador: [3, 2],
    pie: 'Fase de grupos · Sede A',
  },
  {
    disciplina: 'Vóley · Mujeres',
    estado: 'EN_VIVO',
    detalle: 'Sets 2–1',
    local: 'Enfermería',
    visitante: 'Obstetricia',
    marcador: [2, 1],
    pie: 'Fase de grupos · Sede B',
  },
  {
    disciplina: 'Básquetbol · Varones',
    estado: 'PROGRAMADO',
    detalle: '16:00',
    local: 'Ingeniería Civil',
    visitante: 'Economía',
    pie: 'Fase de grupos · Sede A',
  },
  {
    disciplina: 'Fútbol · Varones',
    estado: 'PROGRAMADO',
    detalle: '17:30',
    local: 'Agronomía',
    visitante: 'Medicina Humana',
    pie: 'Fase de grupos · Sede C',
  },
];

export const AGENDA_DEMO = [
  {
    hora: '09:00',
    titulo: 'Natación · 100 m libre · Serie 1',
    lugar: 'Sede C',
    estado: 'PROGRAMADO' as const,
  },
  {
    hora: '11:30',
    titulo: 'Futsal Varones · Ingeniería de Sistemas vs Derecho',
    lugar: 'Sede A',
    estado: 'EN_VIVO' as const,
  },
  {
    hora: '15:00',
    titulo: 'Atletismo · 400 m · Final',
    lugar: 'Sede D',
    estado: 'PROGRAMADO' as const,
  },
  {
    hora: '16:00',
    titulo: 'Básquetbol Varones · Ingeniería Civil vs Economía',
    lugar: 'Sede A',
    estado: 'PROGRAMADO' as const,
  },
];

export const RESULTADOS_DEMO = [
  {
    competencia: 'Fútbol Varones · Grupo A',
    ganador: 'Ingeniería de Minas',
    perdedor: 'Contabilidad y Auditoría',
    marcador: '2 – 0',
  },
  {
    competencia: 'Vóley Varones · Grupo B',
    ganador: 'Educación Física',
    perdedor: 'Arquitectura',
    marcador: '3 – 1',
  },
  {
    competencia: 'Básquetbol Mujeres · Grupo A',
    ganador: 'Administración de Empresas',
    perdedor: 'Biología',
    marcador: '48 – 41',
  },
  {
    competencia: 'Frontón Damas · Semifinal',
    ganador: 'Derecho',
    perdedor: 'Trabajo Social',
    marcador: '2 – 0',
  },
];

export const GRUPO_DEMO = {
  titulo: 'Futsal Varones · Grupo A',
  filas: [
    { escuela: 'Ingeniería de Sistemas', pj: 3, g: 3, e: 0, p: 0, dg: '+7', pts: 9 },
    { escuela: 'Derecho', pj: 3, g: 2, e: 0, p: 1, dg: '+3', pts: 6 },
    { escuela: 'Contabilidad y Auditoría', pj: 3, g: 1, e: 0, p: 2, dg: '-2', pts: 3 },
    { escuela: 'Agronomía', pj: 3, g: 0, e: 0, p: 3, dg: '-8', pts: 0 },
  ],
};

export const MEDALLERO_DEMO = [
  { escuela: 'Educación Física', oro: 6, plata: 3, bronce: 2 },
  { escuela: 'Ingeniería de Sistemas', oro: 4, plata: 5, bronce: 3 },
  { escuela: 'Medicina Humana', oro: 4, plata: 2, bronce: 4 },
  { escuela: 'Derecho', oro: 3, plata: 4, bronce: 1 },
  { escuela: 'Ingeniería Civil', oro: 2, plata: 3, bronce: 5 },
];

export const NOTICIAS_DEMO = [
  {
    etiqueta: 'Comunicado',
    titulo: 'Así se verán los comunicados oficiales de la organización',
    resumen:
      'Ejemplo de noticia destacada: aquí se publicarán los anuncios de FEDUP UNSCH con fecha y versión.',
    imagen: '/img/portada-inauguracion.webp',
  },
  {
    etiqueta: 'Cambio de programación',
    titulo: 'Ejemplo: un encuentro reprogramado aparece aquí con su nuevo horario',
    resumen: 'Los cambios de horario se publican con el motivo y quedan registrados.',
  },
  {
    etiqueta: 'Premiación',
    titulo: 'Ejemplo: aviso de la ceremonia de medallas de una disciplina',
    resumen: 'Las premiaciones se anuncian junto con el medallero actualizado.',
  },
];
