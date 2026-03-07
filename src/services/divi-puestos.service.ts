import { api, handleApiError } from '@/lib/api';
import { DiviPuesto } from '@/types/divi-puesto';

export const diviPuestosService = {
  async getByDepartamentoAndMunicipio(codDepartamento: string, codMunicipio: string): Promise<DiviPuesto[]> {
    if (!codDepartamento?.trim() || !codMunicipio?.trim()) return [];
    try {
      const response = await api.get<DiviPuesto[]>('/divi-puestos', {
        params: { cod_departamento: codDepartamento, cod_municipio: codMunicipio },
      });
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
