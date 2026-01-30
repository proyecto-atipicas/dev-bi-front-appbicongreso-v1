import { api, handleApiError } from '@/lib/api';
import { ReporteAvance, CreateReporteAvanceRequest } from '@/types/reporte-avance';

export const reportesAvanceService = {
  async create(data: CreateReporteAvanceRequest): Promise<ReporteAvance> {
    try {
      const response = await api.post<ReporteAvance>('/reportes-avance', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getByActividadId(actividadCronogramaId: number): Promise<ReporteAvance[]> {
    try {
      const response = await api.get<ReporteAvance[]>(`/reportes-avance/actividad/${actividadCronogramaId}`);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
