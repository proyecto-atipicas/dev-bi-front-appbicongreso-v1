export interface CorteContractual {
  id: number;
  nombre: string;
  fechaCorte: string | null;
  descripcion: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCorteContractualRequest {
  nombre: string;
  fechaCorte?: string;
  descripcion?: string;
  activo?: boolean;
}

export interface UpdateCorteContractualRequest {
  nombre?: string;
  fechaCorte?: string;
  descripcion?: string;
  activo?: boolean;
}
