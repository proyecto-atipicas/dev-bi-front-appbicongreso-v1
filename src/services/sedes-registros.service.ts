import { api, handleApiError } from '@/lib/api';
import {
  SedeRegistro,
  GetSedeRegistrosParams,
  CreateSedeRegistroRequest,
  UpdateSedeRegistroRequest,
} from '@/types/sede-registro';

export const sedesRegistrosService = {
  async getAll(params?: GetSedeRegistrosParams): Promise<SedeRegistro[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.fechaDesde) searchParams.set('fechaDesde', params.fechaDesde);
      if (params?.fechaHasta) searchParams.set('fechaHasta', params.fechaHasta);
      if (params?.codigoDepartamento?.trim()) searchParams.set('codigoDepartamento', params.codigoDepartamento.trim());
      if (params?.documento?.trim()) searchParams.set('documento', params.documento.trim());
      const query = searchParams.toString();
      const url = query ? `/sedes-asistencia?${query}` : '/sedes-asistencia';
      const response = await api.get<SedeRegistro[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<SedeRegistro> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro de sede inválido');
      const response = await api.get<SedeRegistro>(`/sedes-asistencia/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(data: CreateSedeRegistroRequest): Promise<SedeRegistro> {
    try {
      if (!data.fecha?.trim()) throw new Error('La fecha es requerida');
      if (!data.nombreColaborador?.trim()) throw new Error('El nombre del colaborador es requerido');
      if (!data.documentoIdentidad?.trim()) throw new Error('El documento de identidad es requerido');
      if (!data.codigoDepartamento?.trim()) throw new Error('El código de departamento es requerido');
      if (!data.codigoMunicipio?.trim()) throw new Error('El municipio es requerido');
      if (!data.asistioHoy?.trim()) throw new Error('Asistió hoy es requerido');
      if (!data.horarioJornada?.trim()) throw new Error('El horario de jornada es requerido');
      if (!data.novedadObservacion?.trim()) throw new Error('La novedad es requerida');
      if (!data.urlFotoEvidencia?.trim()) throw new Error('La URL de fotografía/evidencia es requerida');
      const response = await api.post<SedeRegistro>('/sedes-asistencia', data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateSedeRegistroRequest): Promise<SedeRegistro> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro de sede inválido');
      const response = await api.patch<SedeRegistro>(`/sedes-asistencia/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de registro de sede inválido');
      await api.delete(`/sedes-asistencia/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
