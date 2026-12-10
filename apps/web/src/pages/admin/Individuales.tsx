import { useState } from 'react';
import {
  CatalogoSchema,
  HojasPruebaSchema,
  ResultadoIndividualSchema,
  SedeSchema,
  type DatosIndividual,
  type HojaAdmin,
  type HojasPrueba,
  type ResultadoIndividual,
} from '@unsch/contracts';
import {
  ESTADOS_PARTICIPACION,
  METODOS_COMBATE,
  type EstadoParticipacion,
  type MetodoCombate,
  type TipoMarcaIndividual,
} from '@unsch/domain';
import { Minus, Plus, Send } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import {
  ETIQUETA_METODO,
  ETIQUETA_RONDA,
  FORMATO_MARCA,
  formatearMarca,
  parsearMarca,
  parsearViento,
} from '../../datos/marcas';
import { SinAcceso } from './SinAcceso';

const EDICION = 'ed-2027';
const Sedes = SedeSchema.array();
const Cualquiera = z.unknown();
const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const ESTADO_RES: Record<string, string> = {
  BORRADOR: 'Borrador',
  PENDIENTE: 'Pendiente de validación',
  RECHAZADO: 'Rechazado',
  PUBLICADO: 'Publicado',
  CORREGIDO: 'Corregido',
};

const hora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));

/** Resumen de una versión en una línea. */
export function resumen(
  r: ResultadoIndividual,
  tipo: TipoMarcaIndividual | null,
  nombres: Map<string, string>,
) {
  const d = r.datos;
  if (d.tipo === 'COMBATE')
    return `${d.rojo} – ${d.azul} · gana ${d.ganador === 'ROJO' ? 'rojo' : 'azul'} ${ETIQUETA_METODO[d.metodo]}`;
  return d.filas
    .filter((f) => f.posicion !== null)
    .slice(0, 3)
    .map(
      (f) =>
        `${f.posicion}. ${nombres.get(f.participanteId) ?? ''} ${formatearMarca(tipo, f.marca)}`,
    )
    .join(' · ');
}

function NuevaHoja({
  pruebaId,
  combate,
  alCrear,
}: {
  pruebaId: string;
  combate: boolean;
  alCrear: () => void;
}) {
  const sedes = useApi('/admin/sedes', Sedes);
  const [ronda, setRonda] = useState(combate ? 'UNICA' : 'SERIE');
  const [numero, setNumero] = useState(1);
  const [sedeId, setSedeId] = useState('');
  const [inicio, setInicio] = useState('');
  const m = useMutacion();
  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        `/admin/pruebas/${pruebaId}/hojas`,
        { ronda, numero, sedeId: sedeId || null, inicioLima: inicio || null, motivo: 'Nueva hoja' },
        Cualquiera,
        k,
      ),
    );
    if (r) {
      setNumero((n) => n + 1);
      alCrear();
    }
  };
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed border-borde bg-white p-4">
      <Campo etiqueta="Ronda">
        <select className={claseCampo} value={ronda} onChange={(e) => setRonda(e.target.value)}>
          {Object.entries(ETIQUETA_RONDA).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Número">
        <input
          type="number"
          min={1}
          max={99}
          className={`${claseCampo} w-20`}
          value={numero}
          onChange={(e) => setNumero(Number(e.target.value) || 1)}
        />
      </Campo>
      <Campo etiqueta="Sede (opcional)">
        <select className={claseCampo} value={sedeId} onChange={(e) => setSedeId(e.target.value)}>
          <option value="">Por confirmar</option>
          {sedes.tipo === 'listo' &&
            sedes.datos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
        </select>
      </Campo>
      <Campo etiqueta="Fecha y hora de Lima (opcional)">
        <input
          type="datetime-local"
          className={claseCampo}
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
        />
      </Campo>
      <Boton ocupado={m.ocupado} onClick={crear}>
        <span className="inline-flex items-center gap-1.5">
          <Plus className="size-4" aria-hidden="true" /> Crear {combate ? 'combate' : 'hoja'}
        </span>
      </Boton>
      <MensajeError texto={m.error} />
    </div>
  );
}

interface FilaEntrada {
  escuelaId: string;
  deportistaId: string;
}

function Entradas({
  h,
  datos,
  alGuardar,
}: {
  h: HojaAdmin;
  datos: HojasPrueba;
  alGuardar: () => void;
}) {
  const combate = datos.prueba.formato === 'COMBATE';
  const vacia = (): FilaEntrada => ({ escuelaId: '', deportistaId: '' });
  const [filas, setFilas] = useState<FilaEntrada[]>(() =>
    h.entradas.length
      ? h.entradas.map((e) => ({ escuelaId: e.escuelaId, deportistaId: '' }))
      : combate
        ? [vacia(), vacia()]
        : [vacia(), vacia(), vacia()],
  );
  const m = useMutacion();
  const cambiar = (i: number, p: Partial<FilaEntrada>) =>
    setFilas((f) => f.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const elegidos = new Set(filas.map((f) => f.deportistaId).filter(Boolean));
  const guardar = async () => {
    const entradas = filas
      .map((f, i) => ({
        escuelaId: f.escuelaId,
        carril: i + 1,
        deportistaId: f.deportistaId || null,
      }))
      .filter((e) => e.escuelaId);
    if (
      await m.ejecutar((k) =>
        enviar(
          'PUT',
          `/admin/hojas/${h.id}/entradas`,
          { entradas, motivo: 'Entradas de la hoja' },
          Cualquiera,
          k,
        ),
      )
    )
      alGuardar();
  };
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-grafito/70">
        Elige la escuela de cada {combate ? 'esquina' : 'carril'} y, si ya tiene inscritos
        aprobados, el deportista. Sin deportista se usa un participante demostrativo. El nombre solo
        se publica con consentimiento.
      </p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {filas.map((f, i) => {
          const inscritos = datos.inscritos.filter((x) => x.escuelaId === f.escuelaId);
          return (
            <fieldset key={i} className="space-y-1 rounded-lg bg-gris p-2">
              <legend className="px-1 text-xs font-semibold">
                {combate ? (i === 0 ? 'Rojo' : 'Azul') : `Carril ${i + 1}`}
              </legend>
              <select
                aria-label={`Escuela, ${combate ? (i === 0 ? 'rojo' : 'azul') : `carril ${i + 1}`}`}
                className={`${claseCampo} w-full`}
                value={f.escuelaId}
                onChange={(e) => cambiar(i, { escuelaId: e.target.value, deportistaId: '' })}
              >
                <option value="">— Escuela —</option>
                {datos.escuelas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
              {f.escuelaId && (
                <select
                  aria-label={`Deportista, ${combate ? (i === 0 ? 'rojo' : 'azul') : `carril ${i + 1}`}`}
                  className={`${claseCampo} w-full`}
                  value={f.deportistaId}
                  onChange={(e) => cambiar(i, { deportistaId: e.target.value })}
                >
                  <option value="">
                    {inscritos.length
                      ? 'Participante demostrativo'
                      : 'Sin inscritos aprobados (demostrativo)'}
                  </option>
                  {inscritos.map((x) => (
                    <option
                      key={x.deportistaId}
                      value={x.deportistaId}
                      disabled={elegidos.has(x.deportistaId) && f.deportistaId !== x.deportistaId}
                    >
                      {x.nombre}
                    </option>
                  ))}
                </select>
              )}
            </fieldset>
          );
        })}
      </div>
      {!combate && (
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Quitar carril"
            className="grid size-11 place-items-center rounded-lg border border-borde"
            onClick={() => setFilas((f) => (f.length > 1 ? f.slice(0, -1) : f))}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Agregar carril"
            className="grid size-11 place-items-center rounded-lg border border-borde"
            onClick={() => setFilas((f) => (f.length < 20 ? [...f, vacia()] : f))}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <MensajeError texto={m.error} />
      <Boton
        variante="secundario"
        ocupado={m.ocupado}
        disabled={filas.every((f) => !f.escuelaId)}
        onClick={guardar}
      >
        Guardar participantes
      </Boton>
    </div>
  );
}

interface FilaForm {
  estado: EstadoParticipacion;
  marca: string;
  intentos: string[];
  viento: string;
}

/** Convierte el formulario en los datos del contrato; lanza RangeError con un mensaje legible. */
function armarMarca(
  tipo: TipoMarcaIndividual,
  h: HojaAdmin,
  filas: FilaForm[],
  precision: string,
): DatosIndividual {
  return {
    tipo: 'MARCA',
    precision: tipo === 'TIEMPO' ? (precision as 'MANUAL' | 'ELECTRONICA') : null,
    entradas: h.entradas.map((e, i) => {
      const f = filas[i]!;
      const normal = f.estado === 'NORMAL';
      const intentos =
        tipo === 'DISTANCIA'
          ? f.intentos
              .filter((x) => x.trim())
              .map((x) => (x.trim().toUpperCase() === 'X' ? null : parsearMarca(tipo, x)))
          : [];
      return {
        participanteId: e.participanteId,
        estado: f.estado,
        marca: !normal || intentos.length ? null : parsearMarca(tipo, f.marca),
        ...(intentos.length ? { intentos: normal ? intentos : [] } : {}),
        vientoDecimas: parsearViento(f.viento),
      };
    }),
  };
}

function Registro({
  h,
  datos,
  alGuardar,
}: {
  h: HojaAdmin;
  datos: HojasPrueba;
  alGuardar: () => void;
}) {
  const tipo = datos.prueba.tipoMarca;
  const combate = datos.prueba.formato === 'COMBATE';
  const publicada = h.versiones.find((v) => v.estado === 'PUBLICADO');
  const [filas, setFilas] = useState<FilaForm[]>(() =>
    h.entradas.map(() => ({ estado: 'NORMAL', marca: '', intentos: ['', '', ''], viento: '' })),
  );
  const [precision, setPrecision] = useState('MANUAL');
  const [asaltos, setAsaltos] = useState<[number, number][]>([[0, 0]]);
  const [metodo, setMetodo] = useState('PUNTOS');
  const [ganador, setGanador] = useState('');
  const [motivo, setMotivo] = useState('');
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const m = useMutacion();
  const cambiar = (i: number, p: Partial<FilaForm>) =>
    setFilas((fs) => fs.map((f, k) => (k === i ? { ...f, ...p } : f)));

  const enviarResultado = async () => {
    let d: DatosIndividual;
    try {
      d = combate
        ? {
            tipo: 'COMBATE',
            asaltos,
            metodo: metodo as MetodoCombate,
            ganador: (ganador || null) as 'ROJO' | 'AZUL' | null,
          }
        : armarMarca(tipo!, h, filas, precision);
    } catch (e) {
      setErrorLocal(e instanceof Error ? e.message : 'Datos inválidos');
      return;
    }
    setErrorLocal(null);
    const r = await m.ejecutar((k) =>
      publicada
        ? enviar(
            'POST',
            `/admin/resultados-individuales/${publicada.id}/corregir`,
            { datos: d, motivo },
            ResultadoIndividualSchema,
            k,
          )
        : enviar(
            'POST',
            `/admin/hojas/${h.id}/resultados`,
            { datos: d, enviar: true },
            ResultadoIndividualSchema,
            k,
          ),
    );
    if (r) alGuardar();
  };

  if (!combate && !tipo)
    return (
      <p className="mt-2 text-xs text-envivo">
        La prueba no tiene tipo de marca individual: revísala en Catálogo.
      </p>
    );
  return (
    <div className="mt-3 space-y-3">
      {combate ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-end gap-2">
            {asaltos.map((a, i) => (
              <fieldset key={i} className="rounded-lg bg-gris p-2">
                <legend className="px-1 text-[11px] font-semibold text-grafito/70">
                  Asalto {i + 1}
                </legend>
                <div className="flex items-center gap-1">
                  {[0, 1].map((lado) => (
                    <input
                      key={lado}
                      aria-label={`${lado === 0 ? 'Rojo' : 'Azul'}, asalto ${i + 1}`}
                      type="number"
                      min={0}
                      className={`${claseCampo} w-16 text-center ${lado === 0 ? 'border-l-4 border-l-guindo' : 'border-l-4 border-l-blue-700'}`}
                      value={a[lado]}
                      onChange={(e) =>
                        setAsaltos((as) =>
                          as.map((x, k) =>
                            k === i
                              ? ((lado === 0
                                  ? [Number(e.target.value) || 0, x[1]]
                                  : [x[0], Number(e.target.value) || 0]) as [number, number])
                              : x,
                          ),
                        )
                      }
                    />
                  ))}
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              aria-label="Quitar asalto"
              className="grid size-11 place-items-center rounded-lg border border-borde"
              onClick={() => setAsaltos((as) => (as.length > 1 ? as.slice(0, -1) : as))}
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Agregar asalto"
              className="grid size-11 place-items-center rounded-lg border border-borde"
              onClick={() => setAsaltos((as) => (as.length < 9 ? [...as, [0, 0]] : as))}
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            <Campo etiqueta="Método">
              <select
                className={claseCampo}
                value={metodo}
                onChange={(e) => setMetodo(e.target.value)}
              >
                {METODOS_COMBATE.map((x) => (
                  <option key={x} value={x}>
                    {ETIQUETA_METODO[x]}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta={metodo === 'PUNTOS' ? 'Ganador (se calcula)' : 'Ganador'}>
              <select
                className={claseCampo}
                value={ganador}
                disabled={metodo === 'PUNTOS'}
                onChange={(e) => setGanador(e.target.value)}
              >
                <option value="">—</option>
                <option value="ROJO">Rojo · {h.entradas[0]?.etiqueta}</option>
                <option value="AZUL">Azul · {h.entradas[1]?.etiqueta}</option>
              </select>
            </Campo>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          {tipo === 'TIEMPO' && (
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold">
              Cronometraje
              <select
                className={`${claseCampo} w-40`}
                value={precision}
                onChange={(e) => setPrecision(e.target.value)}
              >
                <option value="MANUAL">Manual</option>
                <option value="ELECTRONICA">Electrónico</option>
              </select>
            </label>
          )}
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase text-grafito/70">
              <tr>
                <th className="py-1 pr-2">#</th>
                <th className="py-1 pr-2">Participante</th>
                <th className="py-1 pr-2">Estado</th>
                <th className="py-1 pr-2">
                  {tipo === 'DISTANCIA' ? 'Intentos (X = nulo)' : `Marca (${FORMATO_MARCA[tipo!]})`}
                </th>
                {tipo !== 'PUNTOS' && <th className="py-1">Viento</th>}
              </tr>
            </thead>
            <tbody>
              {h.entradas.map((e, i) => {
                const f = filas[i]!;
                const nombre = datos.escuelas.find((x) => x.id === e.escuelaId)?.nombre;
                return (
                  <tr key={e.participanteId} className="border-t border-borde">
                    <td className="py-1 pr-2 font-bold text-guindo">{e.carril}</td>
                    <td className="py-1 pr-2">
                      <span className="font-semibold">{nombre}</span>
                      <br />
                      <span className="text-xs text-grafito/70">{e.etiqueta}</span>
                    </td>
                    <td className="py-1 pr-2">
                      <select
                        aria-label={`Estado de ${nombre}`}
                        className={`${claseCampo} w-28`}
                        value={f.estado}
                        onChange={(x) =>
                          cambiar(i, { estado: x.target.value as EstadoParticipacion })
                        }
                      >
                        {ESTADOS_PARTICIPACION.map((s) => (
                          <option key={s} value={s}>
                            {s === 'NORMAL' ? 'Normal' : s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1 pr-2">
                      {tipo === 'DISTANCIA' ? (
                        <div className="flex gap-1">
                          {f.intentos.map((t, k) => (
                            <input
                              key={k}
                              aria-label={`Intento ${k + 1} de ${nombre}`}
                              disabled={f.estado !== 'NORMAL'}
                              className={`${claseCampo} w-20 text-center`}
                              value={t}
                              placeholder={`${k + 1}º`}
                              onChange={(x) =>
                                cambiar(i, {
                                  intentos: f.intentos.map((y, j) =>
                                    j === k ? x.target.value : y,
                                  ),
                                })
                              }
                            />
                          ))}
                          {f.intentos.length < 6 && (
                            <button
                              type="button"
                              aria-label="Agregar intento"
                              className="grid size-11 place-items-center rounded-lg border border-borde"
                              onClick={() => cambiar(i, { intentos: [...f.intentos, ''] })}
                            >
                              <Plus className="size-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <input
                          aria-label={`Marca de ${nombre}`}
                          disabled={f.estado !== 'NORMAL'}
                          className={`${claseCampo} w-32`}
                          value={f.marca}
                          placeholder={FORMATO_MARCA[tipo!]}
                          onChange={(x) => cambiar(i, { marca: x.target.value })}
                        />
                      )}
                    </td>
                    {tipo !== 'PUNTOS' && (
                      <td className="py-1">
                        <input
                          aria-label={`Viento de ${nombre}`}
                          className={`${claseCampo} w-20`}
                          value={f.viento}
                          placeholder="+1.2"
                          onChange={(x) => cambiar(i, { viento: x.target.value })}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {publicada && (
        <Campo etiqueta="Motivo de la corrección (obligatorio)">
          <input
            className={claseCampo}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
      )}
      <MensajeError texto={errorLocal ?? m.error} />
      <Boton
        ocupado={m.ocupado}
        disabled={Boolean(publicada) && motivo.trim().length < 3}
        onClick={enviarResultado}
      >
        <span className="inline-flex items-center gap-2">
          <Send className="size-4" aria-hidden="true" />{' '}
          {publicada ? 'Enviar corrección a validación' : 'Enviar a validación'}
        </span>
      </Boton>
    </div>
  );
}

function Hoja({
  h,
  datos,
  alCambiar,
}: {
  h: HojaAdmin;
  datos: HojasPrueba;
  alCambiar: () => void;
}) {
  const ultima = h.versiones.at(-1);
  const pendiente = ultima?.estado === 'PENDIENTE';
  const nombres = new Map(
    h.entradas.map((e) => [
      e.participanteId,
      datos.escuelas.find((x) => x.id === e.escuelaId)?.nombre ?? e.etiqueta,
    ]),
  );
  return (
    <li className="rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            {ETIQUETA_RONDA[h.ronda]} {h.numero}
          </p>
          <p className="text-xs text-grafito/70">
            {h.inicio ? hora(h.inicio) : 'Hora por confirmar'} · {h.entradas.length} participantes
          </p>
        </div>
        {ultima && (
          <span className="rounded-full bg-gris px-3 py-1 text-xs font-semibold">
            v{ultima.version} · {ESTADO_RES[ultima.estado] ?? ultima.estado} ·{' '}
            {resumen(ultima, datos.prueba.tipoMarca, nombres)}
          </span>
        )}
      </div>
      {h.versiones.length === 0 && (
        <Entradas key={h.entradas.length} h={h} datos={datos} alGuardar={alCambiar} />
      )}
      {h.entradas.length > 0 &&
        (pendiente ? (
          <p className="mt-2 text-xs text-grafito/70">
            Esperando validación por otra persona (RN-032).
          </p>
        ) : (
          <Registro key={h.versiones.length} h={h} datos={datos} alGuardar={alCambiar} />
        ))}
    </li>
  );
}

function Prueba({ pruebaId }: { pruebaId: string }) {
  const [v, setV] = useState(0);
  const datos = useApi(`/admin/pruebas/${pruebaId}/hojas`, HojasPruebaSchema, v);
  if (datos.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando hojas…</p>;
  if (datos.tipo === 'error') return <SinAcceso error={datos.error} />;
  const combate = datos.datos.prueba.formato === 'COMBATE';
  return (
    <div className="space-y-4">
      <NuevaHoja pruebaId={pruebaId} combate={combate} alCrear={() => setV((x) => x + 1)} />
      {datos.datos.hojas.length === 0 ? (
        <p className="text-sm text-grafito/70">
          Esta prueba aún no tiene {combate ? 'combates' : 'series ni finales'}.
        </p>
      ) : (
        <ol className="space-y-3">
          {datos.datos.hojas.map((h) => (
            <Hoja key={h.id} h={h} datos={datos.datos} alCambiar={() => setV((x) => x + 1)} />
          ))}
        </ol>
      )}
    </div>
  );
}

export function Individuales() {
  const catalogo = useApi(`/admin/catalogo/${EDICION}`, CatalogoSchema);
  const [compSel, setCompSel] = useState('');
  const [pruebaSel, setPruebaSel] = useState('');
  if (catalogo.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (catalogo.tipo === 'error') return <SinAcceso error={catalogo.error} />;
  const competencias = catalogo.datos.disciplinas
    .filter((d) => d.tipo === 'INDIVIDUAL' && d.tipoEncuentro !== 'PARTIDO')
    .flatMap((d) =>
      d.competencias.map((c) => ({
        ...c,
        texto: [d.nombre, RAMA[c.rama]].filter(Boolean).join(' · '),
      })),
    );
  const comp = competencias.find((c) => c.id === compSel);
  const pruebas = comp?.pruebas.filter((p) => p.activa && p.tipoMarca !== 'MARCADOR') ?? [];
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Resultados</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Individuales
        </h1>
        <p className="mt-1 text-sm text-grafito/75">
          Natación, atletismo, combate y ejecución. Las marcas se guardan como enteros y la
          clasificación se calcula sola. Quien registra no puede validar.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Campo etiqueta="Competencia">
          <select
            className={`${claseCampo} w-72`}
            value={compSel}
            onChange={(e) => {
              setCompSel(e.target.value);
              setPruebaSel('');
            }}
          >
            <option value="">Elige una competencia…</option>
            {competencias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.texto}
              </option>
            ))}
          </select>
        </Campo>
        {comp && (
          <Campo etiqueta="Prueba">
            <select
              className={`${claseCampo} w-72`}
              value={pruebaSel}
              onChange={(e) => setPruebaSel(e.target.value)}
            >
              <option value="">Elige una prueba…</option>
              {pruebas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </Campo>
        )}
      </div>
      {comp && pruebas.length === 0 && (
        <p className="rounded-lg border border-borde bg-white p-4 text-sm text-grafito/75">
          Esta competencia aún no tiene pruebas. Créalas en <strong>Catálogo</strong> (por ejemplo
          «50 m libre» con marca TIEMPO, «Salto largo» con DISTANCIA o una categoría de peso con
          PUNTOS).
        </p>
      )}
      {pruebaSel && <Prueba key={pruebaSel} pruebaId={pruebaSel} />}
    </div>
  );
}
