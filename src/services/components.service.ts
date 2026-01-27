import { api, handleApiError } from '@/lib/api';
import { Component, CreateComponentRequest, UpdateComponentRequest } from '@/types/component';

export const componentsService = {
  async getAll(): Promise<Component[]> {
    try {
      const response = await api.get<Component[]>('/components');
      return response.data || [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<Component> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      const response = await api.get<Component>(`/components/${id}`);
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
      const response = await api.post<Component>('/components', componentData);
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
      const response = await api.patch<Component>(`/components/${id}`, componentData);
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
      await api.delete(`/components/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async toggleActive(id: number): Promise<Component> {
    try {
      if (!id || id <= 0) {
        throw new Error('ID de componente inválido');
      }
      const response = await api.patch<Component>(`/components/${id}/toggle-active`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
