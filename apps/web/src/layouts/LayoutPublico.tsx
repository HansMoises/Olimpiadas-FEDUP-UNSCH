import { NavLink, Outlet } from 'react-router';
import { Logos } from '../components/Logos';
import { NAV_PUBLICA } from './navegacion';

export function LayoutPublico() {
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-40 bg-guindo text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
          <NavLink to="/" className="flex items-center gap-3" aria-label="Inicio">
            <Logos />
            <span className="hidden font-titular text-xl font-extrabold uppercase tracking-wider sm:inline">
              FEDUP UNSCH 2027
            </span>
          </NavLink>
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-6 text-sm lg:flex"
          >
            {NAV_PUBLICA.map(({ ruta, etiqueta }) => (
              <NavLink
                key={ruta}
                to={ruta}
                end={ruta === '/'}
                className={({ isActive }) =>
                  isActive
                    ? 'border-b-2 border-dorado-suave pb-1 font-bold text-dorado-suave'
                    : 'font-medium hover:text-dorado-suave'
                }
              >
                {etiqueta}
              </NavLink>
            ))}
          </nav>
          <NavLink
            to="/admin"
            className="hidden rounded-lg bg-dorado-suave px-3 py-2 text-xs font-semibold text-grafito hover:bg-dorado sm:inline-flex"
          >
            Acceso organizadores
          </NavLink>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t-2 border-dorado bg-guindo-oscuro text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 md:flex-row md:px-8">
          <div className="flex items-center gap-3">
            <Logos />
            <p className="text-xs text-white/85">
              © 2027 FEDUP UNSCH — Universidad Nacional de San Cristóbal de Huamanga, Ayacucho,
              Perú.
            </p>
          </div>
          <p className="font-titular text-lg font-bold uppercase tracking-wider text-dorado-suave">
            31 escuelas, una sola pasión
          </p>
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
