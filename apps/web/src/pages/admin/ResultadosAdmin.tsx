import { useState } from 'react';
import {
  CatalogoSchema,
  FixtureSchema,
  ResultadoSchema,
  type EncuentroAdmin,
} from '@unsch/contracts';
import { calcularMarcador, type FormatoMarcador, type Parcial } from '@unsch/domain';
import { Minus, Plus, Send } from 'lucide-react';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const EDICION = 'ed-2027';
const Versiones = ResultadoSchema.array();
const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
/** Pista visual; el servidor decide con la regla versionada. */
const FORMATO: Record<string, FormatoMarcador> = {
  Vóley: 'SETS',
  Frontón: 'SETS',
  Básquetbol: 'PUNTOS',
};
const ETIQUETA: Record<FormatoMarcador, string> = {
  GOLES: 'Tiempo',
  PUNTOS: 'Cuarto',
  SETS: 'Set',
};
const INICIAL: Record<FormatoMarcador, Parcial[]> = {
  GOLES: [
    [0, 0],
    [0, 0],
  ],
  PUNTOS: [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ],
  SETS: [
    [0, 0],
    [0, 0],
    [0, 0],
  ],
};
const ESTADO: Record<string, string> = {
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

function vistaPrevia(formato: FormatoMarcador, parciales: Parcial[], eliminatoria: boolean) {
  try {
    const m = calcularMarcador(formato, parciales, eliminatoria || formato === 'GOLES');
    return { texto: `${m.local} – ${m.visitante}`, error: null, empate: m.ganador === 'EMPATE' };
  } catch (e) {
    return {
      texto: '—',
      error: e instanceof Error ? e.message : 'Marcador inválido',
      empate: false,
    };
  }
}

function Registro({ e, formato }: { e: EncuentroAdmin; formato: FormatoMarcador }) {
  const [v, setV] = useState(0);
  const versiones = useApi(`/admin/encuentros/${e.id}/resultados`, Versiones, v);
  const [parciales, setParciales] = useState<Parcial[]>(INICIAL[formato]);
  const [motivo, setMotivo] = useState('');
  const [desempate, setDesempate] = useState<[number, number]>([0, 0]);
  const eliminatoria = e.fase !== 'GRUPOS';
  const m = useMutacion();
  const ultima = versiones.tipo === 'listo' ? versiones.datos.at(-1) : undefined;
  const publicada =
    versiones.tipo === 'listo' ? versiones.datos.find((x) => x.estado === 'PUBLICADO') : undefined;
  const pendiente = ultima?.estado === 'PENDIENTE';
  const previa = vistaPrevia(formato, parciales, eliminatoria);
  const conDesempate = eliminatoria && previa.empate;
  const extra = conDesempate ? { desempate } : {};

  const cambiar = (i: number, lado: 0 | 1, valor: string) =>
    setParciales((ps) =>
      ps.map((p, k) =>
        k === i
          ? ((lado === 0 ? [Number(valor) || 0, p[1]] : [p[0], Number(valor) || 0]) as Parcial)
          : p,
      ),
    );

  const enviarResultado = async () => {
    const r = await m.ejecutar((k) =>
      publicada
        ? enviar(
            'POST',
            `/admin/resultados/${publicada.id}/corregir`,
            { parciales, motivo, ...extra },
            ResultadoSchema,
            k,
          )
        : enviar(
            'POST',
            `/admin/encuentros/${e.id}/resultados`,
            { parciales, enviar: true, ...extra },
            ResultadoSchema,
            k,
          ),
    );
    if (r) {
      setMotivo('');
      setV((x) => x + 1);
    }
  };

  return (
    <li className="rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">
            {e.local.nombre} <span className="text-grafito/50">vs</span> {e.visitante.nombre}
          </p>
          <p className="text-xs text-grafito/70">
            {e.grupo} · {e.inicio ? hora(e.inicio) : 'sin programar'}
          </p>
        </div>
        {ultima && (
          <span className="rounded-full bg-gris px-3 py-1 text-xs font-semibold">
            v{ultima.version} · {ESTADO[ultima.estado] ?? ultima.estado} · {ultima.marcadorLocal} –{' '}
            {ultima.marcadorVisitante}
          </span>
        )}
      </div>

      {!e.inicio ? (
        <p className="mt-2 text-xs text-dorado-texto">
          Programa el encuentro antes de registrar el resultado.
        </p>
      ) : pendiente ? (
        <p className="mt-2 text-xs text-grafito/70">
          Esperando validación por otra persona (RN-032).
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-end gap-2">
            {parciales.map((p, i) => (
              <fieldset key={i} className="rounded-lg bg-gris p-2">
                <legend className="px-1 text-[11px] font-semibold text-grafito/70">
                  {ETIQUETA[formato]} {i + 1}
                </legend>
                <div className="flex items-center gap-1">
                  <input
                    aria-label={`${e.local.nombre}, ${ETIQUETA[formato]} ${i + 1}`}
                    type="number"
                    min={0}
                    className={`${claseCampo} w-16 text-center`}
                    value={p[0]}
                    onChange={(x) => cambiar(i, 0, x.target.value)}
                  />
                  <span aria-hidden="true">–</span>
                  <input
                    aria-label={`${e.visitante.nombre}, ${ETIQUETA[formato]} ${i + 1}`}
                    type="number"
                    min={0}
                    className={`${claseCampo} w-16 text-center`}
                    value={p[1]}
                    onChange={(x) => cambiar(i, 1, x.target.value)}
                  />
                </div>
              </fieldset>
            ))}
            <div className="flex gap-1">
              <button
                type="button"
                aria-label="Quitar parcial"
                className="grid size-11 place-items-center rounded-lg border border-borde"
                onClick={() => setParciales((ps) => (ps.length > 1 ? ps.slice(0, -1) : ps))}
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Agregar parcial"
                className="grid size-11 place-items-center rounded-lg border border-borde"
                onClick={() => setParciales((ps) => (ps.length < 9 ? [...ps, [0, 0]] : ps))}
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p className="text-sm">
            Marcador final (calculado):{' '}
            <strong className="font-titular text-xl">{previa.texto}</strong>
            {previa.error && <span className="ml-2 text-xs text-envivo">{previa.error}</span>}
          </p>
          {conDesempate && (
            <fieldset className="rounded-lg border border-alerta/60 bg-alerta/10 p-3">
              <legend className="px-1 text-xs font-bold">Desempate (eliminatoria)</legend>
              <p className="mb-2 text-xs text-grafito/75">
                El partido terminó igualado: registra el desempate que indique el reglamento (por
                ejemplo, penales).
              </p>
              <div className="flex items-center gap-1">
                {([0, 1] as const).map((lado) => (
                  <input
                    key={lado}
                    aria-label={`Desempate de ${lado === 0 ? e.local.nombre : e.visitante.nombre}`}
                    type="number"
                    min={0}
                    className={`${claseCampo} w-16 text-center`}
                    value={desempate[lado]}
                    onChange={(x) =>
                      setDesempate((d) =>
                        lado === 0
                          ? [Number(x.target.value) || 0, d[1]]
                          : [d[0], Number(x.target.value) || 0],
                      )
                    }
                  />
                ))}
              </div>
            </fieldset>
          )}
          {publicada && (
            <Campo etiqueta="Motivo de la corrección (obligatorio)">
              <input
                className={claseCampo}
                value={motivo}
                onChange={(x) => setMotivo(x.target.value)}
              />
            </Campo>
          )}
          <MensajeError texto={m.error} />
          <Boton
            ocupado={m.ocupado}
            disabled={
              Boolean(previa.error) ||
              (conDesempate && desempate[0] === desempate[1]) ||
              (Boolean(publicada) && motivo.trim().length < 3)
            }
            onClick={enviarResultado}
          >
            <span className="inline-flex items-center gap-2">
              <Send className="size-4" aria-hidden="true" />{' '}
              {publicada ? 'Enviar corrección a validación' : 'Enviar a validación'}
            </span>
          </Boton>
        </div>
      )}
    </li>
  );
}

function ListaEncuentros({
  competenciaId,
  formato,
}: {
  competenciaId: string;
  formato: FormatoMarcador;
}) {
  const fx = useApi(`/admin/competencias/${competenciaId}/fixture`, FixtureSchema);
  if (fx.tipo === 'cargando')
    return <p className="text-sm text-grafito/70">Cargando encuentros…</p>;
  if (fx.tipo === 'error') return <SinAcceso error={fx.error} />;
  if (fx.datos.encuentros.length === 0)
    return (
      <p className="text-sm text-grafito/70">Esta competencia aún no tiene sorteo ni fixture.</p>
    );
  return (
    <ol className="space-y-3">
      {fx.datos.encuentros.map((e) => (
        <Registro key={e.id} e={e} formato={formato} />
      ))}
    </ol>
  );
}

export function ResultadosAdmin() {
  const catalogo = useApi(`/admin/catalogo/${EDICION}`, CatalogoSchema);
  const [sel, setSel] = useState('');
  if (catalogo.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (catalogo.tipo === 'error') return <SinAcceso error={catalogo.error} />;
  const opciones = catalogo.datos.disciplinas
    .filter((d) => d.tipo === 'COLECTIVA' || d.nombre === 'Frontón')
    .flatMap((d) =>
      d.competencias.map((c) => ({
        id: c.id,
        texto: `${d.nombre} · ${RAMA[c.rama]}`,
        formato: FORMATO[d.nombre] ?? 'GOLES',
      })),
    );
  const elegida = opciones.find((o) => o.id === sel);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Resultados</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Registro de resultados
        </h1>
        <p className="mt-1 text-sm text-grafito/75">
          El total se calcula a partir de los parciales. Quien registra no puede validar.
        </p>
      </div>
      <Campo etiqueta="Competencia">
        <select
          className={`${claseCampo} max-w-md`}
          value={sel}
          onChange={(e) => setSel(e.target.value)}
        >
          <option value="">Elige una competencia…</option>
          {opciones.map((o) => (
            <option key={o.id} value={o.id}>
              {o.texto}
            </option>
          ))}
        </select>
      </Campo>
      {elegida && (
        <ListaEncuentros key={elegida.id} competenciaId={elegida.id} formato={elegida.formato} />
      )}
    </div>
  );
}
