import { useState } from 'react';
import { LlaveAdminSchema, type LlaveAdmin } from '@unsch/contracts';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { CuadroLlave } from '../../components/CuadroLlave';
import { SinAcceso } from './SinAcceso';
import { z } from 'zod';

const TAMANOS = [2, 4, 8, 16] as const;

function CrearLlave({ datos, alCrear }: { datos: LlaveAdmin; alCrear: () => void }) {
  const [tamano, setTamano] = useState<(typeof TAMANOS)[number]>(4);
  const [tercer, setTercer] = useState(false);
  const [cruces, setCruces] = useState<[string, string][]>(() =>
    Array.from({ length: 2 }, () => ['', '']),
  );
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();
  const cambiarTamano = (t: (typeof TAMANOS)[number]) => {
    setTamano(t);
    setCruces((cs) => Array.from({ length: t / 2 }, (_, i) => cs[i] ?? ['', '']));
  };
  const elegidos = new Set(cruces.flat().filter(Boolean));
  const crear = async () => {
    const primera = cruces.map(([l, v]) => ({ localId: l || null, visitanteId: v || null }));
    if (
      await m.ejecutar((k) =>
        enviar(
          'POST',
          `/admin/competencias/${datos.competenciaId}/llave`,
          { tamano, tercerPuesto: tercer, primera, motivo },
          LlaveAdminSchema,
          k,
        ),
      )
    )
      alCrear();
  };
  if (datos.equipos.length < 2) {
    return (
      <p className="text-sm text-grafito/70">Define primero los equipos participantes (paso 1).</p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-grafito/70">
        Elige los cruces de la primera ronda según el reglamento de FEDUP: el sistema no aplica una
        siembra automática. Deja un lado vacío para un pase directo. Revisa las tablas de grupo en
        el sitio público.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Campo etiqueta="Equipos en el cuadro">
          <select
            className={`${claseCampo} w-32`}
            value={tamano}
            onChange={(e) => cambiarTamano(Number(e.target.value) as (typeof TAMANOS)[number])}
          >
            {TAMANOS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Campo>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-guindo"
            checked={tercer}
            onChange={(e) => setTercer(e.target.checked)}
            disabled={tamano < 4}
          />
          Partido por el tercer puesto
        </label>
      </div>
      <ol className="space-y-2">
        {cruces.map((par, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="w-16 font-semibold text-guindo">Cruce {i + 1}</span>
            {([0, 1] as const).map((lado) => (
              <select
                key={lado}
                aria-label={`Cruce ${i + 1}, ${lado === 0 ? 'local' : 'visitante'}`}
                className={`${claseCampo} w-56`}
                value={par[lado]}
                onChange={(e) =>
                  setCruces((cs) =>
                    cs.map((c, k) =>
                      k === i
                        ? ((lado === 0 ? [e.target.value, c[1]] : [c[0], e.target.value]) as [
                            string,
                            string,
                          ])
                        : c,
                    ),
                  )
                }
              >
                <option value="">— (pase directo del rival)</option>
                {datos.equipos.map((eq) => (
                  <option
                    key={eq.id}
                    value={eq.id}
                    disabled={elegidos.has(eq.id) && par[lado] !== eq.id}
                  >
                    {eq.nombre}
                  </option>
                ))}
              </select>
            ))}
          </li>
        ))}
      </ol>
      <Campo etiqueta="Motivo">
        <input
          className={`${claseCampo} max-w-md`}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej.: Cruces según el reglamento de futsal"
        />
      </Campo>
      <MensajeError texto={m.error} />
      <Boton
        ocupado={m.ocupado}
        disabled={motivo.trim().length < 3 || elegidos.size < 2}
        onClick={crear}
      >
        Crear llave
      </Boton>
    </div>
  );
}

/** Paso 4 de Programación: fase eliminatoria de la competencia. */
export function LlaveCompetencia({
  competenciaId,
  version,
  alCambiar,
}: {
  competenciaId: string;
  version: number;
  alCambiar: () => void;
}) {
  const [v, setV] = useState(0);
  const datos = useApi(`/admin/competencias/${competenciaId}/llave`, LlaveAdminSchema, v + version);
  const m = useMutacion();
  if (datos.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando llave…</p>;
  if (datos.tipo === 'error') return <SinAcceso error={datos.error} />;
  const refrescar = () => {
    setV((x) => x + 1);
    alCambiar();
  };
  const l = datos.datos.llave;
  if (!l) return <CrearLlave datos={datos.datos} alCrear={refrescar} />;
  const nombre = new Map(datos.datos.equipos.map((e) => [e.id, e.nombre]));
  const porCruce = new Map(l.cruces.map((c) => [`${c.tipo}:${c.ronda}:${c.posicion}`, c]));
  const de = (c: { tipo: string; ronda: number; posicion: number }) =>
    porCruce.get(`${c.tipo}:${c.ronda}:${c.posicion}`);
  const anular = async () => {
    const motivo = window.prompt(
      'Se eliminarán la llave y sus partidos (con su programación) para volver a armarla. No es posible si algún partido ya tiene resultados. Motivo:',
    );
    if (!motivo || motivo.trim().length < 3) return;
    if (
      await m.ejecutar((k) =>
        enviar('DELETE', `/admin/competencias/${competenciaId}/llave`, { motivo }, z.unknown(), k),
      )
    )
      refrescar();
  };
  const sincronizar = async () => {
    if (
      await m.ejecutar((k) =>
        enviar(
          'POST',
          `/admin/competencias/${competenciaId}/llave/sincronizar`,
          {},
          LlaveAdminSchema,
          k,
        ),
      )
    )
      refrescar();
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-grafito/70">
        Los ganadores avanzan solos al validar cada resultado. Los partidos nuevos aparecen en el
        fixture para programarlos.
      </p>
      <CuadroLlave
        llave={l}
        nombre={nombre}
        marcador={(c) => de(c)?.encuentro?.marcador ?? null}
        conflicto={(c) => de(c)?.conflicto ?? null}
      />
      <MensajeError texto={m.error} />
      <div className="flex flex-wrap gap-2">
        <Boton variante="secundario" ocupado={m.ocupado} onClick={sincronizar}>
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="size-4" aria-hidden="true" /> Volver a sincronizar
          </span>
        </Boton>
        <button
          type="button"
          disabled={m.ocupado}
          onClick={anular}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-envivo px-3 text-sm font-semibold text-envivo hover:bg-envivo/5 disabled:opacity-50"
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Anular llave
        </button>
      </div>
    </div>
  );
}
