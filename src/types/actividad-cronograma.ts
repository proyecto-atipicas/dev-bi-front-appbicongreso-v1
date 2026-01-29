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
}

export interface CreateActividadCronogramaRequest {
  componenteId: number;
  actividad: string;
  fechaInicio: string;
  fechaFin: string;
  tipoEleccion: string;
  corteContractualId?: number | null;
  estadoActividadPlazo: string;
  estadoActividadEjecucion: string;
}

export interface UpdateActividadCronogramaRequest {
  componenteId?: number;
  actividad?: string;
  fechaInicio?: string;
  fechaFin?: string;
  tipoEleccion?: string;
  corteContractualId?: number | null;
  estadoActividadPlazo?: string;
  estadoActividadEjecucion?: string;
}
