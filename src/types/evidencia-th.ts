export interface EvidenciaTh {
  id: number;
  fechaHora: string;
  cedula: string;
  nombre: string;
  cargo: string;
  area: string;
  puestoDes: string | null;
  mesaDes: string | null;
  departamentoCode: string;
  municipioCode: string;
  departamentoNombre?: string;
  municipioNombre?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GetEvidenciasThParams {
  fechaDesde?: string;
  fechaHasta?: string;
  cedula?: string;
  nombre?: string;
  cargo?: string;
  area?: string;
  departamentoCode?: string;
  municipioCode?: string;
}

export interface CreateEvidenciaThRequest {
  fechaHora: string;
  cedula: string;
  nombre: string;
  cargo: string;
  area: string;
  puestoDes: string;
  mesaDes: string;
  departamentoCode: string;
  municipioCode: string;
}

export interface DocumentoEvidenciaTh {
  departamentoCode: string;
  municipioCode: string;
  urlPrefirmada: string;
}

export interface GetDocumentosEvidenciasThParams {
  departamentoCode?: string;
  municipioCode?: string;
}
