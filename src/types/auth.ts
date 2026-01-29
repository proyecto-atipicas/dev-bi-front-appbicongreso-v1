export interface User {
  id: number;
  username: string;
  email: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  activo: boolean;
  role: {
    id: number;
    nombre: string;
    tipo: 'ADMIN' | 'AGENTE' | 'CONSULTA';
  };
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  id: number;
  nombre: string;
  tipo: 'ADMIN' | 'AGENTE' | 'CONSULTA';
  descripcion: string;
  activo: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface GoogleLoginRequest {
  credential: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: number;
    username: string;
    email: string;
    nombres: string;
    apellidos: string;
    role: {
      id: number;
      nombre: string;
      tipo: 'ADMIN' | 'AGENTE' | 'CONSULTA';
    };
  };
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  roleId: number;
  activo?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  email?: string;
  password?: string;
  nombres?: string;
  apellidos?: string;
  telefono?: string;
  roleId?: number;
  activo?: boolean;
}
