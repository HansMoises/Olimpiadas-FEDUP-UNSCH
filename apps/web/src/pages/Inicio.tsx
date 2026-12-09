import { ArrowRight, CalendarClock } from 'lucide-react';
import { Link } from 'react-router';
import { EtiquetaDemo } from '../components/EtiquetaDemo';

/** Shell de la portada basado en «Pantalla 01 — Inicio». El contenido real llega con las instantáneas (EP-06). */
export function Inicio() {
  return (
    <>
      <section className="hero-diagonal relative overflow-hidden bg-gradient-to-br from-guindo-claro via-guindo to-guindo-profundo pb-24 pt-12 text-white">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <EtiquetaDemo claro />
          <p className="mt-4 font-titular text-sm font-bold uppercase tracking-widest text-dorado-suave">
            Ayacucho, Perú · FEDUP UNSCH
          </p>
          <h1 className="mt-2 max-w-4xl font-titular text-5xl font-extrabold uppercase leading-none tracking-wide md:text-7xl">
            18° Juegos Inter Escuelas <span className="text-dorado-suave">2027</span>
          </h1>
          <div className="mt-6 inline-flex items-center gap-3 rounded-lg bg-white/10 px-4 py-3 ring-1 ring-white/20">
            <CalendarClock className="size-6 text-dorado-suave" aria-hidden="true" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/80">Inauguración</p>
              <p className="font-titular text-xl font-bold uppercase">Fecha por confirmar</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/programacion"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-dorado-suave px-6 font-titular text-lg font-extrabold uppercase tracking-wider text-grafito shadow-md hover:bg-dorado"
            >
              Ver programación <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
            <Link
              to="/resultados"
              className="inline-flex min-h-12 items-center rounded-lg px-6 font-semibold ring-2 ring-white/70 hover:bg-white/10"
            >
              Resultados en vivo
            </Link>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
      </section>

      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 md:px-8">
        <div className="rounded-lg border border-borde bg-white p-6 shadow-md">
          <h2 className="font-titular text-2xl font-bold uppercase tracking-wide">
            En vivo y próximos encuentros
          </h2>
          <p className="mt-2 text-sm text-grafito/80">
            Aquí se mostrarán los encuentros a partir de las instantáneas públicas (EP-06).
          </p>
        </div>
      </section>
    </>
  );
}
