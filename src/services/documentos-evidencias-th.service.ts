import { api, handleApiError } from '@/lib/api';
import {
  DocumentoEvidenciaTh,
  GetDocumentosEvidenciasThParams,
} from '@/types/evidencia-th';

export const documentosEvidenciasThService = {
  async getAll(params?: GetDocumentosEvidenciasThParams): Promise<DocumentoEvidenciaTh[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.departamentoCode?.trim()) searchParams.set('departamentoCode', params.departamentoCode.trim());
      if (params?.municipioCode?.trim()) searchParams.set('municipioCode', params.municipioCode.trim());
      const query = searchParams.toString();
      const url = query ? `/documentos_evidencias_th?${query}` : '/documentos_evidencias_th';
      const response = await api.get<DocumentoEvidenciaTh[]>(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
