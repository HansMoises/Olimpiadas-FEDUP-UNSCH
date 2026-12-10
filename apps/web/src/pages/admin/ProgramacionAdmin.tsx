import { useState } from 'react';
import {
  CatalogoSchema,
  EscuelaSchema,
  FixtureSchema,
  ParticipantesSchema,
  PublicacionSchema,
  SedeSchema,
  type EncuentroAdmin,
} from '@unsch/contracts';
import { CloudUpload, Dices, Pencil, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { enviar, ErrorApi } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { LlaveCompetencia } from './LlaveCompetencia';
import { SinAcceso } from './SinAcceso';

const EDICION = 'ed-2027';
const ListaEscuelas = EscuelaSchema.array();
const ListaSedes = SedeSchema.array();
const UltimaPublicacion = PublicacionSchema.nullable();
const Cualquiera = z.unknown();

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: 'Rama por definir',
};

const horaLima = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));

function Publicar() {
  const [v, setV] = useState(0);
  const ultima = useApi(`/admin/publicaciones/${EDICION}`, UltimaPublicacion, v);
  const m = useMutacion();
  const publicar = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        `/admin/publicaciones/${EDICION}`,
        { motivo: 'Publicación de la programación' },
        PublicacionSchema,
        k,
      ),
    );
    if (r) setV((x) => x + 1);
  };
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-borde border-t-4 border-t-dorado bg-white p-5 shadow-sm">
      <div>
        <h2 className="font-titular text-xl font-bold uppercase">Publicación pública</h2>
        <p className="text-sm text-grafito/75">
          {ultima.tipo === 'listo' && ultima.datos
            ? `Última: versión ${ultima.datos.version} · ${horaLima(ultima.datos.publicadoEn)} · ${ultima.datos.encuentros} encuentros`
            : 'Aún no se ha publicado. El público verá los cambios solo después de publicar.'}
        </p>
        <MensajeError texto={m.error} />
      </div>
      <Boton ocupado={m.ocupado} onClick={publicar}>
        <span className="inline-flex items-center gap-2">
          <CloudUpload className="size-4" aria-hidden="true" /> Publicar ahora
        </span>
      </Boton>
    </section>
  );
}

function Participantes({
  competenciaId,
  sorteada,
  alCambiar,
}: {
  competenciaId: string;
  sorteada: boolean;
  alCambiar: () => void;
}) {
  const escuelas = useApi('/admin/escuelas', ListaEscuelas);
  const actuales = useApi(
    `/admin/competencias/${competenciaId}/participantes`,
    ParticipantesSchema,
  );
  const [seleccion, setSeleccion] = useState<Set<string> | null>(null);
  const m = useMutacion();
  if (escuelas.tipo !== 'listo' || actuales.tipo !== 'listo')
    return <p className="text-sm text-grafito/70">Cargando escuelas…</p>;
  const marcadas = seleccion ?? new Set(actuales.datos.escuelaIds);
  const guardar = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'PUT',
        `/admin/competencias/${competenciaId}/participantes`,
        { escuelaIds: [...marcadas], motivo: 'Equipos inscritos' },
        ParticipantesSchema,
        k,
      ),
    );
    if (r) alCambiar();
  };
  return (
    <div>
      <p className="mb-2 text-sm text-grafito/75">
        {marcadas.size} escuelas{' '}
        {sorteada ? '(la competencia ya fue sorteada: no se puede cambiar)' : 'seleccionadas'}
      </p>
      <fieldset
        disabled={sorteada}
        className="grid max-h-72 gap-1.5 overflow-y-auto rounded-lg border border-borde p-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <legend className="sr-only">Escuelas participantes</legend>
        {escuelas.datos
          .filter((e) => e.activa)
          .map((e) => (
            <label key={e.id} className="flex min-h-9 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-guindo"
                checked={marcadas.has(e.id)}
                onChange={(ev) => {
                  const n = new Set(marcadas);
                  if (ev.target.checked) n.add(e.id);
                  else n.delete(e.id);
                  setSeleccion(n);
                }}
              />
              {e.nombre}
            </label>
          ))}
      </fieldset>
      {!sorteada && (
        <div className="mt-3 space-y-2">
          <MensajeError texto={m.error} />
          <Boton ocupado={m.ocupado} disabled={marcadas.size < 2} onClick={guardar}>
            Guardar participantes
          </Boton>
        </div>
      )}
    </div>
  );
}

function Sorteo({ competenciaId, alSortear }: { competenciaId: string; alSortear: () => void }) {
  const [grupos, setGrupos] = useState(2);
  const [semilla, setSemilla] = useState(() => `acta-${new Date().toISOString().slice(0, 10)}`);
  const m = useMutacion();
  const sortear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        `/admin/competencias/${competenciaId}/sorteo`,
        { numeroGrupos: grupos, semilla, motivo: 'Sorteo de grupos' },
        Cualquiera,
        k,
      ),
    );
    if (r) alSortear();
  };
  return (
    <div className="grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
      <Campo etiqueta="Grupos">
        <input
          type="number"
          min={1}
          max={16}
          className={claseCampo}
          value={grupos}
          onChange={(e) => setGrupos(Number(e.target.value))}
        />
      </Campo>
      <Campo etiqueta="Semilla (queda en el acta; con ella el sorteo se puede repetir)">
        <input
          className={claseCampo}
          value={semilla}
          onChange={(e) => setSemilla(e.target.value)}
        />
      </Campo>
      <Boton ocupado={m.ocupado} disabled={!semilla.trim()} onClick={sortear}>
        <span className="inline-flex items-center gap-2">
          <Dices className="size-4" aria-hidden="true" /> Sortear
        </span>
      </Boton>
      <div className="sm:col-span-3">
        <MensajeError texto={m.error} />
      </div>
    </div>
  );
}

function FilaEncuentro({
  e,
  sedes,
  alCambiar,
}: {
  e: EncuentroAdmin;
  sedes: { id: string; nombre: string }[];
  alCambiar: () => void;
}) {
  const [sedeId, setSedeId] = useState(e.sedeId ?? sedes[0]?.id ?? '');
  const [inicio, setInicio] = useState('');
  const [motivo, setMotivo] = useState('');
  const [conflictos, setConflictos] = useState<string | null>(null);
  const m = useMutacion();
  const reprogramar = e.inicio !== null;
  const guardar = async () => {
    setConflictos(null);
    const r = await m.ejecutar(async (k) => {
      try {
        return await enviar(
          'PATCH',
          `/admin/encuentros/${e.id}/programacion`,
          { sedeId, inicioLima: inicio, duracionMin: 60, motivo: motivo || 'Programación' },
          Cualquiera,
          k,
        );
      } catch (err) {
        if (err instanceof ErrorApi && err.codigo === 'conflictos')
          setConflictos(
            'Choca con otro encuentro (misma sede, misma escuela o sin descanso de 60 min).',
          );
        throw err;
      }
    });
    if (r) alCambiar();
  };
  return (
    <li className="grid gap-2 rounded-lg border border-borde bg-white p-3 text-sm lg:grid-cols-[1fr_auto] lg:items-center">
      <div>
        <p className="font-semibold">
          {e.local.nombre} <span className="text-grafito/70">vs</span> {e.visitante.nombre}
        </p>
        <p className="text-xs text-grafito/70">
          {e.grupo} · Fecha {e.ronda} ·{' '}
          {e.inicio ? (
            <span className={e.estado === 'REPROGRAMADO' ? 'font-semibold text-dorado-texto' : ''}>
              {e.estado === 'REPROGRAMADO' && (
                <RefreshCw className="mr-1 inline size-3" aria-hidden="true" />
              )}
              {horaLima(e.inicio)} · {sedes.find((s) => s.id === e.sedeId)?.nombre}
            </span>
          ) : (
            'Sin programar'
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Sede"
          className={`${claseCampo} w-28`}
          value={sedeId}
          onChange={(x) => setSedeId(x.target.value)}
        >
          {sedes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </select>
        <input
          aria-label="Inicio (hora de Lima)"
          type="datetime-local"
          className={`${claseCampo} w-52`}
          value={inicio}
          onChange={(x) => setInicio(x.target.value)}
        />
        {reprogramar && (
          <input
            aria-label="Motivo de la reprogramación"
            placeholder="Motivo"
            className={`${claseCampo} w-40`}
            value={motivo}
            onChange={(x) => setMotivo(x.target.value)}
          />
        )}
        <Boton
          variante="secundario"
          ocupado={m.ocupado}
          disabled={!inicio || (reprogramar && motivo.trim().length < 3)}
          onClick={guardar}
        >
          {reprogramar ? 'Reprogramar' : 'Programar'}
        </Boton>
      </div>
      {(conflictos ?? m.error) && (
        <div className="lg:col-span-2">
          <MensajeError texto={conflictos ?? m.error} />
        </div>
      )}
    </li>
  );
}

function CompetenciaFixture({
  competenciaId,
  sedes,
}: {
  competenciaId: string;
  sedes: { id: string; nombre: string }[];
}) {
  const [v, setV] = useState(0);
  const fixture = useApi(`/admin/competencias/${competenciaId}/fixture`, FixtureSchema, v);
  if (fixture.tipo === 'cargando')
    return <p className="text-sm text-grafito/70">Cargando competencia…</p>;
  if (fixture.tipo === 'error') return <SinAcceso error={fixture.error} />;
  const fx = fixture.datos;
  const listaSedes = sedes;
  return (
    <>
      <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-titular text-xl font-bold uppercase">1. Equipos participantes</h2>
        <Participantes
          key={`${competenciaId}-${v}`}
          competenciaId={competenciaId}
          sorteada={fx.sorteo !== null}
          alCambiar={() => setV((x) => x + 1)}
        />
      </section>

      <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-titular text-xl font-bold uppercase">2. Sorteo de grupos</h2>
        {fx.sorteo ? (
          <div className="space-y-3">
            <p className="text-sm text-grafito/80">
              Sorteado el {horaLima(fx.sorteo.ejecutadoEn)} con la semilla{' '}
              <code className="rounded bg-gris px-1.5">{fx.sorteo.semilla}</code> (
              {fx.sorteo.algoritmo}).
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {fx.grupos.map((g) => (
                <div key={g.nombre} className="rounded-lg bg-gris p-3">
                  <p className="font-titular font-bold uppercase text-guindo">{g.nombre}</p>
                  <ul className="mt-1 text-sm">
                    {g.escuelas.map((e) => (
                      <li key={e.id}>{e.nombre}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <AnularSorteo competenciaId={competenciaId} alAnular={() => setV((x) => x + 1)} />
          </div>
        ) : (
          <Sorteo competenciaId={competenciaId} alSortear={() => setV((x) => x + 1)} />
        )}
      </section>

      {fx.encuentros.length > 0 && (
        <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
          <h2 className="mb-1 font-titular text-xl font-bold uppercase">3. Fixture y horarios</h2>
          <p className="mb-3 text-xs text-grafito/70">
            Hora de Lima. Se rechazan los choques de sede, de escuela o sin 60 min de descanso
            (RN-011).
          </p>
          <ol className="space-y-2">
            {fx.encuentros.map((e) => (
              <FilaEncuentro
                key={`${e.id}-${v}`}
                e={e}
                sedes={listaSedes}
                alCambiar={() => setV((x) => x + 1)}
              />
            ))}
          </ol>
        </section>
      )}

      <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-titular text-xl font-bold uppercase">4. Fase eliminatoria</h2>
        <LlaveCompetencia
          competenciaId={competenciaId}
          version={v}
          alCambiar={() => setV((x) => x + 1)}
        />
      </section>
    </>
  );
}

/** Sede con acciones de corrección: renombrar y eliminar (si no tiene partidos asignados). */
function FilaSede({
  sede,
  alCambiar,
}: {
  sede: { id: string; nombre: string };
  alCambiar: () => void;
}) {
  const m = useMutacion();
  const editar = async () => {
    const nombre = window.prompt('Nuevo nombre de la sede', sede.nombre)?.trim();
    if (!nombre || nombre === sede.nombre) return;
    if (
      await m.ejecutar((k) =>
        enviar(
          'PATCH',
          `/admin/sedes/${sede.id}`,
          { nombre, motivo: 'Corrección del nombre' },
          z.unknown(),
          k,
        ),
      )
    )
      alCambiar();
  };
  const eliminar = async () => {
    if (
      !window.confirm(
        `¿Eliminar la sede «${sede.nombre}»? Solo es posible si no tiene partidos ni series asignados.`,
      )
    )
      return;
    if (
      await m.ejecutar((k) =>
        enviar(
          'DELETE',
          `/admin/sedes/${sede.id}`,
          { motivo: 'Sede registrada por error' },
          z.unknown(),
          k,
        ),
      )
    )
      alCambiar();
  };
  return (
    <li className="inline-flex flex-wrap items-center gap-1 rounded-full bg-gris py-1 pl-3 pr-1">
      {sede.nombre}
      <button
        type="button"
        aria-label={`Editar ${sede.nombre}`}
        onClick={editar}
        className="grid size-8 place-items-center rounded-full hover:bg-white"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={`Eliminar ${sede.nombre}`}
        onClick={eliminar}
        className="grid size-8 place-items-center rounded-full text-envivo hover:bg-white"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
      </button>
      {m.error && (
        <span role="alert" className="basis-full px-1 text-xs text-envivo">
          {m.error}
        </span>
      )}
    </li>
  );
}

/** Anula el sorteo para repetirlo; queda auditado con la semilla anterior (RN-033). */
function AnularSorteo({
  competenciaId,
  alAnular,
}: {
  competenciaId: string;
  alAnular: () => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();
  const anular = async () => {
    if (
      await m.ejecutar((k) =>
        enviar('DELETE', `/admin/competencias/${competenciaId}/sorteo`, { motivo }, z.unknown(), k),
      )
    ) {
      setAbierto(false);
      setMotivo('');
      alAnular();
    }
  };
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-envivo px-3 text-sm font-semibold text-envivo hover:bg-envivo/5"
      >
        <RotateCcw className="size-4" aria-hidden="true" /> Anular sorteo
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-envivo/40 bg-envivo/5 p-3 text-sm">
      <p>
        Se eliminarán los <strong>grupos</strong> y los{' '}
        <strong>partidos de la fase de grupos</strong> (con su programación) para volver a sortear.
        La anulación queda en la auditoría con la semilla anterior. No es posible si ya hay
        resultados registrados.
      </p>
      <input
        className={`${claseCampo} max-w-md`}
        placeholder="Motivo (p. ej.: eran 8 grupos, no 2)"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Boton ocupado={m.ocupado} disabled={motivo.trim().length < 3} onClick={anular}>
          Confirmar anulación
        </Boton>
        <Boton variante="secundario" onClick={() => setAbierto(false)}>
          Cancelar
        </Boton>
      </div>
      <MensajeError texto={m.error} />
    </div>
  );
}

/** Sedes oficiales (PV-06): en producción no hay sedes de ejemplo y se registran aquí. */
function Sedes({
  sedes,
  alCrear,
}: {
  sedes: { id: string; nombre: string }[];
  alCrear: () => void;
}) {
  // El panel recuerda si se abrió: no debe cerrarse al recargar la lista tras agregar o corregir una sede.
  const [abierto, setAbierto] = useState(sedes.length === 0);
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const m = useMutacion();
  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        '/admin/sedes',
        { nombre, direccion: direccion.trim() || null, motivo: 'Sede oficial' },
        z.unknown(),
        k,
      ),
    );
    if (r) {
      setNombre('');
      setDireccion('');
      alCrear();
    }
  };
  return (
    <details
      className="rounded-lg border border-borde bg-white p-4 shadow-sm"
      open={abierto}
      onToggle={(e) => setAbierto(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-titular text-lg font-bold uppercase">
        Sedes ({sedes.length})
      </summary>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {sedes.length === 0 && (
          <li className="text-grafito/70">
            Aún no hay sedes: registra las sedes confirmadas para poder programar.
          </li>
        )}
        {sedes.map((s) => (
          <FilaSede key={s.id} sede={s} alCambiar={alCrear} />
        ))}
      </ul>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Campo etiqueta="Nombre de la sede">
          <input
            className={claseCampo}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej.: Coliseo de la Ciudad Universitaria"
          />
        </Campo>
        <Campo etiqueta="Dirección (opcional)">
          <input
            className={claseCampo}
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
          />
        </Campo>
        <Boton ocupado={m.ocupado} disabled={nombre.trim().length < 3} onClick={crear}>
          Agregar sede
        </Boton>
      </div>
      <MensajeError texto={m.error} />
    </details>
  );
}

export function ProgramacionAdmin() {
  const catalogo = useApi(`/admin/catalogo/${EDICION}`, CatalogoSchema);
  const [versionSedes, setVersionSedes] = useState(0);
  const sedes = useApi('/admin/sedes', ListaSedes, versionSedes);
  const [competenciaId, setCompetenciaId] = useState('');

  if (catalogo.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (catalogo.tipo === 'error') return <SinAcceso error={catalogo.error} />;
  const colectivas = catalogo.datos.disciplinas
    // Competencias por partidos: colectivas y frontón (mismo motor de grupos, fixture y llaves).
    .filter((d) => d.tipo === 'COLECTIVA' || d.tipoEncuentro === 'PARTIDO')
    .flatMap((d) =>
      d.competencias.map((c) => ({ id: c.id, texto: `${d.nombre} · ${RAMA[c.rama]}` })),
    );
  const listaSedes = sedes.tipo === 'listo' ? sedes.datos : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Competencia</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Programación
        </h1>
      </div>

      <Publicar />

      <Sedes sedes={listaSedes} alCrear={() => setVersionSedes((x) => x + 1)} />

      <Campo etiqueta="Competencia por partidos">
        <select
          className={`${claseCampo} max-w-md`}
          value={competenciaId}
          onChange={(e) => setCompetenciaId(e.target.value)}
        >
          <option value="">Elige una competencia…</option>
          {colectivas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.texto}
            </option>
          ))}
        </select>
      </Campo>

      {competenciaId && (
        <CompetenciaFixture key={competenciaId} competenciaId={competenciaId} sedes={listaSedes} />
      )}
    </div>
  );
}
