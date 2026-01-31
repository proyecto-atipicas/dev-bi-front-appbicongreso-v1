/** Rol por módulo (SUPER_USUARIO solo a nivel global, no por módulo). */
export type ModuleRoleType = 'ADMIN' | 'AGENTE' | 'CONSULTA';

/** Mapa código de módulo -> rol del usuario en ese módulo. */
export type ModuleRolesMap = Record<string, ModuleRoleType>;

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
    tipo: 'SUPER_USUARIO' | 'ADMIN' | 'AGENTE' | 'CONSULTA';
  };
  /** true si el usuario es SUPER_USUARIO (acceso a todos los módulos). */
  isSuperUser?: boolean;
  /** Roles por módulo (solo para no super usuarios). */
  moduleRoles?: ModuleRolesMap;
  createdAt?: string;
  updatedAt?: string;
}

export interface Role {
  id: number;
  nombre: string;
  tipo: 'SUPER_USUARIO' | 'ADMIN' | 'AGENTE' | 'CONSULTA';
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
      tipo: 'SUPER_USUARIO' | 'ADMIN' | 'AGENTE' | 'CONSULTA';
    };
    isSuperUser?: boolean;
    moduleRoles?: ModuleRolesMap;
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
