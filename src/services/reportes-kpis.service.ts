import { api, handleApiError } from '@/lib/api';
import { ReporteKPI, CreateReporteKPIRequest, UpdateReporteKPIRequest, EstadisticasKPI } from '@/types/reporte-kpi';

export const reportesKPIsService = {
  async getAll(kpiId?: number, usuarioId?: number): Promise<ReporteKPI[]> {
    try {
      const params = new URLSearchParams();
      if (kpiId) params.append('kpiId', kpiId.toString());
      if (usuarioId) params.append('usuarioId', usuarioId.toString());
      const query = params.toString();
      const url = query ? `/reportes-kpis?${query}` : '/reportes-kpis';
      const response = await api.get<ReporteKPI[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<ReporteKPI> {
    try {
      if (!id || id <= 0) throw new Error('ID de reporte KPI inválido');
      const response = await api.get<ReporteKPI>(`/reportes-kpis/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(reporteData: CreateReporteKPIRequest): Promise<ReporteKPI> {
    try {
      const response = await api.post<ReporteKPI>('/reportes-kpis', reporteData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, reporteData: UpdateReporteKPIRequest): Promise<ReporteKPI> {
    try {
      if (!id || id <= 0) throw new Error('ID de reporte KPI inválido');
      const response = await api.patch<ReporteKPI>(`/reportes-kpis/${id}`, reporteData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de reporte KPI inválido');
      await api.delete(`/reportes-kpis/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getEstadisticas(
    kpiId: number,
    fechaInicio?: string,
    fechaFin?: string,
  ): Promise<EstadisticasKPI> {
    try {
      const params = new URLSearchParams();
      if (fechaInicio) params.append('fechaInicio', fechaInicio);
      if (fechaFin) params.append('fechaFin', fechaFin);
      const query = params.toString();
      const url = query
        ? `/reportes-kpis/estadisticas/${kpiId}?${query}`
        : `/reportes-kpis/estadisticas/${kpiId}`;
      const response = await api.get<EstadisticasKPI>(url);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getReportesPorRango(
    kpiId: number,
    fechaInicio?: string,
    fechaFin?: string,
  ): Promise<ReporteKPI[]> {
    try {
      const params = new URLSearchParams();
      if (fechaInicio) params.append('fechaInicio', fechaInicio);
      if (fechaFin) params.append('fechaFin', fechaFin);
      const query = params.toString();
      const url = query
        ? `/reportes-kpis/rango/${kpiId}?${query}`
        : `/reportes-kpis/rango/${kpiId}`;
      const response = await api.get<ReporteKPI[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getEstadisticasBatch(kpiIds: number[]): Promise<Record<number, EstadisticasKPI>> {
    try {
      const response = await api.post<Record<number, EstadisticasKPI>>(
        '/reportes-kpis/estadisticas/batch',
        { kpiIds },
      );
      return response.data ?? {};
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
