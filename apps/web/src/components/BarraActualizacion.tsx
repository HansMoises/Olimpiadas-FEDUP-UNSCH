import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { actualizarInstantanea, type EstadoInstantanea } from '../api/instantanea';
import { haceCuanto } from '../api/sondeo';

/** Frescura de los datos públicos (HU-001 CA2/CA3): antigüedad, botón «Actualizar» y aviso sin conexión. */
export function BarraActualizacion({ estado }: { estado: EstadoInstantanea }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  if (estado.tipo !== 'listo') return null;
  const { desactualizado, desdeCopiaLocal, verificadoEn, datos } = estado;
  return (
    <div
      role="status"
      className={`mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-sm ${
        desactualizado
          ? 'bg-alerta/15 text-grafito'
          : 'border border-borde bg-white text-grafito/80'
      }`}
    >
      <span className="inline-flex items-center gap-2">
        {desactualizado ? (
          <>
            <WifiOff className="size-4 text-dorado-texto" aria-hidden="true" />
            <strong>Sin conexión:</strong> se muestran los últimos datos descargados (versión{' '}
            {datos.version}, {haceCuanto(verificadoEn, ahora)}).
          </>
        ) : (
          <>
            <span
              className={`size-2 rounded-full ${desdeCopiaLocal ? 'bg-alerta' : 'animate-pulse bg-exito'}`}
              aria-hidden="true"
            />
            {desdeCopiaLocal
              ? 'Mostrando la copia guardada; verificando…'
              : `Actualizado ${haceCuanto(verificadoEn, ahora)}`}
            <span className="text-grafito/50">· versión {datos.version}</span>
          </>
        )}
      </span>
      <button
        type="button"
        onClick={() => {
          actualizarInstantanea();
          setAhora(Date.now());
        }}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 font-semibold text-guindo hover:bg-gris"
      >
        <RefreshCw className="size-4" aria-hidden="true" /> Actualizar
      </button>
    </div>
  );
}
