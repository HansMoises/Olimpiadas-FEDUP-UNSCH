import { useState } from 'react';
import {
  EscuelaSchema,
  InscripcionPendienteSchema,
  type InscripcionPendiente,
} from '@unsch/contracts';
import { CheckCircle2, XCircle } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const Pendientes = InscripcionPendienteSchema.array();
const Escuelas = EscuelaSchema.array();
const Cualquiera = z.unknown();

function Fila({
  i,
  escuela,
  alResolver,
}: {
  i: InscripcionPendiente;
  escuela: string;
  alResolver: () => void;
}) {
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();
  const resolver = async (aprobar: boolean) => {
    if (
      await m.ejecutar((k) =>
        enviar(
          'POST',
          `/admin/inscripciones/${i.id}/resolver`,
          aprobar ? { aprobar } : { aprobar, motivo },
          Cualquiera,
          k,
        ),
      )
    )
      alResolver();
  };
  return (
    <li className="space-y-2 rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold [overflow-wrap:anywhere]">
            {i.apellidos}, {i.nombres}
          </p>
          <p className="text-xs text-grafito/70">
            {escuela} · {i.rama === 'MUJERES' ? 'Mujeres' : 'Varones'} · solicitada el{' '}
            {new Date(i.solicitadaEn).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Boton ocupado={m.ocupado} onClick={() => resolver(true)}>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4" aria-hidden="true" /> Aprobar
            </span>
          </Boton>
          <Boton variante="secundario" onClick={() => setRechazando((x) => !x)}>
            <span className="inline-flex items-center gap-1.5">
              <XCircle className="size-4" aria-hidden="true" /> Rechazar
            </span>
          </Boton>
        </div>
      </div>
      {rechazando && (
        <div className="flex flex-wrap gap-2">
          <input
            className={`${claseCampo} min-w-0 flex-1 sm:max-w-md`}
            placeholder="Motivo (por ejemplo, no cumple el requisito académico)"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <Boton
            variante="secundario"
            ocupado={m.ocupado}
            disabled={motivo.trim().length < 3}
            onClick={() => resolver(false)}
          >
            Confirmar rechazo
          </Boton>
        </div>
      )}
      <MensajeError texto={m.error} />
    </li>
  );
}

/** Aprobación de inscripciones por la organización (ADR-012). */
export function Inscripciones() {
  const [v, setV] = useState(0);
  const lista = useApi('/admin/inscripciones/pendientes?edicion=ed-2027', Pendientes, v);
  const escuelas = useApi('/admin/escuelas', Escuelas);
  if (lista.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (lista.tipo === 'error') return <SinAcceso error={lista.error} />;
  const nombre = (id: string) =>
    escuelas.tipo === 'listo' ? (escuelas.datos.find((e) => e.id === id)?.nombre ?? id) : id;
  const porCompetencia = new Map<string, InscripcionPendiente[]>();
  for (const i of lista.datos)
    porCompetencia.set(i.competencia, [...(porCompetencia.get(i.competencia) ?? []), i]);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Inscripciones</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">Aprobación</h1>
        <p className="mt-1 text-sm text-grafito/75">
          Revisa cada solicitud según el reglamento (cupos y requisitos académicos). Solo las
          aprobadas pueden competir.
        </p>
      </div>
      {lista.datos.length === 0 ? (
        <p className="rounded-lg border border-borde bg-white p-6 text-center text-sm text-grafito/75">
          No hay inscripciones pendientes.
        </p>
      ) : (
        [...porCompetencia].map(([comp, items]) => (
          <section key={comp} className="space-y-3">
            <h2 className="font-titular text-xl font-bold uppercase">
              {comp} ({items.length})
            </h2>
            <ul className="grid gap-3 lg:grid-cols-2">
              {items.map((i) => (
                <Fila
                  key={i.id}
                  i={i}
                  escuela={nombre(i.escuelaId)}
                  alResolver={() => setV((x) => x + 1)}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
