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
  /** Nombre del departamento (para mostrar; viene del backend cuando guardamos código) */
  nombreDepartamento?: string;
  /** Nombre del municipio (para mostrar; viene del backend cuando guardamos código) */
  nombreMunicipio?: string;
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
  directorRegional?: string;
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
  directorRegional?: string;
}
