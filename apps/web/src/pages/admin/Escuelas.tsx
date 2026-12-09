import { useState } from 'react';
import { EscuelaSchema, type Escuela } from '@unsch/contracts';
import { BadgeCheck, CircleDashed } from 'lucide-react';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const ListaEscuelas = EscuelaSchema.array();

function Origen({ origen }: { origen: Escuela['origen'] }) {
  return origen === 'OFICIAL' ? (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-exito">
      <BadgeCheck className="size-4" aria-hidden="true" /> Oficial
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-dorado-texto">
      <CircleDashed className="size-4" aria-hidden="true" /> Aportada · pendiente de validación
    </span>
  );
}

function FilaEscuela({ escuela, alCambiar }: { escuela: Escuela; alCambiar: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [abierta, setAbierta] = useState(false);
  const m = useMutacion();
  const validar = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'PATCH',
        `/admin/escuelas/${escuela.id}`,
        { origen: 'OFICIAL', motivo },
        EscuelaSchema,
        k,
      ),
    );
    if (r) alCambiar();
  };
  return (
    <tr className="align-top">
      <td className="px-4 py-3 font-medium">{escuela.nombre}</td>
      <td className="px-4 py-3 text-xs text-grafito/70">{escuela.codigo}</td>
      <td className="px-4 py-3">
        <Origen origen={escuela.origen} />
      </td>
      <td className="px-4 py-3 text-right">
        {escuela.origen === 'APORTADA' &&
          (abierta ? (
            <div className="ml-auto max-w-xs space-y-2 text-left">
              <input
                className={claseCampo}
                placeholder="Motivo (p. ej. «Validada con la resolución…»)"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
              <MensajeError texto={m.error} />
              <Boton ocupado={m.ocupado} disabled={motivo.trim().length < 3} onClick={validar}>
                Confirmar como oficial
              </Boton>
            </div>
          ) : (
            <Boton variante="secundario" onClick={() => setAbierta(true)}>
              Marcar oficial
            </Boton>
          ))}
      </td>
    </tr>
  );
}

export function Escuelas() {
  const [version, setVersion] = useState(0);
  const estado = useApi('/admin/escuelas', ListaEscuelas, version);
  const [nombre, setNombre] = useState('');
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();

  if (estado.tipo === 'cargando')
    return <p className="text-sm text-grafito/70">Cargando escuelas…</p>;
  if (estado.tipo === 'error') return <SinAcceso error={estado.error} />;
  const escuelas = estado.datos;
  const pendientes = escuelas.filter((e) => e.origen === 'APORTADA').length;

  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar('POST', '/admin/escuelas', { nombre, origen: 'APORTADA', motivo }, EscuelaSchema, k),
    );
    if (r) {
      setNombre('');
      setMotivo('');
      setVersion((v) => v + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Catálogo</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Escuelas profesionales
        </h1>
        <p className="mt-1 text-sm text-grafito/80">
          {escuelas.length} escuelas · {pendientes} pendientes de validación oficial (PV-10).
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-borde bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gris text-xs uppercase tracking-wider text-grafito/70">
            <tr>
              <th className="px-4 py-3">Escuela</th>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Origen</th>
              <th className="px-4 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {escuelas.map((e) => (
              <FilaEscuela key={e.id} escuela={e} alCambiar={() => setVersion((v) => v + 1)} />
            ))}
          </tbody>
        </table>
      </div>

      <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
        <h2 className="font-titular text-xl font-bold uppercase tracking-wide">Agregar escuela</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Campo etiqueta="Nombre">
            <input
              className={claseCampo}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </Campo>
          <Campo etiqueta="Motivo">
            <input
              className={claseCampo}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </Campo>
        </div>
        <div className="mt-3 space-y-2">
          <MensajeError texto={m.error} />
          <Boton
            ocupado={m.ocupado}
            disabled={nombre.trim().length < 3 || motivo.trim().length < 3}
            onClick={crear}
          >
            Agregar
          </Boton>
        </div>
      </section>
    </div>
  );
}
