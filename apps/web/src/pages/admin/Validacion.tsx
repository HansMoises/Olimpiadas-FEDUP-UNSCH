import { useState, type ReactNode } from 'react';
import {
  ItemColaIndividualSchema,
  ItemColaSchema,
  type ItemCola,
  type ItemColaIndividual,
} from '@unsch/contracts';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, MensajeError, claseCampo } from '../../components/Formulario';
import { ETIQUETA_METODO, ETIQUETA_RONDA, formatearMarca } from '../../datos/marcas';
import { SinAcceso } from './SinAcceso';

const Cola = ItemColaSchema.array();
const ColaIndividual = ItemColaIndividualSchema.array();
const Cualquiera = z.unknown();
const ETIQUETA = { GOLES: 'T', PUNTOS: 'C', SETS: 'Set ' } as const;

const hora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));

/** Tarjeta con las acciones de validación; `ruta` es la base del recurso (colectivo o individual). */
function Tarjeta({
  ruta,
  esPropio,
  alResolver,
  children,
}: {
  ruta: string;
  esPropio: boolean;
  alResolver: () => void;
  children: ReactNode;
}) {
  const [motivo, setMotivo] = useState('');
  const [rechazando, setRechazando] = useState(false);
  const m = useMutacion();
  const validar = async () => {
    if (await m.ejecutar((k) => enviar('POST', `${ruta}/validar`, {}, Cualquiera, k))) alResolver();
  };
  const rechazar = async () => {
    if (await m.ejecutar((k) => enviar('POST', `${ruta}/rechazar`, { motivo }, Cualquiera, k)))
      alResolver();
  };
  return (
    <li className="rounded-lg border border-borde border-l-4 border-l-alerta bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>{children}</div>
        {esPropio ? (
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
      {rechazando && !esPropio && (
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

const Autor = ({
  r,
}: {
  r: { registradoPor: string; registradoEn: string; motivo: string | null };
}) => (
  <p className="text-xs text-grafito/70">
    Registrado por {r.registradoPor} · {hora(r.registradoEn)}
    {r.motivo && ` · Motivo: ${r.motivo}`}
  </p>
);

function Item({ r, alResolver }: { r: ItemCola; alResolver: () => void }) {
  return (
    <Tarjeta ruta={`/admin/resultados/${r.id}`} esPropio={r.esPropio} alResolver={alResolver}>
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
        {r.parciales.map((p, i) => `${ETIQUETA[r.formato]}${i + 1} ${p[0]}–${p[1]}`).join(' · ')}
      </p>
      {r.desempate && (
        <p className="text-xs font-semibold text-grafito">
          Desempate (eliminatoria): {r.desempate[0]}–{r.desempate[1]}
        </p>
      )}
      <Autor r={r} />
    </Tarjeta>
  );
}

function ItemIndividual({ r, alResolver }: { r: ItemColaIndividual; alResolver: () => void }) {
  const ent = new Map(r.entradas.map((e) => [e.participanteId, e]));
  const d = r.datos;
  return (
    <Tarjeta
      ruta={`/admin/resultados-individuales/${r.id}`}
      esPropio={r.esPropio}
      alResolver={alResolver}
    >
      <p className="text-xs font-bold uppercase tracking-wide text-guindo">
        {r.competencia} · {r.prueba} · {ETIQUETA_RONDA[r.ronda]} {r.numero} · v{r.version}
        {r.version > 1 && ' (corrección)'}
      </p>
      {d.tipo === 'COMBATE' ? (
        <p className="font-semibold">
          <span className="text-guindo">Rojo</span> {r.entradas[0]?.escuela}{' '}
          <span className="font-titular text-2xl">
            {d.rojo} – {d.azul}
          </span>{' '}
          {r.entradas[1]?.escuela} <span className="text-blue-800">Azul</span>
          <span className="ml-2 text-xs font-normal text-grafito/70">
            Gana {d.ganador === 'ROJO' ? 'rojo' : 'azul'} {ETIQUETA_METODO[d.metodo]} · Asaltos{' '}
            {d.asaltos.map((a) => `${a[0]}–${a[1]}`).join(' · ')}
          </span>
        </p>
      ) : (
        <ol className="mt-1 text-sm">
          {d.filas.map((f) => {
            const e = ent.get(f.participanteId);
            return (
              <li key={f.participanteId} className="tabular-nums">
                <strong className="inline-block w-6 text-guindo">{f.posicion ?? '–'}</strong>
                {e?.escuela} <span className="text-xs text-grafito/70">({e?.etiqueta})</span> ·{' '}
                {f.estado === 'NORMAL' ? formatearMarca(r.tipoMarca, f.marca) : f.estado}
                {f.intentos && f.intentos.length > 0 && (
                  <span className="text-xs text-grafito/70">
                    {' '}
                    [
                    {f.intentos
                      .map((x) => (x === null ? 'X' : formatearMarca(r.tipoMarca, x)))
                      .join(', ')}
                    ]
                  </span>
                )}
              </li>
            );
          })}
          {d.precision && (
            <li className="text-xs text-grafito/70">
              Cronometraje {d.precision === 'MANUAL' ? 'manual' : 'electrónico'}
            </li>
          )}
        </ol>
      )}
      <Autor r={r} />
    </Tarjeta>
  );
}

export function Validacion() {
  const [v, setV] = useState(0);
  const cola = useApi('/admin/resultados', Cola, v);
  const colaInd = useApi('/admin/resultados-individuales', ColaIndividual, v);
  if (cola.tipo === 'cargando' || colaInd.tipo === 'cargando')
    return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (cola.tipo === 'error') return <SinAcceso error={cola.error} />;
  if (colaInd.tipo === 'error') return <SinAcceso error={colaInd.error} />;
  const recargar = () => setV((x) => x + 1);
  const vacio = cola.datos.length === 0 && colaInd.datos.length === 0;
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Resultados</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">Validación</h1>
        <p className="mt-1 text-sm text-grafito/75">
          Al validar, el resultado se publica y el sitio se actualiza en menos de un minuto.
        </p>
      </div>
      {vacio && (
        <p className="rounded-lg border border-borde bg-white p-6 text-center text-sm text-grafito/75">
          No hay resultados pendientes de validación.
        </p>
      )}
      {cola.datos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-titular text-xl font-bold uppercase">
            Colectivos ({cola.datos.length})
          </h2>
          <ol className="space-y-3">
            {cola.datos.map((r) => (
              <Item key={r.id} r={r} alResolver={recargar} />
            ))}
          </ol>
        </section>
      )}
      {colaInd.datos.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-titular text-xl font-bold uppercase">
            Individuales ({colaInd.datos.length})
          </h2>
          <ol className="space-y-3">
            {colaInd.datos.map((r) => (
              <ItemIndividual key={r.id} r={r} alResolver={recargar} />
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
