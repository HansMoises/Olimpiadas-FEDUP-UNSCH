import { useMemo } from 'react';
import { Lock, Timer } from 'lucide-react';
import { EtiquetaDemo } from '../components/EtiquetaDemo';
import { BarraActualizacion } from '../components/BarraActualizacion';
import { useInstantanea } from '../api/instantanea';
import { formatearMarca, formatearViento } from '../datos/marcas';

/** Página pública de clasificación general (P07, RN-019), mejores marcas (HU-072) y estadísticas por escuela. */
export function Clasificacion() {
  const estado = useInstantanea();
  const datos = estado.tipo === 'listo' ? estado.datos : null;
  const nombre = useMemo(
    () => new Map(datos?.escuelas.map((e) => [e.id, e.nombre]) ?? []),
    [datos],
  );
  const competencia = useMemo(
    () => new Map(datos?.competencias.map((c) => [c.id, c]) ?? []),
    [datos],
  );

  return (
    <>
      <section className="hero-diagonal relative overflow-hidden bg-gradient-to-br from-guindo-oscuro via-guindo to-guindo-claro pb-20 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          {datos?.demostrativo && <EtiquetaDemo claro />}
          <h1 className="mt-3 font-titular text-5xl font-extrabold uppercase tracking-wide md:text-6xl">
            Clasificación general
          </h1>
          <p className="mt-2 text-white/90">
            Puntaje por escuela según el reglamento aprobado por FEDUP.
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 md:px-8">
        {estado.tipo === 'cargando' && <p className="text-sm text-grafito/70">Cargando…</p>}
        <BarraActualizacion estado={estado} />
        {estado.tipo === 'sin_publicar' && (
          <p className="rounded-lg border border-borde bg-white p-8 text-center text-sm text-grafito/75">
            Aún no hay resultados publicados.
          </p>
        )}
        {datos && (
          <>
            <section>
              {datos.clasificacion ? (
                <div className="overflow-hidden rounded-lg border border-borde bg-white shadow-sm">
                  <table className="w-full text-sm">
                    <thead className="bg-grafito text-[11px] uppercase text-white">
                      <tr>
                        <th className="px-3 py-2 text-left">#</th>
                        <th className="px-3 py-2 text-left">Escuela</th>
                        <th className="px-3 py-2 text-right">Puntos</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {datos.clasificacion.map((f, i) => (
                        <tr key={f.escuelaId} className={i % 2 ? 'bg-gris' : ''}>
                          <td className="px-3 py-2 font-bold text-guindo">{f.posicion}</td>
                          <td className="px-3 py-2 font-medium">{nombre.get(f.escuelaId)}</td>
                          <td className="px-3 py-2 text-right font-titular text-lg font-bold">
                            {f.puntos}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-lg border border-alerta/50 bg-alerta/10 p-5">
                  <Lock className="mt-0.5 size-5 shrink-0 text-dorado-texto" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Pendiente de aprobación del reglamento</p>
                    <p className="text-sm text-grafito/80">
                      La clasificación general se publicará cuando FEDUP UNSCH apruebe la fórmula
                      oficial de puntaje. Mientras tanto, puedes seguir el medallero.
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="flex items-center gap-2 font-titular text-2xl font-bold uppercase tracking-wide">
                <Timer className="size-5 text-guindo" aria-hidden="true" /> Mejores marcas de la
                edición
              </h2>
              <p className="text-xs text-grafito/60">
                Marcas por validar: los récords históricos se cargarán cuando FEDUP entregue el
                archivo de ediciones anteriores.
              </p>
              {datos.mejoresMarcas.length === 0 ? (
                <p className="text-sm text-grafito/70">Aún no hay marcas publicadas.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {datos.mejoresMarcas.map((m) => {
                    const c = competencia.get(m.competenciaId);
                    return (
                      <article
                        key={m.pruebaId}
                        className="rounded-lg border border-borde bg-white p-4 shadow-sm"
                      >
                        <p className="text-xs font-bold uppercase text-guindo">
                          {c?.disciplina} · {m.prueba}
                        </p>
                        <p className="font-titular text-3xl font-extrabold tabular-nums">
                          {formatearMarca(m.tipoMarca, m.marca)}
                        </p>
                        <p className="text-sm font-medium">
                          {nombre.get(m.escuelaId)}{' '}
                          <span className="text-xs text-grafito/60">({m.etiqueta})</span>
                        </p>
                        <p className="mt-1 text-xs text-grafito/60">
                          Por validar
                          {m.precision &&
                            ` · Cronometraje ${m.precision === 'MANUAL' ? 'manual' : 'electrónico'}`}
                          {m.vientoDecimas != null &&
                            ` · Viento ${formatearViento(m.vientoDecimas)} m/s`}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="font-titular text-2xl font-bold uppercase tracking-wide">
                Estadísticas por escuela
              </h2>
              {datos.estadisticas.length === 0 ? (
                <p className="text-sm text-grafito/70">Aún no hay partidos publicados.</p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-borde bg-white shadow-sm">
                  <table className="w-full text-sm">
                    <thead className="bg-grafito text-[11px] uppercase text-white">
                      <tr>
                        <th className="px-3 py-2 text-left">Escuela</th>
                        {['PJ', 'G', 'E', 'P', 'AF', 'EC', 'Oro', 'Plata', 'Bronce'].map((h) => (
                          <th key={h} className="px-2 py-2 text-center">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {datos.estadisticas.map((f, i) => (
                        <tr key={f.escuelaId} className={i % 2 ? 'bg-gris' : ''}>
                          <td className="px-3 py-2 font-medium">{nombre.get(f.escuelaId)}</td>
                          {[
                            f.pj,
                            f.g,
                            f.e,
                            f.p,
                            f.aFavor,
                            f.enContra,
                            f.oro,
                            f.plata,
                            f.bronce,
                          ].map((v, k) => (
                            <td key={k} className="px-2 py-2 text-center">
                              {v}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
