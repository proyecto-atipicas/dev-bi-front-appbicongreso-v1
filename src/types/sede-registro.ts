export interface SedeRegistro {
  id: number;
  fecha: string;
  nombreColaborador: string;
  documentoIdentidad: string;
  codigoDepartamento: string;
  nombreDepartamento?: string;
  codigoMunicipio: string | null;
  nombreMunicipio?: string | null;
  asistioHoy: string;
  horarioJornada: string | null;
  novedadObservacion: string | null;
  urlFotoEvidencia: string | null;
  observaciones: string | null;
  /** ID del usuario que creó el registro (solo lectura, no se envía en el formulario). */
  usuarioCreacionId?: number | null;
  createdAt: string;
}

export interface GetSedeRegistrosParams {
  fechaDesde?: string;
  fechaHasta?: string;
  codigoDepartamento?: string;
  documento?: string;
}

export interface CreateSedeRegistroRequest {
  fecha: string;
  nombreColaborador: string;
  documentoIdentidad: string;
  codigoDepartamento: string;
  codigoMunicipio?: string;
  asistioHoy?: string;
  horarioJornada?: string;
  novedadObservacion?: string;
  urlFotoEvidencia?: string;
  observaciones?: string;
}

export interface UpdateSedeRegistroRequest {
  fecha?: string;
  nombreColaborador?: string;
  documentoIdentidad?: string;
  codigoDepartamento?: string;
  codigoMunicipio?: string;
  asistioHoy?: string;
  horarioJornada?: string;
  novedadObservacion?: string;
  urlFotoEvidencia?: string;
  observaciones?: string;
}
