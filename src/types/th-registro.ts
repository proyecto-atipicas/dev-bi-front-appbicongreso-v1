export interface ThRegistro {
  id: number;
  tipo: string;
  nombreRecurso: string;
  numeroDocumento: number | null;
  codigoDepartamento: string;
  rol: string | null;
  celular: string | null;
  correo: string | null;
  estadoDocumentacion: string | null;
  estadoContrato: string | null;
  urlHojaVida: string | null;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
  nombreDepartamento?: string;
}

export interface CreateThRegistroRequest {
  tipo: string;
  nombreRecurso: string;
  numeroDocumento: number;
  codigoDepartamento: string;
  rol?: string;
  celular?: string;
  correo?: string;
  estadoDocumentacion?: string;
  estadoContrato?: string;
  urlHojaVida?: string;
  observaciones?: string;
}

export interface GetThRegistrosParams {
  documento?: string;
}

export interface UpdateThRegistroRequest {
  tipo?: string;
  nombreRecurso?: string;
  numeroDocumento?: number;
  codigoDepartamento?: string;
  rol?: string;
  celular?: string;
  correo?: string;
  estadoDocumentacion?: string;
  estadoContrato?: string;
  urlHojaVida?: string;
  observaciones?: string;
}
