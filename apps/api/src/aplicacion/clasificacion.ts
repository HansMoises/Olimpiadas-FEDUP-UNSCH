import type {
  BloquesClasificacion,
  DatosPublicos,
  MejorMarca,
  PodioPublico,
} from '@unsch/contracts';
import {
  calcularClasificacion,
  calcularMedallero,
  puestosLlave,
  type FilaGeneral,
  type Podio,
} from '@unsch/domain';
import type { ReglaClasificacionGuardada } from './puertos';

type Base = Omit<DatosPublicos, keyof BloquesClasificacion>;
type Cruce = DatosPublicos['llaves'][number]['cruces'][number];

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const perdedor = (c: Cruce) =>
  c.estado === 'DECIDIDO' && !c.directo
    ? c.ganadorId === c.localId
      ? c.visitanteId
      : c.localId
    : null;
const duelo = (c: Cruce | undefined) =>
  c && c.estado === 'DECIDIDO' && c.ganadorId
    ? { ganadorId: c.ganadorId, perdedorId: perdedor(c) }
    : null;

/** Podios desde llaves colectivas e hojas finales individuales; solo resultados ya publicados (RN-018). */
export function construirPodios(
  d: Base,
  regla: ReglaClasificacionGuardada | null,
): (Podio & PodioPublico)[] {
  const comp = new Map(d.competencias.map((c) => [c.id, c]));
  const titulo = (id: string) => {
    const c = comp.get(id);
    return c ? [c.disciplina, RAMA[c.rama]].filter(Boolean).join(' ') : id;
  };
  const podios: (Podio & PodioPublico)[] = [];
  for (const l of d.llaves) {
    const final = l.cruces.find((c) => c.tipo === 'NORMAL' && c.fase === 'FINAL');
    const tercer = l.cruces.find((c) => c.tipo === 'TERCER_PUESTO');
    const semis = l.cruces.filter((c) => c.tipo === 'NORMAL' && c.fase === 'SEMIFINAL');
    const r = puestosLlave(
      {
        final: duelo(final),
        tercer: duelo(tercer),
        semifinalistasPerdedores: semis.map(perdedor).filter((x): x is string => x !== null),
      },
      l.tercerPuesto,
      regla?.bronceSinTercer ?? null,
    );
    if (r.puestos.length === 0) continue;
    podios.push({
      competenciaId: l.competenciaId,
      pruebaId: null,
      titulo: titulo(l.competenciaId),
      tipo: 'COLECTIVA',
      puestos: r.puestos.map((p) => ({ ...p, etiqueta: null })),
      bronceSinDefinir: r.bronceSinDefinir,
    });
  }
  for (const p of d.individuales) {
    const puestos: PodioPublico['puestos'] = [];
    for (const h of p.hojas) {
      const ent = new Map(h.entradas.map((e) => [e.participanteId, e]));
      const r = h.resultado;
      if (r.tipo === 'MARCA' && (h.ronda === 'FINAL' || h.ronda === 'UNICA')) {
        for (const f of r.filas) {
          const e = ent.get(f.participanteId);
          if (e && f.posicion !== null)
            puestos.push({ escuelaId: e.escuelaId, posicion: f.posicion, etiqueta: e.etiqueta });
        }
      } else if (r.tipo === 'COMBATE' && h.ronda === 'FINAL') {
        const [rojo, azul] = [
          h.entradas.find((e) => e.carril === 1),
          h.entradas.find((e) => e.carril === 2),
        ];
        const [g, q] = r.ganador === 'ROJO' ? [rojo, azul] : [azul, rojo];
        if (g) puestos.push({ escuelaId: g.escuelaId, posicion: 1, etiqueta: g.etiqueta });
        if (q) puestos.push({ escuelaId: q.escuelaId, posicion: 2, etiqueta: q.etiqueta });
      }
    }
    if (puestos.length === 0) continue;
    podios.push({
      competenciaId: p.competenciaId,
      pruebaId: p.pruebaId,
      titulo: `${titulo(p.competenciaId)} · ${p.prueba}`,
      tipo: 'INDIVIDUAL',
      puestos: puestos.sort((a, b) => a.posicion - b.posicion),
      bronceSinDefinir: false,
    });
  }
  return podios;
}

/** Mejor marca de la edición por prueba (HU-072): menor tiempo; mayor distancia o puntuación. */
export function mejoresMarcas(d: Base): MejorMarca[] {
  return d.individuales.flatMap((p) => {
    if (!p.tipoMarca) return [];
    const tipo = p.tipoMarca;
    let mejor: MejorMarca | null = null;
    for (const h of p.hojas) {
      if (h.resultado.tipo !== 'MARCA') continue;
      const ent = new Map(h.entradas.map((e) => [e.participanteId, e]));
      for (const f of h.resultado.filas) {
        const e = ent.get(f.participanteId);
        if (!e || f.estado !== 'NORMAL' || f.marca === null) continue;
        const supera =
          !mejor || (tipo === 'TIEMPO' ? f.marca < mejor.marca : f.marca > mejor.marca);
        if (supera) {
          mejor = {
            pruebaId: p.pruebaId,
            competenciaId: p.competenciaId,
            prueba: p.prueba,
            tipoMarca: tipo,
            marca: f.marca,
            escuelaId: e.escuelaId,
            etiqueta: e.etiqueta,
            precision: h.resultado.precision,
            vientoDecimas: f.vientoDecimas ?? null,
            estado: 'POR_VALIDAR',
          };
        }
      }
    }
    return mejor ? [mejor] : [];
  });
}

/** Estadísticas por escuela con partidos publicados (sin datos de deportistas hasta el Sprint 11). */
function estadisticas(
  d: Base,
  medallero: BloquesClasificacion['medallero'],
): BloquesClasificacion['estadisticas'] {
  const m = new Map<string, BloquesClasificacion['estadisticas'][number]>();
  const fila = (id: string) => {
    const f = m.get(id) ?? {
      escuelaId: id,
      pj: 0,
      g: 0,
      e: 0,
      p: 0,
      aFavor: 0,
      enContra: 0,
      oro: 0,
      plata: 0,
      bronce: 0,
    };
    m.set(id, f);
    return f;
  };
  for (const x of d.encuentros) {
    const s = x.marcador;
    if (!s) continue;
    let dif = s.local - s.visitante;
    if (dif === 0 && s.desempate) dif = s.desempate[0] - s.desempate[1];
    for (const [id, af, ec, signo] of [
      [x.localId, s.local, s.visitante, 1],
      [x.visitanteId, s.visitante, s.local, -1],
    ] as const) {
      const f = fila(id);
      f.pj++;
      f.aFavor += af;
      f.enContra += ec;
      if (dif === 0) f.e++;
      else if (dif * signo > 0) f.g++;
      else f.p++;
    }
  }
  for (const x of medallero)
    Object.assign(fila(x.escuelaId), { oro: x.oro, plata: x.plata, bronce: x.bronce });
  return [...m.values()].sort(
    (a, b) => b.g - a.g || b.pj - a.pj || a.escuelaId.localeCompare(b.escuelaId),
  );
}

/** Bloques públicos y la vista previa de la clasificación (calculada aunque la regla no esté aprobada). */
export function construirBloques(
  d: Base,
  regla: ReglaClasificacionGuardada | null,
): { bloques: BloquesClasificacion; vistaPrevia: FilaGeneral[] } {
  const podios = construirPodios(d, regla);
  const medallero = calcularMedallero(podios);
  const vistaPrevia = regla
    ? calcularClasificacion(podios, {
        colectiva: regla.puntosColectiva,
        individual: regla.puntosIndividual,
      })
    : [];
  return {
    vistaPrevia,
    bloques: {
      medallero,
      podios: podios.map(
        ({ competenciaId, pruebaId, titulo, tipo, puestos, bronceSinDefinir }) => ({
          competenciaId,
          pruebaId,
          titulo,
          tipo,
          puestos,
          bronceSinDefinir,
        }),
      ),
      // RN-019: sin regla aprobada no se publica la clasificación general.
      clasificacion: regla?.estado === 'APROBADA' ? vistaPrevia : null,
      reglaClasificacion: regla ? regla.estado : 'SIN_REGLA',
      mejoresMarcas: mejoresMarcas(d),
      estadisticas: estadisticas(d, medallero),
    },
  };
}
