import { api, handleApiError } from '@/lib/api';
import {
  SedeNovedad,
  GetSedeNovedadesParams,
  CreateSedeNovedadRequest,
  UpdateSedeNovedadRequest,
} from '@/types/sede-novedad';

export const sedesNovedadesService = {
  async getAll(params?: GetSedeNovedadesParams): Promise<SedeNovedad[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.fechaDesde) searchParams.set('fechaDesde', params.fechaDesde);
      if (params?.fechaHasta) searchParams.set('fechaHasta', params.fechaHasta);
      if (params?.codigoDepartamento?.trim()) searchParams.set('codigoDepartamento', params.codigoDepartamento.trim());
      if (params?.documento?.trim()) searchParams.set('documento', params.documento.trim());
      const query = searchParams.toString();
      const url = query ? `/sedes-novedades?${query}` : '/sedes-novedades';
      const response = await api.get<SedeNovedad[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<SedeNovedad> {
    try {
      if (!id || id <= 0) throw new Error('ID de novedad de sede inválido');
      const response = await api.get<SedeNovedad>(`/sedes-novedades/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateSedeNovedadRequest): Promise<SedeNovedad> {
    try {
      if (!data.fecha?.trim()) throw new Error('La fecha es requerida');
      if (!data.nombreColaborador?.trim()) throw new Error('El nombre del colaborador es requerido');
      if (!data.documentoIdentidad?.trim()) throw new Error('El documento de identidad es requerido');
      if (!data.codigoDepartamento?.trim()) throw new Error('El código de departamento es requerido');
      if (!data.conexElectrica?.trim()) throw new Error('Conexión eléctrica es requerida');
      if (!data.conexInternet?.trim()) throw new Error('Conexión internet es requerida');
      if (!data.conexEquipo?.trim()) throw new Error('Conexión equipo es requerida');
      if (!data.conexAcceso?.trim()) throw new Error('Conexión acceso es requerida');
      const response = await api.post<SedeNovedad>('/sedes-novedades', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateSedeNovedadRequest): Promise<SedeNovedad> {
    try {
      if (!id || id <= 0) throw new Error('ID de novedad de sede inválido');
      const response = await api.patch<SedeNovedad>(`/sedes-novedades/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de novedad de sede inválido');
      await api.delete(`/sedes-novedades/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
