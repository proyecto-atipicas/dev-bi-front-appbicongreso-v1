import { api, handleApiError } from '@/lib/api';
import {
  ThRegistro,
  GetThRegistrosParams,
  CreateThRegistroRequest,
  UpdateThRegistroRequest,
} from '@/types/th-registro';

export const thRegistrosService = {
  async getAll(params?: GetThRegistrosParams): Promise<ThRegistro[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.documento?.trim()) searchParams.set('documento', params.documento.trim());
      const query = searchParams.toString();
      const url = query ? `/th-registros?${query}` : '/th-registros';
      const response = await api.get<ThRegistro[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<ThRegistro> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro TH inválido');
      const response = await api.get<ThRegistro>(`/th-registros/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateThRegistroRequest): Promise<ThRegistro> {
    try {
      if (!data.tipo?.trim()) throw new Error('El tipo es requerido');
      if (!data.nombreRecurso?.trim()) throw new Error('El nombre del recurso es requerido');
      if (!data.codigoDepartamento?.trim()) throw new Error('El departamento es requerido');
      const response = await api.post<ThRegistro>('/th-registros', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateThRegistroRequest): Promise<ThRegistro> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro TH inválido');
      const response = await api.patch<ThRegistro>(`/th-registros/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro TH inválido');
      await api.delete(`/th-registros/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
