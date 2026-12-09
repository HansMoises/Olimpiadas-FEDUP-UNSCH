import { z } from 'zod';
import { FASES, ORIGENES_ESCUELA, RAMAS } from '@unsch/domain';
import { ParcialSchema, TablaGrupoSchema } from './resultados';
import { IndividualPublicoSchema } from './individuales';
import { ESTADOS_ENCUENTRO_LLAVE } from './fases';
import { LlavePublicaSchema } from './llaves';
import { BloquesClasificacionSchema } from './clasificacion';

const motivo = z.string().trim().min(3).max(500);
const iso = z.iso.datetime();

export const ESTADOS_ENCUENTRO = ESTADOS_ENCUENTRO_LLAVE;

export const SedeSchema = z.object({ id: z.string(), nombre: z.string() });

export const ParticipantesSchema = z.object({
  competenciaId: z.string(),
  sorteada: z.boolean(),
  escuelaIds: z.array(z.string()),
});

export const FijarParticipantesSchema = z.object({
  escuelaIds: z
    .array(z.string().min(1))
    .min(2)
    .max(31)
    .refine((l) => new Set(l).size === l.length, 'Hay escuelas repetidas'),
  motivo,
});

export const SortearSchema = z.object({
  numeroGrupos: z.number().int().min(1).max(16),
  semilla: z.string().trim().min(1).max(100),
  motivo,
});

const Ref = z.object({ id: z.string(), nombre: z.string() });

export const EncuentroAdminSchema = z.object({
  id: z.string(),
  grupo: z.string().nullable(),
  fase: z.enum(FASES).default('GRUPOS'),
  ronda: z.number().int(),
  local: Ref,
  visitante: Ref,
  sedeId: z.string().nullable(),
  inicio: iso.nullable(),
  duracionMin: z.number().int(),
  estado: z.enum(ESTADOS_ENCUENTRO),
  motivoReprogramacion: z.string().nullable(),
});
export type EncuentroAdmin = z.infer<typeof EncuentroAdminSchema>;

export const FixtureSchema = z.object({
  competenciaId: z.string(),
  sorteo: z.object({ semilla: z.string(), algoritmo: z.string(), ejecutadoEn: iso }).nullable(),
  grupos: z.array(z.object({ nombre: z.string(), escuelas: z.array(Ref) })),
  encuentros: z.array(EncuentroAdminSchema),
});
export type Fixture = z.infer<typeof FixtureSchema>;

export const ProgramarEncuentroSchema = z.object({
  sedeId: z.string().min(1),
  /** Hora local de Lima `AAAA-MM-DDTHH:mm`; se guarda en UTC (RN-036). */
  inicioLima: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  duracionMin: z.number().int().min(15).max(300).default(60),
  motivo,
});

export const ConflictoSchema = z.object({
  tipo: z.enum(['SEDE', 'PARTICIPANTE', 'DESCANSO']),
  encuentroId: z.string(),
  participante: z.string().optional(),
});

export const PublicacionSchema = z.object({
  version: z.number().int().positive(),
  publicadoEn: iso,
  archivo: z.string(),
  encuentros: z.number().int().nonnegative(),
});
export type Publicacion = z.infer<typeof PublicacionSchema>;

/**
 * `datos.vN.json`: lo único que lee el público. Sin correos, sin ids de usuario, sin datos personales (RN-030).
 */
const DatosPublicosBase = z.object({
  version: z.number().int().positive(),
  publicadoEn: iso,
  demostrativo: z.boolean(),
  edicion: z.object({
    numero: z.number().int(),
    anio: z.number().int(),
    nombre: z.string(),
    fechaInicio: z.iso.date().nullable(),
    fechaFin: z.iso.date().nullable(),
  }),
  jornadas: z.array(
    z.object({ numero: z.number().int(), fecha: z.iso.date().nullable(), descripcion: z.string() }),
  ),
  escuelas: z.array(
    z.object({ id: z.string(), nombre: z.string(), origen: z.enum(ORIGENES_ESCUELA) }),
  ),
  sedes: z.array(SedeSchema),
  competencias: z.array(
    z.object({
      id: z.string(),
      disciplina: z.string(),
      tipo: z.enum(['COLECTIVA', 'INDIVIDUAL']),
      rama: z.enum(RAMAS),
      categoria: z.string(),
    }),
  ),
  encuentros: z.array(
    z.object({
      id: z.string(),
      competenciaId: z.string(),
      grupo: z.string().nullable(),
      ronda: z.number().int(),
      localId: z.string(),
      visitanteId: z.string(),
      sedeId: z.string().nullable(),
      inicio: iso.nullable(),
      duracionMin: z.number().int(),
      estado: z.enum(ESTADOS_ENCUENTRO),
      /** Solo resultados PUBLICADOS (RN-018); ausente en instantáneas anteriores al Sprint 6. */
      marcador: z
        .object({
          local: z.number().int(),
          visitante: z.number().int(),
          parciales: z.array(ParcialSchema),
          /** Solo eliminatoria: desempate [local, visitante] cuando el marcador termina igualado. */
          desempate: ParcialSchema.nullable().optional(),
        })
        .nullable()
        .optional(),
      /** GRUPOS o la ronda de la llave; ausente en instantáneas anteriores al Sprint 8. */
      fase: z.enum(FASES).optional(),
    }),
  ),
  tablas: z.array(TablaGrupoSchema).default([]),
  /** Resultados individuales publicados (Sprint 7). */
  individuales: z.array(IndividualPublicoSchema).default([]),
  /** Llaves eliminatorias (Sprint 8A). */
  llaves: z.array(LlavePublicaSchema).default([]),
});
export const DatosPublicosSchema = DatosPublicosBase.extend(BloquesClasificacionSchema.shape);
export type DatosPublicos = z.infer<typeof DatosPublicosSchema>;
