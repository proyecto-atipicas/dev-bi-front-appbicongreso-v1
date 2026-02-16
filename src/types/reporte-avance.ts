export interface ReporteAvance {
  id: number;
  actividadCronogramaId: number;
  fechaRegistro: string;
  fechaInicioReal: string | null;
  fechaEjecucionReal: string | null;
  evidenciaRecibida: boolean;
  evidenciaUrl: string | null;
  fechaRecepcionEvidencia: string | null;
  fechaEvidenciaFinalizada: string | null;
  observacionesHallazgos: string | null;
  tramitadaPorUsuarioId: number | null;
  tramitadaPorNombre: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReporteAvanceRequest {
  actividadCronogramaId: number;
  fechaRegistro: string;
  fechaInicioReal?: string;
  fechaEjecucionReal?: string;
  evidenciaRecibida?: boolean;
  evidenciaUrl?: string;
  fechaRecepcionEvidencia?: string;
  fechaEvidenciaFinalizada?: string;
  observacionesHallazgos?: string | null;
  tramitadaPorUsuarioId?: number | null;
}
