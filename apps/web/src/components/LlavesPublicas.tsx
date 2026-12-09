import { useState } from 'react';
import type { DatosPublicos } from '@unsch/contracts';
import { CuadroLlave } from './CuadroLlave';

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};

/** Pestaña pública «Llaves»: cuadro eliminatorio por competencia con marcadores publicados. */
export function LlavesPublicas({
  datos,
  nombre,
}: {
  datos: DatosPublicos;
  nombre: Map<string, string>;
}) {
  const comps = datos.competencias.filter((c) =>
    datos.llaves.some((l) => l.competenciaId === c.id),
  );
  const [sel, setSel] = useState('');
  const actual = sel || comps[0]?.id || '';
  const llave = datos.llaves.find((l) => l.competenciaId === actual);
  const marcadores = new Map(datos.encuentros.map((e) => [e.id, e.marcador ?? null]));
  if (!llave) {
    return (
      <p className="rounded-lg border border-borde bg-white p-8 text-center text-sm text-grafito/75">
        Aún no hay fases eliminatorias publicadas.
      </p>
    );
  }
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Competencia" className="flex flex-wrap gap-2">
        {comps.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={actual === c.id}
            onClick={() => setSel(c.id)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${actual === c.id ? 'bg-guindo text-white' : 'bg-white ring-1 ring-borde'}`}
          >
            {c.disciplina} {RAMA[c.rama]}
          </button>
        ))}
      </div>
      <div className="rounded-lg border border-borde bg-gris/60 p-4">
        <CuadroLlave
          llave={llave}
          nombre={nombre}
          marcador={(c) => (c.encuentroId ? (marcadores.get(c.encuentroId) ?? null) : null)}
        />
      </div>
    </div>
  );
}
