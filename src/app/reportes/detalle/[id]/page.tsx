'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { kpisService } from '@/services/kpis.service';
import { reportesKPIsService } from '@/services/reportes-kpis.service';
import { KPI } from '@/types/kpi';
import { ReporteKPI, CreateReporteKPIRequest, UpdateReporteKPIRequest, EstadisticasKPI } from '@/types/reporte-kpi';
import { formatFechaDiaMesAnio, fechaToInputValue } from '@/utils/format';
import { FiArrowLeft, FiBarChart2, FiTrendingUp, FiTrendingDown, FiPlus, FiSave, FiX, FiInfo, FiEdit2, FiTrash2, FiEye } from 'react-icons/fi';
import ConfirmDialog from '@/components/ConfirmDialog';
import AlertBanner from '@/components/AlertBanner';
import DetailButton from '@/components/DetailButton';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

function DetalleKPIContent() {
  const router = useRouter();
  const params = useParams();
  const { user, hasRole } = useAuth();
  const kpiId = params?.id ? parseInt(params.id as string) : null;

  const [kpi, setKpi] = useState<KPI | null>(null);
  const [estadisticas, setEstadisticas] = useState<EstadisticasKPI | null>(null);
  const [reportes, setReportes] = useState<ReporteKPI[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<CreateReporteKPIRequest>({
    kpiId: kpiId || 0,
    valor: 0,
    fecha: new Date().toISOString().split('T')[0],
    observaciones: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showReporteModal, setShowReporteModal] = useState(false);
  const [selectedReporte, setSelectedReporte] = useState<ReporteKPI | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<UpdateReporteKPIRequest>({
    valor: 0,
    fecha: '',
    observaciones: '',
  });
  const [showDeleteReporteConfirm, setShowDeleteReporteConfirm] = useState(false);
  const [deleteReporteLoading, setDeleteReporteLoading] = useState(false);

  const isAgente = hasRole('AGENTE');
  const isAdmin = hasRole('ADMIN');
  const puedeCrearReportes = isAdmin || isAgente;

  // Cargar datos del KPI
  const loadData = useCallback(async () => {
    if (!kpiId) {
      setError('ID de KPI no válido');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Cargar KPI, estadísticas y reportes en paralelo
      const [kpiData, statsData, reportesData] = await Promise.all([
        kpisService.getById(kpiId),
        reportesKPIsService.getEstadisticas(kpiId),
        reportesKPIsService.getReportesPorRango(kpiId, undefined, undefined),
      ]);

      setKpi(kpiData);
      setEstadisticas(statsData);
      // Ordenar reportes por fecha descendente (más recientes primero)
      const reportesOrdenados = reportesData.sort((a, b) => 
        new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      );
      setReportes(reportesOrdenados);
    } catch (err: any) {
      setError('Error al cargar los datos del indicador');
    } finally {
      setLoading(false);
    }
  }, [kpiId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenModal = () => {
    if (!kpiId) return;
    setFormData({
      kpiId: kpiId,
      valor: 0,
      fecha: new Date().toISOString().split('T')[0],
      observaciones: '',
    });
    setShowModal(true);
    setError('');
    setSuccess('');
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await reportesKPIsService.create(formData);
      setSuccess('Reporte creado exitosamente');
      handleCloseModal();
      
      // Recargar datos
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear el reporte');
    }
  };

  const handleOpenReporteModal = (reporte: ReporteKPI) => {
    setSelectedReporte(reporte);
    setIsEditing(false);
    setEditFormData({
      valor: reporte.valor,
      fecha: fechaToInputValue(reporte.fecha),
      observaciones: reporte.observaciones || '',
    });
    setShowReporteModal(true);
    setError('');
    setSuccess('');
  };

  const handleCloseReporteModal = () => {
    setShowReporteModal(false);
    setSelectedReporte(null);
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleUpdateReporte = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReporte) return;

    setError('');
    setSuccess('');

    try {
      await reportesKPIsService.update(selectedReporte.id, editFormData);
      setSuccess('Reporte actualizado exitosamente');
      setIsEditing(false);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al actualizar el reporte');
    }
  };

  const handleDeleteReporteClick = () => setShowDeleteReporteConfirm(true);
  const handleDeleteReporteCancel = () => {
    if (!deleteReporteLoading) setShowDeleteReporteConfirm(false);
  };
  const handleDeleteReporteConfirm = async () => {
    if (!selectedReporte) return;
    setDeleteReporteLoading(true);
    setError('');
    setSuccess('');
    try {
      await reportesKPIsService.delete(selectedReporte.id);
      setSuccess('Reporte eliminado exitosamente');
      setShowDeleteReporteConfirm(false);
      handleCloseReporteModal();
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el reporte');
    } finally {
      setDeleteReporteLoading(false);
    }
  };

  // Obtener datos para el gráfico (últimos 30 días)
  const getDatosGrafico = () => {
    if (!reportes || reportes.length === 0) return [];

    const fechaFin = new Date();
    const fechaInicio = new Date();
    fechaInicio.setDate(fechaInicio.getDate() - 30);

    const reportesKpi = reportes.filter(
      (r) =>
        new Date(r.fecha) >= fechaInicio &&
        new Date(r.fecha) <= fechaFin,
    );

    const porFecha: Record<string, number[]> = {};
    reportesKpi.forEach((r) => {
      const fecha = r.fecha.split('T')[0];
      if (!porFecha[fecha]) {
        porFecha[fecha] = [];
      }
      porFecha[fecha].push(r.valor);
    });

    return Object.entries(porFecha)
      .map(([fecha, valores]) => ({
        fecha: formatFechaDiaMesAnio(fecha),
        valor: valores.reduce((a, b) => a + b, 0) / valores.length,
        cantidad: valores.length,
        _orden: fecha, // para ordenar por día real
      }))
      .sort((a, b) => (a._orden || '').localeCompare(b._orden || ''));
  };

  const tendencia =
    estadisticas && estadisticas.ultimoValor !== null && estadisticas.promedio > 0
      ? ((estadisticas.ultimoValor - estadisticas.promedio) / estadisticas.promedio) * 100
      : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!kpi) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">No se pudo cargar el indicador</p>
          <button
            onClick={() => router.push('/reportes')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Volver a Reportes
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push('/reportes')}
            className="inline-flex items-center gap-2 mb-4 text-gray-600 hover:text-gray-800 transition-colors"
          >
            <FiArrowLeft size={20} />
            Volver a Reportes
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-2">
            <FiBarChart2 size={32} />
            {kpi.kpiNombre}
          </h1>
          <p className="text-gray-600 mt-2">{kpi.componenteNombre}</p>
        </div>

        {error && (
          <div className="mb-4">
            <AlertBanner message={error} variant="error" onDismiss={() => setError('')} />
          </div>
        )}
        {success && (
          <div className="mb-4">
            <AlertBanner message={success} variant="success" onDismiss={() => setSuccess('')} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Columna principal - Información y gráficos */}
          <div className="lg:col-span-2 space-y-6">
            {/* Información relevante del KPI */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-800">Información del Indicador</h2>
                <button
                  onClick={() => setShowInfoModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200"
                >
                  <FiInfo size={16} />
                  Ver Información Completa
                </button>
              </div>
              
              {/* Solo Responsable y Frecuencia */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {kpi.responsableDato && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Responsable del Dato</p>
                    <p className="text-base font-semibold text-gray-800">{kpi.responsableDato}</p>
                  </div>
                )}
                {kpi.frecuencia && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Frecuencia</p>
                    <p className="text-base font-semibold text-gray-800">{kpi.frecuencia}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Estadísticas principales */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Estadísticas</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Último Valor</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {estadisticas?.ultimoValor?.toFixed(2) ?? 'N/A'}
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Promedio</p>
                  <p className="text-2xl font-bold text-green-600">
                    {estadisticas?.promedio.toFixed(2) || '0.00'}
                  </p>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Mínimo</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {estadisticas?.minimo.toFixed(2) || '0.00'}
                  </p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Máximo</p>
                  <p className="text-2xl font-bold text-red-600">
                    {estadisticas?.maximo.toFixed(2) || '0.00'}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">
                    Total de reportes: <span className="font-semibold">{estadisticas?.totalReportes || 0}</span>
                  </p>
                </div>
                {tendencia !== 0 && (
                  <div
                    className={`inline-flex items-center gap-1 text-sm font-semibold ${
                      tendencia > 0 ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {tendencia > 0 ? (
                      <FiTrendingUp size={18} />
                    ) : (
                      <FiTrendingDown size={18} />
                    )}
                    {Math.abs(tendencia).toFixed(1)}%
                  </div>
                )}
              </div>
            </div>

            {/* Gráfico de comportamiento */}
            {estadisticas && estadisticas.totalReportes > 0 && (
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  Comportamiento del Indicador (Últimos 30 días)
                </h2>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={getDatosGrafico()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="fecha" angle={-45} textAnchor="end" height={60} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="valor"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        name="Valor"
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

          </div>

          {/* Sidebar - Botón de reportar y acciones */}
          <div className="space-y-6">
            {puedeCrearReportes && (
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Acciones</h3>
                <button
                  onClick={handleOpenModal}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <FiPlus size={20} />
                  Reportar Avance
                </button>
              </div>
            )}

            {/* Tabla de Reportes de Avance */}
            <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Reportes de Avance</h3>
              {reportes.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  No hay reportes registrados aún
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Fecha
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Valor
                        </th>
                        <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {reportes.slice(0, 10).map((reporte) => (
                        <tr key={reporte.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-3 py-2 text-sm text-gray-800">
                            {formatFechaDiaMesAnio(reporte.fecha)}
                          </td>
                          <td className="px-3 py-2 text-sm font-semibold text-blue-600">
                            {reporte.valor.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <DetailButton
                              onClick={() => handleOpenReporteModal(reporte)}
                              label="Ver"
                              variant="full"
                              className="text-xs px-2 py-1"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {reportes.length > 10 && (
                    <p className="text-xs text-gray-500 text-center mt-2">
                      Mostrando los últimos 10 reportes de {reportes.length} totales
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de información completa */}
      {showInfoModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FiInfo size={24} />
                Información Completa del Indicador
              </h2>
              <button
                onClick={() => setShowInfoModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Información básica */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-5 rounded-lg border border-blue-200">
                  <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Nombre del KPI</h3>
                  <p className="text-lg font-bold text-gray-900">{kpi.kpiNombre}</p>
                </div>
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-5 rounded-lg border border-indigo-200">
                  <h3 className="text-xs font-semibold text-indigo-700 uppercase tracking-wide mb-2">Componente</h3>
                  <p className="text-lg font-bold text-gray-900">{kpi.componenteNombre}</p>
                </div>
              </div>

              {/* Descripción y propósito */}
              <div className="space-y-4">
                {kpi.objetivo && (
                  <div className="border-l-4 border-blue-500 pl-5 py-4 bg-gradient-to-r from-blue-50 to-white rounded-r-lg shadow-sm">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      Objetivo
                    </h3>
                    <p className="text-gray-800 leading-relaxed pl-4">{kpi.objetivo}</p>
                  </div>
                )}
                {kpi.queResponde && (
                  <div className="border-l-4 border-green-500 pl-5 py-4 bg-gradient-to-r from-green-50 to-white rounded-r-lg shadow-sm">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      ¿Qué Responde?
                    </h3>
                    <p className="text-gray-800 leading-relaxed pl-4">{kpi.queResponde}</p>
                  </div>
                )}
                {kpi.queMide && (
                  <div className="border-l-4 border-purple-500 pl-5 py-4 bg-gradient-to-r from-purple-50 to-white rounded-r-lg shadow-sm">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                      ¿Qué Mide?
                    </h3>
                    <p className="text-gray-800 leading-relaxed pl-4">{kpi.queMide}</p>
                  </div>
                )}
                {kpi.baseContractual && (
                  <div className="border-l-4 border-orange-500 pl-5 py-4 bg-gradient-to-r from-orange-50 to-white rounded-r-lg shadow-sm">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                      Base Contractual
                    </h3>
                    <p className="text-gray-800 leading-relaxed pl-4">{kpi.baseContractual}</p>
                  </div>
                )}
              </div>

              {/* Fórmula */}
              {kpi.formula && (
                <div className="p-5 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border-2 border-gray-300 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3 flex items-center gap-2">
                    <span className="text-lg">📐</span>
                    Fórmula
                  </h3>
                  <div className="bg-white p-4 rounded-lg border-2 border-gray-200 shadow-inner">
                    <code className="font-mono text-sm text-gray-900 break-all whitespace-pre-wrap leading-relaxed">{kpi.formula}</code>
                  </div>
                </div>
              )}

              {/* Detalles técnicos */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {kpi.unidad && (
                  <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 p-4 rounded-lg border border-cyan-200 shadow-sm">
                    <h4 className="text-xs font-bold text-cyan-700 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span>📏</span>
                      Unidad
                    </h4>
                    <p className="text-base font-semibold text-gray-800">{kpi.unidad}</p>
                  </div>
                )}
                {kpi.fuente && (
                  <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-lg border border-teal-200 shadow-sm">
                    <h4 className="text-xs font-bold text-teal-700 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span>📊</span>
                      Fuente
                    </h4>
                    <p className="text-base font-semibold text-gray-800">{kpi.fuente}</p>
                  </div>
                )}
                {kpi.frecuencia && (
                  <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-4 rounded-lg border border-amber-200 shadow-sm">
                    <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span>🔄</span>
                      Frecuencia
                    </h4>
                    <p className="text-base font-semibold text-gray-800">{kpi.frecuencia}</p>
                  </div>
                )}
                {kpi.metaUmbral && (
                  <div className="bg-gradient-to-br from-yellow-50 via-yellow-100 to-yellow-50 p-4 rounded-lg border-2 border-yellow-300 shadow-sm">
                    <h4 className="text-xs font-bold text-yellow-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span>🎯</span>
                      Meta y Umbral
                    </h4>
                    <p className="text-sm font-medium text-gray-800 whitespace-pre-wrap">{kpi.metaUmbral}</p>
                  </div>
                )}
                {kpi.responsableDato && (
                  <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded-lg border border-slate-200 shadow-sm">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2 flex items-center gap-2">
                      <span>👤</span>
                      Responsable del Dato
                    </h4>
                    <p className="text-base font-semibold text-gray-800">{kpi.responsableDato}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para previsualizar/editar/eliminar reporte */}
      {showReporteModal && selectedReporte && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                {isEditing ? <FiEdit2 size={24} /> : <FiEye size={24} />}
                {isEditing ? 'Editar Reporte' : 'Detalle del Reporte'}
              </h2>
              <button
                onClick={handleCloseReporteModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FiX size={24} />
              </button>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                {success}
              </div>
            )}

            {isEditing ? (
              <form onSubmit={handleUpdateReporte} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valor *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editFormData.valor}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, valor: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fecha *
                  </label>
                  <input
                    type="date"
                    required
                    value={editFormData.fecha}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, fecha: e.target.value })
                    }
                    max={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observaciones
                  </label>
                  <textarea
                    value={editFormData.observaciones}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, observaciones: e.target.value })
                    }
                    rows={4}
                    maxLength={1000}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Observaciones adicionales (opcional)"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {editFormData.observaciones?.length || 0}/1000 caracteres
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <FiSave size={18} />
                    Guardar
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 mb-1">Fecha del Reporte</p>
                      <p className="font-semibold text-gray-800">
                        {formatFechaDiaMesAnio(selectedReporte.fecha)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 mb-1">Valor</p>
                      <p className="font-semibold text-blue-600 text-lg">
                        {selectedReporte.valor.toFixed(2)}
                      </p>
                    </div>
                    {selectedReporte.observaciones && (
                      <div className="col-span-2">
                        <p className="text-gray-500 mb-1">Observaciones</p>
                        <p className="text-gray-800">{selectedReporte.observaciones}</p>
                      </div>
                    )}
                    <div className="col-span-2">
                      <p className="text-gray-500 mb-1">Fecha de Creación</p>
                      <p className="text-sm text-gray-600">
                        {new Date(selectedReporte.createdAt).toLocaleString('es-ES')}
                      </p>
                    </div>
                  </div>
                </div>

                {puedeCrearReportes && (
                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <button
                      onClick={handleEdit}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <FiEdit2 size={18} />
                      Editar
                    </button>
                    <button
                      onClick={handleDeleteReporteClick}
                      className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <FiTrash2 size={18} />
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal para crear reporte */}
      {showModal && puedeCrearReportes && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FiPlus size={24} />
                Reportar Avance
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <FiX size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  KPI
                </label>
                <input
                  type="text"
                  value={kpi.kpiNombre}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formData.valor}
                  onChange={(e) =>
                    setFormData({ ...formData, valor: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fecha *
                </label>
                <input
                  type="date"
                  required
                  value={formData.fecha}
                  onChange={(e) =>
                    setFormData({ ...formData, fecha: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Observaciones
                </label>
                <textarea
                  value={formData.observaciones}
                  onChange={(e) =>
                    setFormData({ ...formData, observaciones: e.target.value })
                  }
                  rows={4}
                  maxLength={1000}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ingresa observaciones adicionales (opcional)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.observaciones?.length ?? 0}/1000 caracteres
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  <FiSave size={18} />
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showDeleteReporteConfirm}
        onClose={handleDeleteReporteCancel}
        onConfirm={handleDeleteReporteConfirm}
        title="Eliminar reporte"
        message="¿Está seguro de eliminar este reporte? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteReporteLoading}
      />
    </main>
  );
}

export default function DetalleKPIPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'AGENTE', 'CONSULTA']}>
      <DetalleKPIContent />
    </ProtectedRoute>
  );
}
