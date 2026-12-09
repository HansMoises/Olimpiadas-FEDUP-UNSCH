/** Perú usa UTC−5 sin horario de verano desde 1994 (RN-036: se guarda UTC, se muestra en Lima). */
const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;

/** `AAAA-MM-DDTHH:mm` en hora de Lima → ISO 8601 en UTC. */
export function limaAUtc(local: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) throw new RangeError(`Hora local inválida: "${local}"`);
  const [, a, mes, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const ms = Date.UTC(a, mes - 1, d, h, mi);
  const comprobacion = new Date(ms);
  if (
    comprobacion.getUTCMonth() !== mes - 1 ||
    comprobacion.getUTCDate() !== d ||
    h > 23 ||
    mi > 59
  ) {
    throw new RangeError(`Fecha inexistente: "${local}"`);
  }
  return new Date(ms + DESFASE_LIMA_MS).toISOString();
}

/** ISO UTC → `AAAA-MM-DD` del calendario de Lima. */
export function utcAFechaLima(iso: string): string {
  return new Date(Date.parse(iso) - DESFASE_LIMA_MS).toISOString().slice(0, 10);
}
