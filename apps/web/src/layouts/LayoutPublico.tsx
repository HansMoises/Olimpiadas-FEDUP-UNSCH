import { NavLink, Outlet } from 'react-router';
import { LockKeyhole } from 'lucide-react';
import { NAV_PUBLICA } from './navegacion';
import { DEMOSTRATIVOS_PERMITIDOS } from '../entorno';

const ENLACES_ESCRITORIO = [
  { ruta: '/', etiqueta: 'Inicio' },
  { ruta: '/resultados', etiqueta: 'En vivo' },
  { ruta: '/programacion', etiqueta: 'Programación' },
  { ruta: '/#disciplinas', etiqueta: 'Disciplinas' },
  { ruta: '/#escuelas', etiqueta: 'Escuelas' },
  { ruta: '/clasificacion', etiqueta: 'Clasificación' },
  { ruta: '/medallero', etiqueta: 'Medallero' },
  // Noticias: solo hay contenido demostrativo; en producción se oculta hasta tener el módulo de contenidos.
  ...(DEMOSTRATIVOS_PERMITIDOS ? [{ ruta: '/#noticias', etiqueta: 'Noticias' }] : []),
];

/** Encabezado y pie del portal, fieles a «Pantalla 01 — Inicio» (referencia visual aprobada). */
export function LayoutPublico() {
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>

      {/* Barra institucional */}
      <div className="border-b border-dorado/40 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 md:px-8">
          <div className="flex items-center gap-3.5">
            <img src="/logos/unsch.png" alt="Escudo de la UNSCH" className="h-12 w-auto" />
            <div className="leading-tight">
              <p className="text-xs font-bold tracking-tight md:text-sm">
                UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA
              </p>
              <p className="text-[11px] font-medium text-grafito/70">
                18° Juegos Inter Escuelas 2027
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] font-medium uppercase tracking-wider text-grafito/70 sm:inline">
              Ayacucho, Perú
            </span>
            <img src="/logos/fedup-unsch.png" alt="Logo de FEDUP UNSCH" className="h-11 w-auto" />
          </div>
        </div>
      </div>

      {/* Menú principal */}
      <header className="sticky top-0 z-40 bg-guindo text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex items-center gap-6 overflow-hidden">
            <NavLink
              to="/"
              className="shrink-0 font-titular text-xl font-extrabold uppercase tracking-wider"
            >
              FEDUP UNSCH 2027
            </NavLink>
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-4 text-xs xl:flex"
            >
              {ENLACES_ESCRITORIO.map(({ ruta, etiqueta }) =>
                ruta.includes('#') ? (
                  <a
                    key={ruta}
                    href={ruta}
                    className="whitespace-nowrap font-medium hover:text-dorado-suave"
                  >
                    {etiqueta}
                  </a>
                ) : (
                  <NavLink
                    key={ruta}
                    to={ruta}
                    end={ruta === '/'}
                    className={({ isActive }) =>
                      isActive
                        ? 'whitespace-nowrap border-b-2 border-dorado-suave pb-1 font-bold text-dorado-suave'
                        : 'whitespace-nowrap font-medium hover:text-dorado-suave'
                    }
                  >
                    {etiqueta}
                  </NavLink>
                ),
              )}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-lg border border-dorado/40 bg-guindo-oscuro/60 px-2.5 py-1.5 text-xs font-semibold sm:inline">
              Edición 2027
            </span>
            {/* Navegación completa (no SPA): así la petición pasa por Cloudflare Access y pide el inicio de sesión. */}
            <a
              href="/admin"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-dorado-suave px-3 text-xs font-semibold text-grafito hover:bg-dorado"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Acceso organizadores</span>
            </a>
          </div>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t-2 border-dorado bg-guindo-oscuro text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3 md:px-8">
          <div>
            <div className="inline-flex items-center gap-3 rounded-lg bg-white px-3 py-2">
              <img src="/logos/unsch.png" alt="Escudo de la UNSCH" className="h-12 w-auto" />
              <img src="/logos/fedup-unsch.png" alt="Logo de FEDUP UNSCH" className="h-10 w-auto" />
            </div>
            <p className="mt-4 font-titular text-xl font-extrabold uppercase tracking-wide">
              18° Juegos Inter Escuelas 2027 FEDUP UNSCH
            </p>
            <p className="mt-1 text-xs text-white/80">
              Universidad Nacional de San Cristóbal de Huamanga · Ayacucho, Perú
            </p>
          </div>
          <div>
            <p className="font-titular text-sm font-bold uppercase tracking-wider text-dorado-suave">
              Plataforma
            </p>
            <ul className="mt-3 space-y-2 text-sm text-white/85">
              <li>
                <a href="/#disciplinas" className="hover:text-dorado-suave">
                  Disciplinas
                </a>
              </li>
              <li>
                <a href="/#escuelas" className="hover:text-dorado-suave">
                  Escuelas
                </a>
              </li>
              <li>
                <NavLink to="/programacion" className="hover:text-dorado-suave">
                  Programación
                </NavLink>
              </li>
              <li>
                <NavLink to="/medallero" className="hover:text-dorado-suave">
                  Medallero
                </NavLink>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-titular text-sm font-bold uppercase tracking-wider text-dorado-suave">
              Reglamentos y documentos
            </p>
            <p className="mt-3 text-sm text-white/85">
              El reglamento oficial y las bases se publicarán aquí cuando la organización los
              apruebe.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/75">
          © 2027 FEDUP UNSCH · 31 escuelas, una sola pasión.
        </div>
      </footer>

      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 bg-guindo text-white shadow-lg md:hidden"
      >
        {NAV_PUBLICA.map(({ ruta, etiqueta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end={ruta === '/'}
            className={({ isActive }) =>
              `flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] ${
                isActive ? 'font-bold text-dorado-suave' : 'text-white/85'
              }`
            }
          >
            <Icono className="size-5" aria-hidden="true" />
            {etiqueta}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
