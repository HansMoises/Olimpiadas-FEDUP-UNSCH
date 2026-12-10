import type { Alcance, EstadoEdicion, OrigenEscuela, Rol, TipoMarca } from '@unsch/domain';
import type {
  BloquesClasificacion,
  CalculadoIndividual,
  Catalogo,
  DatosPublicos,
  EntradaHoja,
  IndividualPublico,
  RONDAS_HOJA,
  Edicion,
  Escuela,
  Fixture,
  Prueba,
  ReglaPublica,
} from '@unsch/contracts';
import type {
  EstadoInscripcion,
  RamaDeportista,
  BronceSinTercer,
  EstadoResultado,
  Fase,
  Ganador,
  Parcial,
  TipoCruce,
} from '@unsch/domain';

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
  /** Usuarios con sus asignaciones vigentes (HU-011). */
  usuarios(): Promise<(Usuario & { asignaciones: AsignacionGuardada[] })[]>;
  /** Crea la cuenta y su primer rol en un solo lote; ErrorConflicto si el correo ya existe. */
  crearUsuario(
    u: Usuario & { creadoEn: string },
    asignacion: AsignacionGuardada & { otorgadaPor: string; otorgadaEn: string },
    escritura: Escritura,
  ): Promise<void>;
}

export interface AuditoriaRepo {
  recientes(limite: number): Promise<RegistroAuditoria[]>;
  pagina(antesDe: number | null, limite: number): Promise<RegistroAuditoria[]>;
  /** Evento suelto (p. ej. emisión de un reporte) con su respuesta idempotente. */
  registrar(escritura: Escritura): Promise<void>;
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
  /** Actividad del día (rango UTC) y última publicación con su tamaño (RF-035). */
  operacion(
    desde: string,
    hasta: string,
  ): Promise<{
    eventosAuditoria: number;
    reportesEmitidos: number;
    publicaciones: number;
    pendientesValidacion: number;
    ultima: { version: number; publicadoEn: string; bytes: number; encuentros: number } | null;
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

export type EstadoEncuentro = DatosPublicos['encuentros'][number]['estado'];

export interface InfoCompetencia {
  id: string;
  edicionId: string;
  edicionEstado: EstadoEdicion;
  tipo: 'COLECTIVA' | 'INDIVIDUAL';
}

export interface EncuentroGuardado {
  id: string;
  competenciaId: string;
  edicionId: string;
  edicionEstado: EstadoEdicion;
  localId: string;
  visitanteId: string;
  sedeId: string | null;
  inicio: string | null;
  duracionMin: number;
  estado: EstadoEncuentro;
  fase: Fase;
}

export interface SorteoAGuardar {
  id: string;
  competenciaId: string;
  semilla: string;
  algoritmo: string;
  numeroGrupos: number;
  participantes: string[];
  resultado: string[][];
  ejecutadoPor: string;
  ejecutadoEn: string;
  grupos: { id: string; nombre: string; orden: number; escuelaIds: string[] }[];
  encuentros: {
    id: string;
    grupoId: string;
    ronda: number;
    localId: string;
    visitanteId: string;
  }[];
}

export interface ProgramacionRepo {
  sedes(): Promise<{ id: string; nombre: string }[]>;
  /** Sede oficial (PV-06), creada desde el panel. ErrorConflicto si el nombre ya existe. */
  crearSede(
    s: { id: string; nombre: string; direccion: string | null },
    escritura: Escritura,
  ): Promise<void>;
  /** ErrorConflicto si el nuevo nombre ya existe. */
  actualizarSede(
    id: string,
    cambios: { nombre?: string; direccion?: string | null },
    escritura: Escritura,
  ): Promise<void>;
  /** Encuentros y hojas individuales que usan la sede (si hay, no se puede eliminar). */
  usosDeSede(id: string): Promise<number>;
  eliminarSede(id: string, escritura: Escritura): Promise<void>;
  sorteoDe(competenciaId: string): Promise<{
    semilla: string;
    algoritmo: string;
    numeroGrupos: number;
    ejecutadoEn: string;
  } | null>;
  /** Versiones de resultado en partidos de la fase de grupos (si hay, el sorteo no se anula). */
  resultadosEnGrupos(competenciaId: string): Promise<number>;
  /** Borra el sorteo, sus grupos y los partidos de grupos (atómico). Devuelve cuántos partidos se eliminaron. */
  anularSorteo(competenciaId: string, escritura: Escritura): Promise<number>;
  competencia(id: string): Promise<InfoCompetencia | null>;
  escuelasActivas(ids: string[]): Promise<string[]>;
  participantes(competenciaId: string): Promise<{ sorteada: boolean; escuelaIds: string[] }>;
  fijarParticipantes(
    competenciaId: string,
    escuelaIds: string[],
    escritura: Escritura,
  ): Promise<void>;
  /** Lanza ErrorConflicto si la competencia ya tiene sorteo. */
  guardarSorteo(s: SorteoAGuardar, escritura: Escritura): Promise<void>;
  fixture(competenciaId: string): Promise<Fixture | null>;
  encuentro(id: string): Promise<EncuentroGuardado | null>;
  /** Encuentros con fecha de la edición (para detectar conflictos). */
  agenda(edicionId: string): Promise<EncuentroGuardado[]>;
  programar(
    id: string,
    cambios: {
      sedeId: string;
      inicio: string;
      duracionMin: number;
      estado: EstadoEncuentro;
      motivoReprogramacion: string | null;
    },
    escritura: Escritura,
  ): Promise<void>;
  datosPublicos(edicionId: string): Promise<BaseInstantanea | null>;
  ultimaPublicacion(
    edicionId: string,
  ): Promise<{ version: number; publicadoEn: string; encuentros: number } | null>;
  registrarPublicacion(
    p: {
      edicionId: string;
      version: number;
      archivo: string;
      bytes: number;
      encuentros: number;
      publicadoPor: string;
      publicadoEn: string;
    },
    escritura: Escritura,
  ): Promise<void>;
}

/** Almacén de instantáneas públicas (R2 en staging/producción). */
export interface AlmacenInstantaneas {
  guardar(clave: string, cuerpo: string, cacheControl: string): Promise<void>;
  leer(clave: string): Promise<{ cuerpo: ReadableStream | string; etag: string } | null>;
  /** Borra `datos.vN.json` anteriores a la versión vigente (retiro de consentimiento, Ley 29733). Devuelve cuántos. */
  eliminarAnteriores?(edicionId: string, versionVigente: number): Promise<number>;
}

/** Lo que el adaptador entrega para construir la instantánea; las tablas se calculan en la aplicación. */
export interface BaseInstantanea extends Omit<
  DatosPublicos,
  'version' | 'publicadoEn' | 'tablas' | 'individuales' | 'llaves' | keyof BloquesClasificacion
> {
  grupos: { competenciaId: string; nombre: string; escuelaIds: string[] }[];
  reglas: Record<string, ReglaPublica>;
}

export interface ResultadoGuardado {
  id: string;
  encuentroId: string;
  version: number;
  estado: EstadoResultado;
  parciales: Parcial[];
  marcadorLocal: number;
  marcadorVisitante: number;
  ganador: Ganador;
  /** Solo eliminatoria con marcador igualado. */
  desempate: Parcial | null;
  reglaId: string;
  registradoPor: string;
  registradoPorCorreo: string;
  registradoEn: string;
  validadoPor: string | null;
  motivo: string | null;
}

export interface ContextoEncuentro {
  encuentro: EncuentroGuardado;
  disciplinaId: string;
  competencia: string;
  local: string;
  visitante: string;
  regla: (ReglaPublica & { id: string }) | null;
}

export interface ResultadosRepo {
  contexto(encuentroId: string): Promise<ContextoEncuentro | null>;
  versiones(encuentroId: string): Promise<ResultadoGuardado[]>;
  resultado(id: string): Promise<ResultadoGuardado | null>;
  registrar(r: Omit<ResultadoGuardado, 'registradoPorCorreo'>, escritura: Escritura): Promise<void>;
  /** PENDIENTE → PUBLICADO; la versión publicada anterior pasa a CORREGIDO y el encuentro a FINALIZADO (atómico). */
  validarYPublicar(
    id: string,
    validadorId: string,
    en: string,
    escritura: Escritura,
  ): Promise<void>;
  rechazar(id: string, motivo: string, escritura: Escritura): Promise<void>;
  pendientes(): Promise<
    (ResultadoGuardado &
      Omit<ContextoEncuentro, 'encuentro' | 'disciplinaId' | 'regla'> & {
        inicio: string | null;
        formato: ReglaPublica['formato'];
      })[]
  >;
}

// ── Resultados individuales (Sprint 7) ──────────────────────────────────────

export interface PruebaContexto {
  id: string;
  nombre: string;
  competenciaId: string;
  /** «Natación · Varones». */
  competencia: string;
  edicionId: string;
  edicionEstado: EstadoEdicion;
  disciplinaId: string;
  tipoEncuentro: 'PARTIDO' | 'SERIE' | 'COMBATE' | 'FINAL_CAMPO' | 'EJECUCION';
  tipoMarca: 'MARCADOR' | 'TIEMPO' | 'DISTANCIA' | 'PUNTOS';
}

export interface HojaGuardada {
  id: string;
  pruebaId: string;
  ronda: (typeof RONDAS_HOJA)[number];
  numero: number;
  sedeId: string | null;
  inicio: string | null;
}

export interface ResultadoIndividualGuardado {
  id: string;
  hojaId: string;
  version: number;
  estado: EstadoResultado;
  datos: CalculadoIndividual;
  registradoPor: string;
  registradoPorCorreo: string;
  registradoEn: string;
  validadoPor: string | null;
  motivo: string | null;
}

export type HojaConEntradas = HojaGuardada & { entradas: EntradaHoja[] };

export interface IndividualesRepo {
  prueba(pruebaId: string): Promise<PruebaContexto | null>;
  /** Escuelas activas (las escuelas no dependen de la edición). */
  escuelas(): Promise<{ id: string; nombre: string }[]>;
  participantes(
    edicionId: string,
  ): Promise<{ id: string; escuelaId: string; etiqueta: string; deportistaId?: string | null }[]>;
  hojas(pruebaId: string): Promise<HojaConEntradas[]>;
  hoja(hojaId: string): Promise<(HojaConEntradas & { prueba: PruebaContexto }) | null>;
  crearHoja(h: HojaGuardada, escritura: Escritura): Promise<void>;
  /** Reemplaza las entradas de la hoja y crea los participantes demostrativos nuevos (atómico). */
  fijarEntradas(
    hojaId: string,
    nuevos: {
      id: string;
      edicionId: string;
      escuelaId: string;
      etiqueta: string;
      deportistaId?: string | null;
    }[],
    entradas: { participanteId: string; carril: number }[],
    escritura: Escritura,
  ): Promise<void>;
  versiones(hojaId: string): Promise<ResultadoIndividualGuardado[]>;
  resultado(id: string): Promise<ResultadoIndividualGuardado | null>;
  registrar(
    r: Omit<ResultadoIndividualGuardado, 'registradoPorCorreo'>,
    escritura: Escritura,
  ): Promise<void>;
  /** PENDIENTE → PUBLICADO; la versión publicada anterior pasa a CORREGIDO (atómico). */
  validarYPublicar(
    id: string,
    validadorId: string,
    en: string,
    escritura: Escritura,
  ): Promise<void>;
  rechazar(id: string, motivo: string, escritura: Escritura): Promise<void>;
  pendientes(): Promise<
    (ResultadoIndividualGuardado & {
      competencia: string;
      prueba: string;
      ronda: HojaGuardada['ronda'];
      numero: number;
      tipoMarca: PruebaContexto['tipoMarca'];
      entradas: (EntradaHoja & { escuela: string })[];
    })[]
  >;
  /** Hojas con resultado PUBLICADO, agrupadas por prueba (para la instantánea). */
  publicados(edicionId: string): Promise<IndividualPublico[]>;
}

// ── Llaves eliminatorias (Sprint 8A) ────────────────────────────────────────

export interface CruceGuardado {
  id: string;
  ronda: number;
  posicion: number;
  tipo: TipoCruce;
  localId: string | null;
  visitanteId: string | null;
  encuentroId: string | null;
}

export interface EncuentroDeLlave {
  id: string;
  localId: string;
  visitanteId: string;
  estado: EstadoEncuentro;
  inicio: string | null;
  /** Hay al menos una versión de resultado (en cualquier estado): ya no se le cambian los rivales. */
  tieneResultados: boolean;
  publicado: {
    marcadorLocal: number;
    marcadorVisitante: number;
    ganador: Ganador;
    desempate: Parcial | null;
  } | null;
}

export interface LlaveGuardada {
  id: string;
  competenciaId: string;
  tamano: number;
  tercerPuesto: boolean;
  cruces: CruceGuardado[];
  encuentros: EncuentroDeLlave[];
}

export interface CambiosLlave {
  cruces: Pick<CruceGuardado, 'id' | 'localId' | 'visitanteId' | 'encuentroId'>[];
  nuevos: {
    id: string;
    competenciaId: string;
    fase: Fase;
    ronda: number;
    localId: string;
    visitanteId: string;
  }[];
  actualizados: { id: string; localId: string; visitanteId: string }[];
  eliminados: string[];
}

export interface LlavesRepo {
  llave(competenciaId: string): Promise<LlaveGuardada | null>;
  llavesDeEdicion(edicionId: string): Promise<LlaveGuardada[]>;
  /** Equipos inscritos en la competencia (participación del sorteo). */
  equipos(competenciaId: string): Promise<{ id: string; nombre: string }[]>;
  crear(
    llave: { id: string; competenciaId: string; tamano: number; tercerPuesto: boolean },
    cruces: CruceGuardado[],
    escritura: Escritura,
  ): Promise<void>;
  /** Aplica los cambios de una sincronización en un único lote atómico. */
  aplicar(cambios: CambiosLlave, escritura: Escritura): Promise<void>;
  /** Borra la llave, sus cruces y sus encuentros (atómico). La ruta verifica antes que no haya resultados. */
  anular(llaveId: string, encuentroIds: string[], escritura: Escritura): Promise<void>;
}

// ── Clasificación general (Sprint 8B) ───────────────────────────────────────

export interface ReglaClasificacionGuardada {
  id: string;
  edicionId: string;
  version: number;
  puntosColectiva: number[];
  puntosIndividual: number[];
  bronceSinTercer: BronceSinTercer | null;
  estado: 'PROPUESTA' | 'APROBADA';
  creadoPor: string;
  creadoEn: string;
  aprobadaPor: string | null;
  aprobadaEn: string | null;
}

export interface ClasificacionRepo {
  reglaVigente(edicionId: string): Promise<ReglaClasificacionGuardada | null>;
  guardarRegla(r: ReglaClasificacionGuardada, escritura: Escritura): Promise<void>;
  aprobar(id: string, por: string, en: string, escritura: Escritura): Promise<void>;
}

// ── Deportistas e inscripciones (Sprint 11, ADR-012) ────────────────────────

export interface DeportistaGuardado {
  id: string;
  edicionId: string;
  escuelaId: string;
  codigoMatricula: string | null;
  nombres: string;
  apellidos: string;
  rama: RamaDeportista;
  consientePublicar: boolean;
  consentimientoEn: string | null;
  anonimizadoEn: string | null;
}

export interface InscripcionGuardada {
  id: string;
  deportistaId: string;
  competenciaId: string;
  estado: EstadoInscripcion;
  motivo: string | null;
}

export type DeportistaConInscripciones = DeportistaGuardado & {
  inscripciones: InscripcionGuardada[];
};

export interface InscripcionesRepo {
  deportistas(edicionId: string, escuelaId: string | null): Promise<DeportistaConInscripciones[]>;
  deportista(id: string): Promise<DeportistaConInscripciones | null>;
  /** ErrorConflicto si el código de matrícula ya existe en la edición (RN-007). */
  crearDeportista(
    d: DeportistaGuardado & {
      creadoPor: string;
      creadoEn: string;
      consentimientoPor: string | null;
    },
    escritura: Escritura,
  ): Promise<void>;
  actualizarDeportista(
    id: string,
    cambios: Partial<
      Pick<DeportistaGuardado, 'codigoMatricula' | 'nombres' | 'apellidos' | 'rama'>
    >,
    escritura: Escritura,
  ): Promise<void>;
  fijarConsentimiento(
    id: string,
    valor: boolean,
    por: string,
    en: string,
    escritura: Escritura,
  ): Promise<void>;
  competencia(id: string): Promise<{
    id: string;
    edicionId: string;
    rama: string;
    nombre: string;
    edicionEstado: EstadoEdicion;
  } | null>;
  /** ErrorConflicto si ya existe la inscripción en esa competencia (RN-010). */
  inscribir(
    i: InscripcionGuardada & { solicitadaPor: string; solicitadaEn: string },
    escritura: Escritura,
  ): Promise<void>;
  inscripcion(id: string): Promise<(InscripcionGuardada & { escuelaId: string }) | null>;
  resolver(
    id: string,
    estado: 'APROBADA' | 'RECHAZADA',
    motivo: string | null,
    por: string,
    en: string,
    escritura: Escritura,
  ): Promise<void>;
  retirar(id: string, escritura: Escritura): Promise<void>;
  pendientes(edicionId: string): Promise<
    {
      id: string;
      competenciaId: string;
      competencia: string;
      deportistaId: string;
      nombres: string;
      apellidos: string;
      escuelaId: string;
      rama: RamaDeportista;
      solicitadaEn: string;
    }[]
  >;
  /** ¿Está vinculado a algún participante de hojas individuales? (entonces se anonimiza en vez de borrar). */
  tieneParticipaciones(deportistaId: string): Promise<boolean>;
  eliminar(id: string, escritura: Escritura): Promise<void>;
  anonimizar(id: string, en: string, escritura: Escritura): Promise<void>;
  aprobados(
    competenciaId: string,
  ): Promise<{ deportistaId: string; escuelaId: string; nombres: string; apellidos: string }[]>;
  participanteDe(deportistaId: string): Promise<string | null>;
}

export interface Repos {
  catalogo: CatalogoRepo;
  inscripciones: InscripcionesRepo;
  clasificacion: ClasificacionRepo;
  llaves: LlavesRepo;
  individuales: IndividualesRepo;
  resultados: ResultadosRepo;
  programacion: ProgramacionRepo;
  identidad: IdentidadRepo;
  auditoria: AuditoriaRepo;
  idempotencia: IdempotenciaRepo;
  panel: PanelRepo;
}
