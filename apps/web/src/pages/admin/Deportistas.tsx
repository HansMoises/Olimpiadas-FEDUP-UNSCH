import { useMemo, useState } from 'react';
import {
  CatalogoSchema,
  DeportistaSchema,
  EscuelaSchema,
  YoSchema,
  type Deportista,
} from '@unsch/contracts';
import { ramaCompatible, type RamaDeportista } from '@unsch/domain';
import { Eye, EyeOff, Plus, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const EDICION = 'ed-2027';
const Lista = DeportistaSchema.array();
const Escuelas = EscuelaSchema.array();
const Cualquiera = z.unknown();
const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const ESTADO: Record<string, { texto: string; clase: string }> = {
  PENDIENTE: { texto: 'Pendiente', clase: 'bg-alerta/25 text-grafito' },
  APROBADA: { texto: 'Aprobada', clase: 'bg-exito text-white' },
  RECHAZADA: { texto: 'Rechazada', clase: 'bg-envivo text-white' },
};

interface Competencia {
  id: string;
  nombre: string;
  rama: string;
}

function NuevoDeportista({ escuelaId, alCrear }: { escuelaId: string; alCrear: () => void }) {
  const [f, setF] = useState({
    codigo: '',
    nombres: '',
    apellidos: '',
    rama: 'MUJERES' as RamaDeportista,
    consiente: false,
  });
  const m = useMutacion();
  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        '/admin/deportistas',
        {
          edicionId: EDICION,
          escuelaId,
          codigoMatricula: f.codigo,
          nombres: f.nombres,
          apellidos: f.apellidos,
          rama: f.rama,
          consientePublicar: f.consiente,
        },
        DeportistaSchema,
        k,
      ),
    );
    if (r) {
      setF({ codigo: '', nombres: '', apellidos: '', rama: f.rama, consiente: false });
      alCrear();
    }
  };
  return (
    <section className="space-y-3 rounded-lg border border-borde bg-white p-4 shadow-sm sm:p-5">
      <h2 className="flex items-center gap-2 font-titular text-xl font-bold uppercase">
        <UserPlus className="size-5 text-guindo" aria-hidden="true" /> Registrar deportista
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Campo etiqueta="Código de matrícula">
          <input
            className={claseCampo}
            autoComplete="off"
            value={f.codigo}
            onChange={(e) => setF({ ...f, codigo: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Nombres">
          <input
            className={claseCampo}
            autoComplete="off"
            value={f.nombres}
            onChange={(e) => setF({ ...f, nombres: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Apellidos">
          <input
            className={claseCampo}
            autoComplete="off"
            value={f.apellidos}
            onChange={(e) => setF({ ...f, apellidos: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Rama">
          <select
            className={claseCampo}
            value={f.rama}
            onChange={(e) => setF({ ...f, rama: e.target.value as RamaDeportista })}
          >
            <option value="MUJERES">Mujeres</option>
            <option value="VARONES">Varones</option>
          </select>
        </Campo>
      </div>
      <label className="flex items-start gap-3 rounded-lg bg-gris p-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-guindo"
          checked={f.consiente}
          onChange={(e) => setF({ ...f, consiente: e.target.checked })}
        />
        <span>
          Cuento con la <strong>ficha de consentimiento firmada</strong> por el deportista para
          publicar su nombre en el sitio de los juegos (Ley 29733). Sin ella, aparecerá como
          «Deportista de su escuela». El consentimiento se puede retirar en cualquier momento.
        </span>
      </label>
      <p className="text-xs text-grafito/70">
        Solo se registran estos datos: no se piden DNI, teléfono ni datos de salud. El código de
        matrícula nunca se publica.
      </p>
      <MensajeError texto={m.error} />
      <Boton
        ocupado={m.ocupado}
        disabled={!f.codigo.trim() || f.nombres.trim().length < 2 || f.apellidos.trim().length < 2}
        onClick={crear}
      >
        Registrar
      </Boton>
    </section>
  );
}

function Tarjeta({
  d,
  competencias,
  alCambiar,
}: {
  d: Deportista;
  competencias: Competencia[];
  alCambiar: () => void;
}) {
  const [comp, setComp] = useState('');
  const m = useMutacion();
  const nombreComp = (id: string) => competencias.find((c) => c.id === id)?.nombre ?? id;
  const elegibles = competencias.filter(
    (c) => ramaCompatible(d.rama, c.rama) && !d.inscripciones.some((i) => i.competenciaId === c.id),
  );
  const accion = async (f: (k: string) => Promise<unknown>) => {
    if (await m.ejecutar(f)) alCambiar();
  };
  const baja = () => {
    const motivo = window.prompt(
      `Motivo de la baja de ${d.nombres} ${d.apellidos}. Si ya compitió, sus datos se anonimizan para conservar los resultados.`,
    );
    if (motivo && motivo.trim().length >= 3)
      void accion((k) => enviar('DELETE', `/admin/deportistas/${d.id}`, { motivo }, Cualquiera, k));
  };
  if (d.anonimizado) {
    return (
      <li className="rounded-lg border border-dashed border-borde bg-gris/60 p-4 text-sm text-grafito/70">
        Deportista retirado (datos anonimizados) · {d.inscripciones.length} inscripciones
      </li>
    );
  }
  return (
    <li className="space-y-3 rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold [overflow-wrap:anywhere]">
            {d.apellidos}, {d.nombres}
          </p>
          <p className="text-xs text-grafito/70">
            Matrícula {d.codigoMatricula} · {RAMA[d.rama]}
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() =>
              accion((k) =>
                enviar(
                  'PUT',
                  `/admin/deportistas/${d.id}/consentimiento`,
                  { consientePublicar: !d.consientePublicar },
                  Cualquiera,
                  k,
                ),
              )
            }
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${d.consientePublicar ? 'bg-exito/15 text-exito' : 'bg-gris text-grafito/80'}`}
            title={
              d.consientePublicar
                ? 'Retirar el consentimiento de publicación'
                : 'Registrar el consentimiento firmado'
            }
          >
            {d.consientePublicar ? (
              <Eye className="size-4" aria-hidden="true" />
            ) : (
              <EyeOff className="size-4" aria-hidden="true" />
            )}
            {d.consientePublicar ? 'Nombre público' : 'Nombre oculto'}
          </button>
          <button
            type="button"
            aria-label={`Dar de baja a ${d.nombres} ${d.apellidos}`}
            onClick={baja}
            className="grid size-11 place-items-center rounded-lg text-envivo hover:bg-gris"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul className="flex flex-wrap gap-2">
        {d.inscripciones.length === 0 && (
          <li className="text-xs text-grafito/70">Sin inscripciones.</li>
        )}
        {d.inscripciones.map((i) => (
          <li
            key={i.id}
            className="inline-flex items-center gap-1 rounded-full border border-borde py-1 pl-3 pr-1 text-xs"
          >
            {nombreComp(i.competenciaId)}
            <span className={`rounded-full px-2 py-0.5 font-bold ${ESTADO[i.estado]!.clase}`}>
              {ESTADO[i.estado]!.texto}
            </span>
            {i.estado !== 'APROBADA' && (
              <button
                type="button"
                aria-label={`Retirar inscripción en ${nombreComp(i.competenciaId)}`}
                onClick={() =>
                  accion((k) =>
                    enviar('DELETE', `/admin/inscripciones/${i.id}`, undefined, Cualquiera, k),
                  )
                }
                className="grid size-7 place-items-center rounded-full hover:bg-gris"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
            {i.motivo && <span className="text-grafito/70">({i.motivo})</span>}
          </li>
        ))}
      </ul>
      {elegibles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Competencia para inscribir"
            className={`${claseCampo} min-w-0 flex-1 sm:max-w-xs`}
            value={comp}
            onChange={(e) => setComp(e.target.value)}
          >
            <option value="">Inscribir en…</option>
            {elegibles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!comp || m.ocupado}
            onClick={() =>
              accion((k) =>
                enviar(
                  'POST',
                  `/admin/deportistas/${d.id}/inscripciones`,
                  { competenciaId: comp },
                  Cualquiera,
                  k,
                ),
              ).then(() => setComp(''))
            }
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-borde px-3 text-sm font-semibold text-guindo disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden="true" /> Solicitar
          </button>
        </div>
      )}
      <MensajeError texto={m.error} />
    </li>
  );
}

function ListaDeportistas({
  escuelaId,
  competencias,
}: {
  escuelaId: string;
  competencias: Competencia[];
}) {
  const [v, setV] = useState(0);
  const lista = useApi(`/admin/deportistas?edicion=${EDICION}&escuela=${escuelaId}`, Lista, v);
  return (
    <>
      <NuevoDeportista escuelaId={escuelaId} alCrear={() => setV((x) => x + 1)} />
      {lista.tipo === 'cargando' && <p className="text-sm text-grafito/70">Cargando…</p>}
      {lista.tipo === 'error' && <SinAcceso error={lista.error} />}
      {lista.tipo === 'listo' && (
        <section className="space-y-3">
          <h2 className="font-titular text-xl font-bold uppercase">
            Registrados ({lista.datos.length})
          </h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {lista.datos.map((d) => (
              <Tarjeta
                key={d.id}
                d={d}
                competencias={competencias}
                alCambiar={() => setV((x) => x + 1)}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** HU-022: el delegado registra a los deportistas de su escuela y solicita sus inscripciones. */
export function Deportistas() {
  const yo = useApi('/admin/yo', YoSchema);
  const escuelas = useApi('/admin/escuelas', Escuelas);
  const catalogo = useApi(`/admin/catalogo/${EDICION}`, CatalogoSchema);
  const [elegida, setElegida] = useState('');

  const propias = useMemo(
    () =>
      yo.tipo === 'listo'
        ? yo.datos.asignaciones.flatMap((a) =>
            a.alcance.tipo === 'ESCUELA' ? [a.alcance.escuelaId] : [],
          )
        : [],
    [yo],
  );
  const global =
    yo.tipo === 'listo' && yo.datos.asignaciones.some((a) => a.alcance.tipo === 'GLOBAL');
  const opciones =
    escuelas.tipo === 'listo'
      ? escuelas.datos.filter((e) => e.activa && (global || propias.includes(e.id)))
      : [];
  const escuelaId = elegida || (opciones.length === 1 ? opciones[0]!.id : '');

  if (yo.tipo === 'error') return <SinAcceso error={yo.error} />;
  const competencias: Competencia[] =
    catalogo.tipo === 'listo'
      ? catalogo.datos.disciplinas.flatMap((d) =>
          d.competencias
            .filter((c) => c.activa)
            .map((c) => ({
              id: c.id,
              rama: c.rama,
              nombre: [d.nombre, RAMA[c.rama]].filter(Boolean).join(' · '),
            })),
        )
      : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Inscripciones</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Deportistas
        </h1>
        <p className="mt-1 flex items-start gap-2 text-sm text-grafito/75">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-exito" aria-hidden="true" />
          Los datos personales solo los ven la delegación de la escuela y la organización. Cada
          inscripción la aprueba la organización.
        </p>
      </div>
      {opciones.length > 1 && (
        <Campo etiqueta="Escuela">
          <select
            className={`${claseCampo} max-w-md`}
            value={escuelaId}
            onChange={(e) => setElegida(e.target.value)}
          >
            <option value="">Elige una escuela…</option>
            {opciones.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
        </Campo>
      )}
      {escuelas.tipo === 'listo' && opciones.length === 0 && (
        <p className="text-sm text-grafito/70">Tu cuenta no tiene una escuela asignada.</p>
      )}
      {escuelaId && (
        <ListaDeportistas key={escuelaId} escuelaId={escuelaId} competencias={competencias} />
      )}
    </div>
  );
}
