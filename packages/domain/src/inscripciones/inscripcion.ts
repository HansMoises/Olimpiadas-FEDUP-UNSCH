/** Deportistas e inscripciones (Sprint 11, ADR-012). Funciones puras. */
export const RAMAS_DEPORTISTA = ['VARONES', 'MUJERES'] as const;
export type RamaDeportista = (typeof RAMAS_DEPORTISTA)[number];
export const ESTADOS_INSCRIPCION = ['PENDIENTE', 'APROBADA', 'RECHAZADA'] as const;
export type EstadoInscripcion = (typeof ESTADOS_INSCRIPCION)[number];

export class ErrorInscripcion extends Error {
  override readonly name = 'ErrorInscripcion';
}

/**
 * Código de matrícula UNSCH normalizado (sin espacios, mayúsculas). El formato oficial no está
 * documentado (PV), así que solo se exige 4–20 caracteres alfanuméricos.
 */
export function normalizarCodigo(codigo: string): string {
  const c = codigo.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z0-9-]{4,20}$/.test(c))
    throw new ErrorInscripcion('El código de matrícula debe tener de 4 a 20 letras o números');
  return c;
}

/** Nombres y apellidos con espacios simples. */
export function normalizarNombre(t: string): string {
  const n = t.trim().replace(/\s+/g, ' ');
  if (n.length < 2 || n.length > 80)
    throw new ErrorInscripcion('Nombres y apellidos deben tener de 2 a 80 caracteres');
  return n;
}

/** La rama del deportista debe coincidir con la de la competencia, salvo Mixto o «por definir». */
export function ramaCompatible(deportista: RamaDeportista, competencia: string): boolean {
  return competencia === 'MIXTO' || competencia === 'POR_DEFINIR' || competencia === deportista;
}

export interface DatosPublicables {
  nombres: string;
  apellidos: string;
  consientePublicar: boolean;
  anonimizado: boolean;
}

/**
 * Nombre que puede verse en el sitio público (ADR-012): el nombre completo solo con consentimiento
 * vigente; si no, «Deportista de [Escuela]». Sin deportista vinculado, la etiqueta demostrativa.
 */
export function etiquetaPublica(
  d: DatosPublicables | null,
  escuela: string,
  etiquetaDemostrativa: string,
): string {
  if (!d) return etiquetaDemostrativa;
  if (d.anonimizado || !d.consientePublicar) return `Deportista de ${escuela}`;
  return `${d.nombres} ${d.apellidos}`;
}
