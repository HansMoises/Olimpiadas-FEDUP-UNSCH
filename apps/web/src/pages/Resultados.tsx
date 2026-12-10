import { useMemo, useState } from 'react';
import { CheckCircle2, Info, Trophy } from 'lucide-react';
import { EtiquetaDemo } from '../components/EtiquetaDemo';
import { BarraActualizacion } from '../components/BarraActualizacion';
import { fechaLima, horaLima, useInstantanea } from '../api/instantanea';
import { ResultadosIndividuales } from '../components/ResultadosIndividuales';
import { LlavesPublicas } from '../components/LlavesPublicas';

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};

/** Página pública de resultados y tablas de grupo (P02/P07), alimentada por la instantánea. */
export function Resultados() {
  const estado = useInstantanea();
  const [compSel, setCompSel] = useState('');
  const [vistaSel, setVista] = useState<'colectivos' | 'individuales' | 'llaves' | ''>('');
  const datos = estado.tipo === 'listo' ? estado.datos : null;

  const nombre = useMemo(
    () => new Map(datos?.escuelas.map((e) => [e.id, e.nombre]) ?? []),
    [datos],
  );
  const competencias = useMemo(
    () =>
      datos
        ? datos.competencias.filter((c) => datos.tablas.some((t) => t.competenciaId === c.id))
        : [],
    [datos],
  );
  const hayIndividuales = (datos?.individuales.length ?? 0) > 0;
  const vista =
    vistaSel || (competencias.length === 0 && hayIndividuales ? 'individuales' : 'colectivos');
  const actual = compSel || competencias[0]?.id || '';
  const finalizados = (datos?.encuentros ?? [])
    .filter((e) => e.marcador && (!actual || e.competenciaId === actual))
    .sort((a, b) => ((a.inicio ?? '') < (b.inicio ?? '') ? 1 : -1));
  const tablas = (datos?.tablas ?? []).filter((t) => t.competenciaId === actual);

  return (
    <>
      <section className="hero-diagonal relative overflow-hidden bg-gradient-to-br from-guindo-oscuro via-guindo to-guindo-claro pb-20 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          {datos?.demostrativo && <EtiquetaDemo claro />}
          <h1 className="mt-3 font-titular text-5xl font-extrabold uppercase tracking-wide md:text-6xl">
            Resultados
          </h1>
          <p className="mt-2 text-white/90">
            Marcadores validados y tablas de posiciones de la fase de grupos.
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        {estado.tipo === 'cargando' && <p className="text-sm text-grafito/70">Cargando…</p>}
        <BarraActualizacion estado={estado} />
        {datos && (
          <div
            role="tablist"
            aria-label="Tipo de competencia"
            className="mb-6 flex w-full rounded-lg bg-white p-1 ring-1 ring-borde sm:inline-flex sm:w-auto"
          >
            {(['colectivos', 'llaves', 'individuales'] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={vista === v}
                onClick={() => setVista(v)}
                className={`min-h-11 flex-1 rounded-md px-2 text-xs font-bold uppercase tracking-wide sm:flex-none sm:px-5 sm:text-sm ${vista === v ? 'bg-grafito text-white' : 'text-grafito/75'}`}
              >
                {v === 'colectivos' ? 'Colectivos' : v === 'llaves' ? 'Llaves' : 'Individuales'}
              </button>
            ))}
          </div>
        )}
        {datos && vista === 'llaves' && <LlavesPublicas datos={datos} nombre={nombre} />}
        {datos && vista === 'individuales' && (
          <ResultadosIndividuales datos={datos} nombre={nombre} />
        )}
        {(estado.tipo === 'sin_publicar' ||
          (datos && vista === 'colectivos' && competencias.length === 0)) && (
          <p className="rounded-lg border border-borde bg-white p-8 text-center text-sm text-grafito/75">
            Aún no hay resultados publicados.
          </p>
        )}

        {datos && vista === 'colectivos' && competencias.length > 0 && (
          <>
            <div role="tablist" aria-label="Competencia" className="mb-6 flex flex-wrap gap-2">
              {competencias.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  aria-selected={actual === c.id}
                  onClick={() => setCompSel(c.id)}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold ${actual === c.id ? 'bg-guindo text-white' : 'bg-white ring-1 ring-borde'}`}
                >
                  {c.disciplina} {RAMA[c.rama]}
                </button>
              ))}
            </div>

            <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-5">
              <section className="space-y-5 lg:col-span-3">
                {tablas.map((t) => (
                  <article
                    key={t.grupo}
                    className="overflow-hidden rounded-lg border border-borde bg-white shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde px-4 py-3">
                      <h2 className="font-titular text-xl font-bold uppercase">{t.grupo}</h2>
                      {t.reglaEstado === 'PROPUESTA' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-dorado-texto">
                          <Info className="size-4" aria-hidden="true" /> Reglas de puntuación
                          pendientes de validación
                        </span>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[30rem] text-sm">
                        <thead className="bg-grafito text-[11px] uppercase text-white">
                          <tr>
                            <th className="px-3 py-2 text-left">#</th>
                            <th className="px-3 py-2 text-left">Escuela</th>
                            {['PJ', 'G', 'E', 'P', 'AF', 'EC', 'DIF', 'PTS'].map((h) => (
                              <th key={h} className="px-1.5 py-2 text-center">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="tabular-nums">
                          {t.filas.map((f, i) => (
                            <tr key={f.escuelaId} className={i % 2 ? 'bg-gris' : ''}>
                              <td className="px-3 py-2 font-bold text-guindo">{f.posicion}</td>
                              <td className="px-3 py-2 font-medium">{nombre.get(f.escuelaId)}</td>
                              {[
                                f.pj,
                                f.g,
                                f.e,
                                f.p,
                                f.aFavor,
                                f.enContra,
                                f.diferencia > 0 ? `+${f.diferencia}` : f.diferencia,
                              ].map((v, k) => (
                                <td key={k} className="px-1.5 py-2 text-center">
                                  {v}
                                </td>
                              ))}
                              <td className="px-1.5 py-2 text-center font-bold text-guindo">
                                {f.puntos}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                ))}
              </section>

              <section className="space-y-3 lg:col-span-2">
                <h2 className="font-titular text-2xl font-bold uppercase tracking-wide">
                  Finalizados
                </h2>
                {finalizados.length === 0 && (
                  <p className="text-sm text-grafito/70">Todavía no hay partidos finalizados.</p>
                )}
                {finalizados.map((e) => {
                  const m = e.marcador!;
                  const dif =
                    m.local - m.visitante || (m.desempate ? m.desempate[0] - m.desempate[1] : 0);
                  const gana = dif > 0 ? 'L' : dif < 0 ? 'V' : '';
                  return (
                    <article
                      key={e.id}
                      className="rounded-lg border border-borde border-l-4 border-l-exito bg-white p-4 shadow-sm"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-semibold text-grafito/70">
                          {e.grupo} · {e.inicio && `${fechaLima(e.inicio)} ${horaLima(e.inicio)}`}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-exito px-2 py-0.5 font-bold uppercase text-white">
                          <CheckCircle2 className="size-3.5" aria-hidden="true" /> Finalizado
                        </span>
                      </div>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1 break-words font-semibold [overflow-wrap:anywhere]">
                          {gana === 'L' && (
                            <Trophy className="size-4 text-dorado" aria-label="Ganador" />
                          )}
                          {nombre.get(e.localId)}
                        </span>
                        <span className="font-titular text-2xl font-extrabold tabular-nums">
                          {m.local} – {m.visitante}
                        </span>
                        <span className="flex min-w-0 items-center justify-end gap-1 break-words text-right font-semibold [overflow-wrap:anywhere]">
                          {nombre.get(e.visitanteId)}
                          {gana === 'V' && (
                            <Trophy className="size-4 text-dorado" aria-label="Ganador" />
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-center text-xs text-grafito/70">
                        {m.parciales.map((p) => `${p[0]}–${p[1]}`).join(' · ')}
                      </p>
                    </article>
                  );
                })}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}
