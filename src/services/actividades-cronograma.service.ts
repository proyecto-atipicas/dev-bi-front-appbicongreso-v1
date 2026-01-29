import { api } from '@/lib/api';
import {
  ActividadCronograma,
  CreateActividadCronogramaRequest,
  UpdateActividadCronogramaRequest,
} from '@/types/actividad-cronograma';

export const actividadesCronogramaService = {
  async getAll(componenteId?: number): Promise<ActividadCronograma[]> {
    const params = new URLSearchParams();
    if (componenteId != null) params.append('componenteId', componenteId.toString());
    const query = params.toString();
    const url = query ? `/actividades-cronograma?${query}` : '/actividades-cronograma';
    const response = await api.get<ActividadCronograma[]>(url);
    return response.data;
  },

  async getById(id: number): Promise<ActividadCronograma> {
    const response = await api.get<ActividadCronograma>(`/actividades-cronograma/${id}`);
    return response.data;
  },

  async create(data: CreateActividadCronogramaRequest): Promise<ActividadCronograma> {
    const response = await api.post<ActividadCronograma>('/actividades-cronograma', data);
    return response.data;
  },

  async update(id: number, data: UpdateActividadCronogramaRequest): Promise<ActividadCronograma> {
    const response = await api.patch<ActividadCronograma>(`/actividades-cronograma/${id}`, data);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/actividades-cronograma/${id}`);
  },
};
