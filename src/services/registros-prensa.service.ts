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
      // Ruta /all devuelve siempre array (igual que actividades)
      const response = await api.get<RegistroPrensa[] | { data?: RegistroPrensa[] }>('/registros-prensa/all');
      const raw = response.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: RegistroPrensa[] }).data)) {
        return (raw as { data: RegistroPrensa[] }).data;
      }
      return [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<RegistrosPrensaPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<RegistrosPrensaPageResult | RegistroPrensa[]>('/registros-prensa', {
        params: { page, limit },
      });
      const raw = response.data;
      // El interceptor puede dejar { data: [], total, page, limit } o en algunos casos el array directo
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { data?: RegistroPrensa[] })?.data)
          ? (raw as { data: RegistroPrensa[] }).data
          : [];
      const total = Array.isArray(raw) ? raw.length : Number((raw as { total?: number })?.total ?? 0);
      const pageNum = Array.isArray(raw) ? 1 : Number((raw as { page?: number })?.page ?? page);
      const limitNum = Array.isArray(raw) ? limit : Number((raw as { limit?: number })?.limit ?? limit);
      return {
        data: list,
        total,
        page: pageNum,
        limit: limitNum,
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
