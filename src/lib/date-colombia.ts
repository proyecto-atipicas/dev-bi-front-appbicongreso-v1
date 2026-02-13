const ZONA_COLOMBIA = 'America/Bogota';

/**
 * Fecha de hoy en horario Colombia (YYYY-MM-DD) para usar en formularios.
 */
export function getFechaHoyColombia(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_COLOMBIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Formatea una fecha (ISO o YYYY-MM-DD) en horario Colombia para mostrar (DD/MM/YYYY).
 */
export function formatFechaColombia(s: string | null | undefined): string {
  if (!s || !s.trim()) return '—';
  const date = new Date(s.trim().length === 10 ? `${s.trim()}T12:00:00Z` : s.trim());
  if (Number.isNaN(date.getTime())) return s.slice(0, 10);
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA_COLOMBIA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}
