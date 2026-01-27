export enum ComponentType {
  CONTRACTUAL = 'CONTRACTUAL',
  ADMINISTRATIVO = 'ADMINISTRATIVO',
}

export interface Component {
  id: number;
  nombre: string;
  tipo: ComponentType;
  descripcion?: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateComponentRequest {
  nombre: string;
  tipo: ComponentType;
  descripcion?: string;
  activo?: boolean;
}

export interface UpdateComponentRequest {
  nombre?: string;
  tipo?: ComponentType;
  descripcion?: string;
  activo?: boolean;
}
