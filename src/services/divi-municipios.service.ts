import { api, handleApiError } from '@/lib/api';
import { DiviMunicipio } from '@/types/divi-municipio';

export const diviMunicipiosService = {
  async getByDepartamento(codDepartamento: string): Promise<DiviMunicipio[]> {
    if (!codDepartamento?.trim()) return [];
    try {
      const response = await api.get<DiviMunicipio[]>('/divi-municipios', {
        params: { cod_departamento: codDepartamento },
      });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
