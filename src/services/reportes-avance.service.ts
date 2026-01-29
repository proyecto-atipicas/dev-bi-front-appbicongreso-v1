import { api } from '@/lib/api';
import { ReporteAvance, CreateReporteAvanceRequest } from '@/types/reporte-avance';

export const reportesAvanceService = {
  async create(data: CreateReporteAvanceRequest): Promise<ReporteAvance> {
    const response = await api.post<ReporteAvance>('/reportes-avance', data);
    return response.data;
  },

  async getByActividadId(actividadCronogramaId: number): Promise<ReporteAvance[]> {
    const response = await api.get<ReporteAvance[]>(`/reportes-avance/actividad/${actividadCronogramaId}`);
    return response.data;
  },
};
