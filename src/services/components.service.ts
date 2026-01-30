import { api, handleApiError } from '@/lib/api';
import { Component, CreateComponentRequest, UpdateComponentRequest } from '@/types/component';

export interface ComponentsPageResult {
  data: Component[];
  total: number;
  page: number;
  limit: number;
}

export const componentsService = {
  async getAll(): Promise<Component[]> {
    try {
      const response = await api.get<Component[]>('/componentes');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(page: number, limit: number): Promise<ComponentsPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<ComponentsPageResult>('/componentes', { params: { page, limit } });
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

  async getById(id: number): Promise<Component> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      const response = await api.get<Component>(`/componentes/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(componentData: CreateComponentRequest): Promise<Component> {
    try {
      if (!componentData.nombre || !componentData.tipo) {
        throw new Error('Datos incompletos para crear el componente');
      }
      const response = await api.post<Component>('/componentes', componentData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, componentData: UpdateComponentRequest): Promise<Component> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      const response = await api.patch<Component>(`/componentes/${id}`, componentData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      await api.delete(`/componentes/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async toggleActive(id: number): Promise<Component> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      const response = await api.patch<Component>(`/componentes/${id}/toggle-active`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
