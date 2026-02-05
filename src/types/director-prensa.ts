/** Director de prensa asignado a un departamento (un director por departamento). */
export interface PrensaDirectorDepartamento {
  id: number;
  codigoDepartamento: string;
  userId: number;
  departamentoNombre?: string;
  userNombre?: string;
}

export interface CreateDirectorPrensaRequest {
  codigo_departamento: string;
  user_id: number;
}
