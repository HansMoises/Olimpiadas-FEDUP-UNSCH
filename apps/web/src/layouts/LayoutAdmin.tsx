import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import {
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Gauge,
  LayoutDashboard,
  Library,
  Medal,
  Menu,
  School,
  ScrollText,
  Timer,
  Trophy,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { YoSchema, type Yo } from '@unsch/contracts';
import { puede, type Asignacion, type Permiso } from '@unsch/domain';
import { Logos } from '../components/Logos';
import { useApi } from '../api/useApi';
import { USUARIO_DEV_CLAVE } from '../api/cliente';
import { SinAcceso } from '../pages/admin/SinAcceso';

/** Cada entrada se muestra solo si alguna asignación concede alguno de sus permisos (el backend vuelve a verificar). */
const MENU: {
  ruta: string;
  etiqueta: string;
  icono: typeof LayoutDashboard;
  permisos: Permiso[];
}[] = [
  { ruta: '/admin', etiqueta: 'Panel', icono: LayoutDashboard, permisos: ['panel.ver'] },
  {
    ruta: '/admin/escuelas',
    etiqueta: 'Escuelas',
    icono: School,
    permisos: ['catalogo.gestionar'],
  },
  {
    ruta: '/admin/catalogo',
    etiqueta: 'Catálogo',
    icono: Library,
    permisos: ['catalogo.gestionar'],
  },
  {
    ruta: '/admin/deportistas',
    etiqueta: 'Deportistas',
    icono: UserPlus,
    permisos: ['inscripcion.gestionar'],
  },
  {
    ruta: '/admin/inscripciones',
    etiqueta: 'Inscripciones',
    icono: ClipboardList,
    permisos: ['inscripcion.aprobar'],
  },
  {
    ruta: '/admin/programacion',
    etiqueta: 'Programación',
    icono: CalendarDays,
    permisos: ['programacion.gestionar', 'sorteo.ejecutar'],
  },
  {
    ruta: '/admin/resultados',
    etiqueta: 'Resultados',
    icono: Trophy,
    permisos: ['resultado.registrar'],
  },
  {
    ruta: '/admin/individuales',
    etiqueta: 'Individuales',
    icono: Timer,
    permisos: ['resultado.registrar', 'programacion.gestionar'],
  },
  {
    ruta: '/admin/validacion',
    etiqueta: 'Validación',
    icono: ClipboardCheck,
    permisos: ['resultado.validar'],
  },
  {
    ruta: '/admin/clasificacion',
    etiqueta: 'Clasificación',
    icono: Medal,
    permisos: ['edicion.gestionar', 'usuario.gestionar'],
  },
  { ruta: '/admin/reportes', etiqueta: 'Reportes', icono: FileText, permisos: ['reporte.generar'] },
  {
    ruta: '/admin/operacion',
    etiqueta: 'Operación',
    icono: Gauge,
    permisos: ['edicion.gestionar', 'programacion.gestionar', 'usuario.gestionar'],
  },
  { ruta: '/admin/usuarios', etiqueta: 'Usuarios', icono: Users, permisos: ['usuario.gestionar'] },
  {
    ruta: '/admin/auditoria',
    etiqueta: 'Auditoría',
    icono: ScrollText,
    permisos: ['auditoria.ver'],
  },
];

const USUARIOS_DEMO = [
  'admin@fedup.demo',
  'registra@fedup.demo',
  'valida@fedup.demo',
  'delegado@fedup.demo',
  'nuevo@fedup.demo',
];

/** Solo en `vite dev`: elegir el usuario demostrativo (la API lo acepta solo con APP_ENV = local). */
function SelectorDev({ alCambiar }: { alCambiar: () => void }) {
  if (!import.meta.env.DEV) return null;
  return (
    <label className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1 rounded border border-dashed border-alerta px-2 py-1 text-xs">
      <span className="font-semibold text-dorado-texto">Usuario de desarrollo</span>
      <select
        className="min-w-0 max-w-full bg-transparent"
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
    <span className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs">
      <UserRound className="size-4 shrink-0 text-guindo" aria-hidden="true" />
      <span className="min-w-0 truncate font-semibold">{yo.nombre ?? yo.correo}</span>
      <span className="rounded-full bg-dorado-suave px-2 py-0.5 font-semibold text-grafito">
        {yo.asignaciones.map((a) => a.rol).join(' · ')}
      </span>
    </span>
  );
}

/** Menú del panel: lateral fijo en escritorio y panel deslizable en celular/tablet. */
function MenuAdmin({
  alNavegar,
  asignaciones,
}: {
  alNavegar?: () => void;
  asignaciones: Asignacion[];
}) {
  return (
    <nav aria-label="Menú administrativo" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
      {MENU.filter((m) => m.permisos.some((p) => puede(asignaciones, p))).map(
        ({ ruta, etiqueta, icono: Icono }) => (
          <NavLink
            key={ruta}
            to={ruta}
            end
            onClick={alNavegar}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                isActive
                  ? 'bg-dorado-suave font-bold text-grafito'
                  : 'text-white/90 hover:bg-white/10'
              }`
            }
          >
            <Icono className="size-5" aria-hidden="true" />
            {etiqueta}
          </NavLink>
        ),
      )}
    </nav>
  );
}

function Marca() {
  return (
    <div className="p-4">
      <Logos tamano="lg" />
      <p className="mt-3 font-titular text-lg font-extrabold uppercase tracking-wider">
        FEDUP UNSCH 2027
      </p>
      <p className="text-xs text-dorado-suave">Panel de organizadores</p>
    </div>
  );
}

export function LayoutAdmin() {
  const [version, setVersion] = useState(0);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const yo = useApi('/admin/yo', YoSchema, version);
  const asignaciones: Asignacion[] = yo.tipo === 'listo' ? yo.datos.asignaciones : [];

  useEffect(() => {
    if (!menuAbierto) return;
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAbierto(false);
    document.addEventListener('keydown', alTeclear);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = '';
    };
  }, [menuAbierto]);

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-72 shrink-0 flex-col bg-gradient-to-b from-guindo to-guindo-oscuro text-white lg:flex">
        <Marca />
        <MenuAdmin asignaciones={asignaciones} />
      </aside>

      {menuAbierto && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menú administrativo"
        >
          <button
            type="button"
            aria-label="Cerrar menú"
            className="absolute inset-0 bg-grafito/60"
            onClick={() => setMenuAbierto(false)}
          />
          <aside
            id="menu-admin"
            className="relative flex h-full w-72 max-w-[85vw] flex-col bg-gradient-to-b from-guindo to-guindo-oscuro text-white shadow-xl"
          >
            <div className="flex items-center justify-between px-4 pt-3">
              <span className="text-xs font-bold uppercase tracking-wider text-dorado-suave">
                Menú
              </span>
              <button
                type="button"
                aria-label="Cerrar menú"
                autoFocus
                onClick={() => setMenuAbierto(false)}
                className="grid size-11 place-items-center rounded-lg text-white hover:bg-white/10"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <Marca />
            <MenuAdmin alNavegar={() => setMenuAbierto(false)} asignaciones={asignaciones} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-borde bg-white px-3 py-2 sm:px-4 lg:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Abrir menú"
              aria-expanded={menuAbierto}
              aria-controls="menu-admin"
              onClick={() => setMenuAbierto(true)}
              className="grid size-11 place-items-center rounded-lg border border-borde text-guindo lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <span className="font-titular text-base font-extrabold uppercase text-guindo lg:hidden">
              Panel FEDUP
            </span>
            <SelectorDev alCambiar={() => setVersion((v) => v + 1)} />
          </div>
          {yo.tipo === 'listo' && <Identidad yo={yo.datos} />}
        </header>
        <main id="contenido" className="min-w-0 flex-1 p-3 sm:p-4 lg:p-8">
          {yo.tipo === 'cargando' && <p className="text-sm text-grafito/70">Verificando acceso…</p>}
          {yo.tipo === 'error' && <SinAcceso error={yo.error} />}
          {yo.tipo === 'listo' && <Outlet key={version} />}
        </main>
      </div>
    </div>
  );
}
