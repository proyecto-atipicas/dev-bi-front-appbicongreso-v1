import { api, handleApiError } from '@/lib/api';
import { User, CreateUserRequest, UpdateUserRequest } from '@/types/auth';

export interface UsersPageResult {
  data: User[];
  total: number;
  page: number;
  limit: number;
}

export interface UsersPageFilters {
  roleId?: number;
  /** true = solo Super Usuario, false = solo usuarios estándar */
  esSuperUsuario?: boolean;
  activo?: boolean;
  search?: string;
}

export const usersService = {
  async getAll(): Promise<User[]> {
    try {
      const response = await api.get<User[]>('/usuarios');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /** Lista de usuarios para selector "quien reporta" en Prensa. Requiere ADMIN en REGISTROS_MEDIOS. */
  async getListaParaReporta(): Promise<User[]> {
    try {
      const response = await api.get<User[]>('/usuarios/lista-para-reporta');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getPage(
    page: number,
    limit: number,
    filters?: UsersPageFilters,
  ): Promise<UsersPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const params: Record<string, string | number | boolean | undefined> = { page, limit };
      if (filters?.roleId != null) params.roleId = filters.roleId;
      if (filters?.esSuperUsuario === true) params.esSuperUsuario = true;
      else if (filters?.esSuperUsuario === false) params.esSuperUsuario = false;
      if (filters?.activo !== undefined) params.activo = filters.activo;
      if (filters?.search != null && filters.search !== '') params.search = filters.search;
      const response = await api.get<UsersPageResult>('/usuarios', { params });
      const d = response.data;
      return {
        data: Array.isArray(d?.data) ? d.data : [],
        total: Number(d?.total ?? 0),
        page: Number(d?.page ?? page),
        limit: Number(d?.limit ?? limit),
      };
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<User> {
    try {
      if (!id || id <= 0) throw new Error('ID de usuario inválido');
      const response = await api.get<User>(`/usuarios/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async create(userData: CreateUserRequest): Promise<User> {
    try {
      const response = await api.post<User>('/usuarios', userData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, userData: UpdateUserRequest): Promise<User> {
    try {
      if (!id || id <= 0) throw new Error('ID de usuario inválido');
      const response = await api.patch<User>(`/usuarios/${id}`, userData);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async delete(id: number): Promise<void> {
    try {
      if (!id || id <= 0) throw new Error('ID de usuario inválido');
      await api.delete(`/usuarios/${id}`);
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async toggleActive(id: number): Promise<User> {
    try {
      if (!id || id <= 0) throw new Error('ID de usuario inválido');
      const response = await api.patch<User>(`/usuarios/${id}/toggle-active`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
