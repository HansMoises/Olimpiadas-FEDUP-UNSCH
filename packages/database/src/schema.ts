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
