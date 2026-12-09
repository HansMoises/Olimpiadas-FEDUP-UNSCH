/** Estados del resultado (doc 16 §3.4). Un resultado nunca se sobrescribe: cada cambio es una versión. */
export const ESTADOS_RESULTADO = [
  'BORRADOR',
  'PENDIENTE',
  'RECHAZADO',
  'VALIDADO',
  'PUBLICADO',
  'CORREGIDO',
  'ANULADO',
] as const;
export type EstadoResultado = (typeof ESTADOS_RESULTADO)[number];

export type AccionResultado =
  'EDITAR' | 'ENVIAR' | 'RECHAZAR' | 'REABRIR' | 'VALIDAR' | 'PUBLICAR' | 'CORREGIR' | 'ANULAR';

const TRANSICIONES: Readonly<
  Record<EstadoResultado, Partial<Record<AccionResultado, EstadoResultado>>>
> = {
  BORRADOR: { EDITAR: 'BORRADOR', ENVIAR: 'PENDIENTE' },
  PENDIENTE: { RECHAZAR: 'RECHAZADO', VALIDAR: 'VALIDADO' },
  RECHAZADO: { REABRIR: 'BORRADOR' },
  VALIDADO: { PUBLICAR: 'PUBLICADO' },
  PUBLICADO: { CORREGIR: 'CORREGIDO', ANULAR: 'ANULADO' },
  CORREGIDO: {},
  ANULADO: {},
};

const REQUIEREN_MOTIVO: ReadonlySet<AccionResultado> = new Set(['RECHAZAR', 'CORREGIR', 'ANULAR']);

export interface ContextoTransicion {
  /** Usuario que ejecuta la acción. */
  actorId: string;
  /** Usuario que registró la versión vigente del resultado. */
  registradoPor: string;
  motivo?: string;
}

export class TransicionInvalida extends Error {
  override readonly name = 'TransicionInvalida';
}

export function puedeTransicionar(desde: EstadoResultado, accion: AccionResultado): boolean {
  return TRANSICIONES[desde][accion] !== undefined;
}

/** Aplica una acción validando el flujo, la separación de funciones (RN-032) y el motivo (RN-016). */
export function aplicarTransicion(
  desde: EstadoResultado,
  accion: AccionResultado,
  ctx: ContextoTransicion,
): EstadoResultado {
  const hacia = TRANSICIONES[desde][accion];
  if (hacia === undefined) {
    throw new TransicionInvalida(`Transición no permitida: ${accion} desde ${desde}`);
  }
  if (accion === 'VALIDAR' && ctx.actorId === ctx.registradoPor) {
    throw new TransicionInvalida('Quien registra no puede validar este resultado (RN-032)');
  }
  if (REQUIEREN_MOTIVO.has(accion) && !ctx.motivo?.trim()) {
    throw new TransicionInvalida(`La acción ${accion} requiere un motivo (RN-016)`);
  }
  return hacia;
}
