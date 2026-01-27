import { api } from '@/lib/api';
import { Role } from '@/types/auth';

export const rolesService = {
  async getAll(): Promise<Role[]> {
    const response = await api.get<Role[]>('/roles');
    return response.data;
  },
};
