// Utilidades de formateo — formato Colombia (es-CO) en fechas
const LOCALE_CO = 'es-CO';

/**
 * Formatea una fecha "solo día" (YYYY-MM-DD o ISO) como fecha local sin cambio de zona.
 * Evita el desfase de un día al usar new Date(iso).toLocaleDateString() en zonas UTC-X.
 * Formato Colombia (es-CO).
 * @param fechaStr - "YYYY-MM-DD" o "YYYY-MM-DDTHH:mm:ss.sssZ"
 * @param short - si true devuelve "27 ene", si false "27 ene 2025"
 */
export function formatSoloFecha(fechaStr: string, short = false): string {
  const dateOnly = typeof fechaStr === 'string' ? fechaStr.slice(0, 10) : '';
  if (!dateOnly || dateOnly.length < 10) return '';
  const [y, m, d] = dateOnly.split('-').map(Number);
  const d2 = new Date(y, m - 1, d);
  return short
    ? d2.toLocaleDateString(LOCALE_CO, { month: 'short', day: 'numeric' })
    : d2.toLocaleDateString(LOCALE_CO, { year: 'numeric', month: 'short', day: 'numeric' });
}

/**
 * Formatea una fecha para mostrar como año-mes-día (YYYY-MM-DD).
 * Acepta "YYYY-MM-DD" o ISO; devuelve siempre YYYY-MM-DD.
 */
export function formatFechaAnioMesDia(fechaStr: string): string {
  return typeof fechaStr === 'string' ? fechaStr.slice(0, 10) : '';
}

/**
 * Formatea una fecha para mostrar como día/mes/año (DD/MM/YYYY).
 * Acepta "YYYY-MM-DD", ISO o Date; devuelve ej. "28/01/2026".
 */
export function formatFechaDiaMesAnio(fecha: string | Date): string {
  let y = 0; let m = 0; let d = 0;
  if (fecha instanceof Date) {
    if (Number.isNaN(fecha.getTime())) return '';
    y = fecha.getFullYear();
    m = fecha.getMonth() + 1;
    d = fecha.getDate();
  } else {
    const str = typeof fecha === 'string' ? fecha.slice(0, 10) : '';
    if (!str || str.length < 10 || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return '';
    const parts = str.split('-').map(Number);
    y = parts[0]; m = parts[1]; d = parts[2];
  }
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${dd}/${mm}/${y}`;
}

/** Obtiene solo la parte YYYY-MM-DD de una fecha (string o ISO) para inputs type="date" */
export function fechaToInputValue(fechaStr: string): string {
  return typeof fechaStr === 'string' ? fechaStr.slice(0, 10) : '';
}

/** Fecha en formato Colombia (DD/MM/YYYY). Acepta ISO o Date. */
export function formatDate(date: string | Date): string {
  if (!date) return '';
  const str = typeof date === 'string' ? date.slice(0, 10) : '';
  if (typeof date === 'string' && str && /^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return formatFechaDiaMesAnio(date);
  }
  const d = typeof date === 'string' ? new Date(date) : date;
  if (d instanceof Date && Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(LOCALE_CO, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

/** Fecha y hora en formato Colombia (DD/MM/YYYY, HH:mm). */
export function formatDateTime(date: string | Date): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (d instanceof Date && Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(LOCALE_CO, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(value: number, decimals: number = 2): string {
  return value.toFixed(decimals);
}

export function formatCurrency(value: number, currency: string = 'COP'): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
  }).format(value);
}

export function formatPercentage(value: number, decimals: number = 2): string {
  return `${value.toFixed(decimals)}%`;
}
