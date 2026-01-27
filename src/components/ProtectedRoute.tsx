'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Role } from '@/types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: Array<'ADMIN' | 'AGENTE' | 'CONSULTA'>;
}

export default function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Timeout para evitar redirecciones infinitas
    const timeout = setTimeout(() => {
      if (loading) {
        router.push('/login');
      }
    }, 5000); // 5 segundos máximo

    if (!loading) {
      clearTimeout(timeout);
      if (!isAuthenticated) {
        router.push('/login');
        return;
      }

      if (allowedRoles && user) {
        const hasAccess = allowedRoles.includes(user.role.tipo);
        if (!hasAccess) {
          router.push('/');
          return;
        }
      }
    }

    return () => clearTimeout(timeout);
  }, [loading, isAuthenticated, user, allowedRoles, router]);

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

  if (allowedRoles && user && !allowedRoles.includes(user.role.tipo)) {
    return null;
  }

  return <>{children}</>;
}
