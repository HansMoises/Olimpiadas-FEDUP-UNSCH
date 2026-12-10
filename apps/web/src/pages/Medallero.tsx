import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { EtiquetaDemo } from '../components/EtiquetaDemo';
import { BarraActualizacion } from '../components/BarraActualizacion';
import { Medalla, TablaMedallero } from '../components/Medallas';
import { useInstantanea } from '../api/instantanea';

/** Página pública del medallero (P08, RF-018): separado del puntaje, con podios y filtro por tipo. */
export function Medallero() {
  const estado = useInstantanea();
  const datos = estado.tipo === 'listo' ? estado.datos : null;
  const [tipo, setTipo] = useState<'TODAS' | 'COLECTIVA' | 'INDIVIDUAL'>('TODAS');
  const nombre = useMemo(
    () => new Map(datos?.escuelas.map((e) => [e.id, e.nombre]) ?? []),
    [datos],
  );
  const podios = (datos?.podios ?? []).filter((p) => tipo === 'TODAS' || p.tipo === tipo);
  const top = datos?.medallero.slice(0, 3) ?? [];

  return (
    <>
      <section className="hero-diagonal relative overflow-hidden bg-gradient-to-br from-guindo-oscuro via-guindo to-guindo-claro pb-20 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          {datos?.demostrativo && <EtiquetaDemo claro />}
          <h1 className="mt-3 font-titular text-5xl font-extrabold uppercase tracking-wide md:text-6xl">
            Medallero
          </h1>
          <p className="mt-2 text-white/90">
            Medallas por escuela con resultados oficiales publicados. El puntaje general se muestra
            aparte.
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-8">
        {estado.tipo === 'cargando' && <p className="text-sm text-grafito/70">Cargando…</p>}
        <BarraActualizacion estado={estado} />
        {estado.tipo === 'sin_publicar' && (
          <p className="rounded-lg border border-borde bg-white p-8 text-center text-sm text-grafito/75">
            Aún no hay resultados publicados.
          </p>
        )}
        {datos && (
          <>
            {top.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-3">
                {top.map((f) => (
                  <article
                    key={f.escuelaId}
                    className="flex items-center gap-4 rounded-lg border border-borde bg-white p-4 shadow-sm"
                  >
                    <Medalla posicion={f.posicion} etiqueta={`Puesto ${f.posicion}`} />
                    <div>
                      <p className="font-titular text-lg font-bold uppercase">
                        {nombre.get(f.escuelaId)}
                      </p>
                      <p className="text-xs text-grafito/70 tabular-nums">
                        {f.oro} oro · {f.plata} plata · {f.bronce} bronce
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-5">
              <section className="overflow-hidden rounded-lg border border-borde bg-white shadow-sm lg:col-span-3">
                <TablaMedallero filas={datos.medallero} nombre={nombre} />
              </section>

              <section className="space-y-3 lg:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-titular text-2xl font-bold uppercase tracking-wide">
                    Podios
                  </h2>
                  <select
                    aria-label="Filtrar por tipo"
                    className="min-h-11 rounded-lg border border-borde bg-white px-3 text-sm"
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as typeof tipo)}
                  >
                    <option value="TODAS">Todas</option>
                    <option value="COLECTIVA">Colectivas</option>
                    <option value="INDIVIDUAL">Individuales</option>
                  </select>
                </div>
                {podios.length === 0 && (
                  <p className="text-sm text-grafito/70">Sin podios todavía.</p>
                )}
                {podios.map((p) => (
                  <article
                    key={`${p.competenciaId}-${p.pruebaId ?? ''}`}
                    className="rounded-lg border border-borde bg-white p-4 shadow-sm"
                  >
                    <h3 className="mb-2 font-bold">{p.titulo}</h3>
                    <ol className="space-y-1.5">
                      {p.puestos
                        .filter((x) => x.posicion <= 3)
                        .map((x, i) => (
                          <li
                            key={`${x.escuelaId}-${i}`}
                            className="flex items-center gap-2 text-sm"
                          >
                            <Medalla posicion={x.posicion} />
                            <span className="font-medium">{nombre.get(x.escuelaId)}</span>
                            {x.etiqueta && (
                              <span className="text-xs text-grafito/60">({x.etiqueta})</span>
                            )}
                          </li>
                        ))}
                    </ol>
                    {p.bronceSinDefinir && (
                      <p className="mt-2 inline-flex items-center gap-1 text-xs text-dorado-texto">
                        <Info className="size-3.5" aria-hidden="true" /> Bronce pendiente de
                        reglamento
                      </p>
                    )}
                  </article>
                ))}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}
