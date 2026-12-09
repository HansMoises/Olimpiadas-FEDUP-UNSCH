import { useMemo, useState } from 'react';
import type { DatosPublicos } from '@unsch/contracts';
import { CalendarClock, CheckCircle2, Clock, MapPin, RefreshCw, WifiOff } from 'lucide-react';
import { EtiquetaDemo } from '../components/EtiquetaDemo';
import { claveDiaLima, fechaLima, horaLima, useInstantanea } from '../api/instantanea';

type Encuentro = DatosPublicos['encuentros'][number];

const ESTADO: Record<Encuentro['estado'], { texto: string; clase: string; icono: typeof Clock }> = {
  SIN_PROGRAMAR: {
    texto: 'Por programar',
    clase: 'bg-gris text-grafito ring-1 ring-borde',
    icono: Clock,
  },
  PROGRAMADO: {
    texto: 'Programado',
    clase: 'bg-gris text-grafito ring-1 ring-borde',
    icono: Clock,
  },
  REPROGRAMADO: {
    texto: 'Reprogramado',
    clase: 'bg-alerta/15 text-dorado-texto ring-1 ring-alerta/50',
    icono: RefreshCw,
  },
  EN_CURSO: { texto: 'En vivo', clase: 'bg-envivo text-white', icono: Clock },
  FINALIZADO: { texto: 'Finalizado', clase: 'bg-exito text-white', icono: CheckCircle2 },
  SUSPENDIDO: {
    texto: 'Suspendido',
    clase: 'bg-envivo/10 text-envivo ring-1 ring-envivo/40',
    icono: Clock,
  },
};

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};

function hace(fecha: Date) {
  const s = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 1000));
  return s < 60 ? `hace ${s} s` : `hace ${Math.round(s / 60)} min`;
}

function Filtro({
  etiqueta,
  valor,
  opciones,
  alCambiar,
}: {
  etiqueta: string;
  valor: string;
  opciones: { valor: string; texto: string }[];
  alCambiar: (v: string) => void;
}) {
  return (
    <label className="text-xs font-semibold text-grafito/80">
      {etiqueta}
      <select
        value={valor}
        onChange={(e) => alCambiar(e.target.value)}
        className="mt-1 block min-h-11 w-full rounded-full border border-borde bg-white px-4 text-sm font-medium"
      >
        <option value="">Todas</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Página pública de programación (P03 v2), alimentada por la instantánea publicada. */
export function Programacion() {
  const estado = useInstantanea();
  const [dia, setDia] = useState('');
  const [disciplina, setDisciplina] = useState('');
  const [escuela, setEscuela] = useState('');
  const [sede, setSede] = useState('');

  const datos = estado.tipo === 'listo' ? estado.datos : null;
  const indices = useMemo(() => {
    if (!datos) return null;
    return {
      escuela: new Map(datos.escuelas.map((e) => [e.id, e.nombre])),
      sede: new Map(datos.sedes.map((s) => [s.id, s.nombre])),
      competencia: new Map(datos.competencias.map((c) => [c.id, c])),
    };
  }, [datos]);

  const programados = useMemo(
    () =>
      (datos?.encuentros ?? [])
        .filter((e) => e.inicio)
        .sort((a, b) => (a.inicio! < b.inicio! ? -1 : 1)),
    [datos],
  );
  const dias = [...new Set(programados.map((e) => claveDiaLima(e.inicio!)))];
  const filtrados = programados.filter(
    (e) =>
      (!dia || claveDiaLima(e.inicio!) === dia) &&
      (!disciplina || indices?.competencia.get(e.competenciaId)?.disciplina === disciplina) &&
      (!escuela || e.localId === escuela || e.visitanteId === escuela) &&
      (!sede || e.sedeId === sede),
  );
  const porDia = filtrados.reduce<Record<string, Encuentro[]>>((acc, e) => {
    (acc[claveDiaLima(e.inicio!)] ??= []).push(e);
    return acc;
  }, {});

  return (
    <>
      <section className="hero-diagonal relative overflow-hidden bg-gradient-to-br from-guindo-oscuro via-guindo to-guindo-claro pb-20 pt-10 text-white">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            {estado.tipo === 'listo' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-dorado-suave/40 bg-white/10 px-3 py-1 text-xs font-semibold">
                <span
                  className="size-2 animate-pulse rounded-full bg-dorado-suave"
                  aria-hidden="true"
                />
                Versión {estado.datos.version} · verificado {hace(estado.verificadoEn)}
              </span>
            )}
            {datos?.demostrativo && <EtiquetaDemo claro />}
          </div>
          <h1 className="mt-3 font-titular text-5xl font-extrabold uppercase tracking-wide md:text-6xl">
            Programación
          </h1>
          <p className="mt-2 max-w-2xl text-white/90">
            18° Juegos Inter Escuelas 2027 FEDUP UNSCH · horarios en hora de Lima.
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        {estado.tipo === 'listo' && estado.desactualizado && (
          <p
            role="status"
            className="mb-4 flex items-center gap-2 rounded-lg bg-alerta/15 px-4 py-3 text-sm font-medium text-dorado-texto"
          >
            <WifiOff className="size-4" aria-hidden="true" /> Sin conexión: mostrando la última
            información descargada.
          </p>
        )}

        {estado.tipo === 'cargando' && (
          <p className="text-sm text-grafito/70">Cargando programación…</p>
        )}

        {estado.tipo === 'sin_publicar' && (
          <div className="rounded-lg border border-borde bg-white p-10 text-center shadow-sm">
            <CalendarClock className="mx-auto size-10 text-guindo" aria-hidden="true" />
            <h2 className="mt-3 font-titular text-2xl font-bold uppercase">
              Aún no hay programación publicada
            </h2>
            <p className="mt-1 text-sm text-grafito/75">
              La organización la publicará cuando se realicen los sorteos.
            </p>
          </div>
        )}

        {datos && indices && (
          <>
            <section
              aria-label="Filtros"
              className="mb-6 grid gap-3 rounded-lg border border-borde bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
            >
              <Filtro
                etiqueta="Día"
                valor={dia}
                alCambiar={setDia}
                opciones={dias.map((d) => ({ valor: d, texto: fechaLima(`${d}T17:00:00Z`) }))}
              />
              <Filtro
                etiqueta="Disciplina"
                valor={disciplina}
                alCambiar={setDisciplina}
                opciones={[...new Set(datos.competencias.map((c) => c.disciplina))]
                  .sort()
                  .map((d) => ({ valor: d, texto: d }))}
              />
              <Filtro
                etiqueta="Escuela"
                valor={escuela}
                alCambiar={setEscuela}
                opciones={datos.escuelas.map((e) => ({ valor: e.id, texto: e.nombre }))}
              />
              <Filtro
                etiqueta="Sede"
                valor={sede}
                alCambiar={setSede}
                opciones={datos.sedes.map((s) => ({ valor: s.id, texto: s.nombre }))}
              />
            </section>

            {filtrados.length === 0 ? (
              <p className="rounded-lg border border-borde bg-white p-6 text-center text-sm text-grafito/75">
                No hay encuentros programados con esos filtros.
              </p>
            ) : (
              Object.entries(porDia).map(([d, lista]) => (
                <section key={d} className="mb-8">
                  <h2 className="mb-3 font-titular text-2xl font-bold uppercase tracking-wide first-letter:uppercase">
                    {fechaLima(lista[0]!.inicio!)}
                  </h2>
                  <ol className="space-y-3">
                    {lista.map((e) => {
                      const comp = indices.competencia.get(e.competenciaId);
                      const est = ESTADO[e.estado];
                      const Icono = est.icono;
                      return (
                        <li
                          key={e.id}
                          className="grid gap-3 rounded-lg border border-borde border-l-4 border-l-guindo bg-white p-4 shadow-sm sm:grid-cols-[5rem_1fr_auto] sm:items-center"
                        >
                          <time
                            dateTime={e.inicio!}
                            className="font-titular text-2xl font-extrabold tabular-nums text-guindo"
                          >
                            {horaLima(e.inicio!)}
                          </time>
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wide text-guindo">
                              {comp?.disciplina} {comp && RAMA[comp.rama]}{' '}
                              {e.grupo && `· ${e.grupo}`}
                            </p>
                            <p className="font-semibold">
                              {indices.escuela.get(e.localId)}{' '}
                              {e.marcador ? (
                                <span className="mx-1 font-titular text-xl font-extrabold tabular-nums text-guindo">
                                  {e.marcador.local} – {e.marcador.visitante}
                                </span>
                              ) : (
                                <span className="text-grafito/50">vs</span>
                              )}{' '}
                              {indices.escuela.get(e.visitanteId)}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-grafito/70">
                              <MapPin className="size-3.5" aria-hidden="true" />{' '}
                              {e.sedeId ? indices.sede.get(e.sedeId) : 'Sede por confirmar'}
                            </p>
                          </div>
                          <span
                            className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold uppercase ${est.clase}`}
                          >
                            <Icono className="size-3.5" aria-hidden="true" /> {est.texto}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))
            )}
          </>
        )}
      </div>
    </>
  );
}
