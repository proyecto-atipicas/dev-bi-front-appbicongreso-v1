export interface ReporteKPI {
  id: number;
  kpiId: number;
  valor: number;
  fecha: string;
  observaciones?: string;
  usuarioId: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReporteKPIRequest {
  kpiId: number;
  valor: number;
  fecha: string;
  observaciones?: string;
}

export interface UpdateReporteKPIRequest {
  valor?: number;
  fecha?: string;
  observaciones?: string;
}

export interface EstadisticasKPI {
  promedio: number;
  minimo: number;
  maximo: number;
  totalReportes: number;
  ultimoValor: number | null;
}
