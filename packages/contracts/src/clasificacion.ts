import { z } from 'zod';
import { BRONCES_SIN_TERCER, TIPOS_MARCA_INDIVIDUAL } from '@unsch/domain';

const puntos = z.array(z.number().int().min(0).max(10_000)).max(32);
const ESTADOS_REGLA = ['PROPUESTA', 'APROBADA'] as const;

export const ReglaClasificacionSchema = z.object({
  version: z.number().int().positive(),
  puntosColectiva: puntos,
  puntosIndividual: puntos,
  bronceSinTercer: z.enum(BRONCES_SIN_TERCER).nullable(),
  estado: z.enum(ESTADOS_REGLA),
  creadoEn: z.iso.datetime(),
  aprobadaEn: z.iso.datetime().nullable(),
});
export type ReglaClasificacion = z.infer<typeof ReglaClasificacionSchema>;

export const GuardarReglaClasificacionSchema = z.object({
  puntosColectiva: puntos,
  puntosIndividual: puntos,
  bronceSinTercer: z.enum(BRONCES_SIN_TERCER).nullable(),
  motivo: z.string().trim().min(3).max(500),
});

export const FilaMedalleroSchema = z.object({
  escuelaId: z.string(),
  oro: z.number().int(),
  plata: z.number().int(),
  bronce: z.number().int(),
  total: z.number().int(),
  posicion: z.number().int(),
});

export const PodioPublicoSchema = z.object({
  competenciaId: z.string(),
  pruebaId: z.string().nullable(),
  /** «Futsal Varones» o «Natación · 50 m libre». */
  titulo: z.string(),
  tipo: z.enum(['COLECTIVA', 'INDIVIDUAL']),
  puestos: z.array(
    z.object({
      escuelaId: z.string(),
      posicion: z.number().int(),
      /** Participante demostrativo en individuales; null en colectivas. */
      etiqueta: z.string().nullable(),
    }),
  ),
  bronceSinDefinir: z.boolean(),
});
export type PodioPublico = z.infer<typeof PodioPublicoSchema>;

export const FilaGeneralSchema = z.object({
  escuelaId: z.string(),
  puntos: z.number().int(),
  posicion: z.number().int(),
});

export const MejorMarcaSchema = z.object({
  pruebaId: z.string(),
  competenciaId: z.string(),
  prueba: z.string(),
  tipoMarca: z.enum(TIPOS_MARCA_INDIVIDUAL),
  marca: z.number().int(),
  escuelaId: z.string(),
  etiqueta: z.string(),
  precision: z.enum(['MANUAL', 'ELECTRONICA']).nullable(),
  vientoDecimas: z.number().int().nullable(),
  /** HU-072 CA1: «por validar» hasta que la organización la confirme. */
  estado: z.literal('POR_VALIDAR'),
});
export type MejorMarca = z.infer<typeof MejorMarcaSchema>;

export const EstadisticaEscuelaSchema = z.object({
  escuelaId: z.string(),
  pj: z.number().int(),
  g: z.number().int(),
  e: z.number().int(),
  p: z.number().int(),
  aFavor: z.number().int(),
  enContra: z.number().int(),
  oro: z.number().int(),
  plata: z.number().int(),
  bronce: z.number().int(),
});
export type EstadisticaEscuela = z.infer<typeof EstadisticaEscuelaSchema>;

/** Bloques calculados que se agregan a la instantánea pública. */
export const BloquesClasificacionSchema = z.object({
  medallero: z.array(FilaMedalleroSchema).default([]),
  podios: z.array(PodioPublicoSchema).default([]),
  /** RN-019: null mientras la regla no esté APROBADA. */
  clasificacion: z.array(FilaGeneralSchema).nullable().default(null),
  reglaClasificacion: z.enum(['SIN_REGLA', 'PROPUESTA', 'APROBADA']).default('SIN_REGLA'),
  mejoresMarcas: z.array(MejorMarcaSchema).default([]),
  estadisticas: z.array(EstadisticaEscuelaSchema).default([]),
});
export type BloquesClasificacion = z.infer<typeof BloquesClasificacionSchema>;

/** Vista del panel: regla vigente y vista previa calculada aunque la regla no esté aprobada. */
export const VistaClasificacionSchema = z.object({
  regla: ReglaClasificacionSchema.nullable(),
  escuelas: z.array(z.object({ id: z.string(), nombre: z.string() })),
  medallero: z.array(FilaMedalleroSchema),
  podios: z.array(PodioPublicoSchema),
  vistaPrevia: z.array(FilaGeneralSchema),
});
export type VistaClasificacion = z.infer<typeof VistaClasificacionSchema>;
