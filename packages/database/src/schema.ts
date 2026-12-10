import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/** Instante ISO 8601 en UTC (RN-036). */
const instante = (nombre: string) =>
  text(nombre)
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);

/** RN-026: todo registro indica si es demostrativo; producción rechaza `es_demo = 1` (se verifica en CI). */
const esDemo = () => integer('es_demo', { mode: 'boolean' }).notNull().default(false);

export const edicion = sqliteTable(
  'edicion',
  {
    id: text('id').primaryKey(),
    numero: integer('numero').notNull(),
    anio: integer('anio').notNull(),
    nombre: text('nombre').notNull(),
    estado: text('estado', {
      enum: ['BORRADOR', 'ABIERTA', 'EN_CURSO', 'CERRADA', 'ARCHIVADA'],
    })
      .notNull()
      .default('BORRADOR'),
    /** Fechas configurables; nulas mientras estén «por confirmar» (RN-002, PV-01). */
    fechaInicio: text('fecha_inicio'),
    fechaFin: text('fecha_fin'),
    zonaHoraria: text('zona_horaria').notNull().default('America/Lima'),
    esDemo: esDemo(),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('edicion_numero_uq').on(t.numero)],
);

export const escuela = sqliteTable(
  'escuela',
  {
    id: text('id').primaryKey(),
    /** Código corto oficial (PV-10); nunca inventado en producción. */
    codigo: text('codigo').notNull(),
    nombre: text('nombre').notNull(),
    facultad: text('facultad'),
    /** APORTADA = lista del solicitante pendiente de validación (PV-10); OFICIAL = validada. */
    origen: text('origen', { enum: ['APORTADA', 'OFICIAL'] })
      .notNull()
      .default('APORTADA'),
    activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
    esDemo: esDemo(),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('escuela_codigo_uq').on(t.codigo)],
);

export const disciplina = sqliteTable(
  'disciplina',
  {
    id: text('id').primaryKey(),
    nombre: text('nombre').notNull(),
    tipo: text('tipo', { enum: ['COLECTIVA', 'INDIVIDUAL'] }).notNull(),
    /** Tipo de encuentro por defecto (doc 16 §3.4). */
    tipoEncuentro: text('tipo_encuentro', {
      enum: ['PARTIDO', 'SERIE', 'COMBATE', 'FINAL_CAMPO', 'EJECUCION'],
    }).notNull(),
    esDemo: esDemo(),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('disciplina_nombre_uq').on(t.nombre)],
);

export const sede = sqliteTable('sede', {
  id: text('id').primaryKey(),
  /** Nombre genérico («Sede A») hasta que se confirmen las sedes oficiales (PV-06). */
  nombre: text('nombre').notNull(),
  direccion: text('direccion'),
  latitud: text('latitud'),
  longitud: text('longitud'),
  esDemo: esDemo(),
  creadoEn: instante('creado_en'),
});

/** Auditoría inmutable (RF-033, RN-016): solo INSERT; los triggers impiden UPDATE y DELETE. */
export const auditoria = sqliteTable(
  'auditoria',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    instante: instante('instante'),
    usuarioId: text('usuario_id').notNull(),
    accion: text('accion').notNull(),
    entidad: text('entidad').notNull(),
    entidadId: text('entidad_id').notNull(),
    antes: text('antes', { mode: 'json' }),
    despues: text('despues', { mode: 'json' }),
    motivo: text('motivo'),
    /** IP truncada (/24 en IPv4), nunca completa. */
    ipTruncada: text('ip_truncada'),
    claveIdempotencia: text('clave_idempotencia'),
  },
  (t) => [
    index('auditoria_entidad_idx').on(t.entidad, t.entidadId),
    index('auditoria_usuario_idx').on(t.usuarioId),
    check('auditoria_accion_no_vacia', sql`length(${t.accion}) > 0`),
  ],
);

/** Personal con acceso al panel. La identidad la da Cloudflare Access (ADR-004); aquí solo se autoriza. */
export const usuario = sqliteTable(
  'usuario',
  {
    id: text('id').primaryKey(),
    /** Correo en minúsculas, tal como lo entrega Access. */
    correo: text('correo').notNull(),
    nombre: text('nombre'),
    activo: integer('activo', { mode: 'boolean' }).notNull().default(true),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('usuario_correo_uq').on(t.correo)],
);

/** Rol con alcance (RF-032). Se revoca, nunca se borra (trazabilidad). */
export const asignacionRol = sqliteTable(
  'asignacion_rol',
  {
    id: text('id').primaryKey(),
    usuarioId: text('usuario_id')
      .notNull()
      .references(() => usuario.id),
    rol: text('rol', {
      enum: [
        'ADMIN',
        'ORGANIZADOR',
        'COORDINADOR',
        'DELEGADO',
        'REGISTRADOR',
        'VALIDADOR',
        'COMUNICACIONES',
      ],
    }).notNull(),
    alcanceTipo: text('alcance_tipo', { enum: ['GLOBAL', 'ESCUELA', 'DISCIPLINA'] }).notNull(),
    /** id de escuela o disciplina según `alcance_tipo`; nulo si es GLOBAL. */
    alcanceId: text('alcance_id'),
    otorgadaPor: text('otorgada_por').notNull(),
    otorgadaEn: instante('otorgada_en'),
    revocadaPor: text('revocada_por'),
    revocadaEn: text('revocada_en'),
  },
  (t) => [
    index('asignacion_usuario_idx').on(t.usuarioId),
    check(
      'asignacion_alcance_coherente',
      sql`(${t.alcanceTipo} = 'GLOBAL' AND ${t.alcanceId} IS NULL) OR (${t.alcanceTipo} <> 'GLOBAL' AND ${t.alcanceId} IS NOT NULL)`,
    ),
  ],
);

/** RN-029: respuesta guardada por clave de idempotencia (caduca a las 24 h). */
export const idempotencia = sqliteTable(
  'idempotencia',
  {
    clave: text('clave').notNull(),
    usuarioId: text('usuario_id').notNull(),
    /** SHA-256 de método + ruta + cuerpo: la misma clave con otro cuerpo es un conflicto. */
    huella: text('huella').notNull(),
    estadoHttp: integer('estado_http').notNull(),
    respuesta: text('respuesta').notNull(),
    creadoEn: instante('creado_en'),
    caducaEn: text('caduca_en').notNull(),
  },
  (t) => [uniqueIndex('idempotencia_pk').on(t.usuarioId, t.clave)],
);

export const categoria = sqliteTable(
  'categoria',
  {
    id: text('id').primaryKey(),
    /** Definida por el reglamento (PV-05); «Única» mientras no se valide. */
    nombre: text('nombre').notNull(),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('categoria_nombre_uq').on(t.nombre)],
);

/** Edición + disciplina + rama + categoría: se inscribe, sortea y programa (spec catálogo). */
export const competencia = sqliteTable(
  'competencia',
  {
    id: text('id').primaryKey(),
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    disciplinaId: text('disciplina_id')
      .notNull()
      .references(() => disciplina.id),
    rama: text('rama', { enum: ['VARONES', 'MUJERES', 'MIXTO', 'POR_DEFINIR'] }).notNull(),
    categoriaId: text('categoria_id')
      .notNull()
      .references(() => categoria.id),
    activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('competencia_uq').on(t.edicionId, t.disciplinaId, t.rama, t.categoriaId)],
);

/** Unidad que otorga medallas. En colectivas hay una sola (el torneo). */
export const prueba = sqliteTable(
  'prueba',
  {
    id: text('id').primaryKey(),
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    nombre: text('nombre').notNull(),
    nombreNormalizado: text('nombre_normalizado').notNull(),
    tipoMarca: text('tipo_marca', {
      enum: ['MARCADOR', 'TIEMPO', 'DISTANCIA', 'PUNTOS'],
    }).notNull(),
    orden: integer('orden').notNull().default(0),
    activa: integer('activa', { mode: 'boolean' }).notNull().default(true),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('prueba_uq').on(t.competenciaId, t.nombreNormalizado)],
);

/** Las 8 jornadas de la edición (RN-003…006); la fecha queda nula hasta confirmarse (PV-01). */
export const jornada = sqliteTable(
  'jornada',
  {
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    numero: integer('numero').notNull(),
    fecha: text('fecha'),
    descripcion: text('descripcion').notNull(),
  },
  (t) => [
    uniqueIndex('jornada_pk').on(t.edicionId, t.numero),
    check('jornada_numero_valido', sql`${t.numero} BETWEEN 1 AND 31`),
  ],
);

/** Escuela inscrita como equipo en una competencia colectiva (sin datos personales). */
export const participacion = sqliteTable(
  'participacion',
  {
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    escuelaId: text('escuela_id')
      .notNull()
      .references(() => escuela.id),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('participacion_pk').on(t.competenciaId, t.escuelaId)],
);

/** RN-033: evidencia completa para reproducir el sorteo. Uno por competencia. */
export const sorteo = sqliteTable(
  'sorteo',
  {
    id: text('id').primaryKey(),
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    semilla: text('semilla').notNull(),
    algoritmo: text('algoritmo').notNull(),
    numeroGrupos: integer('numero_grupos').notNull(),
    participantes: text('participantes', { mode: 'json' }).notNull(),
    resultado: text('resultado', { mode: 'json' }).notNull(),
    ejecutadoPor: text('ejecutado_por').notNull(),
    ejecutadoEn: instante('ejecutado_en'),
  },
  (t) => [uniqueIndex('sorteo_competencia_uq').on(t.competenciaId)],
);

export const grupo = sqliteTable(
  'grupo',
  {
    id: text('id').primaryKey(),
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    nombre: text('nombre').notNull(),
    orden: integer('orden').notNull(),
  },
  (t) => [uniqueIndex('grupo_uq').on(t.competenciaId, t.nombre)],
);

export const grupoParticipante = sqliteTable(
  'grupo_participante',
  {
    grupoId: text('grupo_id')
      .notNull()
      .references(() => grupo.id),
    escuelaId: text('escuela_id')
      .notNull()
      .references(() => escuela.id),
  },
  (t) => [uniqueIndex('grupo_participante_pk').on(t.grupoId, t.escuelaId)],
);

/** Encuentro de colectivas (PARTIDO). Inicio en UTC (RN-036); nulo hasta programarse. */
export const encuentro = sqliteTable(
  'encuentro',
  {
    id: text('id').primaryKey(),
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    grupoId: text('grupo_id').references(() => grupo.id),
    fase: text('fase').notNull().default('GRUPOS'),
    ronda: integer('ronda').notNull(),
    localId: text('local_id')
      .notNull()
      .references(() => escuela.id),
    visitanteId: text('visitante_id')
      .notNull()
      .references(() => escuela.id),
    sedeId: text('sede_id').references(() => sede.id),
    inicio: text('inicio'),
    duracionMin: integer('duracion_min').notNull().default(60),
    estado: text('estado', {
      enum: ['SIN_PROGRAMAR', 'PROGRAMADO', 'REPROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'SUSPENDIDO'],
    })
      .notNull()
      .default('SIN_PROGRAMAR'),
    motivoReprogramacion: text('motivo_reprogramacion'),
  },
  (t) => [
    index('encuentro_competencia_idx').on(t.competenciaId),
    index('encuentro_inicio_idx').on(t.inicio),
    check('encuentro_rivales_distintos', sql`${t.localId} <> ${t.visitanteId}`),
  ],
);

/** Historial de instantáneas publicadas (RF-036). La versión es monotónica por edición. */
export const publicacion = sqliteTable(
  'publicacion',
  {
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    version: integer('version').notNull(),
    archivo: text('archivo').notNull(),
    bytes: integer('bytes').notNull(),
    encuentros: integer('encuentros').notNull(),
    publicadoPor: text('publicado_por').notNull(),
    publicadoEn: instante('publicado_en'),
  },
  (t) => [uniqueIndex('publicacion_pk').on(t.edicionId, t.version)],
);

/** Regla versionada por disciplina (RN-012/013). PROPUESTA hasta que FEDUP la apruebe (PV-04). */
export const reglaCompeticion = sqliteTable(
  'regla_competicion',
  {
    id: text('id').primaryKey(),
    disciplinaId: text('disciplina_id')
      .notNull()
      .references(() => disciplina.id),
    version: integer('version').notNull(),
    formato: text('formato', { enum: ['GOLES', 'PUNTOS', 'SETS'] }).notNull(),
    puntosVictoria: integer('puntos_victoria').notNull(),
    puntosEmpate: integer('puntos_empate').notNull(),
    puntosDerrota: integer('puntos_derrota').notNull(),
    permiteEmpate: integer('permite_empate', { mode: 'boolean' }).notNull(),
    desempates: text('desempates', { mode: 'json' }).notNull(),
    estado: text('estado', { enum: ['PROPUESTA', 'APROBADA'] })
      .notNull()
      .default('PROPUESTA'),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('regla_uq').on(t.disciplinaId, t.version)],
);

/** Resultado versionado (RN-015): nunca se sobrescribe; cada corrección es una fila nueva. */
export const resultado = sqliteTable(
  'resultado',
  {
    id: text('id').primaryKey(),
    encuentroId: text('encuentro_id')
      .notNull()
      .references(() => encuentro.id),
    version: integer('version').notNull(),
    estado: text('estado', {
      enum: ['BORRADOR', 'PENDIENTE', 'RECHAZADO', 'VALIDADO', 'PUBLICADO', 'CORREGIDO', 'ANULADO'],
    }).notNull(),
    parciales: text('parciales', { mode: 'json' }).notNull(),
    marcadorLocal: integer('marcador_local').notNull(),
    marcadorVisitante: integer('marcador_visitante').notNull(),
    ganador: text('ganador', { enum: ['LOCAL', 'VISITANTE', 'EMPATE'] }).notNull(),
    /** Solo eliminatoria: desempate [local, visitante] (p. ej. penales) cuando el marcador termina igualado. */
    desempate: text('desempate', { mode: 'json' }),
    reglaId: text('regla_id')
      .notNull()
      .references(() => reglaCompeticion.id),
    registradoPor: text('registrado_por').notNull(),
    registradoEn: text('registrado_en').notNull(),
    validadoPor: text('validado_por'),
    validadoEn: text('validado_en'),
    motivo: text('motivo'),
  },
  (t) => [
    uniqueIndex('resultado_version_uq').on(t.encuentroId, t.version),
    index('resultado_estado_idx').on(t.estado),
  ],
);

// ── Sprint 7: resultados individuales ───────────────────────────────────────

/**
 * Participante individual. Hasta las inscripciones (Sprint 11, PV-11) solo existen
 * deportistas demostrativos: escuela + etiqueta generada, sin datos personales.
 */
export const participante = sqliteTable(
  'participante',
  {
    id: text('id').primaryKey(),
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    escuelaId: text('escuela_id')
      .notNull()
      .references(() => escuela.id),
    etiqueta: text('etiqueta').notNull(),
    /** Sprint 11: deportista real inscrito (null = participante demostrativo). */
    deportistaId: text('deportista_id').references(() => deportista.id),
    esDemo: esDemo(),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('participante_etiqueta_uq').on(t.edicionId, t.escuelaId, t.etiqueta)],
);

/** Serie, semifinal, final o combate de una prueba individual. */
export const hoja = sqliteTable(
  'hoja',
  {
    id: text('id').primaryKey(),
    pruebaId: text('prueba_id')
      .notNull()
      .references(() => prueba.id),
    ronda: text('ronda', { enum: ['SERIE', 'SEMIFINAL', 'FINAL', 'UNICA'] }).notNull(),
    numero: integer('numero').notNull(),
    sedeId: text('sede_id').references(() => sede.id),
    /** UTC (RN-036). */
    inicio: text('inicio'),
    creadoEn: instante('creado_en'),
  },
  (t) => [uniqueIndex('hoja_numero_uq').on(t.pruebaId, t.ronda, t.numero)],
);

export const hojaEntrada = sqliteTable(
  'hoja_entrada',
  {
    hojaId: text('hoja_id')
      .notNull()
      .references(() => hoja.id),
    participanteId: text('participante_id')
      .notNull()
      .references(() => participante.id),
    /** Carril u orden de salida; en combate 1 = rojo y 2 = azul. */
    carril: integer('carril').notNull(),
  },
  (t) => [
    uniqueIndex('hoja_entrada_participante_uq').on(t.hojaId, t.participanteId),
    uniqueIndex('hoja_entrada_carril_uq').on(t.hojaId, t.carril),
  ],
);

/** Resultado individual versionado (RN-015). `datos` guarda la clasificación o el combate ya calculados. */
export const resultadoIndividual = sqliteTable(
  'resultado_individual',
  {
    id: text('id').primaryKey(),
    hojaId: text('hoja_id')
      .notNull()
      .references(() => hoja.id),
    version: integer('version').notNull(),
    estado: text('estado', {
      enum: ['BORRADOR', 'PENDIENTE', 'RECHAZADO', 'VALIDADO', 'PUBLICADO', 'CORREGIDO', 'ANULADO'],
    }).notNull(),
    datos: text('datos', { mode: 'json' }).notNull(),
    registradoPor: text('registrado_por').notNull(),
    registradoEn: text('registrado_en').notNull(),
    validadoPor: text('validado_por'),
    validadoEn: text('validado_en'),
    motivo: text('motivo'),
  },
  (t) => [
    uniqueIndex('resultado_individual_version_uq').on(t.hojaId, t.version),
    index('resultado_individual_estado_idx').on(t.estado),
  ],
);

// ── Sprint 8A: llaves eliminatorias ─────────────────────────────────────────

export const llave = sqliteTable('llave', {
  id: text('id').primaryKey(),
  competenciaId: text('competencia_id')
    .notNull()
    .unique()
    .references(() => competencia.id),
  tamano: integer('tamano').notNull(),
  tercerPuesto: integer('tercer_puesto', { mode: 'boolean' }).notNull(),
  creadoEn: instante('creado_en'),
});

/** Cruce de la llave. Solo la primera ronda se fija a mano; el resto lo deriva la sincronización. */
export const llaveCruce = sqliteTable(
  'llave_cruce',
  {
    id: text('id').primaryKey(),
    llaveId: text('llave_id')
      .notNull()
      .references(() => llave.id),
    ronda: integer('ronda').notNull(),
    posicion: integer('posicion').notNull(),
    tipo: text('tipo', { enum: ['NORMAL', 'TERCER_PUESTO'] }).notNull(),
    localId: text('local_id').references(() => escuela.id),
    visitanteId: text('visitante_id').references(() => escuela.id),
    encuentroId: text('encuentro_id').references(() => encuentro.id),
  },
  (t) => [
    uniqueIndex('llave_cruce_uq').on(t.llaveId, t.tipo, t.ronda, t.posicion),
    uniqueIndex('llave_cruce_encuentro_uq').on(t.encuentroId),
  ],
);

// ── Sprint 8B: regla de clasificación general ───────────────────────────────

/**
 * Regla de clasificación versionada por edición (RN-019). Empieza vacía: la fórmula la aporta FEDUP (PV-03).
 * Solo una versión APROBADA permite publicar la clasificación general.
 */
export const reglaClasificacion = sqliteTable(
  'regla_clasificacion',
  {
    id: text('id').primaryKey(),
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    version: integer('version').notNull(),
    /** Puntos por puesto en colectivas: posición 1 = índice 0. */
    puntosColectiva: text('puntos_colectiva', { mode: 'json' }).notNull(),
    puntosIndividual: text('puntos_individual', { mode: 'json' }).notNull(),
    bronceSinTercer: text('bronce_sin_tercer', { enum: ['AMBOS_SEMIFINALISTAS', 'NINGUNO'] }),
    estado: text('estado', { enum: ['PROPUESTA', 'APROBADA'] }).notNull(),
    creadoPor: text('creado_por').notNull(),
    creadoEn: text('creado_en').notNull(),
    aprobadaPor: text('aprobada_por'),
    aprobadaEn: text('aprobada_en'),
  },
  (t) => [uniqueIndex('regla_clasificacion_version_uq').on(t.edicionId, t.version)],
);

// ── Sprint 11: deportistas e inscripciones (ADR-012, Ley 29733) ─────────────

/**
 * Deportista de una edición. Datos mínimos: código de matrícula (privado, nunca se publica), nombres,
 * apellidos y rama. Sin DNI, teléfono ni salud (RN-030). La baja con resultados anonimiza la fila.
 */
export const deportista = sqliteTable(
  'deportista',
  {
    id: text('id').primaryKey(),
    edicionId: text('edicion_id')
      .notNull()
      .references(() => edicion.id),
    escuelaId: text('escuela_id')
      .notNull()
      .references(() => escuela.id),
    /** Null tras anonimizar. Único por edición (RN-007). */
    codigoMatricula: text('codigo_matricula'),
    nombres: text('nombres').notNull(),
    apellidos: text('apellidos').notNull(),
    rama: text('rama', { enum: ['VARONES', 'MUJERES'] }).notNull(),
    consientePublicar: integer('consiente_publicar', { mode: 'boolean' }).notNull().default(false),
    consentimientoEn: text('consentimiento_en'),
    consentimientoPor: text('consentimiento_por'),
    anonimizadoEn: text('anonimizado_en'),
    creadoPor: text('creado_por').notNull(),
    creadoEn: instante('creado_en'),
  },
  (t) => [
    uniqueIndex('deportista_codigo_uq').on(t.edicionId, t.codigoMatricula),
    index('deportista_escuela_idx').on(t.escuelaId),
  ],
);

/** Inscripción de un deportista en una competencia (RN-010: una por competencia). La aprueba la organización. */
export const inscripcion = sqliteTable(
  'inscripcion',
  {
    id: text('id').primaryKey(),
    deportistaId: text('deportista_id')
      .notNull()
      .references(() => deportista.id),
    competenciaId: text('competencia_id')
      .notNull()
      .references(() => competencia.id),
    estado: text('estado', { enum: ['PENDIENTE', 'APROBADA', 'RECHAZADA'] }).notNull(),
    motivo: text('motivo'),
    solicitadaPor: text('solicitada_por').notNull(),
    solicitadaEn: text('solicitada_en').notNull(),
    resueltaPor: text('resuelta_por'),
    resueltaEn: text('resuelta_en'),
  },
  (t) => [
    uniqueIndex('inscripcion_uq').on(t.deportistaId, t.competenciaId),
    index('inscripcion_estado_idx').on(t.estado),
  ],
);
