import { api, handleApiError } from '@/lib/api';
import {
  RegistroMedio,
  RegistrosMediosPageResult,
  CreateRegistroMedioRequest,
  UpdateRegistroMedioRequest,
} from '@/types/registro-medio';

export const registrosMediosService = {
  async getAll(): Promise<RegistroMedio[]> {
    try {
      const response = await api.get<RegistroMedio[]>('/registros-medios');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<RegistrosMediosPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<RegistrosMediosPageResult>('/registros-medios', {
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

  async getById(id: number): Promise<RegistroMedio> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      const response = await api.get<RegistroMedio>(`/registros-medios/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateRegistroMedioRequest): Promise<RegistroMedio> {
    try {
      const response = await api.post<RegistroMedio>('/registros-medios', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateRegistroMedioRequest): Promise<RegistroMedio> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      const response = await api.patch<RegistroMedio>(`/registros-medios/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID inválido');
      await api.delete(`/registros-medios/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
