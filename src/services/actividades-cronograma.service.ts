import { api, handleApiError } from '@/lib/api';
import {
  ActividadCronograma,
  CreateActividadCronogramaRequest,
  UpdateActividadCronogramaRequest,
  TipoCronograma,
} from '@/types/actividad-cronograma';

const basePath = (tipo?: TipoCronograma | 'all') =>
  tipo === 'CLIENTE' ? '/actividades-cronograma-cliente' : '/actividades-cronograma';

export const actividadesCronogramaService = {
  /** tipo 'all' = una sola llamada a /actividades-cronograma?tipo=all para obtener INTERNO + CLIENTE (admin/consulta ven todas). */
  async getAll(componenteId?: number, tipo?: TipoCronograma | 'all'): Promise<ActividadCronograma[]> {
    try {
      const params = new URLSearchParams();
      if (componenteId != null) params.append('componenteId', componenteId.toString());
      if (tipo === 'all') params.append('tipo', 'all');
      const query = params.toString();
      const path = basePath(tipo);
      const url = query ? `${path}?${query}` : path;
      const response = await api.get<ActividadCronograma[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number, tipo?: TipoCronograma): Promise<ActividadCronograma> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      const response = await api.get<ActividadCronograma>(`${basePath(tipo)}/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateActividadCronogramaRequest, tipo?: TipoCronograma): Promise<ActividadCronograma> {
    try {
      const tipoCronograma = data.tipoCronograma ?? (tipo === 'CLIENTE' ? 'CLIENTE' : 'INTERNO');
      const payload = { ...data, tipoCronograma };
      const response = await api.post<ActividadCronograma>(basePath(tipo), payload);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateActividadCronogramaRequest, tipo?: TipoCronograma): Promise<ActividadCronograma> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      const response = await api.patch<ActividadCronograma>(`${basePath(tipo)}/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number, tipo?: TipoCronograma): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      await api.delete(`${basePath(tipo)}/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
