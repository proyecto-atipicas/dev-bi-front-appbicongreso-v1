export interface KPI {
  id: number;
  componenteId: number;
  componenteNombre: string;
  kpiNombre: string;
  objetivo?: string;
  queResponde?: string;
  queMide?: string;
  baseContractual?: string;
  formula?: string;
  unidad?: string;
  fuente?: string;
  frecuencia?: string;
  metaUmbral?: string;
  responsableDato?: string;
  herramienta?: string;
  riesgoControl?: string;
  accionMitigacion?: string;
  inicioMedicion?: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKPIRequest {
  componenteId: number;
  kpiNombre: string;
  objetivo?: string;
  queResponde?: string;
  queMide?: string;
  baseContractual?: string;
  formula?: string;
  unidad?: string;
  fuente?: string;
  frecuencia?: string;
  metaUmbral?: string;
  responsableDato?: string;
  herramienta?: string;
  riesgoControl?: string;
  accionMitigacion?: string;
  inicioMedicion?: string;
  activo?: boolean;
}

export interface UpdateKPIRequest {
  componenteId?: number;
  kpiNombre?: string;
  objetivo?: string;
  queResponde?: string;
  queMide?: string;
  baseContractual?: string;
  formula?: string;
  unidad?: string;
  fuente?: string;
  frecuencia?: string;
  metaUmbral?: string;
  responsableDato?: string;
  herramienta?: string;
  riesgoControl?: string;
  accionMitigacion?: string;
  inicioMedicion?: string;
  activo?: boolean;
}
