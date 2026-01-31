import { api, handleApiError } from '@/lib/api';
import { ModuleRolesMap, ModuleRoleType } from '@/types/auth';

export interface Modulo {
  id: number;
  codigo: string;
  nombre: string;
}

export const userModuleRolesService = {
  async getModulos(): Promise<Modulo[]> {
    try {
      const response = await api.get<Modulo[]>('/user-module-roles/modulos');
      return response.data ?? [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getByUser(userId: number): Promise<ModuleRolesMap> {
    try {
      const response = await api.get<ModuleRolesMap>(`/user-module-roles/user/${userId}`);
      return response.data ?? {};
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async setForUser(userId: number, moduleRoles: Record<string, ModuleRoleType>): Promise<void> {
    try {
      await api.put(`/user-module-roles/user/${userId}`, { moduleRoles });
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
