import { api, handleApiError } from '@/lib/api';

// ─── Types ──────────────────────────────────────────────────────────

export interface Documento {
  id: number;
  bucket?: string;
  key?: string;
  nombreArchivo: string;
  nombreOriginal: string;
  tipoMime?: string;
  mimeType?: string;
  tamanoBytes?: string;
  tamanio?: number;
  s3Key?: string;
  s3Url?: string;
  urlCompleta?: string;
  urlPrefirmada?: string;
  modulo: string;
  refTabla: string;
  refId: number;
  descripcion?: string | null;
  usuarioCreacionId: number;
  createdAt: string;
  updatedAt?: string;
}

// ─── Service ────────────────────────────────────────────────────────

export const documentosService = {
  /**
   * Sube múltiples archivos asociados a un registro específico.
   *
   * @param files - Array de archivos (máx. 10 según el backend)
   * @param refId - ID del registro al que se asocian los archivos
   * @param refTabla - Nombre de la tabla referenciada (ej: 'sedes_novedades')
   *
   * El backend infiere automáticamente el módulo desde `refTabla`:
   *   sedes_* → SEDES | th_* → TH | prensa_* → PRENSA | etc.
   */
  async uploadMultiple(
    files: File[],
    refId: number,
    refTabla: string,
  ): Promise<Documento[]> {
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('files', file));
      formData.append('refId', String(refId));
      formData.append('refTabla', refTabla);

      const response = await api.post<Documento[]>('/documentos/upload-multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /**
   * Sube un único archivo asociado a un registro.
   */
  async uploadSingle(
    file: File,
    refId: number,
    refTabla: string,
    descripcion?: string,
  ): Promise<Documento> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('refId', String(refId));
      formData.append('refTabla', refTabla);
      if (descripcion) formData.append('descripcion', descripcion);

      const response = await api.post<Documento>('/documentos/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /**
   * Obtiene los documentos asociados a un registro específico.
   */
  async getByReference(refTabla: string, refId: number): Promise<Documento[]> {
    try {
      const response = await api.get<Documento[]>('/documentos', {
        params: { refTabla, refId },
      });

      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /**
   * Elimina un documento por su ID (borra de S3 y de BD).
   */
  async deleteById(id: number): Promise<void> {
    try {
      await api.delete(`/documentos/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
