/**
 * Documento neutro (ADR-006): los constructores de reportes producen esta estructura y los
 * renderizadores la convierten a Word o PDF con la misma plantilla institucional.
 */
export type Celda = string | number;

export type Bloque =
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'parrafo'; texto: string }
  | { tipo: 'aviso'; texto: string }
  | {
      tipo: 'tabla';
      columnas: string[];
      filas: Celda[][];
      /** Índices de columnas numéricas (se alinean a la derecha). */
      numericas?: number[];
    }
  | { tipo: 'barras'; titulo: string; datos: { etiqueta: string; valor: number }[] }
  | { tipo: 'firmas'; cargos: string[] };

export type TipoReporte = 'OFICIAL' | 'INFORMATIVO';

export interface Documento {
  titulo: string;
  tipo: TipoReporte;
  /** Filtros aplicados, ya legibles: [«Escuela», «Ingeniería Civil»]. */
  filtros: [string, string][];
  bloques: Bloque[];
}

/** Metadatos de la emisión (los devuelve el servidor al registrarla). */
export interface Emision {
  codigo: string;
  emisor: string;
  /** ISO UTC; se muestra en hora de Lima. */
  emitidoEn: string;
  edicion: string;
  /** Versión de la instantánea usada (RN-024). */
  versionDatos: number;
  publicadoEn: string;
  demostrativo: boolean;
}

export const INSTITUCION = {
  universidad: 'Universidad Nacional de San Cristóbal de Huamanga',
  vicerrectorado: 'Vicerrectorado Académico',
  direccion: 'Dirección de Bienestar Universitario',
  evento: '18° Juegos Inter Escuelas 2027 FEDUP UNSCH',
} as const;

export const LEYENDA: Record<TipoReporte, string> = {
  OFICIAL: 'Documento oficial',
  INFORMATIVO: 'Exportación informativa — no constituye documento oficial',
};

export const LEYENDA_DEMO = 'DATOS DEMOSTRATIVOS — no corresponden a resultados oficiales';
export const SIN_DATOS = 'Sin resultados publicados para este reporte.';

export const fechaHoraLima = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(iso));

export const nombreArchivo = (d: Documento, e: Emision, ext: 'docx' | 'pdf') =>
  `${e.codigo}-${d.titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()}.${ext}`;
