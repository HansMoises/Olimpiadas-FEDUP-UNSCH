import { NavLink, Outlet } from 'react-router';
import { ClipboardCheck, LayoutDashboard, ScrollText, ShieldCheck, Trophy } from 'lucide-react';
import { Logos } from '../components/Logos';
import { EtiquetaDemo } from '../components/EtiquetaDemo';

const MENU = [
  { ruta: '/admin', etiqueta: 'Panel', icono: LayoutDashboard },
  { ruta: '/admin/resultados', etiqueta: 'Resultados', icono: Trophy },
  { ruta: '/admin/validacion', etiqueta: 'Validación', icono: ClipboardCheck },
  { ruta: '/admin/auditoria', etiqueta: 'Auditoría', icono: ScrollText },
] as const;

export function LayoutAdmin() {
  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-72 shrink-0 flex-col bg-gradient-to-b from-guindo to-guindo-oscuro text-white lg:flex">
        <div className="p-4">
          <Logos tamano="lg" />
          <p className="mt-3 font-titular text-lg font-extrabold uppercase tracking-wider">
            FEDUP UNSCH 2027
          </p>
          <p className="text-xs text-dorado-suave">Panel de organizadores</p>
        </div>
        <nav aria-label="Menú administrativo" className="flex-1 space-y-1 px-3">
          {MENU.map(({ ruta, etiqueta, icono: Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  isActive
                    ? 'bg-dorado-suave font-bold text-grafito'
                    : 'text-white/90 hover:bg-white/10'
                }`
              }
            >
              <Icono className="size-5" aria-hidden="true" />
              {etiqueta}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-borde bg-white px-4 lg:px-8">
          <EtiquetaDemo />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-grafito">
            <ShieldCheck className="size-4 text-guindo" aria-hidden="true" />
            Acceso protegido por Cloudflare Access (Sprint 3)
          </span>
        </header>
        <main id="contenido" className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
