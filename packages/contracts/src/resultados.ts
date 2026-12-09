import { z } from 'zod';
import { CRITERIOS_DESEMPATE, ESTADOS_RESULTADO, FORMATOS_MARCADOR } from '@unsch/domain';

const entero = z.number().int().min(0).max(999);
export const ParcialSchema = z.tuple([entero, entero]);

export const RegistrarResultadoSchema = z.object({
  parciales: z.array(ParcialSchema).min(1).max(9),
  /** true → PENDIENTE de validación; false → BORRADOR. */
  enviar: z.boolean(),
  motivo: z.string().trim().max(500).optional(),
  /** Solo eliminatoria con marcador igualado: [local, visitante] (p. ej. penales). */
  desempate: ParcialSchema.nullable().optional(),
});

export const MotivoSchema = z.object({ motivo: z.string().trim().min(3).max(500) });

export const CorregirResultadoSchema = z.object({
  parciales: z.array(ParcialSchema).min(1).max(9),
  motivo: z.string().trim().min(3).max(500),
  desempate: ParcialSchema.nullable().optional(),
});

export const ResultadoSchema = z.object({
  id: z.string(),
  encuentroId: z.string(),
  version: z.number().int().positive(),
  estado: z.enum(ESTADOS_RESULTADO),
  parciales: z.array(ParcialSchema),
  marcadorLocal: z.number().int(),
  marcadorVisitante: z.number().int(),
  ganador: z.enum(['LOCAL', 'VISITANTE', 'EMPATE']),
  desempate: ParcialSchema.nullable().default(null),
  registradoPor: z.string(),
  registradoEn: z.iso.datetime(),
  validadoPor: z.string().nullable(),
  motivo: z.string().nullable(),
});
export type Resultado = z.infer<typeof ResultadoSchema>;

export const ItemColaSchema = ResultadoSchema.extend({
  competencia: z.string(),
  local: z.string(),
  visitante: z.string(),
  inicio: z.iso.datetime().nullable(),
  formato: z.enum(FORMATOS_MARCADOR),
  /** true si quien consulta registró esta versión: no puede validarla (RN-032). */
  esPropio: z.boolean(),
});
export type ItemCola = z.infer<typeof ItemColaSchema>;

export const ReglaPublicaSchema = z.object({
  formato: z.enum(FORMATOS_MARCADOR),
  puntosVictoria: z.number().int(),
  puntosEmpate: z.number().int(),
  puntosDerrota: z.number().int(),
  permiteEmpate: z.boolean(),
  desempates: z.array(z.enum(CRITERIOS_DESEMPATE)),
  estado: z.enum(['PROPUESTA', 'APROBADA']),
});
export type ReglaPublica = z.infer<typeof ReglaPublicaSchema>;

export const TablaGrupoSchema = z.object({
  competenciaId: z.string(),
  grupo: z.string(),
  reglaEstado: z.enum(['PROPUESTA', 'APROBADA']),
  filas: z.array(
    z.object({
      posicion: z.number().int(),
      escuelaId: z.string(),
      pj: z.number().int(),
      g: z.number().int(),
      e: z.number().int(),
      p: z.number().int(),
      aFavor: z.number().int(),
      enContra: z.number().int(),
      diferencia: z.number().int(),
      puntos: z.number().int(),
    }),
  ),
});
export type TablaGrupo = z.infer<typeof TablaGrupoSchema>;
