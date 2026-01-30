import { api, handleApiError } from '@/lib/api';
import { Role } from '@/types/auth';

export const rolesService = {
  async getAll(): Promise<Role[]> {
    try {
      const response = await api.get<Role[]>('/roles');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
