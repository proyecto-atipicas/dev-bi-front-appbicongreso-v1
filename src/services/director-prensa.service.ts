import { api, handleApiError } from '@/lib/api';
import { PrensaDirectorDepartamento, CreateDirectorPrensaRequest } from '@/types/director-prensa';

export const directorPrensaService = {
  async getAll(): Promise<PrensaDirectorDepartamento[]> {
    try {
      const response = await api.get<PrensaDirectorDepartamento[] | { data?: PrensaDirectorDepartamento[] }>(
        '/prensa-directores-departamentos'
      );
      const data = response.data;
      if (Array.isArray(data)) return data;
      if (data && typeof data === 'object' && Array.isArray((data as { data?: PrensaDirectorDepartamento[] }).data)) {
        return (data as { data: PrensaDirectorDepartamento[] }).data;
      }
      return [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getByDepartamento(codigo: string): Promise<PrensaDirectorDepartamento> {
    try {
      const response = await api.get<PrensaDirectorDepartamento>(
        `/prensa-directores-departamentos/departamento/${encodeURIComponent(codigo)}`
      );
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateDirectorPrensaRequest): Promise<PrensaDirectorDepartamento> {
    try {
      const response = await api.post<PrensaDirectorDepartamento>('/prensa-directores-departamentos', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      await api.delete(`/prensa-directores-departamentos/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
