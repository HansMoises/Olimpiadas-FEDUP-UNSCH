import { useState } from 'react';
import {
  ReglaClasificacionSchema,
  VistaClasificacionSchema,
  type VistaClasificacion,
} from '@unsch/contracts';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { TablaMedallero } from '../../components/Medallas';
import { SinAcceso } from './SinAcceso';

const EDICION = 'ed-2027';
const Cualquiera = z.unknown();

function ListaPuntos({
  titulo,
  valores,
  cambiar,
}: {
  titulo: string;
  valores: string[];
  cambiar: (v: string[]) => void;
}) {
  return (
    <fieldset className="rounded-lg border border-borde p-3">
      <legend className="px-1 text-sm font-bold">{titulo}</legend>
      <div className="flex flex-wrap items-end gap-2">
        {valores.map((v, i) => (
          <label key={i} className="flex flex-col text-[11px] font-semibold text-grafito/70">
            {i + 1}.º puesto
            <input
              type="number"
              min={0}
              className={`${claseCampo} w-20 text-center`}
              value={v}
              onChange={(e) => cambiar(valores.map((x, k) => (k === i ? e.target.value : x)))}
            />
          </label>
        ))}
        <button
          type="button"
          aria-label={`Quitar puesto en ${titulo}`}
          className="grid size-11 place-items-center rounded-lg border border-borde"
          onClick={() => cambiar(valores.slice(0, -1))}
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={`Agregar puesto en ${titulo}`}
          className="grid size-11 place-items-center rounded-lg border border-borde"
          onClick={() => cambiar(valores.length < 32 ? [...valores, '0'] : valores)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      {valores.length === 0 && (
        <p className="mt-1 text-xs text-grafito/70">Sin puntaje configurado.</p>
      )}
    </fieldset>
  );
}

function Regla({ v, alGuardar }: { v: VistaClasificacion; alGuardar: () => void }) {
  const r = v.regla;
  const [col, setCol] = useState<string[]>(() => (r?.puntosColectiva ?? []).map(String));
  const [ind, setInd] = useState<string[]>(() => (r?.puntosIndividual ?? []).map(String));
  const [bronce, setBronce] = useState(r?.bronceSinTercer ?? '');
  const [motivo, setMotivo] = useState('');
  const [acta, setActa] = useState('');
  const guardar = useMutacion();
  const aprobar = useMutacion();
  const numeros = (xs: string[]) => xs.map((x) => Number(x) || 0);
  const onGuardar = async () => {
    const ok = await guardar.ejecutar((k) =>
      enviar(
        'PUT',
        `/admin/clasificacion/${EDICION}/regla`,
        {
          puntosColectiva: numeros(col),
          puntosIndividual: numeros(ind),
          bronceSinTercer: bronce || null,
          motivo,
        },
        ReglaClasificacionSchema,
        k,
      ),
    );
    if (ok) {
      setMotivo('');
      alGuardar();
    }
  };
  const onAprobar = async () => {
    if (
      await aprobar.ejecutar((k) =>
        enviar('POST', `/admin/clasificacion/${EDICION}/aprobar`, { motivo: acta }, Cualquiera, k),
      )
    )
      alGuardar();
  };
  return (
    <section className="space-y-4 rounded-lg border border-borde bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-titular text-xl font-bold uppercase">Regla de puntaje</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${r?.estado === 'APROBADA' ? 'bg-exito text-white' : 'bg-alerta/20 text-grafito'}`}
        >
          {r
            ? `Versión ${r.version} · ${r.estado === 'APROBADA' ? 'Aprobada' : 'Propuesta (no se publica)'}`
            : 'Sin regla'}
        </span>
      </div>
      <p className="text-sm text-grafito/75">
        Ingresa la fórmula oficial de FEDUP (PV-03). El sistema no trae puntajes precargados.
        Mientras la regla no esté <strong>aprobada</strong>, la clasificación general no se publica
        (RN-019); aquí abajo ves la vista previa.
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <ListaPuntos titulo="Disciplinas colectivas" valores={col} cambiar={setCol} />
        <ListaPuntos titulo="Disciplinas individuales" valores={ind} cambiar={setInd} />
      </div>
      <Campo etiqueta="Bronce cuando no hay partido por el tercer puesto">
        <select
          className={`${claseCampo} max-w-md`}
          value={bronce}
          onChange={(e) => setBronce(e.target.value)}
        >
          <option value="">Pendiente de definir</option>
          <option value="AMBOS_SEMIFINALISTAS">Bronce para ambos semifinalistas perdedores</option>
          <option value="NINGUNO">Sin bronce</option>
        </select>
      </Campo>
      <Campo etiqueta="Motivo del cambio">
        <input
          className={`${claseCampo} max-w-md`}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej.: Tabla del reglamento general 2027"
        />
      </Campo>
      <MensajeError texto={guardar.error} />
      <Boton ocupado={guardar.ocupado} disabled={motivo.trim().length < 3} onClick={onGuardar}>
        Guardar como nueva versión
      </Boton>

      {r && r.estado === 'PROPUESTA' && (
        <div className="space-y-2 border-t border-borde pt-4">
          <p className="text-sm font-semibold">
            Aprobación (solo el administrador general, con el acta de FEDUP)
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              className={`${claseCampo} max-w-md`}
              value={acta}
              onChange={(e) => setActa(e.target.value)}
              placeholder="Acta o documento que aprueba la fórmula"
            />
            <Boton
              variante="secundario"
              ocupado={aprobar.ocupado}
              disabled={acta.trim().length < 3}
              onClick={onAprobar}
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4" aria-hidden="true" /> Aprobar y publicar
              </span>
            </Boton>
          </div>
          <MensajeError texto={aprobar.error} />
        </div>
      )}
    </section>
  );
}

export function ClasificacionAdmin() {
  const [ver, setVer] = useState(0);
  const datos = useApi(`/admin/clasificacion/${EDICION}`, VistaClasificacionSchema, ver);
  if (datos.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (datos.tipo === 'error') return <SinAcceso error={datos.error} />;
  const v = datos.datos;
  const nombre = new Map(v.escuelas.map((e) => [e.id, e.nombre]));
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Clasificaciones</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Medallero y clasificación general
        </h1>
        <p className="mt-1 text-sm text-grafito/75">
          Se calculan solo con resultados publicados. El medallero se publica siempre; la
          clasificación general, solo con la regla aprobada.
        </p>
      </div>
      <Regla
        key={`${v.regla?.version ?? 0}-${v.regla?.estado ?? ''}`}
        v={v}
        alGuardar={() => setVer((x) => x + 1)}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-titular text-xl font-bold uppercase">
            Vista previa · clasificación general
          </h2>
          {v.vistaPrevia.length === 0 ? (
            <p className="text-sm text-grafito/70">
              {v.regla
                ? 'Aún no hay puestos con puntaje.'
                : 'Configura la regla para ver la vista previa.'}
            </p>
          ) : (
            <ol className="space-y-1 text-sm tabular-nums">
              {v.vistaPrevia.map((f) => (
                <li key={f.escuelaId} className="flex justify-between rounded bg-gris px-3 py-1.5">
                  <span>
                    <strong className="mr-2 text-guindo">{f.posicion}</strong>
                    {nombre.get(f.escuelaId)}
                  </span>
                  <strong>{f.puntos} pts</strong>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-titular text-xl font-bold uppercase">Medallero</h2>
          <TablaMedallero filas={v.medallero} nombre={nombre} />
          {v.podios.some((p) => p.bronceSinDefinir) && (
            <p className="mt-2 text-xs text-dorado-texto">
              Hay competencias sin tercer puesto cuyo bronce está pendiente de definir en la regla.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
