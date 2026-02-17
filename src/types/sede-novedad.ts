export interface SedeNovedad {
  id: number;
  fecha: string;
  nombreColaborador: string;
  documentoIdentidad: string;
  codigoDepartamento: string;
  nombreDepartamento?: string;
  codigoMunicipio: string | null;
  nombreMunicipio?: string | null;
  conexElectrica: string;
  conexInternet: string;
  conexEquipo: string;
  conexAcceso: string;
  urlFotoEvidencia: string | null;
  observaciones: string | null;
  usuarioCreacionId?: number | null;
  createdAt: string;
}

export interface GetSedeNovedadesParams {
  fechaDesde?: string;
  fechaHasta?: string;
  codigoDepartamento?: string;
  documento?: string;
}

export interface CreateSedeNovedadRequest {
  fecha: string;
  nombreColaborador: string;
  documentoIdentidad: string;
  codigoDepartamento: string;
  codigoMunicipio?: string;
  conexElectrica: string;
  conexInternet: string;
  conexEquipo: string;
  conexAcceso: string;
  urlFotoEvidencia?: string;
  observaciones?: string;
}

export interface UpdateSedeNovedadRequest {
  fecha?: string;
  nombreColaborador?: string;
  documentoIdentidad?: string;
  codigoDepartamento?: string;
  codigoMunicipio?: string;
  conexElectrica?: string;
  conexInternet?: string;
  conexEquipo?: string;
  conexAcceso?: string;
  urlFotoEvidencia?: string;
  observaciones?: string;
}
