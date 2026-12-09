import type { LlavePublica } from '@unsch/contracts';
import { etiquetaFase } from '@unsch/domain';
import { AlertTriangle, Trophy } from 'lucide-react';

type Cruce = LlavePublica['cruces'][number];
export interface MarcadorLlave {
  local: number;
  visitante: number;
  desempate?: readonly [number, number] | null | undefined;
}

function Lado({
  id,
  goles,
  gana,
  nombre,
  vacio,
}: {
  id: string | null;
  goles: number | null;
  gana: boolean;
  nombre: Map<string, string>;
  vacio: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-2 px-3 py-1.5 ${gana ? 'bg-dorado-suave/60 font-bold' : ''}`}
    >
      <span className={`truncate text-sm ${id ? '' : 'italic text-grafito/50'}`}>
        {id ? (nombre.get(id) ?? id) : vacio ? 'Sin rival' : 'Por definir'}
      </span>
      {goles !== null && <span className="font-titular text-lg tabular-nums">{goles}</span>}
    </div>
  );
}

function Partido({
  c,
  marcador,
  nombre,
  conflicto,
}: {
  c: Cruce;
  marcador: MarcadorLlave | null;
  nombre: Map<string, string>;
  conflicto: string | null;
}) {
  const vacioL = c.estado !== 'PENDIENTE' && c.localId === null;
  const vacioV = c.estado !== 'PENDIENTE' && c.visitanteId === null;
  return (
    <div className="w-56 overflow-hidden rounded-lg border border-borde bg-white shadow-sm">
      <Lado
        id={c.localId}
        goles={marcador?.local ?? null}
        gana={!!c.ganadorId && c.ganadorId === c.localId}
        nombre={nombre}
        vacio={vacioL}
      />
      <div className="h-px bg-borde" />
      <Lado
        id={c.visitanteId}
        goles={marcador?.visitante ?? null}
        gana={!!c.ganadorId && c.ganadorId === c.visitanteId}
        nombre={nombre}
        vacio={vacioV}
      />
      {(marcador?.desempate || c.directo || conflicto) && (
        <p
          className={`border-t border-borde px-3 py-1 text-[11px] ${conflicto ? 'bg-alerta/15 text-grafito' : 'text-grafito/70'}`}
        >
          {conflicto ? (
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="size-3.5 text-alerta" aria-hidden="true" /> {conflicto}
            </span>
          ) : c.directo ? (
            'Pase directo'
          ) : (
            `Desempate ${marcador!.desempate![0]}–${marcador!.desempate![1]}`
          )}
        </p>
      )}
    </div>
  );
}

/** Cuadro de la llave por rondas (RF-013: solo las rondas aplicables). */
export function CuadroLlave({
  llave,
  nombre,
  marcador,
  conflicto = () => null,
}: {
  llave: Pick<LlavePublica, 'cruces' | 'campeonId'>;
  nombre: Map<string, string>;
  marcador: (c: Cruce) => MarcadorLlave | null;
  conflicto?: (c: Cruce) => string | null;
}) {
  const normales = llave.cruces.filter((c) => c.tipo === 'NORMAL');
  const rondas = [...new Set(normales.map((c) => c.ronda))].sort((a, b) => a - b);
  const tercero = llave.cruces.find((c) => c.tipo === 'TERCER_PUESTO');
  return (
    <div className="space-y-4">
      <div className="flex gap-6 overflow-x-auto pb-2">
        {rondas.map((r) => {
          const cs = normales.filter((c) => c.ronda === r).sort((a, b) => a.posicion - b.posicion);
          return (
            <section key={r} className="flex shrink-0 flex-col">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-guindo">
                {etiquetaFase(cs[0]!.fase)}
              </h3>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {cs.map((c) => (
                  <Partido
                    key={`${c.ronda}-${c.posicion}`}
                    c={c}
                    marcador={marcador(c)}
                    nombre={nombre}
                    conflicto={conflicto(c)}
                  />
                ))}
              </div>
            </section>
          );
        })}
        <section className="flex shrink-0 flex-col justify-center">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-guindo">Campeón</h3>
          <div className="flex w-48 items-center gap-2 rounded-lg bg-guindo px-3 py-3 text-white shadow">
            <Trophy className="size-5 text-dorado" aria-hidden="true" />
            <span className="font-titular text-lg font-bold uppercase">
              {llave.campeonId ? nombre.get(llave.campeonId) : 'Por definir'}
            </span>
          </div>
        </section>
      </div>
      {tercero && (
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-guindo">
            Tercer puesto
          </h3>
          <Partido
            c={tercero}
            marcador={marcador(tercero)}
            nombre={nombre}
            conflicto={conflicto(tercero)}
          />
        </div>
      )}
    </div>
  );
}
