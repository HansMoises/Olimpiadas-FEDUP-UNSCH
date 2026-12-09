import type { LlavePublica } from '@unsch/contracts';
import { propagarLlave, type CruceDerivado, type TamanoLlave } from '@unsch/domain';
import type { CambiosLlave, CruceGuardado, EncuentroDeLlave, LlaveGuardada } from './puertos';

const clave = (c: { tipo: string; ronda: number; posicion: number }) =>
  `${c.tipo}:${c.ronda}:${c.posicion}`;

/** Ganador de un encuentro publicado: por marcador o, si terminó igualado, por el desempate. */
export function ganadorDe(e: EncuentroDeLlave): string | null {
  const p = e.publicado;
  if (!p) return null;
  if (p.ganador === 'LOCAL') return e.localId;
  if (p.ganador === 'VISITANTE') return e.visitanteId;
  if (p.desempate && p.desempate[0] !== p.desempate[1]) {
    return p.desempate[0] > p.desempate[1] ? e.localId : e.visitanteId;
  }
  return null;
}

/** Deriva la llave completa desde lo guardado (primera ronda + resultados publicados). */
export function derivar(l: LlaveGuardada): (CruceDerivado & { guardado: CruceGuardado })[] {
  const guardados = new Map(l.cruces.map((c) => [clave(c), c]));
  const encuentros = new Map(l.encuentros.map((e) => [e.id, e]));
  const primera = l.cruces
    .filter((c) => c.tipo === 'NORMAL' && c.ronda === 1)
    .sort((a, b) => a.posicion - b.posicion)
    .map((c) => ({ localId: c.localId, visitanteId: c.visitanteId }));
  const derivados = propagarLlave(l.tamano as TamanoLlave, l.tercerPuesto, primera, (c) => {
    const g = guardados.get(clave(c));
    const e = g?.encuentroId ? encuentros.get(g.encuentroId) : undefined;
    const ganadorId = e && ganadorDe(e);
    return ganadorId ? { ganadorId } : null;
  });
  return derivados.map((d) => ({ ...d, guardado: guardados.get(clave(d))! }));
}

const mismosRivales = (e: EncuentroDeLlave, d: CruceDerivado) =>
  e.localId === d.localId && e.visitanteId === d.visitanteId;

/**
 * Planifica la sincronización (idempotente): crea el encuentro de un cruce cuando ambos rivales son conocidos,
 * actualiza o elimina encuentros sin resultados y marca como conflicto los que ya tienen resultados.
 */
export function planificarSincronizacion(l: LlaveGuardada, generarId: () => string) {
  const encuentros = new Map(l.encuentros.map((e) => [e.id, e]));
  const cambios: CambiosLlave = { cruces: [], nuevos: [], actualizados: [], eliminados: [] };
  const conflictos = new Map<string, string>();
  for (const d of derivar(l)) {
    const g = d.guardado;
    const e = g.encuentroId ? encuentros.get(g.encuentroId) : undefined;
    const quiere =
      d.estado !== 'VACIO' && !d.directo && d.localId !== null && d.visitanteId !== null;
    let encuentroId = g.encuentroId;
    if (quiere) {
      if (!e) {
        encuentroId = generarId();
        cambios.nuevos.push({
          id: encuentroId,
          competenciaId: l.competenciaId,
          fase: d.fase,
          ronda: d.ronda,
          localId: d.localId!,
          visitanteId: d.visitanteId!,
        });
      } else if (!mismosRivales(e, d)) {
        if (e.tieneResultados)
          conflictos.set(
            g.id,
            'El encuentro ya tiene resultados con otros rivales: revisa la corrección.',
          );
        else
          cambios.actualizados.push({ id: e.id, localId: d.localId!, visitanteId: d.visitanteId! });
      }
    } else if (e) {
      if (e.tieneResultados)
        conflictos.set(
          g.id,
          'El encuentro ya tiene resultados pero el cruce cambió: revisa la corrección.',
        );
      else {
        cambios.eliminados.push(e.id);
        encuentroId = null;
      }
    }
    if (
      g.localId !== d.localId ||
      g.visitanteId !== d.visitanteId ||
      g.encuentroId !== encuentroId
    ) {
      cambios.cruces.push({
        id: g.id,
        localId: d.localId,
        visitanteId: d.visitanteId,
        encuentroId,
      });
    }
  }
  const hayCambios =
    cambios.cruces.length +
      cambios.nuevos.length +
      cambios.actualizados.length +
      cambios.eliminados.length >
    0;
  return { cambios, conflictos, hayCambios };
}

/** Vista pública de la llave (sin datos internos). */
export function llavePublica(l: LlaveGuardada): LlavePublica {
  const ds = derivar(l);
  const final = ds.find((d) => d.tipo === 'NORMAL' && d.fase === 'FINAL');
  return {
    competenciaId: l.competenciaId,
    tamano: l.tamano,
    tercerPuesto: l.tercerPuesto,
    campeonId: final?.ganadorId ?? null,
    cruces: ds.map(({ guardado, ...d }) => ({ ...d, encuentroId: guardado.encuentroId })),
  };
}
