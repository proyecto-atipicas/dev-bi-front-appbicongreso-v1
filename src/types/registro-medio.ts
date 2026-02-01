export interface RegistrosMediosPageResult {
  data: RegistroMedio[];
  total: number;
  page: number;
  limit: number;
}

export interface RegistroMedio {
  id: number;
  fecha: string;
  departamento: string;
  municipio: string;
  nombreMedio: string;
  tipoMedio: string;
  citrep: string | null;
  medio: string | null;
  titular: string | null;
  evidencia: string | null;
  directorRegional: string | null;
  createdAt: string;
  updatedAt: string;
  nombreDepartamento?: string;
  nombreMunicipio?: string;
  usuarioReportaId?: number | null;
}

export interface CreateRegistroMedioRequest {
  fecha: string;
  departamento: string;
  municipio: string;
  nombreMedio: string;
  tipoMedio: string;
  citrep?: string;
  medio?: string;
  titular?: string;
  evidencia?: string;
  usuarioReportaId?: number | null;
}

export interface UpdateRegistroMedioRequest {
  fecha?: string;
  departamento?: string;
  municipio?: string;
  nombreMedio?: string;
  tipoMedio?: string;
  citrep?: string;
  medio?: string;
  titular?: string;
  evidencia?: string;
  usuarioReportaId?: number | null;
}
