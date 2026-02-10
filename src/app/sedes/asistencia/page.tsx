'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import { SedesRegistrosView } from '../SedesRegistrosView';

export default function SedesAsistenciaPage() {
  return (
    <ProtectedRoute moduleCode="SEDES" requiredRole="CONSULTA">
      <SedesRegistrosView pageTitle="Registro de asistencia" />
    </ProtectedRoute>
  );
}
