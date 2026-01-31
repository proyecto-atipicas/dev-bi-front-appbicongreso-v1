import { api, handleApiError } from '@/lib/api';
import { Role } from '@/types/auth';
import { ModuleRolesMap, ModuleRoleType } from '@/types/auth';

export interface UpdateRoleRequest {
  nombre?: string;
  descripcion?: string;
  activo?: boolean;
}

export const rolesService = {
  async getAll(): Promise<Role[]> {
    try {
      const response = await api.get<Role[]>('/roles');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /** Lista todos los roles (incluye inactivos) para gestión de roles */
  async getAllForAdmin(): Promise<Role[]> {
    try {
      const response = await api.get<Role[]>('/roles/admin');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getById(id: number): Promise<Role> {
    try {
      const response = await api.get<Role>(`/roles/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async update(id: number, data: UpdateRoleRequest): Promise<Role> {
    try {
      const response = await api.patch<Role>(`/roles/${id}`, data);
      return response.data;
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async getModulePermissions(roleId: number): Promise<ModuleRolesMap> {
    try {
      const response = await api.get<ModuleRolesMap>(`/roles/${roleId}/module-permissions`);
      return response.data ?? {};
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  async setModulePermissions(roleId: number, modulePermissions: Record<string, ModuleRoleType>): Promise<void> {
    try {
      await api.put(`/roles/${roleId}/module-permissions`, { modulePermissions });
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },

  /** Lista módulos del sistema (para asignar acceso por módulo al rol). Requiere ROLES ADMIN. */
  async getModulos(): Promise<Array<{ id: number; codigo: string; nombre: string }>> {
    try {
      const response = await api.get<Array<{ id: number; codigo: string; nombre: string }>>('/roles/modulos');
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      throw new Error(handleApiError(error));
    }
  },
};
