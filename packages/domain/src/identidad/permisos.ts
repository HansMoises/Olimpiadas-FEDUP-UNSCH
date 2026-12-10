/** Roles del personal (doc 06 §3). El visitante no tiene cuenta (RN-020). */
export const ROLES = [
  'ADMIN',
  'ORGANIZADOR',
  'COORDINADOR',
  'DELEGADO',
  'REGISTRADOR',
  'VALIDADOR',
  'COMUNICACIONES',
] as const;
export type Rol = (typeof ROLES)[number];

export const PERMISOS = [
  'panel.ver',
  'edicion.gestionar',
  'catalogo.gestionar',
  'inscripcion.gestionar',
  'inscripcion.aprobar',
  'sorteo.ejecutar',
  'programacion.gestionar',
  'resultado.registrar',
  'resultado.validar',
  'resultado.publicar',
  'resultado.corregir',
  'contenido.publicar',
  'reporte.generar',
  'usuario.gestionar',
  'auditoria.ver',
] as const;
export type Permiso = (typeof PERMISOS)[number];

export type Alcance =
  | { tipo: 'GLOBAL' }
  | { tipo: 'ESCUELA'; escuelaId: string }
  | { tipo: 'DISCIPLINA'; disciplinaId: string };

export interface Asignacion {
  rol: Rol;
  alcance: Alcance;
  revocada?: boolean;
}

/** Atributos del recurso sobre el que se actúa; omitido para acciones generales (p. ej. ver el panel). */
export interface Recurso {
  escuelaId?: string;
  disciplinaId?: string;
}

/** Matriz de mínimo privilegio. Registrar y validar están en roles distintos (RN-032). */
export const PERMISOS_POR_ROL: Readonly<Record<Rol, ReadonlySet<Permiso>>> = {
  ADMIN: new Set(PERMISOS),
  ORGANIZADOR: new Set<Permiso>([
    'panel.ver',
    'edicion.gestionar',
    'catalogo.gestionar',
    'inscripcion.gestionar',
    'inscripcion.aprobar',
    'sorteo.ejecutar',
    'programacion.gestionar',
    'contenido.publicar',
    'reporte.generar',
  ]),
  COORDINADOR: new Set<Permiso>([
    'panel.ver',
    'sorteo.ejecutar',
    'programacion.gestionar',
    'resultado.registrar',
    'reporte.generar',
  ]),
  DELEGADO: new Set<Permiso>(['panel.ver', 'inscripcion.gestionar']),
  REGISTRADOR: new Set<Permiso>(['panel.ver', 'resultado.registrar']),
  VALIDADOR: new Set<Permiso>([
    'panel.ver',
    'resultado.validar',
    'resultado.publicar',
    'resultado.corregir',
  ]),
  COMUNICACIONES: new Set<Permiso>(['panel.ver', 'contenido.publicar']),
};

function cubre(alcance: Alcance, recurso: Recurso | undefined): boolean {
  if (alcance.tipo === 'GLOBAL' || recurso === undefined) return true;
  if (alcance.tipo === 'ESCUELA') return recurso.escuelaId === alcance.escuelaId;
  return recurso.disciplinaId === alcance.disciplinaId;
}

/** ¿Alguna asignación vigente concede el permiso sobre el recurso? */
export function puede(
  asignaciones: readonly Asignacion[],
  permiso: Permiso,
  recurso?: Recurso,
): boolean {
  return asignaciones.some(
    (a) => !a.revocada && PERMISOS_POR_ROL[a.rol].has(permiso) && cubre(a.alcance, recurso),
  );
}
