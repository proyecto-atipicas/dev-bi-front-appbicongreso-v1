export type TipoCronograma = 'INTERNO' | 'CLIENTE';

export interface ActividadCronograma {
  id: number;
  componenteId: number;
  componenteNombre: string | null;
  actividad: string;
  fechaInicio: string;
  fechaFin: string;
  tipoEleccion: string;
  corteContractualId: number | null;
  corteContractualNombre: string | null;
  usuarioId: number;
  estadoActividadPlazo: string;
  estadoActividadEjecucion: string;
  createdAt: string;
  updatedAt: string;
  /** INTERNO = Cronograma interno, CLIENTE = Cronograma cliente */
  tipoCronograma?: TipoCronograma;
  /** Número de reportes de avance registrados para esta actividad (solo lectura, viene del backend). */
  cantidadReportes?: number;
  /** Datos del responsable asociado (solo lectura, viene del backend). */
  responsable?: { id: number; nombreCompleto: string } | null;
}

export interface CreateActividadCronogramaRequest {
  componenteId: number;
  actividad: string;
  fechaInicio: string;
  fechaFin: string;
  tipoEleccion: string;
  corteContractualId?: number | null;
  usuarioId: number;
  /** No enviar: el backend lo calcula según fechaFin (VENCIDO, VENCE HOY, CRÍTICO, ALERTA, PRONTO A VENCER, EN PLAZO). */
  estadoActividadPlazo?: string;
  estadoActividadEjecucion: string;
  tipoCronograma?: TipoCronograma;
}

export interface UpdateActividadCronogramaRequest {
  componenteId?: number;
  actividad?: string;
  fechaInicio?: string;
  fechaFin?: string;
  tipoEleccion?: string;
  corteContractualId?: number | null;
  usuarioId?: number;
  estadoActividadPlazo?: string;
  estadoActividadEjecucion?: string;
  tipoCronograma?: TipoCronograma;
}
