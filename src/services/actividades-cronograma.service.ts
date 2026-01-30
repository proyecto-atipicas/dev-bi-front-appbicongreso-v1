import { api, handleApiError } from '@/lib/api';
import {
  ActividadCronograma,
  CreateActividadCronogramaRequest,
  UpdateActividadCronogramaRequest,
} from '@/types/actividad-cronograma';

export const actividadesCronogramaService = {
  async getAll(componenteId?: number): Promise<ActividadCronograma[]> {
    try {
      const params = new URLSearchParams();
      if (componenteId != null) params.append('componenteId', componenteId.toString());
      const query = params.toString();
      const url = query ? `/actividades-cronograma?${query}` : '/actividades-cronograma';
      const response = await api.get<ActividadCronograma[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<ActividadCronograma> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      const response = await api.get<ActividadCronograma>(`/actividades-cronograma/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateActividadCronogramaRequest): Promise<ActividadCronograma> {
    try {
      const response = await api.post<ActividadCronograma>('/actividades-cronograma', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateActividadCronogramaRequest): Promise<ActividadCronograma> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      const response = await api.patch<ActividadCronograma>(`/actividades-cronograma/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de actividad inválido');
      await api.delete(`/actividades-cronograma/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
