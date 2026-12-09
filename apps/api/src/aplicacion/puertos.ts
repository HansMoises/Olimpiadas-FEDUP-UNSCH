import type { Alcance, Rol } from '@unsch/domain';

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

export interface Repos {
  identidad: IdentidadRepo;
  auditoria: AuditoriaRepo;
  idempotencia: IdempotenciaRepo;
  panel: PanelRepo;
}
