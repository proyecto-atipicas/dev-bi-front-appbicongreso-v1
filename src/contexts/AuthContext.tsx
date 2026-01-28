'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '@/services/auth.service';
import { User } from '@/types/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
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
    // Convertir el user del response al tipo User completo
    const fullUser: User = {
      id: response.user.id,
      username: response.user.username,
      email: response.user.email,
      nombres: response.user.nombres,
      apellidos: response.user.apellidos,
      telefono: undefined,
      activo: true,
      role: response.user.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setUser(fullUser);
  };

  const loginWithGoogle = async (credential: string) => {
    const response = await authService.loginWithGoogle({ credential });
    authService.setAuthData(response.access_token, response.user);
    // Convertir el user del response al tipo User completo
    const fullUser: User = {
      id: response.user.id,
      username: response.user.username,
      email: response.user.email,
      nombres: response.user.nombres,
      apellidos: response.user.apellidos,
      telefono: undefined,
      activo: true,
      role: response.user.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setUser(fullUser);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  const hasRole = (role: 'ADMIN' | 'AGENTE' | 'CONSULTA'): boolean => {
    return user?.role.tipo === role;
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
