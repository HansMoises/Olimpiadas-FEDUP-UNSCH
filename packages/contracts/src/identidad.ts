import { z } from 'zod';
import { ROLES } from '@unsch/domain';

export const AlcanceSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('GLOBAL') }),
  z.object({ tipo: z.literal('ESCUELA'), escuelaId: z.string().min(1) }),
  z.object({ tipo: z.literal('DISCIPLINA'), disciplinaId: z.string().min(1) }),
]);

export const AsignacionSchema = z.object({
  id: z.string(),
  rol: z.enum(ROLES),
  alcance: AlcanceSchema,
});

/** `GET /api/v1/admin/yo` */
export const YoSchema = z.object({
  usuarioId: z.string(),
  correo: z.email(),
  nombre: z.string().nullable(),
  asignaciones: z.array(AsignacionSchema),
});
export type Yo = z.infer<typeof YoSchema>;

/** Cuerpo de `POST /api/v1/admin/usuarios/{id}/roles` */
export const AsignarRolSchema = z.object({
  rol: z.enum(ROLES),
  alcance: AlcanceSchema,
  motivo: z.string().trim().min(3).max(500),
});
export type AsignarRol = z.infer<typeof AsignarRolSchema>;

/** Cuerpo de `DELETE /api/v1/admin/usuarios/{id}/roles/{asignacionId}` */
export const RevocarRolSchema = z.object({ motivo: z.string().trim().min(3).max(500) });

export const ActividadSchema = z.object({
  instante: z.iso.datetime(),
  usuario: z.string(),
  accion: z.string(),
  entidad: z.string(),
  entidadId: z.string(),
});

/** `GET /api/v1/admin/panel` (P10) */
export const PanelSchema = z.object({
  pendientesValidacion: z.number().int().nonnegative(),
  encuentrosHoy: z.number().int().nonnegative(),
  conflictosProgramacion: z.number().int().nonnegative(),
  ultimaPublicacion: z
    .object({ version: z.number().int(), publicadoEn: z.iso.datetime() })
    .nullable(),
  demostrativo: z.boolean(),
  actividadReciente: z.array(ActividadSchema),
});
export type Panel = z.infer<typeof PanelSchema>;

/** `GET /api/v1/admin/auditoria?antesDe=<id>` (solo ADMIN) */
export const PaginaAuditoriaSchema = z.object({
  registros: z.array(
    ActividadSchema.extend({
      id: z.number().int(),
      motivo: z.string().nullable(),
      antes: z.unknown(),
      despues: z.unknown(),
    }),
  ),
  siguiente: z.number().int().nullable(),
});
export type PaginaAuditoria = z.infer<typeof PaginaAuditoriaSchema>;

export const ErrorSchema = z.object({ error: z.string(), mensaje: z.string().optional() });
