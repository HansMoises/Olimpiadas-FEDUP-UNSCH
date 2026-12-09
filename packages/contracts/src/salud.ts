import { z } from 'zod';

/** Respuesta de `GET /api/v1/health`. */
export const SaludSchema = z.object({
  status: z.literal('ok'),
  servicio: z.literal('unsch-sports-api'),
  entorno: z.enum(['local', 'staging', 'production']),
  /** Instante ISO 8601 en UTC (RN-036). */
  instante: z.iso.datetime(),
});
export type Salud = z.infer<typeof SaludSchema>;
