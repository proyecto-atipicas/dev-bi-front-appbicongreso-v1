import { api, handleApiError } from '@/lib/api';
import { User, CreateUserRequest, UpdateUserRequest } from '@/types/auth';

export interface UsersPageResult {
  data: User[];
  total: number;
  page: number;
  limit: number;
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

  async getPage(page: number, limit: number): Promise<UsersPageResult> {
    try {
      if (page < 1 || limit < 1) throw new Error('page y limit deben ser positivos');
      const response = await api.get<UsersPageResult>('/usuarios', { params: { page, limit } });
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
