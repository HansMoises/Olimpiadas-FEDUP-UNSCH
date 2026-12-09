export const ESTADOS_EDICION = ['BORRADOR', 'ABIERTA', 'EN_CURSO', 'CERRADA', 'ARCHIVADA'] as const;
export type EstadoEdicion = (typeof ESTADOS_EDICION)[number];

const SIGUIENTE: Readonly<Record<EstadoEdicion, EstadoEdicion | null>> = {
  BORRADOR: 'ABIERTA',
  ABIERTA: 'EN_CURSO',
  EN_CURSO: 'CERRADA',
  CERRADA: 'ARCHIVADA',
  ARCHIVADA: null,
};

/** El ciclo de vida solo avanza un paso (doc 16 §3.1). */
export function transicionEdicionValida(desde: EstadoEdicion, hacia: EstadoEdicion): boolean {
  return SIGUIENTE[desde] === hacia;
}

/** RN-022: las ediciones cerradas son de solo lectura. */
export function edicionEditable(estado: EstadoEdicion): boolean {
  return estado !== 'CERRADA' && estado !== 'ARCHIVADA';
}

/** POR_DEFINIR: rama aún no fijada por el reglamento (no se inventa). */
export const RAMAS = ['VARONES', 'MUJERES', 'MIXTO', 'POR_DEFINIR'] as const;
export type Rama = (typeof RAMAS)[number];

export const TIPOS_MARCA = ['MARCADOR', 'TIEMPO', 'DISTANCIA', 'PUNTOS'] as const;
export type TipoMarca = (typeof TIPOS_MARCA)[number];

export const ORIGENES_ESCUELA = ['APORTADA', 'OFICIAL'] as const;
export type OrigenEscuela = (typeof ORIGENES_ESCUELA)[number];

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Código estable de escuela derivado del nombre (no inventa siglas). */
export function codigoEscuela(nombre: string): string {
  return sinTildes(nombre)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Forma canónica del nombre de una prueba para evitar duplicados («200 m pecho»). */
export function nombrePruebaNormalizado(nombre: string): string {
  return sinTildes(nombre).toLowerCase().trim().replace(/\s+/g, ' ');
}
