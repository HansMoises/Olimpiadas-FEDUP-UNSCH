import { z } from 'zod';
import { FASES } from '@unsch/domain';
import { ESTADOS_ENCUENTRO_LLAVE } from './fases';
import { ParcialSchema } from './resultados';

const iso = z.iso.datetime();
const lado = z.string().min(1).nullable();

export const CrearLlaveSchema = z.object({
  tamano: z.union([z.literal(2), z.literal(4), z.literal(8), z.literal(16)]),
  tercerPuesto: z.boolean(),
  /** Cruces de la primera ronda elegidos por la organización; null = pase directo del rival. */
  primera: z
    .array(z.object({ localId: lado, visitanteId: lado }))
    .min(1)
    .max(8),
  motivo: z.string().trim().min(3).max(500),
});

const Cruce = z.object({
  ronda: z.number().int(),
  posicion: z.number().int(),
  tipo: z.enum(['NORMAL', 'TERCER_PUESTO']),
  fase: z.enum(FASES),
  estado: z.enum(['VACIO', 'PENDIENTE', 'DECIDIDO']),
  localId: z.string().nullable(),
  visitanteId: z.string().nullable(),
  ganadorId: z.string().nullable(),
  directo: z.boolean(),
  encuentroId: z.string().nullable(),
});

export const LlaveAdminSchema = z.object({
  competenciaId: z.string(),
  equipos: z.array(z.object({ id: z.string(), nombre: z.string() })),
  llave: z
    .object({
      tamano: z.number().int(),
      tercerPuesto: z.boolean(),
      campeonId: z.string().nullable(),
      cruces: z.array(
        Cruce.extend({
          encuentro: z
            .object({
              estado: z.enum(ESTADOS_ENCUENTRO_LLAVE),
              inicio: iso.nullable(),
              marcador: z
                .object({
                  local: z.number().int(),
                  visitante: z.number().int(),
                  desempate: ParcialSchema.nullable(),
                })
                .nullable(),
            })
            .nullable(),
          /** El encuentro ya tiene resultados y sus rivales ya no coinciden con la llave (p. ej. tras una corrección). */
          conflicto: z.string().nullable(),
        }),
      ),
    })
    .nullable(),
});
export type LlaveAdmin = z.infer<typeof LlaveAdminSchema>;

export const LlavePublicaSchema = z.object({
  competenciaId: z.string(),
  tamano: z.number().int(),
  tercerPuesto: z.boolean(),
  campeonId: z.string().nullable(),
  cruces: z.array(Cruce),
});
export type LlavePublica = z.infer<typeof LlavePublicaSchema>;
