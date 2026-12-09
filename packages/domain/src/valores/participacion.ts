/** Estados de participación individual (RN-034). */
export const ESTADOS_PARTICIPACION = ['NORMAL', 'DNS', 'DNF', 'DQ', 'RET'] as const;
export type EstadoParticipacion = (typeof ESTADOS_PARTICIPACION)[number];

const ETIQUETAS: Record<EstadoParticipacion, string> = {
  NORMAL: 'Normal',
  DNS: 'DNS · No se presentó',
  DNF: 'DNF · No finalizó',
  DQ: 'DQ · Descalificado',
  RET: 'RET · Retirado',
};

/** Si el estado no es NORMAL, la marca debe ser nula. */
export function admiteMarca(estado: EstadoParticipacion): boolean {
  return estado === 'NORMAL';
}

export function etiquetaEstado(estado: EstadoParticipacion): string {
  return ETIQUETAS[estado];
}
