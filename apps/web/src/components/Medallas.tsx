import type { BloquesClasificacion } from '@unsch/contracts';

type Fila = BloquesClasificacion['medallero'][number];

export const COLOR_MEDALLA = ['bg-oro', 'bg-plata', 'bg-bronce'] as const;

/** Círculo de medalla con texto accesible (no depende solo del color). */
export function Medalla({ posicion, etiqueta }: { posicion: number; etiqueta?: string }) {
  const nombre = ['Oro', 'Plata', 'Bronce'][posicion - 1];
  if (!nombre)
    return (
      <span className="inline-grid size-7 place-items-center rounded-full bg-gris text-xs font-bold">
        {posicion}
      </span>
    );
  return (
    <span
      className={`inline-grid size-7 place-items-center rounded-full text-xs font-bold text-grafito ring-2 ring-white ${COLOR_MEDALLA[posicion - 1]}`}
      title={etiqueta ?? nombre}
    >
      <span aria-hidden="true">{posicion}</span>
      <span className="sr-only">{etiqueta ?? nombre}</span>
    </span>
  );
}

export function TablaMedallero({ filas, nombre }: { filas: Fila[]; nombre: Map<string, string> }) {
  if (filas.length === 0)
    return <p className="text-sm text-grafito/70">Aún no hay medallas publicadas.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-sm">
        <thead className="bg-grafito text-[11px] uppercase text-white">
          <tr>
            <th className="px-3 py-2 text-left">#</th>
            <th className="px-3 py-2 text-left">Escuela</th>
            <th className="px-2 py-2 text-center">Oro</th>
            <th className="px-2 py-2 text-center">Plata</th>
            <th className="px-2 py-2 text-center">Bronce</th>
            <th className="px-2 py-2 text-center">Total</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {filas.map((f, i) => (
            <tr key={f.escuelaId} className={i % 2 ? 'bg-gris' : ''}>
              <td className="px-3 py-2 font-bold text-guindo">{f.posicion}</td>
              <td className="px-3 py-2 font-medium">{nombre.get(f.escuelaId) ?? f.escuelaId}</td>
              <td className="px-2 py-2 text-center font-bold">{f.oro}</td>
              <td className="px-2 py-2 text-center">{f.plata}</td>
              <td className="px-2 py-2 text-center">{f.bronce}</td>
              <td className="px-2 py-2 text-center font-bold">{f.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
