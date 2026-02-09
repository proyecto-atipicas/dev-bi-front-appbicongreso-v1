/**
 * Calcula el estado de actividad (plazo) según la fecha de fin y hoy.
 * Debe coincidir con la lógica del backend (se recalcula cada día).
 * - fecha_fin < hoy → VENCIDO
 * - fecha_fin = hoy → VENCE HOY
 * - fecha_fin - hoy = 1 → CRÍTICO
 * - fecha_fin - hoy <= 3 → ALERTA
 * - fecha_fin - hoy <= 7 → PRONTO A VENCER
 * - fecha_fin - hoy > 7 → EN PLAZO
 */
export function calcularEstadoActividadPlazo(fechaFin: string | Date): string {
  const fin = typeof fechaFin === 'string' ? new Date(fechaFin + 'T12:00:00.000Z') : new Date(fechaFin);
  const today = new Date();
  const finDay = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate());
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffMs = finDay.getTime() - todayDay.getTime();
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));

  if (diffDays < 0) return 'VENCIDO';
  if (diffDays === 0) return 'VENCE HOY';
  if (diffDays === 1) return 'CRÍTICO';
  if (diffDays <= 3) return 'ALERTA';
  if (diffDays <= 7) return 'PRONTO A VENCER';
  return 'EN PLAZO';
}
