import { z } from 'zod';

export const NIVELES_CUOTA = ['NORMAL', 'AVISO', 'ALERTA', 'CRITICO'] as const;

const Medida = z.object({
  uso: z.number().int(),
  limite: z.number().int(),
  porcentaje: z.number(),
  nivel: z.enum(NIVELES_CUOTA),
});
export type MedidaCuota = z.infer<typeof Medida>;

/** `GET /api/v1/admin/operacion` (RF-035). */
export const OperacionSchema = z.object({
  publicacion: z
    .object({
      version: z.number().int(),
      publicadoEn: z.iso.datetime(),
      bytes: z.number().int(),
      encuentros: z.number().int(),
      /** Minutos desde la última publicación. */
      antiguedadMin: z.number().int(),
    })
    .nullable(),
  hoy: z.object({
    fechaLima: z.string(),
    pendientesValidacion: z.number().int(),
    eventosAuditoria: z.number().int(),
    reportesEmitidos: z.number().int(),
    publicaciones: z.number().int(),
  }),
  /** Consumo de la cuenta en el día UTC (se reinicia a las 00:00 UTC = 19:00 Lima). Null si no hay token. */
  cuotas: z
    .object({
      diaUtc: z.string(),
      workersSolicitudes: Medida,
      d1FilasLeidas: Medida,
      d1FilasEscritas: Medida,
    })
    .nullable(),
  motivoSinCuotas: z.string().nullable(),
  /** Último respaldo diario en el bucket privado (Sprint 14); null si no hay bucket o aún no se respaldó. */
  respaldo: z
    .object({
      clave: z.string(),
      creadoEn: z.iso.datetime(),
      tablas: z.number().int(),
      filas: z.number().int(),
      bytes: z.number().int(),
    })
    .nullable()
    .default(null),
});
export type Operacion = z.infer<typeof OperacionSchema>;
