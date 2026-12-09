import { useState } from 'react';
import { ItemColaSchema, type ItemCola } from '@unsch/contracts';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const Cola = ItemColaSchema.array();
const Cualquiera = z.unknown();
const ETIQUETA = { GOLES: 'T', PUNTOS: 'C', SETS: 'Set ' } as const;

const hora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));

function Item({ r, alResolver }: { r: ItemCola; alResolver: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [rechazando, setRechazando] = useState(false);
  const m = useMutacion();
  const validar = async () => {
    if (
      await m.ejecutar((k) =>
        enviar('POST', `/admin/resultados/${r.id}/validar`, {}, Cualquiera, k),
      )
    )
      alResolver();
  };
  const rechazar = async () => {
    if (
      await m.ejecutar((k) =>
        enviar('POST', `/admin/resultados/${r.id}/rechazar`, { motivo }, Cualquiera, k),
      )
    )
      alResolver();
  };
  return (
    <li className="rounded-lg border border-borde border-l-4 border-l-alerta bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-guindo">
            {r.competencia} · v{r.version}
            {r.version > 1 && ' (corrección)'}
          </p>
          <p className="font-semibold">
            {r.local}{' '}
            <span className="font-titular text-2xl">
              {r.marcadorLocal} – {r.marcadorVisitante}
            </span>{' '}
            {r.visitante}
          </p>
          <p className="text-xs text-grafito/70">
            Parciales:{' '}
            {r.parciales
              .map((p, i) => `${ETIQUETA[r.formato]}${i + 1} ${p[0]}–${p[1]}`)
              .join(' · ')}
          </p>
          <p className="text-xs text-grafito/70">
            Registrado por {r.registradoPor} · {hora(r.registradoEn)}
            {r.motivo && ` · Motivo: ${r.motivo}`}
          </p>
        </div>
        {r.esPropio ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-gris px-3 py-2 text-xs font-semibold">
            <ShieldAlert className="size-4 text-guindo" aria-hidden="true" /> Quien registra no
            puede validar este resultado
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Boton ocupado={m.ocupado} onClick={validar}>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4" aria-hidden="true" /> Validar y publicar
              </span>
            </Boton>
            <Boton variante="secundario" onClick={() => setRechazando((x) => !x)}>
              <span className="inline-flex items-center gap-1.5">
                <XCircle className="size-4" aria-hidden="true" /> Rechazar
              </span>
            </Boton>
          </div>
        )}
      </div>
      {rechazando && !r.esPropio && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            className={`${claseCampo} max-w-md`}
            placeholder="Motivo del rechazo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <Boton
            variante="secundario"
            ocupado={m.ocupado}
            disabled={motivo.trim().length < 3}
            onClick={rechazar}
          >
            Confirmar rechazo
          </Boton>
        </div>
      )}
      <div className="mt-2">
        <MensajeError texto={m.error} />
      </div>
    </li>
  );
}

export function Validacion() {
  const [v, setV] = useState(0);
  const cola = useApi('/admin/resultados', Cola, v);
  if (cola.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (cola.tipo === 'error') return <SinAcceso error={cola.error} />;
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Resultados</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">Validación</h1>
        <p className="mt-1 text-sm text-grafito/75">
          Al validar, el resultado se publica y el sitio se actualiza en menos de un minuto.
        </p>
      </div>
      {cola.datos.length === 0 ? (
        <p className="rounded-lg border border-borde bg-white p-6 text-center text-sm text-grafito/75">
          No hay resultados pendientes de validación.
        </p>
      ) : (
        <ol className="space-y-3">
          {cola.datos.map((r) => (
            <Item key={r.id} r={r} alResolver={() => setV((x) => x + 1)} />
          ))}
        </ol>
      )}
    </div>
  );
}
