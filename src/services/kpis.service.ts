import { api, handleApiError } from '@/lib/api';
import { KPI, CreateKPIRequest, UpdateKPIRequest } from '@/types/kpi';

export interface KPIsPageResult {
  data: KPI[];
  total: number;
  page: number;
  limit: number;
}

export const kpisService = {
  async getAll(): Promise<KPI[]> {
    try {
      const response = await api.get<KPI[]>('/kpis');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<KPIsPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<KPIsPageResult>('/kpis', { params: { page, limit } });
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

  async getById(id: number): Promise<KPI> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de KPI inválido');
      }
      const response = await api.get<KPI>(`/kpis/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(kpiData: CreateKPIRequest): Promise<KPI> {
    try {
      if (!kpiData.kpiNombre || !kpiData.componenteId) {
        throw new Error('Datos incompletos para crear el KPI');
      }
      const response = await api.post<KPI>('/kpis', kpiData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, kpiData: UpdateKPIRequest): Promise<KPI> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de KPI inválido');
      }
      const response = await api.patch<KPI>(`/kpis/${id}`, kpiData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de KPI inválido');
      }
      await api.delete(`/kpis/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async toggleActive(id: number): Promise<KPI> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de KPI inválido');
      }
      const response = await api.patch<KPI>(`/kpis/${id}/toggle-active`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
