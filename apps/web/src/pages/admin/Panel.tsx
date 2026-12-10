import { PanelSchema } from '@unsch/contracts';
import {
  CalendarCheck,
  CloudUpload,
  ListChecks,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useApi } from '../../api/useApi';
import { EtiquetaDemo } from '../../components/EtiquetaDemo';
import { SinAcceso } from './SinAcceso';

const ACCIONES: Record<string, string> = {
  ROL_OTORGADO: 'Otorgó un rol',
  ROL_REVOCADO: 'Revocó un rol',
};

const hora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));

function Kpi({
  titulo,
  valor,
  icono: Icono,
  nota,
  alerta = false,
}: {
  titulo: string;
  valor: string;
  icono: LucideIcon;
  nota: string;
  alerta?: boolean;
}) {
  return (
    <article className="overflow-hidden rounded-lg border border-borde bg-white shadow-sm">
      <div className={`h-[3px] ${alerta ? 'bg-alerta' : 'bg-guindo'}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-grafito/80">{titulo}</p>
          <Icono
            className={`size-5 ${alerta ? 'text-alerta' : 'text-guindo'}`}
            aria-hidden="true"
          />
        </div>
        <p className="mt-3 font-titular text-4xl font-extrabold tabular-nums">{valor}</p>
        <p className="mt-2 text-xs text-grafito/70">{nota}</p>
      </div>
    </article>
  );
}

export function Panel() {
  const estado = useApi('/admin/panel', PanelSchema);
  if (estado.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando panel…</p>;
  if (estado.tipo === 'error') return <SinAcceso error={estado.error} />;
  const p = estado.datos;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-guindo">Panel de control</p>
          <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
            Resumen de la jornada
          </h1>
        </div>
        {p.demostrativo && <EtiquetaDemo />}
      </div>

      <section
        aria-label="Indicadores"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <Kpi
          titulo="Resultados pendientes de validación"
          valor={String(p.pendientesValidacion)}
          icono={ListChecks}
          nota="Se activan con EP-07"
        />
        <Kpi
          titulo="Encuentros de hoy"
          valor={String(p.encuentrosHoy)}
          icono={CalendarCheck}
          nota="Hora de Lima"
        />
        <Kpi
          titulo="Conflictos de programación"
          valor={String(p.conflictosProgramacion)}
          icono={TriangleAlert}
          nota={p.conflictosProgramacion > 0 ? 'Requiere atención' : 'Sin conflictos'}
          alerta={p.conflictosProgramacion > 0}
        />
        <Kpi
          titulo="Última publicación"
          valor={p.ultimaPublicacion ? `v${p.ultimaPublicacion.version}` : '—'}
          icono={CloudUpload}
          nota={
            p.ultimaPublicacion ? hora(p.ultimaPublicacion.publicadoEn) : 'Aún no se ha publicado'
          }
        />
      </section>

      <section className="rounded-lg border border-borde bg-white shadow-sm">
        <h2 className="border-b border-borde px-5 py-4 font-titular text-xl font-bold uppercase tracking-wide">
          Actividad reciente auditada
        </h2>
        {p.actividadReciente.length === 0 ? (
          <p className="p-5 text-sm text-grafito/70">Todavía no hay actividad registrada.</p>
        ) : (
          <ul className="divide-y divide-borde">
            {p.actividadReciente.map((a) => (
              <li
                key={`${a.instante}-${a.entidadId}`}
                className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-4 py-3 text-sm sm:px-5"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <strong className="font-semibold">{a.usuario}</strong> ·{' '}
                  {ACCIONES[a.accion] ?? a.accion}{' '}
                  <span className="text-grafito/70">({a.entidad})</span>
                </span>
                <time
                  dateTime={a.instante}
                  className="shrink-0 text-xs tabular-nums text-grafito/70"
                >
                  {hora(a.instante)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
