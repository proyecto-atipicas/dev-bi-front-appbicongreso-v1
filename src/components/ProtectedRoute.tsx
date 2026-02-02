'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ModuleRoleType } from '@/types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Código del módulo (ej: USUARIOS, SEGUIMIENTO_KPIS). Si se indica, se exige el rol en ese módulo. */
  moduleCode?: string;
  /** Rol mínimo requerido en el módulo (CONSULTA = solo lectura, AGENTE = edición, ADMIN = total). */
  requiredRole?: ModuleRoleType;
  /** @deprecated Usar moduleCode + requiredRole. Lista de roles permitidos (cualquiera). */
  allowedRoles?: Array<'ADMIN' | 'AGENTE' | 'CONSULTA'>;
}

export default function ProtectedRoute({
  children,
  moduleCode,
  requiredRole = 'CONSULTA',
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, loading, isAuthenticated, canAccessModule } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        router.push('/login');
      }
    }, 5000);

    if (!loading) {
      clearTimeout(timeout);
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }
      if (moduleCode && requiredRole && !canAccessModule(moduleCode, requiredRole)) {
        router.push('/');
        return;
      }
      if (allowedRoles && user && !moduleCode) {
        const hasAccess = user.isSuperUser || allowedRoles.some((r) => (user.moduleRoles && Object.values(user.moduleRoles).includes(r)));
        if (!hasAccess) {
          router.push('/');
          return;
        }
      }
    }

    return () => clearTimeout(timeout);
  }, [loading, isAuthenticated, user, moduleCode, requiredRole, allowedRoles, canAccessModule, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (moduleCode && requiredRole && !canAccessModule(moduleCode, requiredRole)) {
    return null;
  }

  if (allowedRoles && user && !moduleCode) {
    const hasAccess = user.isSuperUser || (user.moduleRoles && allowedRoles.some((r) => Object.values(user.moduleRoles!).includes(r)));
    if (!hasAccess) return null;
  }

  return <>{children}</>;
}
