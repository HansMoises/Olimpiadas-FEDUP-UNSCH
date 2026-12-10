/** Logos oficiales sobre placa blanca, tamaño «09 v2» (más protagonistas). */
export function Logos({ tamano = 'md' }: { tamano?: 'md' | 'lg' }) {
  const alto = tamano === 'lg' ? 'h-16' : 'h-11';
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white px-2 py-1 shadow-sm ring-1 ring-dorado/40">
      <img
        src="/logos/unsch.png"
        alt="Escudo de la UNSCH"
        width={179}
        height={240}
        className={`${alto} w-auto`}
      />
      <span className="h-8 w-px bg-borde" aria-hidden="true" />
      <img
        src="/logos/fedup-unsch.png"
        alt="Logo de FEDUP UNSCH"
        width={285}
        height={124}
        className={`${tamano === 'lg' ? 'h-12' : 'h-8'} w-auto`}
      />
    </div>
  );
}
