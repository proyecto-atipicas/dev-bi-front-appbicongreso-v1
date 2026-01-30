import { api, handleApiError } from '@/lib/api';
import { DiviDepartamento } from '@/types/divi-departamento';

export const diviDepartamentosService = {
  async getAll(): Promise<DiviDepartamento[]> {
    try {
      const response = await api.get<DiviDepartamento[]>('/divi-departamentos');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
