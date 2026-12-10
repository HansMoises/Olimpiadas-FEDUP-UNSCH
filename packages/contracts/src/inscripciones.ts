import { z } from 'zod';
import { ESTADOS_INSCRIPCION, RAMAS_DEPORTISTA } from '@unsch/domain';

const motivo = z.string().trim().min(3).max(500);
const texto = z.string().trim().min(2).max(80);

/** Vista del panel (solo para quien tiene alcance sobre la escuela). Nunca forma parte de la instantánea. */
export const DeportistaSchema = z.object({
  id: z.string(),
  escuelaId: z.string(),
  codigoMatricula: z.string().nullable(),
  nombres: z.string(),
  apellidos: z.string(),
  rama: z.enum(RAMAS_DEPORTISTA),
  consientePublicar: z.boolean(),
  consentimientoEn: z.iso.datetime().nullable(),
  anonimizado: z.boolean(),
  inscripciones: z.array(
    z.object({
      id: z.string(),
      competenciaId: z.string(),
      estado: z.enum(ESTADOS_INSCRIPCION),
      motivo: z.string().nullable(),
    }),
  ),
});
export type Deportista = z.infer<typeof DeportistaSchema>;

export const CrearDeportistaSchema = z.object({
  edicionId: z.string().min(1),
  escuelaId: z.string().min(1),
  codigoMatricula: z.string().trim().min(4).max(30),
  nombres: texto,
  apellidos: texto,
  rama: z.enum(RAMAS_DEPORTISTA),
  /** El delegado declara contar con el consentimiento firmado para publicar el nombre (ADR-012). */
  consientePublicar: z.boolean(),
});

export const ActualizarDeportistaSchema = z
  .object({
    codigoMatricula: z.string().trim().min(4).max(30).optional(),
    nombres: texto.optional(),
    apellidos: texto.optional(),
    rama: z.enum(RAMAS_DEPORTISTA).optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: 'Indica al menos un cambio',
  });

export const ConsentimientoSchema = z.object({ consientePublicar: z.boolean() });
export const BajaDeportistaSchema = z.object({ motivo });
export const InscribirSchema = z.object({ competenciaId: z.string().min(1) });
export const ResolverInscripcionSchema = z
  .object({ aprobar: z.boolean(), motivo: z.string().trim().max(500).optional() })
  .refine((d) => d.aprobar || (d.motivo ?? '').length >= 3, {
    message: 'Indica el motivo del rechazo',
  });

export const InscripcionPendienteSchema = z.object({
  id: z.string(),
  competenciaId: z.string(),
  competencia: z.string(),
  deportistaId: z.string(),
  nombres: z.string(),
  apellidos: z.string(),
  escuelaId: z.string(),
  rama: z.enum(RAMAS_DEPORTISTA),
  solicitadaEn: z.iso.datetime(),
});
export type InscripcionPendiente = z.infer<typeof InscripcionPendienteSchema>;

/** Deportista con inscripción aprobada en una competencia (para elegirlo en una hoja). */
export const InscritoSchema = z.object({
  deportistaId: z.string(),
  escuelaId: z.string(),
  nombre: z.string(),
});
