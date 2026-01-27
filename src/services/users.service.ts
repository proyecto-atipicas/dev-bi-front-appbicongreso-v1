import { api } from '@/lib/api';
import { User, CreateUserRequest, UpdateUserRequest } from '@/types/auth';

export const usersService = {
  async getAll(): Promise<User[]> {
    const response = await api.get<User[]>('/users');
    return response.data;
  },

  async getById(id: number): Promise<User> {
    const response = await api.get<User>(`/users/${id}`);
    return response.data;
  },

  async create(userData: CreateUserRequest): Promise<User> {
    const response = await api.post<User>('/users', userData);
    return response.data;
  },

  async update(id: number, userData: UpdateUserRequest): Promise<User> {
    const response = await api.patch<User>(`/users/${id}`, userData);
    return response.data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/users/${id}`);
  },

  async toggleActive(id: number): Promise<User> {
    const response = await api.patch<User>(`/users/${id}/toggle-active`);
    return response.data;
  },
};
