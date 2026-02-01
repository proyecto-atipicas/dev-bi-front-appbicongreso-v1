import { api, handleApiError } from '@/lib/api';
import {
  RegistroPrensa,
  RegistrosPrensaPageResult,
  CreateRegistroPrensaRequest,
  UpdateRegistroPrensaRequest,
} from '@/types/registro-prensa';

export const registrosPrensaService = {
  async getAll(): Promise<RegistroPrensa[]> {
    try {
      const response = await api.get<RegistroPrensa[]>('/registros-prensa');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<RegistrosPrensaPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<RegistrosPrensaPageResult>('/registros-prensa', {
        params: { page, limit },
      });
      const data = response.data;
      return {
        data: Array.isArray(data?.data) ? data.data : [],
        total: Number(data?.total ?? 0),
        page: Number(data?.page ?? page),
        limit: Number(data?.limit ?? limit),
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<RegistroPrensa> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      const response = await api.get<RegistroPrensa>(`/registros-prensa/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateRegistroPrensaRequest): Promise<RegistroPrensa> {
    try {
      const response = await api.post<RegistroPrensa>('/registros-prensa', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateRegistroPrensaRequest): Promise<RegistroPrensa> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      const response = await api.patch<RegistroPrensa>(`/registros-prensa/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      await api.delete(`/registros-prensa/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
