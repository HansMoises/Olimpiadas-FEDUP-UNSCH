export interface EncuentroAgendado {
  id: string;
  sedeId: string;
  /** Milisegundos UTC. */
  inicio: number;
  fin: number;
  participantes: readonly string[];
}

export type Conflicto =
  | { tipo: 'SEDE'; encuentroId: string }
  | { tipo: 'PARTICIPANTE'; encuentroId: string; participante: string }
  | { tipo: 'DESCANSO'; encuentroId: string; participante: string };

const MIN = 60_000;

/**
 * RN-011: un encuentro no puede compartir sede ni participante en horarios que se solapan,
 * y cada participante necesita `descansoMinutos` entre encuentros. Ignora al propio candidato.
 */
export function detectarConflictos(
  existentes: readonly EncuentroAgendado[],
  candidato: EncuentroAgendado,
  descansoMinutos: number,
): Conflicto[] {
  const conflictos: Conflicto[] = [];
  const pausa = descansoMinutos * MIN;
  for (const e of existentes) {
    if (e.id === candidato.id) continue;
    const solapa = e.inicio < candidato.fin && candidato.inicio < e.fin;
    if (solapa && e.sedeId === candidato.sedeId)
      conflictos.push({ tipo: 'SEDE', encuentroId: e.id });
    for (const p of candidato.participantes) {
      if (!e.participantes.includes(p)) continue;
      if (solapa) conflictos.push({ tipo: 'PARTICIPANTE', encuentroId: e.id, participante: p });
      else if (e.inicio < candidato.fin + pausa && candidato.inicio < e.fin + pausa) {
        conflictos.push({ tipo: 'DESCANSO', encuentroId: e.id, participante: p });
      }
    }
  }
  return conflictos;
}
