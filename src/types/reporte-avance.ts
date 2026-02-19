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
  /** Aprobación de la evidencia. Solo Admin/Super pueden marcar; si un Agente modifica, el backend la pone en false. */
  evidenciaAprobada?: boolean;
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
  /** Solo Admin/Super pueden enviar true; si guarda un Agente, el backend fuerza false. */
  evidenciaAprobada?: boolean;
}
