/** Trunca la IP antes de guardarla: IPv4 a /24, IPv6 a /48 (checklist de identidad). */
export function truncarIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  if (ip.includes('.')) {
    const partes = ip.split('.');
    return partes.length === 4 ? `${partes.slice(0, 3).join('.')}.0` : null;
  }
  const grupos = ip.split(':').filter(Boolean);
  return grupos.length >= 3 ? `${grupos.slice(0, 3).join(':')}::` : null;
}

/** SHA-256 en hexadecimal (huella de idempotencia). */
export async function sha256(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const hash = await crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Fecha civil en America/Lima (RN-036), formato AAAA-MM-DD. */
export function fechaLima(instante: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instante);
}

/** Quita las claves con valor `undefined` (los parches parciales no deben escribir NULL por accidente). */
export function sinIndefinidos<T extends object>(
  o: T,
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}
