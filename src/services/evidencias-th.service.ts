import { api, handleApiError } from '@/lib/api';
import {
  EvidenciaTh,
  GetEvidenciasThParams,
  CreateEvidenciaThRequest,
} from '@/types/evidencia-th';

export const evidenciasThService = {
  async getAll(params?: GetEvidenciasThParams): Promise<EvidenciaTh[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.fechaDesde) searchParams.set('fechaDesde', params.fechaDesde);
      if (params?.fechaHasta) searchParams.set('fechaHasta', params.fechaHasta);
      if (params?.cedula?.trim()) searchParams.set('cedula', params.cedula.trim());
      if (params?.nombre?.trim()) searchParams.set('nombre', params.nombre.trim());
      if (params?.cargo?.trim()) searchParams.set('cargo', params.cargo.trim());
      if (params?.area?.trim()) searchParams.set('area', params.area.trim());
      if (params?.departamentoCode?.trim()) searchParams.set('departamentoCode', params.departamentoCode.trim());
      if (params?.municipioCode?.trim()) searchParams.set('municipioCode', params.municipioCode.trim());
      const query = searchParams.toString();
      const url = query ? `/evidencias-th?${query}` : '/evidencias-th';
      const response = await api.get<EvidenciaTh[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateEvidenciaThRequest): Promise<EvidenciaTh> {
    try {
      if (!data.fechaHora?.trim()) throw new Error('La fecha y hora es requerida');
      if (!data.cedula?.trim()) throw new Error('La cédula es requerida');
      if (!data.nombre?.trim()) throw new Error('El nombre es requerido');
      if (!data.cargo?.trim()) throw new Error('El cargo es requerido');
      if (!data.area?.trim()) throw new Error('El área es requerida');
      if (!data.departamentoCode?.trim()) throw new Error('El departamento es requerido');
      if (!data.municipioCode?.trim()) throw new Error('El municipio es requerido');
      if (!data.puestoDes?.trim()) throw new Error('El puesto es requerido');
      if (!data.mesaDes?.trim()) throw new Error('La mesa es requerida');
      const response = await api.post<EvidenciaTh>('/evidencias-th', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
