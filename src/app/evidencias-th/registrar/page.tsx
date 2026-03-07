'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import RegistrarEvidenciaView from '../RegistrarEvidenciaView';

export default function RegistrarEvidenciaPage() {
  return (
    <ProtectedRoute moduleCode="EVIDENCIAS_TH" requiredRole="CONSULTA">
      <RegistrarEvidenciaView />
    </ProtectedRoute>
  );
}
