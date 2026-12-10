import { z } from 'zod';
import {
  ESTADOS_PARTICIPACION,
  ESTADOS_RESULTADO,
  METODOS_COMBATE,
  TIPOS_MARCA_INDIVIDUAL,
} from '@unsch/domain';
import { ParcialSchema } from './resultados';
import { InscritoSchema } from './inscripciones';

const motivo = z.string().trim().min(3).max(500);
const iso = z.iso.datetime();

export const RONDAS_HOJA = ['SERIE', 'SEMIFINAL', 'FINAL', 'UNICA'] as const;
export const FORMATOS_HOJA = ['MARCA', 'COMBATE'] as const;
export const PRECISIONES = ['MANUAL', 'ELECTRONICA'] as const;

export const CrearHojaSchema = z.object({
  ronda: z.enum(RONDAS_HOJA),
  numero: z.number().int().min(1).max(99),
  sedeId: z.string().min(1).nullable().default(null),
  /** Hora local de Lima `AAAA-MM-DDTHH:mm`, opcional. */
  inicioLima: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    .nullable()
    .default(null),
  motivo,
});

export const FijarEntradasSchema = z.object({
  /** Una escuela por carril; se genera un participante demostrativo por entrada. */
  entradas: z
    .array(
      z.object({
        escuelaId: z.string().min(1),
        carril: z.number().int().min(1).max(20),
        /** Sprint 11: deportista con inscripción aprobada (sin él, participante demostrativo). */
        deportistaId: z.string().min(1).nullable().optional(),
      }),
    )
    .min(1)
    .max(20),
  motivo,
});

const marca = z.number().int().positive();
export const EntradaMarcaSchema = z.object({
  participanteId: z.string().min(1),
  estado: z.enum(ESTADOS_PARTICIPACION),
  marca: marca.nullable(),
  intentos: z.array(marca.nullable()).max(6).optional(),
  vientoDecimas: z.number().int().min(-999).max(999).nullable().optional(),
});

/** Lo que envía quien registra. */
export const DatosIndividualSchema = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('MARCA'),
    precision: z.enum(PRECISIONES).nullable(),
    entradas: z.array(EntradaMarcaSchema).min(1).max(20),
  }),
  z.object({
    tipo: z.literal('COMBATE'),
    asaltos: z.array(ParcialSchema).max(9),
    metodo: z.enum(METODOS_COMBATE),
    ganador: z.enum(['ROJO', 'AZUL']).nullable(),
  }),
]);
export type DatosIndividual = z.infer<typeof DatosIndividualSchema>;

/** Lo que se guarda y se publica: clasificación o combate ya calculados por el dominio. */
export const CalculadoIndividualSchema = z.discriminatedUnion('tipo', [
  z.object({
    tipo: z.literal('MARCA'),
    precision: z.enum(PRECISIONES).nullable(),
    filas: z.array(EntradaMarcaSchema.extend({ posicion: z.number().int().positive().nullable() })),
  }),
  z.object({
    tipo: z.literal('COMBATE'),
    asaltos: z.array(ParcialSchema),
    metodo: z.enum(METODOS_COMBATE),
    ganador: z.enum(['ROJO', 'AZUL']),
    rojo: z.number().int(),
    azul: z.number().int(),
  }),
]);
export type CalculadoIndividual = z.infer<typeof CalculadoIndividualSchema>;

export const RegistrarIndividualSchema = z.object({
  datos: DatosIndividualSchema,
  enviar: z.boolean(),
  motivo: z.string().trim().max(500).optional(),
});
export const CorregirIndividualSchema = z.object({ datos: DatosIndividualSchema, motivo });

export const ResultadoIndividualSchema = z.object({
  id: z.string(),
  hojaId: z.string(),
  version: z.number().int().positive(),
  estado: z.enum(ESTADOS_RESULTADO),
  datos: CalculadoIndividualSchema,
  registradoPor: z.string(),
  registradoEn: iso,
  validadoPor: z.string().nullable(),
  motivo: z.string().nullable(),
});
export type ResultadoIndividual = z.infer<typeof ResultadoIndividualSchema>;

export const EntradaHojaSchema = z.object({
  participanteId: z.string(),
  etiqueta: z.string(),
  escuelaId: z.string(),
  carril: z.number().int(),
});
export type EntradaHoja = z.infer<typeof EntradaHojaSchema>;

export const HojaAdminSchema = z.object({
  id: z.string(),
  ronda: z.enum(RONDAS_HOJA),
  numero: z.number().int(),
  sedeId: z.string().nullable(),
  inicio: iso.nullable(),
  entradas: z.array(EntradaHojaSchema),
  versiones: z.array(ResultadoIndividualSchema),
});
export type HojaAdmin = z.infer<typeof HojaAdminSchema>;

export const HojasPruebaSchema = z.object({
  prueba: z.object({
    id: z.string(),
    nombre: z.string(),
    competencia: z.string(),
    tipoMarca: z.enum(TIPOS_MARCA_INDIVIDUAL).nullable(),
    formato: z.enum(FORMATOS_HOJA),
  }),
  escuelas: z.array(z.object({ id: z.string(), nombre: z.string() })),
  /** Deportistas con inscripción aprobada en la competencia de la prueba (Sprint 11). */
  inscritos: z.array(InscritoSchema).default([]),
  hojas: z.array(HojaAdminSchema),
});
export type HojasPrueba = z.infer<typeof HojasPruebaSchema>;

export const ItemColaIndividualSchema = ResultadoIndividualSchema.extend({
  competencia: z.string(),
  prueba: z.string(),
  ronda: z.enum(RONDAS_HOJA),
  numero: z.number().int(),
  tipoMarca: z.enum(TIPOS_MARCA_INDIVIDUAL).nullable(),
  entradas: z.array(EntradaHojaSchema.extend({ escuela: z.string() })),
  esPropio: z.boolean(),
});
export type ItemColaIndividual = z.infer<typeof ItemColaIndividualSchema>;

/** Bloque público: solo hojas con resultado PUBLICADO y sin datos personales. */
export const IndividualPublicoSchema = z.object({
  pruebaId: z.string(),
  competenciaId: z.string(),
  prueba: z.string(),
  tipoMarca: z.enum(TIPOS_MARCA_INDIVIDUAL).nullable(),
  hojas: z.array(
    z.object({
      id: z.string(),
      ronda: z.enum(RONDAS_HOJA),
      numero: z.number().int(),
      sedeId: z.string().nullable(),
      inicio: iso.nullable(),
      entradas: z.array(EntradaHojaSchema),
      resultado: CalculadoIndividualSchema,
    }),
  ),
});
export type IndividualPublico = z.infer<typeof IndividualPublicoSchema>;
