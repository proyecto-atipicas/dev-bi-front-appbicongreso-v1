'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '@/services/auth.service';
import { User, ModuleRoleType } from '@/types/auth';

/** Orden de jerarquía: mayor índice = más permisos. */
const ROLE_ORDER: ModuleRoleType[] = ['CONSULTA', 'AGENTE', 'ADMIN'];

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  /** true si el usuario es SUPER_USUARIO (acceso a todos los módulos). */
  isSuperUser: boolean;
  /** Rol del usuario en un módulo (o undefined si no tiene acceso). Super usuario se considera con acceso total. */
  getModuleRole: (moduleCode: string) => ModuleRoleType | undefined;
  /** Indica si el usuario puede acceder al módulo con al menos el rol minRole. */
  canAccessModule: (moduleCode: string, minRole: ModuleRoleType) => boolean;
  /** @deprecated Usar canAccessModule(moduleCode, role) por módulo. Devuelve true si es super usuario o tiene ese rol en algún módulo. */
  hasRole: (role: 'ADMIN' | 'AGENTE' | 'CONSULTA') => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Timeout para evitar que se quede cargando indefinidamente
    const timeout = setTimeout(() => {
      if (loading) {
        setLoading(false);
      }
    }, 5000); // 5 segundos máximo

    try {
      const storedUser = authService.getUser();
      if (storedUser) {
        setUser(storedUser);
      }
      setLoading(false);
      clearTimeout(timeout);
    } catch (error) {
      // Error silencioso - el usuario simplemente no estará autenticado
      setLoading(false);
      clearTimeout(timeout);
    }
  }, []);

  const login = async (username: string, password: string) => {
    const response = await authService.login({ username, password });
    authService.setAuthData(response.access_token, response.user);
    const fullUser: User = {
      id: response.user.id,
      username: response.user.username,
      email: response.user.email,
      nombres: response.user.nombres,
      apellidos: response.user.apellidos,
      telefono: undefined,
      activo: true,
      role: response.user.role,
      isSuperUser: response.user.isSuperUser,
      moduleRoles: response.user.moduleRoles as User['moduleRoles'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setUser(fullUser);
  };

  const loginWithGoogle = async (credential: string) => {
    const response = await authService.loginWithGoogle({ credential });
    authService.setAuthData(response.access_token, response.user);
    const fullUser: User = {
      id: response.user.id,
      username: response.user.username,
      email: response.user.email,
      nombres: response.user.nombres,
      apellidos: response.user.apellidos,
      telefono: undefined,
      activo: true,
      role: response.user.role,
      isSuperUser: response.user.isSuperUser,
      moduleRoles: response.user.moduleRoles as User['moduleRoles'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setUser(fullUser);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const isSuperUser = !!user?.isSuperUser;

  const getModuleRole = (moduleCode: string): ModuleRoleType | undefined => {
    if (isSuperUser) return 'ADMIN'; // Super usuario tiene máximo rol en todos los módulos
    return user?.moduleRoles?.[moduleCode] as ModuleRoleType | undefined;
  };

  const canAccessModule = (moduleCode: string, minRole: ModuleRoleType): boolean => {
    const userRole = getModuleRole(moduleCode);
    if (!userRole) return false;
    const minIndex = ROLE_ORDER.indexOf(minRole);
    const userIndex = ROLE_ORDER.indexOf(userRole);
    return userIndex >= minIndex;
  };

  const hasRole = (role: 'ADMIN' | 'AGENTE' | 'CONSULTA'): boolean => {
    if (user?.isSuperUser) return true;
    return Object.values(user?.moduleRoles ?? {}).includes(role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithGoogle,
        logout,
        isAuthenticated: !!user,
        isSuperUser,
        getModuleRole,
        canAccessModule,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
