import { useState } from 'react';
import type { DatosPublicos, IndividualPublico } from '@unsch/contracts';
import { Medal, Timer } from 'lucide-react';
import { fechaLima, horaLima } from '../api/instantanea';
import { ETIQUETA_METODO, ETIQUETA_RONDA, formatearMarca, formatearViento } from '../datos/marcas';

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const PODIO = ['text-oro', 'text-plata', 'text-bronce'];

type Hoja = IndividualPublico['hojas'][number];

function TablaMarcas({
  h,
  tipo,
  nombre,
}: {
  h: Hoja;
  tipo: IndividualPublico['tipoMarca'];
  nombre: Map<string, string>;
}) {
  if (h.resultado.tipo !== 'MARCA') return null;
  const ent = new Map(h.entradas.map((e) => [e.participanteId, e]));
  const conViento = h.resultado.filas.some((f) => f.vientoDecimas != null);
  const conIntentos = h.resultado.filas.some((f) => f.intentos && f.intentos.length > 0);
  return (
    <table className="w-full text-sm">
      <thead className="bg-grafito text-[11px] uppercase text-white">
        <tr>
          <th className="px-3 py-2 text-left">Pos.</th>
          <th className="px-3 py-2 text-left">Escuela</th>
          <th className="px-2 py-2 text-center">Carril</th>
          {conIntentos && <th className="px-2 py-2 text-left">Intentos</th>}
          <th className="px-3 py-2 text-right">Marca</th>
          {conViento && <th className="px-2 py-2 text-right">Viento</th>}
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {h.resultado.filas.map((f, i) => {
          const e = ent.get(f.participanteId);
          return (
            <tr key={f.participanteId} className={i % 2 ? 'bg-gris' : ''}>
              <td className="px-3 py-2 font-bold">
                {f.posicion !== null && f.posicion <= 3 ? (
                  <span className={`inline-flex items-center gap-1 ${PODIO[f.posicion - 1]}`}>
                    <Medal className="size-4" aria-hidden="true" /> {f.posicion}
                  </span>
                ) : (
                  (f.posicion ?? '—')
                )}
              </td>
              <td className="px-3 py-2">
                <span className="font-semibold">{e && nombre.get(e.escuelaId)}</span>
                <span className="block text-xs text-grafito/60">{e?.etiqueta}</span>
              </td>
              <td className="px-2 py-2 text-center">{e?.carril}</td>
              {conIntentos && (
                <td className="px-2 py-2 text-xs text-grafito/70">
                  {(f.intentos ?? [])
                    .map((x) => (x === null ? 'X' : formatearMarca(tipo, x)))
                    .join(' · ')}
                </td>
              )}
              <td className="px-3 py-2 text-right font-titular text-lg font-bold">
                {f.estado === 'NORMAL' ? (
                  formatearMarca(tipo, f.marca)
                ) : (
                  <span className="text-envivo">{f.estado}</span>
                )}
              </td>
              {conViento && (
                <td className="px-2 py-2 text-right text-xs">{formatearViento(f.vientoDecimas)}</td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Combate({ h, nombre }: { h: Hoja; nombre: Map<string, string> }) {
  if (h.resultado.tipo !== 'COMBATE') return null;
  const r = h.resultado;
  const [rojo, azul] = [
    h.entradas.find((e) => e.carril === 1),
    h.entradas.find((e) => e.carril === 2),
  ];
  const lado = (e: typeof rojo, color: 'ROJO' | 'AZUL') => (
    <div
      className={`rounded-lg p-3 ${color === 'ROJO' ? 'bg-guindo/10' : 'bg-blue-50'} ${r.ganador === color ? 'ring-2 ring-dorado' : ''}`}
    >
      <p
        className={`text-xs font-bold uppercase ${color === 'ROJO' ? 'text-guindo' : 'text-blue-800'}`}
      >
        {color === 'ROJO' ? 'Rojo' : 'Azul'}
      </p>
      <p className="font-semibold">{e && nombre.get(e.escuelaId)}</p>
      <p className="text-xs text-grafito/60">{e?.etiqueta}</p>
    </div>
  );
  return (
    <div className="p-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {lado(rojo, 'ROJO')}
        <span className="font-titular text-3xl font-extrabold tabular-nums">
          {r.rojo} – {r.azul}
        </span>
        {lado(azul, 'AZUL')}
      </div>
      <p className="mt-2 text-center text-xs text-grafito/70">
        Gana {r.ganador === 'ROJO' ? 'rojo' : 'azul'} {ETIQUETA_METODO[r.metodo]}
        {r.asaltos.length > 0 &&
          ` · Asaltos ${r.asaltos.map((a) => `${a[0]}–${a[1]}`).join(' · ')}`}
      </p>
    </div>
  );
}

/** Pestaña pública «Individuales»: hojas publicadas por prueba (natación, atletismo, combate y ejecución). */
export function ResultadosIndividuales({
  datos,
  nombre,
}: {
  datos: DatosPublicos;
  nombre: Map<string, string>;
}) {
  const comps = datos.competencias.filter((c) =>
    datos.individuales.some((i) => i.competenciaId === c.id),
  );
  const [sel, setSel] = useState('');
  const actual = sel || comps[0]?.id || '';
  if (comps.length === 0) {
    return (
      <p className="rounded-lg border border-borde bg-white p-8 text-center text-sm text-grafito/75">
        Aún no hay resultados individuales publicados.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Disciplina" className="flex flex-wrap gap-2">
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
      <p className="text-xs text-grafito/60">
        Participantes demostrativos: los nombres de los deportistas se publicarán cuando se
        habiliten las inscripciones.
      </p>
      {datos.individuales
        .filter((i) => i.competenciaId === actual)
        .map((p) => (
          <section key={p.pruebaId} className="space-y-3">
            <h2 className="flex items-center gap-2 font-titular text-2xl font-bold uppercase tracking-wide">
              <Timer className="size-5 text-guindo" aria-hidden="true" /> {p.prueba}
            </h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {p.hojas.map((h) => (
                <article
                  key={h.id}
                  className="overflow-hidden rounded-lg border border-borde bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-borde px-4 py-2">
                    <h3 className="font-bold">
                      {ETIQUETA_RONDA[h.ronda]} {h.numero}
                    </h3>
                    <span className="text-xs text-grafito/70">
                      {h.inicio && `${fechaLima(h.inicio)} ${horaLima(h.inicio)}`}
                      {h.resultado.tipo === 'MARCA' &&
                        h.resultado.precision &&
                        ` · Cronometraje ${h.resultado.precision === 'MANUAL' ? 'manual' : 'electrónico'}`}
                    </span>
                  </div>
                  {h.resultado.tipo === 'MARCA' ? (
                    <TablaMarcas h={h} tipo={p.tipoMarca} nombre={nombre} />
                  ) : (
                    <Combate h={h} nombre={nombre} />
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
    </div>
  );
}
