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
  activo: boolean;
  role: {
    id: number;
    nombre: string;
    tipo: 'SUPER_USUARIO' | 'ADMIN' | 'AGENTE' | 'CONSULTA';
  };
  /** true si el usuario es Super Usuario (acceso total). Viene del login/API. */
  isSuperUser?: boolean;
  /** En listado/edición: valor en BD (is_super_usuario). Si true, no se muestra Acceso por módulos. */
  isSuperUsuario?: boolean;
  /** Roles por módulo (solo para no super usuarios). */
  moduleRoles?: ModuleRolesMap;
  createdAt?: string;
  updatedAt?: string;
  /** Última fecha y hora de inicio de sesión (actualizado en cada login). */
  ultimoInicioSesion?: string | null;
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
  /** Si true, Super Usuario (acceso total). Si false, permisos por módulo. */
  is_super_usuario?: boolean;
  activo?: boolean;
}

export interface UpdateUserRequest {
  username?: string;
  email?: string;
  password?: string;
  nombres?: string;
  apellidos?: string;
  is_super_usuario?: boolean;
  activo?: boolean;
}
