import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  Gauge,
  LayoutDashboard,
  Library,
  Medal,
  School,
  ScrollText,
  Timer,
  Trophy,
  UserRound,
} from 'lucide-react';
import { YoSchema, type Yo } from '@unsch/contracts';
import { Logos } from '../components/Logos';
import { useApi } from '../api/useApi';
import { USUARIO_DEV_CLAVE } from '../api/cliente';
import { SinAcceso } from '../pages/admin/SinAcceso';

const MENU = [
  { ruta: '/admin', etiqueta: 'Panel', icono: LayoutDashboard },
  { ruta: '/admin/escuelas', etiqueta: 'Escuelas', icono: School },
  { ruta: '/admin/catalogo', etiqueta: 'Catálogo', icono: Library },
  { ruta: '/admin/programacion', etiqueta: 'Programación', icono: CalendarDays },
  { ruta: '/admin/resultados', etiqueta: 'Resultados', icono: Trophy },
  { ruta: '/admin/individuales', etiqueta: 'Individuales', icono: Timer },
  { ruta: '/admin/validacion', etiqueta: 'Validación', icono: ClipboardCheck },
  { ruta: '/admin/clasificacion', etiqueta: 'Clasificación', icono: Medal },
  { ruta: '/admin/reportes', etiqueta: 'Reportes', icono: FileText },
  { ruta: '/admin/operacion', etiqueta: 'Operación', icono: Gauge },
  { ruta: '/admin/auditoria', etiqueta: 'Auditoría', icono: ScrollText },
] as const;

const USUARIOS_DEMO = [
  'admin@fedup.demo',
  'registra@fedup.demo',
  'valida@fedup.demo',
  'nuevo@fedup.demo',
];

/** Solo en `vite dev`: elegir el usuario demostrativo (la API lo acepta solo con APP_ENV = local). */
function SelectorDev({ alCambiar }: { alCambiar: () => void }) {
  if (!import.meta.env.DEV) return null;
  return (
    <label className="inline-flex items-center gap-2 rounded border border-dashed border-alerta px-2 py-1 text-xs">
      <span className="font-semibold text-dorado-texto">Usuario de desarrollo</span>
      <select
        className="bg-transparent"
        defaultValue={localStorage.getItem(USUARIO_DEV_CLAVE) ?? ''}
        onChange={(e) => {
          localStorage.setItem(USUARIO_DEV_CLAVE, e.target.value);
          alCambiar();
        }}
      >
        <option value="">(ninguno)</option>
        {USUARIOS_DEMO.map((u) => (
          <option key={u}>{u}</option>
        ))}
      </select>
    </label>
  );
}

function Identidad({ yo }: { yo: Yo }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <UserRound className="size-4 text-guindo" aria-hidden="true" />
      <span className="font-semibold">{yo.nombre ?? yo.correo}</span>
      <span className="rounded-full bg-dorado-suave px-2 py-0.5 font-semibold text-grafito">
        {yo.asignaciones.map((a) => a.rol).join(' · ')}
      </span>
    </span>
  );
}

export function LayoutAdmin() {
  const [version, setVersion] = useState(0);
  const yo = useApi('/admin/yo', YoSchema, version);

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
          <SelectorDev alCambiar={() => setVersion((v) => v + 1)} />
          {yo.tipo === 'listo' && <Identidad yo={yo.datos} />}
        </header>
        <main id="contenido" className="flex-1 p-4 lg:p-8">
          {yo.tipo === 'cargando' && <p className="text-sm text-grafito/70">Verificando acceso…</p>}
          {yo.tipo === 'error' && <SinAcceso error={yo.error} />}
          {yo.tipo === 'listo' && <Outlet key={version} />}
        </main>
      </div>
    </div>
  );
}
