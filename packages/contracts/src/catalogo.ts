import { z } from 'zod';
import { ESTADOS_EDICION, ORIGENES_ESCUELA, RAMAS, TIPOS_MARCA } from '@unsch/domain';

const motivo = z.string().trim().min(3).max(500);
const fecha = z.iso.date();

export const EdicionSchema = z.object({
  id: z.string(),
  numero: z.number().int(),
  anio: z.number().int(),
  nombre: z.string(),
  estado: z.enum(ESTADOS_EDICION),
  fechaInicio: fecha.nullable(),
  fechaFin: fecha.nullable(),
  esDemo: z.boolean(),
});
export type Edicion = z.infer<typeof EdicionSchema>;

export const ActualizarEdicionSchema = z
  .object({
    estado: z.enum(ESTADOS_EDICION).optional(),
    fechaInicio: fecha.nullable().optional(),
    fechaFin: fecha.nullable().optional(),
    motivo,
  })
  .refine(
    (d) => d.estado !== undefined || d.fechaInicio !== undefined || d.fechaFin !== undefined,
    {
      message: 'Indica al menos un cambio',
    },
  );

export const EscuelaSchema = z.object({
  id: z.string(),
  codigo: z.string(),
  nombre: z.string(),
  origen: z.enum(ORIGENES_ESCUELA),
  activa: z.boolean(),
});
export type Escuela = z.infer<typeof EscuelaSchema>;

export const CrearEscuelaSchema = z.object({
  nombre: z.string().trim().min(3).max(120),
  origen: z.enum(ORIGENES_ESCUELA),
  motivo,
});

export const ActualizarEscuelaSchema = z
  .object({
    nombre: z.string().trim().min(3).max(120).optional(),
    origen: z.enum(ORIGENES_ESCUELA).optional(),
    activa: z.boolean().optional(),
    motivo,
  })
  .refine((d) => d.nombre !== undefined || d.origen !== undefined || d.activa !== undefined, {
    message: 'Indica al menos un cambio',
  });

export const PruebaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  tipoMarca: z.enum(TIPOS_MARCA),
  orden: z.number().int(),
  activa: z.boolean(),
});
export type Prueba = z.infer<typeof PruebaSchema>;

export const CrearPruebaSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  tipoMarca: z.enum(TIPOS_MARCA),
  orden: z.number().int().min(0).max(999).default(0),
  motivo,
});

export const ActualizarPruebaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    orden: z.number().int().min(0).max(999).optional(),
    activa: z.boolean().optional(),
    motivo,
  })
  .refine((d) => d.nombre !== undefined || d.orden !== undefined || d.activa !== undefined, {
    message: 'Indica al menos un cambio',
  });

export const CompetenciaSchema = z.object({
  id: z.string(),
  rama: z.enum(RAMAS),
  categoria: z.string(),
  activa: z.boolean(),
  pruebas: z.array(PruebaSchema),
});

export const CatalogoSchema = z.object({
  edicion: EdicionSchema,
  jornadas: z.array(
    z.object({ numero: z.number().int(), fecha: fecha.nullable(), descripcion: z.string() }),
  ),
  disciplinas: z.array(
    z.object({
      id: z.string(),
      nombre: z.string(),
      tipo: z.enum(['COLECTIVA', 'INDIVIDUAL']),
      tipoEncuentro: z.enum(['PARTIDO', 'SERIE', 'COMBATE', 'FINAL_CAMPO', 'EJECUCION']),
      competencias: z.array(CompetenciaSchema),
    }),
  ),
});
export type Catalogo = z.infer<typeof CatalogoSchema>;
