import { FlaskConical } from 'lucide-react';

/** RN-026: todo dato ficticio se etiqueta de forma visible, con icono y texto. */
export function EtiquetaDemo({ claro = false }: { claro?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
        claro
          ? 'bg-white/15 text-dorado-suave ring-1 ring-white/25'
          : 'bg-gris text-dorado-texto ring-1 ring-borde'
      }`}
    >
      <FlaskConical className="size-3.5" aria-hidden="true" />
      Datos demostrativos
    </span>
  );
}
