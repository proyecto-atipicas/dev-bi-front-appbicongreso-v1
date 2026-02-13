'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';

function CronogramaClienteRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/cronograma/actividades?tipo=CLIENTE');
  }, [router]);
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );
}

export default function CronogramaClientePage() {
  return (
    <ProtectedRoute moduleCode="CRONOGRAMA_CLIENTE" requiredRole="CONSULTA">
      <CronogramaClienteRedirect />
    </ProtectedRoute>
  );
}
