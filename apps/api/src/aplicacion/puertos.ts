import type { Alcance, EstadoEdicion, OrigenEscuela, Rol, TipoMarca } from '@unsch/domain';
import type { Catalogo, Edicion, Escuela, Prueba } from '@unsch/contracts';

/** Identidad verificada por el proveedor (Cloudflare Access en staging/producción). */
export interface Identidad {
  correo: string;
  nombre: string | null;
}

export interface VerificadorIdentidad {
  /** Devuelve la identidad o `null` si la solicitud no trae una credencial válida. */
  verificar(solicitud: Request): Promise<Identidad | null>;
}

export interface Usuario {
  id: string;
  correo: string;
  nombre: string | null;
  activo: boolean;
}

export interface AsignacionGuardada {
  id: string;
  usuarioId: string;
  rol: Rol;
  alcance: Alcance;
  revocadaEn: string | null;
}

export interface EventoAuditoria {
  instante: string;
  usuarioId: string;
  accion: string;
  entidad: string;
  entidadId: string;
  antes: unknown;
  despues: unknown;
  motivo: string | null;
  ipTruncada: string | null;
  claveIdempotencia: string | null;
}

export interface RegistroAuditoria extends EventoAuditoria {
  id: number;
  /** Correo del autor, para mostrar. */
  usuario: string;
}

/** Respuesta guardada para una clave de idempotencia (RN-029). */
export interface RespuestaIdempotente {
  usuarioId: string;
  clave: string;
  huella: string;
  estadoHttp: number;
  respuesta: string;
  caducaEn: string;
}

/** Escritura atómica: el cambio, su auditoría y su respuesta idempotente se guardan juntos o no se guardan. */
export interface Escritura {
  evento: EventoAuditoria;
  idempotencia: RespuestaIdempotente;
}

export interface IdentidadRepo {
  usuarioPorCorreo(correo: string): Promise<Usuario | null>;
  usuarioPorId(id: string): Promise<Usuario | null>;
  asignacionesVigentes(usuarioId: string): Promise<AsignacionGuardada[]>;
  asignacionPorId(id: string): Promise<AsignacionGuardada | null>;
  otorgarRol(
    asignacion: AsignacionGuardada & { otorgadaPor: string; otorgadaEn: string },
    escritura: Escritura,
  ): Promise<void>;
  revocarRol(id: string, por: string, en: string, escritura: Escritura): Promise<void>;
}

export interface AuditoriaRepo {
  recientes(limite: number): Promise<RegistroAuditoria[]>;
  pagina(antesDe: number | null, limite: number): Promise<RegistroAuditoria[]>;
}

export interface IdempotenciaRepo {
  buscar(usuarioId: string, clave: string, ahora: string): Promise<RespuestaIdempotente | null>;
}

export interface PanelRepo {
  /** KPI del panel (P10). Los contadores de resultados y programación llegan con EP-05/EP-07. */
  indicadores(hoyLima: string): Promise<{
    pendientesValidacion: number;
    encuentrosHoy: number;
    conflictosProgramacion: number;
    ultimaPublicacion: { version: number; publicadoEn: string } | null;
    demostrativo: boolean;
  }>;
}

/** Violación de unicidad u otro conflicto de datos detectado por el adaptador (→ 409). */
export class ErrorConflicto extends Error {
  override readonly name = 'ErrorConflicto';
}

export interface CambiosEdicion {
  estado?: EstadoEdicion;
  fechaInicio?: string | null;
  fechaFin?: string | null;
}

export interface CambiosEscuela {
  nombre?: string;
  origen?: OrigenEscuela;
  activa?: boolean;
}

export interface CambiosPrueba {
  nombre?: string;
  nombreNormalizado?: string;
  orden?: number;
  activa?: boolean;
}

export interface PruebaGuardada extends Prueba {
  competenciaId: string;
  edicionEstado: EstadoEdicion;
}

export interface CatalogoRepo {
  ediciones(): Promise<Edicion[]>;
  edicion(id: string): Promise<Edicion | null>;
  actualizarEdicion(id: string, cambios: CambiosEdicion, escritura: Escritura): Promise<void>;
  escuelas(): Promise<Escuela[]>;
  escuela(id: string): Promise<Escuela | null>;
  /** Lanza ErrorConflicto si el código ya existe. */
  crearEscuela(e: Escuela, escritura: Escritura): Promise<void>;
  actualizarEscuela(id: string, cambios: CambiosEscuela, escritura: Escritura): Promise<void>;
  catalogo(edicionId: string): Promise<Catalogo | null>;
  competencia(id: string): Promise<{ id: string; edicionEstado: EstadoEdicion } | null>;
  prueba(id: string): Promise<PruebaGuardada | null>;
  /** Lanza ErrorConflicto si ya existe una prueba con el mismo nombre normalizado en la competencia. */
  crearPrueba(
    p: Prueba & { competenciaId: string; nombreNormalizado: string; tipoMarca: TipoMarca },
    escritura: Escritura,
  ): Promise<void>;
  actualizarPrueba(id: string, cambios: CambiosPrueba, escritura: Escritura): Promise<void>;
}

export interface Repos {
  catalogo: CatalogoRepo;
  identidad: IdentidadRepo;
  auditoria: AuditoriaRepo;
  idempotencia: IdempotenciaRepo;
  panel: PanelRepo;
}
