import {
  DatosPublicosSchema,
  ManifiestoSchema,
  type DatosPublicos,
  type TablaGrupo,
} from '@unsch/contracts';
import type { IndividualPublico, LlavePublica } from '@unsch/contracts';
import { calcularTabla } from '@unsch/domain';
import { construirBloques } from './clasificacion';
import type { BaseInstantanea, ReglaClasificacionGuardada } from './puertos';

/** Tablas de grupo con los resultados PUBLICADOS (RN-017/018), según la regla vigente de cada competencia. */
export function construirTablas(base: BaseInstantanea): TablaGrupo[] {
  return base.grupos.flatMap((g) => {
    const regla = base.reglas[g.competenciaId];
    if (!regla) return [];
    const jugados = base.encuentros.flatMap((e) =>
      e.competenciaId === g.competenciaId && e.grupo === g.nombre && e.marcador
        ? [
            {
              local: e.localId,
              visitante: e.visitanteId,
              marcadorLocal: e.marcador.local,
              marcadorVisitante: e.marcador.visitante,
              ganador:
                e.marcador.local > e.marcador.visitante
                  ? ('LOCAL' as const)
                  : e.marcador.local < e.marcador.visitante
                    ? ('VISITANTE' as const)
                    : ('EMPATE' as const),
            },
          ]
        : [],
    );
    const filas = calcularTabla(g.escuelaIds, jugados, regla);
    return [
      {
        competenciaId: g.competenciaId,
        grupo: g.nombre,
        reglaEstado: regla.estado,
        filas: filas.map(({ participante, ...f }) => ({ ...f, escuelaId: participante })),
      },
    ];
  });
}

/** Instantánea validada por contrato: sin datos internos (grupos/reglas crudos) ni personales (RN-030). */
export function construirInstantanea(
  base: BaseInstantanea,
  version: number,
  publicadoEn: string,
  individuales: IndividualPublico[] = [],
  llaves: LlavePublica[] = [],
  regla: ReglaClasificacionGuardada | null = null,
): DatosPublicos {
  return construirConVistaPrevia(base, version, publicadoEn, individuales, llaves, regla).datos;
}

/** Igual que `construirInstantanea`, pero devuelve también la clasificación de vista previa para el panel. */
export function construirConVistaPrevia(
  base: BaseInstantanea,
  version: number,
  publicadoEn: string,
  individuales: IndividualPublico[],
  llaves: LlavePublica[],
  regla: ReglaClasificacionGuardada | null,
) {
  const { grupos: _g, reglas: _r, ...publico } = base;
  void _g;
  void _r;
  const sinBloques = DatosPublicosSchema.parse({
    ...publico,
    version,
    publicadoEn,
    tablas: construirTablas(base),
    individuales,
    llaves,
  });
  const { bloques, vistaPrevia } = construirBloques(sinBloques, regla);
  return { datos: DatosPublicosSchema.parse({ ...sinBloques, ...bloques }), vistaPrevia };
}

export function construirManifiesto(edicion: string, d: DatosPublicos, archivo: string) {
  return ManifiestoSchema.parse({
    edicion,
    version: d.version,
    publicadoEn: d.publicadoEn,
    archivo,
    demostrativo: d.demostrativo,
  });
}
