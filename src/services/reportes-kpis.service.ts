import { api } from '@/lib/api';
import { ReporteKPI, CreateReporteKPIRequest, UpdateReporteKPIRequest, EstadisticasKPI } from '@/types/reporte-kpi';

export const reportesKPIsService = {
  async getAll(kpiId?: number, usuarioId?: number): Promise<ReporteKPI[]> {
    const params = new URLSearchParams();
    if (kpiId) params.append('kpiId', kpiId.toString());
    if (usuarioId) params.append('usuarioId', usuarioId.toString());
    const query = params.toString();
    const url = query ? `/reportes-kpis?${query}` : '/reportes-kpis';
    const response = await api.get<ReporteKPI[]>(url);
    return response.data;
  },

  async getById(id: number): Promise<ReporteKPI> {
    const response = await api.get<ReporteKPI>(`/reportes-kpis/${id}`);
    return response.data;
  },

  async create(reporteData: CreateReporteKPIRequest): Promise<ReporteKPI> {
    const response = await api.post<ReporteKPI>('/reportes-kpis', reporteData);
    return response.data;
  },

  async update(id: number, reporteData: UpdateReporteKPIRequest): Promise<ReporteKPI> {
    const response = await api.patch<ReporteKPI>(`/reportes-kpis/${id}`, reporteData);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/reportes-kpis/${id}`);
  },

  async getEstadisticas(
    kpiId: number,
    fechaInicio?: string,
    fechaFin?: string,
  ): Promise<EstadisticasKPI> {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString();
    const url = query
      ? `/reportes-kpis/estadisticas/${kpiId}?${query}`
      : `/reportes-kpis/estadisticas/${kpiId}`;
    const response = await api.get<EstadisticasKPI>(url);
    return response.data;
  },

  async getReportesPorRango(
    kpiId: number,
    fechaInicio?: string,
    fechaFin?: string,
  ): Promise<ReporteKPI[]> {
    const params = new URLSearchParams();
    if (fechaInicio) params.append('fechaInicio', fechaInicio);
    if (fechaFin) params.append('fechaFin', fechaFin);
    const query = params.toString();
    const url = query
      ? `/reportes-kpis/rango/${kpiId}?${query}`
      : `/reportes-kpis/rango/${kpiId}`;
    const response = await api.get<ReporteKPI[]>(url);
    return response.data;
  },

  async getEstadisticasBatch(kpiIds: number[]): Promise<Record<number, EstadisticasKPI>> {
    const response = await api.post<Record<number, EstadisticasKPI>>(
      '/reportes-kpis/estadisticas/batch',
      { kpiIds },
    );
    return response.data;
  },
};
