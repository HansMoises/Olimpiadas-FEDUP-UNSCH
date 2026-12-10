import { useState } from 'react';
import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Footprints,
  Goal,
  Hand,
  Info,
  Medal,
  QrCode,
  School,
  Shield,
  Star,
  Swords,
  Timer,
  Trophy,
  Users,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import { EtiquetaDemo } from '../components/EtiquetaDemo';
import { DEMOSTRATIVOS_PERMITIDOS } from '../entorno';
import {
  AGENDA_DEMO,
  DISCIPLINAS,
  EN_VIVO_DEMO,
  ESCUELAS,
  GRUPO_DEMO,
  JORNADAS,
  MEDALLERO_DEMO,
  NOTICIAS_DEMO,
  RESULTADOS_DEMO,
  iniciales,
  type EncuentroDemo,
  type EstadoEncuentro,
} from '../datos/portada';

/* ------------------------------------------------------------------ piezas */

function Titulo({
  children,
  id,
  demo = false,
  accion,
}: {
  children: string;
  id?: string;
  demo?: boolean;
  accion?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2
          id={id}
          className="flex items-center gap-2.5 font-titular text-3xl font-extrabold uppercase tracking-wide"
        >
          <span className="h-7 w-1.5 rounded-full bg-guindo" aria-hidden="true" />
          {children}
        </h2>
        {demo && <EtiquetaDemo />}
      </div>
      {accion}
    </div>
  );
}

const ESTADO: Record<EstadoEncuentro, { texto: string; clase: string }> = {
  EN_VIVO: { texto: 'En vivo', clase: 'bg-envivo text-white' },
  PROGRAMADO: { texto: 'Programado', clase: 'bg-gris text-grafito ring-1 ring-borde' },
  FINALIZADO: { texto: 'Finalizado', clase: 'bg-exito text-white' },
};

function ChipEstado({ estado, detalle }: { estado: EstadoEncuentro; detalle?: string }) {
  const e = ESTADO[estado];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${e.clase}`}
    >
      {estado === 'EN_VIVO' ? (
        <span className="size-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
      ) : estado === 'FINALIZADO' ? (
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
      ) : (
        <Clock className="size-3.5" aria-hidden="true" />
      )}
      {e.texto}
      {detalle && <span className="font-semibold normal-case">· {detalle}</span>}
    </span>
  );
}

function Escudo({ nombre, destacado = false }: { nombre: string; destacado?: boolean }) {
  return (
    <span
      className={`grid size-10 shrink-0 place-items-center rounded-full font-titular text-sm font-bold ${
        destacado ? 'bg-guindo text-white' : 'bg-gris text-grafito ring-1 ring-borde'
      }`}
      aria-hidden="true"
    >
      {iniciales(nombre)}
    </span>
  );
}

const ICONO_DISCIPLINA: Record<string, LucideIcon> = {
  Fútbol: Goal,
  Frontón: Hand,
  Atletismo: Footprints,
  Natación: Waves,
  Karate: Shield,
  Kickboxing: Swords,
  'Wushu Taolu': Activity,
  'Wushu Sanda': Swords,
};

/* ------------------------------------------------------------------ secciones */

function Hero() {
  return (
    <section className="hero-diagonal relative min-h-[600px] overflow-hidden bg-guindo-oscuro text-white lg:min-h-[640px]">
      {/* Collage fotográfico (imágenes ilustrativas, ver docs/02-diseno/imagenes-portada.md) */}
      <div
        className="absolute inset-0 grid grid-cols-12 grid-rows-2 gap-1 opacity-75"
        aria-hidden="true"
      >
        {/* Imagen LCP: <img> con srcset y prioridad alta (Sprint 10). */}
        <img
          src="/img/portada-inauguracion.webp"
          srcSet="/img/portada-inauguracion-800.webp 800w, /img/portada-inauguracion.webp 1408w"
          sizes="(min-width: 768px) 58vw, 100vw"
          width={1408}
          height={768}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="col-span-12 row-span-2 size-full min-h-0 min-w-0 object-cover md:col-span-7"
        />
        <div
          className="col-span-5 row-span-1 hidden bg-cover bg-center md:block"
          style={{ backgroundImage: 'url(/img/portada-voley.webp)' }}
        />
        <div
          className="col-span-5 row-span-1 hidden bg-cover bg-center md:block"
          style={{ backgroundImage: 'url(/img/portada-atletismo-natacion.webp)' }}
        />
      </div>
      <div className="hero-velo absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-y-0 right-1/3 w-px -skew-x-12 bg-dorado-suave/25"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-1/4 w-px -skew-x-12 bg-dorado-suave/15"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 px-4 pb-28 pt-12 md:px-8 lg:flex-row lg:items-center lg:pt-16">
        <div className="max-w-2xl">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-dorado-suave/40 bg-dorado-suave/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-dorado-suave">
            <span
              className="size-2 animate-pulse rounded-full bg-dorado-suave"
              aria-hidden="true"
            />
            Plataforma deportiva · Ayacucho
          </span>
          <h1 className="font-titular uppercase leading-[0.92] tracking-tight">
            <span className="block text-4xl font-extrabold sm:text-5xl lg:text-6xl">
              <span className="text-dorado-suave">18°</span> Juegos
            </span>
            <span className="mt-1 block text-5xl font-extrabold sm:text-7xl lg:text-8xl">
              Inter Escuelas
            </span>
            <span className="mt-2 flex items-center gap-3 text-3xl font-bold sm:text-4xl">
              <span className="rounded bg-dorado-suave px-2 text-grafito">2027</span>
              <span>FEDUP UNSCH</span>
            </span>
          </h1>
          <p className="mt-5 text-lg italic text-white/90">“31 escuelas, una sola pasión.”</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/programacion"
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-dorado-suave px-5 font-semibold text-grafito shadow-md hover:bg-dorado"
            >
              <CalendarDays className="size-5" aria-hidden="true" /> Ver programación
            </Link>
            <Link
              to="/resultados"
              className="inline-flex min-h-12 items-center rounded-lg px-5 font-semibold ring-2 ring-white/70 hover:bg-white/10"
            >
              Consultar resultados
            </Link>
            <a
              href="#disciplinas"
              className="inline-flex min-h-12 items-center gap-1 px-2 font-semibold text-dorado-suave hover:underline"
            >
              Explorar disciplinas <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Cuenta regresiva: sin fecha oficial no se inventan cifras (PV-01) */}
        <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="font-titular text-lg font-bold uppercase tracking-wide text-dorado-suave">
              Inauguración
            </span>
            <Timer className="size-6 text-dorado-suave" aria-hidden="true" />
          </div>
          <p className="mt-1 text-sm text-white/85">Cuenta regresiva para la inauguración</p>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {['Días', 'Horas', 'Min', 'Seg'].map((u) => (
              <div key={u} className="rounded-lg bg-guindo-oscuro/70 py-3">
                <span className="block font-titular text-3xl font-extrabold tabular-nums">--</span>
                <span className="text-[11px] uppercase tracking-wider text-white/75">{u}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-white/85">
            <Info className="size-4 text-dorado-suave" aria-hidden="true" /> Fecha por confirmar por
            la organización
          </p>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-2 bg-dorado" aria-hidden="true" />
    </section>
  );
}

function Cifras() {
  const cifras: { valor: string; texto: string; icono: LucideIcon }[] = [
    { valor: '31', texto: 'Escuelas profesionales', icono: School },
    { valor: '15', texto: 'Competencias', icono: Trophy },
    { valor: '7', texto: 'Colectivas', icono: Users },
    { valor: '8', texto: 'Individuales', icono: Dumbbell },
    { valor: '18.ª', texto: 'Edición', icono: Medal },
    { valor: '8', texto: 'Jornadas', icono: CalendarDays },
  ];
  return (
    <section
      aria-label="Cifras de la edición"
      className="relative z-20 mx-auto -mt-12 max-w-7xl px-4 md:px-8"
    >
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        {cifras.map(({ valor, texto, icono: Icono }, i) => (
          <div
            key={texto}
            className={`rounded-lg border border-borde border-t-4 bg-white p-4 shadow-md ${i % 2 ? 'border-t-dorado' : 'border-t-guindo'}`}
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="font-titular text-3xl font-extrabold tabular-nums text-guindo">
                {valor}
              </span>
              <Icono className="size-6 text-dorado" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold">{texto}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TarjetaEncuentro({ e }: { e: EncuentroDemo }) {
  return (
    <article
      className={`flex flex-col rounded-lg border border-borde bg-white p-4 shadow-sm ${e.estado === 'EN_VIVO' ? 'border-t-4 border-t-envivo' : 'border-t-4 border-t-guindo'}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-guindo">
          {e.disciplina}
          {e.estado === 'EN_VIVO' && (
            <span className="block font-semibold normal-case tracking-normal text-envivo">
              {e.detalle}
            </span>
          )}
        </span>
        <ChipEstado estado={e.estado} />
      </div>
      {[e.local, e.visitante].map((escuela, i) => (
        <div key={escuela} className="flex items-center justify-between gap-2 py-1.5">
          <span className="flex min-w-0 items-center gap-2.5">
            <Escudo nombre={escuela} destacado={i === 0} />
            <span className="truncate text-sm font-semibold">{escuela}</span>
          </span>
          <span className="font-titular text-3xl font-extrabold tabular-nums">
            {e.marcador ? e.marcador[i] : ''}
          </span>
        </div>
      ))}
      <div className="mt-auto flex items-center justify-between border-t border-borde pt-3 text-xs text-grafito/75">
        <span>{e.estado === 'PROGRAMADO' ? `${e.detalle} · ${e.pie}` : e.pie}</span>
        <span className="flex gap-1">
          <Star className="size-4" aria-label="Seguir" />
          <Bell className="size-4" aria-label="Alertas" />
        </span>
      </div>
    </article>
  );
}

function EnVivo() {
  return (
    <section id="en-vivo" className="mx-auto max-w-7xl px-4 pb-8 pt-12 md:px-8">
      <Titulo
        demo
        accion={
          <Link
            to="/programacion"
            className="inline-flex items-center text-sm font-semibold text-guindo hover:underline"
          >
            Ver toda la jornada <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        En vivo y próximos encuentros
      </Titulo>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EN_VIVO_DEMO.map((e) => (
          <TarjetaEncuentro key={e.disciplina} e={e} />
        ))}
      </div>
    </section>
  );
}

function AgendaYResultados() {
  const [dia, setDia] = useState<'hoy' | 'manana'>('hoy');
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:px-8 lg:grid-cols-2">
      <div>
        <Titulo
          demo
          accion={
            <div
              role="tablist"
              aria-label="Día"
              className="inline-flex rounded-lg bg-gris p-1 text-xs font-semibold"
            >
              {(['hoy', 'manana'] as const).map((d) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={dia === d}
                  onClick={() => setDia(d)}
                  className={`min-h-9 rounded-md px-3 ${dia === d ? 'bg-guindo text-white' : 'text-grafito/80'}`}
                >
                  {d === 'hoy' ? 'Hoy' : 'Mañana'}
                </button>
              ))}
            </div>
          }
        >
          Competencias del día
        </Titulo>
        <ol className="relative space-y-3 border-l-2 border-borde pl-5">
          {(dia === 'hoy' ? AGENDA_DEMO : AGENDA_DEMO.slice(2)).map((a) => (
            <li
              key={a.titulo}
              className="relative rounded-lg border border-borde bg-white p-4 shadow-sm"
            >
              <span
                className={`absolute -left-[29px] top-5 size-3.5 rounded-full ring-4 ring-gris ${a.estado === 'EN_VIVO' ? 'bg-envivo' : 'bg-guindo'}`}
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-titular text-lg font-bold tabular-nums text-guindo">
                    {a.hora}
                  </span>
                  <h3 className="text-sm font-semibold">{a.titulo}</h3>
                  <p className="text-xs text-grafito/70">{a.lugar} · fecha por confirmar</p>
                </div>
                <ChipEstado estado={a.estado} />
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div id="resultados">
        <Titulo demo>Últimos resultados</Titulo>
        <div className="space-y-3">
          {RESULTADOS_DEMO.map((r) => (
            <article
              key={r.competencia}
              className="rounded-lg border border-borde border-l-4 border-l-exito bg-white p-4 shadow-sm"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-guindo">
                  {r.competencia}
                </span>
                <ChipEstado estado="FINALIZADO" />
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Trophy className="size-4 shrink-0 text-dorado" aria-label="Ganador" />
                  {r.ganador}
                </span>
                <span className="font-titular text-2xl font-extrabold tabular-nums">
                  {r.marcador}
                </span>
                <span className="text-right text-grafito/80">{r.perdedor}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Disciplinas() {
  return (
    <section id="disciplinas" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <Titulo
        accion={<span className="text-sm text-grafito/75">7 colectivas · 8 individuales</span>}
      >
        Disciplinas
      </Titulo>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {DISCIPLINAS.map((d) =>
          d.imagen ? (
            <article
              key={d.nombre}
              className="group relative col-span-2 h-44 overflow-hidden rounded-lg shadow-md md:col-span-1"
            >
              <img
                src={d.imagen}
                alt=""
                className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105"
                width={800}
                height={436}
                loading="lazy"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-guindo-oscuro via-guindo-oscuro/50 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-dorado-suave">
                  {d.tipo}
                </span>
                <h3 className="font-titular text-2xl font-extrabold uppercase">{d.nombre}</h3>
                <p className="text-xs text-white/85">{d.ramas}</p>
              </div>
            </article>
          ) : (
            <article
              key={d.nombre}
              className="relative flex h-44 flex-col justify-between overflow-hidden rounded-lg border border-borde border-t-4 border-t-dorado bg-white p-4 shadow-sm"
            >
              {(() => {
                const Icono = ICONO_DISCIPLINA[d.nombre] ?? Trophy;
                return (
                  <Icono
                    className="absolute -right-3 -top-1 size-28 text-guindo/10"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                );
              })()}
              <span
                className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${d.tipo === 'Colectiva' ? 'bg-guindo text-white' : 'bg-gris text-guindo'}`}
              >
                {d.tipo}
              </span>
              <div>
                <h3 className="font-titular text-2xl font-extrabold uppercase">{d.nombre}</h3>
                <p className="text-xs text-grafito/75">Rama: {d.ramas}</p>
              </div>
            </article>
          ),
        )}
      </div>
    </section>
  );
}

function Escuelas() {
  const [todas, setTodas] = useState(false);
  const lista = todas ? ESCUELAS : ESCUELAS.slice(0, 12);
  return (
    <section id="escuelas" className="border-y border-borde bg-white py-10">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <Titulo
          accion={
            <button
              onClick={() => setTodas((t) => !t)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-guindo px-4 text-sm font-semibold text-guindo hover:bg-guindo/5"
              aria-expanded={todas}
            >
              {todas ? 'Ver menos' : 'Ver las 31 escuelas'}{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          }
        >
          Escuelas participantes
        </Titulo>
        <p className="-mt-3 mb-5 text-sm text-grafito/75">
          31 escuelas profesionales de la UNSCH · lista pendiente de validación oficial
        </p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {lista.map((e) => (
            <li
              key={e}
              className="flex flex-col items-center gap-2 rounded-lg bg-gris p-3 text-center"
            >
              <span
                className="grid size-12 place-items-center rounded-full bg-guindo font-titular text-lg font-bold text-white ring-2 ring-dorado"
                aria-hidden="true"
              >
                {iniciales(e)}
              </span>
              <span className="text-xs font-semibold leading-tight">{e}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Tablas() {
  return (
    <section id="tablas" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <Titulo demo>Tablas y posiciones</Titulo>
      <div className="grid gap-5 lg:grid-cols-3">
        <article className="rounded-lg border border-borde bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-borde p-4">
            <h3 className="font-titular text-xl font-bold uppercase">Fase de grupos</h3>
            <span className="text-xs text-grafito/75">{GRUPO_DEMO.titulo}</span>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-grafito text-[11px] uppercase text-white">
              <tr>
                <th className="px-3 py-2 text-left">Escuela</th>
                {['PJ', 'G', 'E', 'P', 'DG', 'PTS'].map((c) => (
                  <th key={c} className="px-1.5 py-2 text-center">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {GRUPO_DEMO.filas.map((f, i) => (
                <tr
                  key={f.escuela}
                  className={`${i % 2 ? 'bg-gris' : ''} ${i < 2 ? 'border-l-4 border-l-exito' : ''}`}
                >
                  <td className="px-3 py-2 font-medium">{f.escuela}</td>
                  {[f.pj, f.g, f.e, f.p, f.dg].map((v, k) => (
                    <td key={k} className="px-1.5 py-2 text-center">
                      {v}
                    </td>
                  ))}
                  <td className="px-1.5 py-2 text-center font-bold text-guindo">{f.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="flex items-center gap-1.5 p-3 text-xs text-grafito/75">
            <span className="h-3 w-1 bg-exito" aria-hidden="true" /> Clasifican a la siguiente fase
          </p>
        </article>

        <article className="flex flex-col rounded-lg border border-borde bg-white p-4 shadow-sm">
          <h3 className="font-titular text-xl font-bold uppercase">Clasificación general</h3>
          <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-lg bg-gris p-6 text-center">
            <Info className="size-8 text-guindo" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold">
              Pendiente de la fórmula oficial de puntuación
            </p>
            <p className="mt-1 text-xs text-grafito/75">
              La tabla se publicará cuando la organización apruebe el reglamento (RN-019).
            </p>
          </div>
        </article>

        <article className="rounded-lg border border-borde bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-borde p-4">
            <h3 className="font-titular text-xl font-bold uppercase">Medallero</h3>
            <Link to="/medallero" className="text-xs font-semibold text-guindo hover:underline">
              Ver todo
            </Link>
          </div>
          <table className="w-full text-sm">
            <thead className="text-[11px] uppercase text-grafito/75">
              <tr>
                <th className="px-3 py-2 text-left">Escuela</th>
                <th className="px-2 py-2">
                  <span className="inline-flex items-center gap-1">
                    <Medal className="size-3.5 text-oro" aria-hidden="true" />
                    Oro
                  </span>
                </th>
                <th className="px-2 py-2">
                  <span className="inline-flex items-center gap-1">
                    <Medal className="size-3.5 text-plata" aria-hidden="true" />
                    Plata
                  </span>
                </th>
                <th className="px-2 py-2">
                  <span className="inline-flex items-center gap-1">
                    <Medal className="size-3.5 text-bronce" aria-hidden="true" />
                    Bronce
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {MEDALLERO_DEMO.map((m, i) => (
                <tr key={m.escuela} className={i % 2 ? 'bg-gris' : ''}>
                  <td className="px-3 py-2 font-medium">
                    {i + 1}. {m.escuela}
                  </td>
                  <td className="px-2 py-2 text-center font-bold">{m.oro}</td>
                  <td className="px-2 py-2 text-center">{m.plata}</td>
                  <td className="px-2 py-2 text-center">{m.bronce}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </div>
    </section>
  );
}

function Noticias() {
  const [principal, ...resto] = NOTICIAS_DEMO;
  return (
    <section id="noticias" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <Titulo demo>Noticias y comunicados</Titulo>
      <div className="grid gap-5 lg:grid-cols-5">
        {principal && (
          <article className="self-start overflow-hidden rounded-lg border border-borde bg-white shadow-sm lg:col-span-3">
            <div
              className="relative h-56 bg-cover bg-center"
              style={{ backgroundImage: `url(${principal.imagen})` }}
            >
              <span className="absolute left-4 top-4 rounded bg-guindo px-2.5 py-1 text-xs font-bold uppercase text-white">
                {principal.etiqueta}
              </span>
            </div>
            <div className="p-5">
              <h3 className="font-titular text-2xl font-bold uppercase leading-tight">
                {principal.titulo}
              </h3>
              <p className="mt-2 text-sm text-grafito/80">{principal.resumen}</p>
            </div>
          </article>
        )}
        <div className="space-y-4 lg:col-span-2">
          {resto.map((n) => (
            <article
              key={n.titulo}
              className="rounded-lg border border-borde border-l-4 border-l-dorado bg-white p-4 shadow-sm"
            >
              <span className="text-xs font-bold uppercase tracking-wide text-dorado-texto">
                {n.etiqueta}
              </span>
              <h4 className="mt-1 font-semibold">{n.titulo}</h4>
              <p className="mt-1 text-sm text-grafito/75">{n.resumen}</p>
            </article>
          ))}
          <div className="grid grid-cols-2 gap-3">
            {['/img/galeria-futsal.webp', '/img/galeria-karate.webp'].map((src) => (
              <img
                key={src}
                src={src}
                alt=""
                className="h-28 w-full rounded-lg object-cover"
                width={900}
                height={491}
                loading="lazy"
                decoding="async"
              />
            ))}
          </div>
          <p className="text-[11px] text-grafito/70">
            Imágenes ilustrativas, no corresponden a ediciones reales.
          </p>
        </div>
      </div>
    </section>
  );
}

function Calendario() {
  return (
    <section className="my-6 bg-guindo py-12 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 md:px-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
            Tu calendario personalizado
          </h2>
          <p className="mt-2 text-white/85">
            Sigue a tus escuelas favoritas, recibe avisos de los encuentros y lleva la programación
            en tu celular.
          </p>
          <ol className="mt-5 grid gap-2 sm:grid-cols-4">
            {JORNADAS.map((j) => (
              <li
                key={j.dia}
                className="rounded-lg bg-white/10 px-3 py-2 text-sm ring-1 ring-white/15"
              >
                <span className="font-titular font-bold text-dorado-suave">{j.dia}</span> ·{' '}
                {j.texto}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-white/75">
            Las favoritas y alertas llegan en una versión posterior.
          </p>
        </div>
        <div className="flex items-center gap-4 rounded-xl bg-white/10 p-5 ring-1 ring-white/20">
          <QrCode className="size-16 text-dorado-suave" aria-hidden="true" />
          <div>
            <p className="font-titular text-lg font-bold uppercase">QR de programación</p>
            <p className="text-sm text-white/80">Se habilitará con la programación oficial.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Portada pública basada en «Pantalla 01 — Inicio» (referencia visual aprobada por el solicitante). */
/** Producción (RN-026): en lugar de las secciones demostrativas, accesos a las páginas con datos publicados. */
function SigueLosJuegos() {
  const accesos = [
    {
      ruta: '/programacion',
      titulo: 'Programación',
      texto: 'Horarios y sedes de cada jornada, en hora de Lima.',
      icono: CalendarDays,
    },
    {
      ruta: '/resultados',
      titulo: 'Resultados',
      texto: 'Marcadores validados, tablas de grupo, llaves e individuales.',
      icono: Trophy,
    },
    {
      ruta: '/medallero',
      titulo: 'Medallero',
      texto: 'Oros, platas y bronces de cada escuela.',
      icono: Medal,
    },
    {
      ruta: '/clasificacion',
      titulo: 'Clasificación',
      texto: 'Puntaje general, mejores marcas y estadísticas.',
      icono: BarChart3,
    },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 md:px-8">
      <h2 className="font-titular text-3xl font-extrabold uppercase tracking-wide text-grafito">
        Sigue los juegos
      </h2>
      <p className="mt-1 text-sm text-grafito/75">
        Toda la información se publica cuando la organización valida cada resultado.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {accesos.map(({ ruta, titulo, texto, icono: Icono }) => (
          <Link
            key={ruta}
            to={ruta}
            className="group rounded-lg border border-borde border-t-4 border-t-guindo bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <Icono className="size-7 text-guindo" aria-hidden="true" />
            <p className="mt-3 font-titular text-xl font-bold uppercase">{titulo}</p>
            <p className="mt-1 text-sm text-grafito/75">{texto}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-guindo">
              Ver{' '}
              <ArrowRight
                className="size-4 transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Inicio() {
  return (
    <>
      <Hero />
      <Cifras />
      {DEMOSTRATIVOS_PERMITIDOS ? (
        <>
          <EnVivo />
          <AgendaYResultados />
        </>
      ) : (
        <SigueLosJuegos />
      )}
      <Disciplinas />
      <Escuelas />
      {DEMOSTRATIVOS_PERMITIDOS && (
        <>
          <Tablas />
          <Noticias />
        </>
      )}
      <Calendario />
    </>
  );
}
