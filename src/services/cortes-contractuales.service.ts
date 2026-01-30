import { api, handleApiError } from '@/lib/api';
import {
  CorteContractual,
  CreateCorteContractualRequest,
  UpdateCorteContractualRequest,
} from '@/types/corte-contractual';

export interface CortesContractualesPageResult {
  data: CorteContractual[];
  total: number;
  page: number;
  limit: number;
}

export const cortesContractualesService = {
  async getAll(): Promise<CorteContractual[]> {
    try {
      const response = await api.get<CorteContractual[]>('/cortes-contractuales');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<CortesContractualesPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<CortesContractualesPageResult>('/cortes-contractuales', { params: { page, limit } });
      const d = response.data;
      return {
        data: Array.isArray(d?.data) ? d.data : [],
        total: Number(d?.total ?? 0),
        page: Number(d?.page ?? page),
        limit: Number(d?.limit ?? limit),
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<CorteContractual> {
    try {
      if (!id || id <= 0) throw new Error('ID de corte contractual inválido');
      const response = await api.get<CorteContractual>(`/cortes-contractuales/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateCorteContractualRequest): Promise<CorteContractual> {
    try {
      if (!data.nombre?.trim()) throw new Error('El nombre es requerido');
      const response = await api.post<CorteContractual>('/cortes-contractuales', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateCorteContractualRequest): Promise<CorteContractual> {
    try {
      if (!id || id <= 0) throw new Error('ID de corte contractual inválido');
      const response = await api.patch<CorteContractual>(`/cortes-contractuales/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de corte contractual inválido');
      await api.delete(`/cortes-contractuales/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async toggleActive(id: number): Promise<CorteContractual> {
    try {
      if (!id || id <= 0) throw new Error('ID de corte contractual inválido');
      const response = await api.patch<CorteContractual>(`/cortes-contractuales/${id}/toggle-active`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
