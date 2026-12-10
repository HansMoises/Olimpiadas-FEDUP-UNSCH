import { OperacionSchema, type MedidaCuota, type Operacion } from '@unsch/contracts';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useMutacion } from '../../api/useMutacion';
import { Boton, MensajeError } from '../../components/Formulario';
import { Activity, AlertTriangle, Database, DatabaseBackup, Globe, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useApi } from '../../api/useApi';
import { SinAcceso } from './SinAcceso';

const NIVEL: Record<MedidaCuota['nivel'], { texto: string; barra: string; insignia: string }> = {
  NORMAL: { texto: 'Normal (< 50 %)', barra: 'bg-exito', insignia: 'bg-exito text-white' },
  AVISO: { texto: 'Aviso (≥ 50 %)', barra: 'bg-alerta', insignia: 'bg-alerta text-grafito' },
  ALERTA: {
    texto: 'Alerta (≥ 75 %)',
    barra: 'bg-orange-600',
    insignia: 'bg-orange-600 text-white',
  },
  CRITICO: { texto: 'Crítico (≥ 90 %)', barra: 'bg-envivo', insignia: 'bg-envivo text-white' },
};
const n = (x: number) => new Intl.NumberFormat('es-PE').format(x);

function Cuota({
  titulo,
  m,
  icono: Icono,
}: {
  titulo: string;
  m: MedidaCuota;
  icono: typeof Globe;
}) {
  const nv = NIVEL[m.nivel];
  return (
    <article className="rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <Icono className="size-4 text-guindo" aria-hidden="true" /> {titulo}
        </h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${nv.insignia}`}>
          {nv.texto}
        </span>
      </div>
      <p className="mt-2 font-titular text-3xl font-extrabold tabular-nums">{m.porcentaje} %</p>
      <div
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-gris"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, m.porcentaje)}
        aria-label={titulo}
      >
        <div
          className={`h-full ${nv.barra}`}
          style={{ width: `${Math.min(100, m.porcentaje)}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-grafito/70 tabular-nums">
        {n(m.uso)} de {n(m.limite)} por día
      </p>
    </article>
  );
}

/** Último respaldo diario (bucket privado) y respaldo inmediato (solo administrador). */
function Respaldo({
  respaldo,
  alRespaldar,
}: {
  respaldo: Operacion['respaldo'];
  alRespaldar: () => void;
}) {
  const m = useMutacion();
  const horas = respaldo ? (Date.now() - Date.parse(respaldo.creadoEn)) / 3_600_000 : null;
  const viejo = horas === null || horas > 26;
  const respaldar = async () => {
    if (await m.ejecutar((k) => enviar('POST', '/admin/respaldos', {}, z.unknown(), k)))
      alRespaldar();
  };
  return (
    <section
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 shadow-sm ${viejo ? 'border-alerta/60 bg-alerta/10' : 'border-borde bg-white'}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <DatabaseBackup
          className={`mt-0.5 size-5 shrink-0 ${viejo ? 'text-dorado-texto' : 'text-exito'}`}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="font-semibold">Respaldo de la base de datos</p>
          <p className="text-sm text-grafito/75">
            {respaldo
              ? `Último: ${new Date(respaldo.creadoEn).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'medium', timeStyle: 'short' })} · ${respaldo.filas} filas en ${respaldo.tablas} tablas.`
              : 'Aún no hay respaldos en este entorno.'}{' '}
            Automático cada día a las 19:00 (hora de Lima); se conservan 30 días en un
            almacenamiento privado.
          </p>
          {viejo && respaldo && (
            <p className="text-xs font-semibold text-dorado-texto">
              El último respaldo tiene más de un día: revisa la tarea programada.
            </p>
          )}
        </div>
      </div>
      <div>
        <Boton variante="secundario" ocupado={m.ocupado} onClick={respaldar}>
          Respaldar ahora
        </Boton>
        <MensajeError texto={m.error} />
      </div>
    </section>
  );
}

/** Panel operativo (RF-035). */
export function Operacion() {
  const [v, setV] = useState(0);
  const datos = useApi('/admin/operacion', OperacionSchema, v);
  if (datos.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (datos.tipo === 'error') return <SinAcceso error={datos.error} />;
  const o = datos.datos;
  const kpi: [string, number | string][] = [
    ['Pendientes de validación', o.hoy.pendientesValidacion],
    ['Publicaciones hoy', o.hoy.publicaciones],
    ['Eventos de auditoría hoy', o.hoy.eventosAuditoria],
    ['Reportes emitidos hoy', o.hoy.reportesEmitidos],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-guindo">Operación</p>
          <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
            Monitoreo operativo
          </h1>
          <p className="mt-1 text-sm text-grafito/75">
            Estado de la publicación, actividad del día (
            {o.hoy.fechaLima.split('-').reverse().join('/')}) y consumo de cuotas del plan gratuito.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setV((x) => x + 1)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-borde bg-white px-3 text-sm font-semibold hover:bg-gris"
        >
          <RefreshCw className="size-4" aria-hidden="true" /> Actualizar
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <article className="rounded-lg border border-borde bg-white p-4 shadow-sm lg:col-span-1">
          <p className="text-xs font-semibold text-grafito/70">Última publicación</p>
          {o.publicacion ? (
            <>
              <p className="font-titular text-3xl font-extrabold">v{o.publicacion.version}</p>
              <p className="text-xs text-grafito/70">
                hace {o.publicacion.antiguedadMin} min · {(o.publicacion.bytes / 1024).toFixed(1)}{' '}
                KB · {o.publicacion.encuentros} encuentros
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm">Sin publicaciones</p>
          )}
        </article>
        {kpi.map(([t, val]) => (
          <article key={t} className="rounded-lg border border-borde bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-grafito/70">{t}</p>
            <p className="font-titular text-3xl font-extrabold tabular-nums">{val}</p>
          </article>
        ))}
      </section>

      <Respaldo respaldo={o.respaldo} alRespaldar={() => setV((x) => x + 1)} />

      <section className="space-y-3">
        <h2 className="font-titular text-xl font-bold uppercase">
          Cuotas de la cuenta (se reinician a las 19:00, hora de Lima)
        </h2>
        {o.cuotas ? (
          <div className="grid gap-3 md:grid-cols-3">
            <Cuota titulo="Solicitudes a Workers" m={o.cuotas.workersSolicitudes} icono={Globe} />
            <Cuota titulo="D1 · filas leídas" m={o.cuotas.d1FilasLeidas} icono={Database} />
            <Cuota titulo="D1 · filas escritas" m={o.cuotas.d1FilasEscritas} icono={Activity} />
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-lg border border-alerta/50 bg-alerta/10 p-4 text-sm">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-dorado-texto"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-bold">
                {o.motivoSinCuotas === 'sin_token'
                  ? 'Consumo de cuotas no configurado'
                  : 'Las analíticas de Cloudflare no respondieron'}
              </p>
              <p>
                Procedimiento manual: en el panel de Cloudflare, abre{' '}
                <strong>Workers &amp; Pages → Analytics</strong> (solicitudes del día de toda la
                cuenta, compartidas con los otros proyectos) y <strong>D1 → Metrics</strong> (filas
                leídas y escritas). Revisa los umbrales de 50, 75 y 90 % sobre 100 000 solicitudes,
                5 000 000 filas leídas y 100 000 filas escritas por día.
              </p>
              {o.motivoSinCuotas === 'sin_token' && (
                <p className="text-xs text-grafito/70">
                  Para verlo aquí, el responsable técnico debe crear un token de solo lectura
                  (Account Analytics: Read) y guardarlo como secreto del Worker.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
