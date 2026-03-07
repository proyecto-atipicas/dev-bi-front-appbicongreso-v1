'use client';

import ProtectedRoute from '@/components/ProtectedRoute';
import VisualizarEvidenciasView from '../VisualizarEvidenciasView';

export default function VisualizarEvidenciasPage() {
  return (
    <ProtectedRoute moduleCode="EVIDENCIAS_TH" requiredRole="CONSULTA">
      <VisualizarEvidenciasView />
    </ProtectedRoute>
  );
}
