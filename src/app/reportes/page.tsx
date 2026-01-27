'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { kpisService } from '@/services/kpis.service';
import { reportesKPIsService } from '@/services/reportes-kpis.service';
import { componentsService } from '@/services/components.service';
import { KPI } from '@/types/kpi';
import { Component } from '@/types/component';
import { ReporteKPI, CreateReporteKPIRequest, EstadisticasKPI } from '@/types/reporte-kpi';
import { FiBarChart2, FiTrendingUp, FiTrendingDown, FiPlus, FiSave, FiX, FiMenu, FiXCircle, FiEye } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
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

// Constantes
const ITEMS_PER_PAGE = 10;
const INITIAL_STATS_LOAD = 20;
const CHUNK_SIZE = 20;
const CHUNK_DELAY_MS = 200;
const CHART_DAYS = 30;

// Tipos auxiliares
interface EstadisticasKPIs {
  porTipo: Record<string, number>;
  porComponente: Record<number, { nombre: string; tipo: string; count: number }>;
}

interface StatsDefaults {
  promedio: number;
  minimo: number;
  maximo: number;
  totalReportes: number;
  ultimoValor: number | null;
}

const DEFAULT_STATS: StatsDefaults = {
  promedio: 0,
  minimo: 0,
  maximo: 0,
  totalReportes: 0,
  ultimoValor: null,
};

function ReportesPageContent() {
  const router = useRouter();
  const { user, hasRole, loading: authLoading } = useAuth();
  
  // Estados
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [allKpis, setAllKpis] = useState<KPI[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [selectedComponentId, setSelectedComponentId] = useState<number | null>(null);
  const [selectedTipo, setSelectedTipo] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [reportes, setReportes] = useState<ReporteKPI[]>([]);
  const [estadisticas, setEstadisticas] = useState<Record<number, EstadisticasKPI>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedKpi, setSelectedKpi] = useState<KPI | null>(null);
  const [formData, setFormData] = useState<CreateReporteKPIRequest>({
    kpiId: 0,
    valor: 0,
    fecha: new Date().toISOString().split('T')[0],
    observaciones: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Permisos memoizados
  const isConsulta = hasRole('CONSULTA');
  const isAgente = hasRole('AGENTE');
  const isAdmin = hasRole('ADMIN');
  const puedeCrearReportes = isAdmin || isAgente;
  const puedeVerDashboard = isAdmin || isConsulta;

  // Cargar estadísticas en chunks
  const loadEstadisticasEnChunks = useCallback((kpiIds: number[], delay: number = 0) => {
    setTimeout(() => {
      reportesKPIsService.getEstadisticasBatch(kpiIds)
        .then((stats) => {
          setEstadisticas((prev) => ({ ...prev, ...stats }));
        })
        .catch(() => {
          // Error silencioso - las estadísticas simplemente no se cargarán
        });
    }, delay);
  }, []);

  // Cargar datos básicos primero (rápido)
  const loadBasicData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Cargar KPIs y componentes en paralelo
      const [kpisData, componentsData] = await Promise.all([
        kpisService.getAll(),
        componentsService.getAll(),
      ]);

      const activeKpis = kpisData.filter((k) => k.activo);
      setAllKpis(activeKpis);
      setKpis(activeKpis);
      setComponents(componentsData.filter((c) => c.activo));

      // Permitir que la UI se muestre inmediatamente
      setLoading(false);

      // Cargar reportes y estadísticas en background
      const userRole = user.role?.tipo;
      const puedeVerDashboardActual = userRole === 'ADMIN' || userRole === 'CONSULTA';
      const esAgenteActual = userRole === 'AGENTE';

      if (puedeVerDashboardActual) {
        // Cargar reportes en background (no bloquea la UI)
        reportesKPIsService.getAll()
          .then((reportesData) => {
            setReportes(reportesData);
          })
          .catch(() => {
            // Error silencioso - los reportes simplemente no se cargarán
          });

        // Cargar estadísticas en batch para los primeros KPIs (los más visibles)
        const primerosKpis = activeKpis.slice(0, INITIAL_STATS_LOAD);
        if (primerosKpis.length > 0) {
          const kpiIds = primerosKpis.map((k) => k.id);
          loadEstadisticasEnChunks(kpiIds);
        }

        // Cargar el resto de estadísticas en chunks usando batch
        if (activeKpis.length > INITIAL_STATS_LOAD) {
          const remainingKpis = activeKpis.slice(INITIAL_STATS_LOAD);
          
          for (let i = 0; i < remainingKpis.length; i += CHUNK_SIZE) {
            const chunk = remainingKpis.slice(i, i + CHUNK_SIZE);
            const chunkIds = chunk.map((k) => k.id);
            loadEstadisticasEnChunks(chunkIds, i * CHUNK_DELAY_MS);
          }
        }
      } else if (esAgenteActual) {
        reportesKPIsService.getAll(undefined, user.id)
          .then((reportesData) => {
            setReportes(reportesData);
          })
          .catch(() => {
            // Error silencioso - los reportes simplemente no se cargarán
          });
      }
    } catch (err: any) {
      setError('Error al cargar los datos');
      setLoading(false);
    }
  }, [user, loadEstadisticasEnChunks]);

  // Cargar estadísticas de un KPI específico cuando se expande
  const loadKpiStats = useCallback(async (kpiId: number) => {
    // Si ya tenemos las estadísticas, no cargar de nuevo
    if (estadisticas[kpiId]) {
      return;
    }

    try {
      const stat = await reportesKPIsService.getEstadisticas(kpiId);
      setEstadisticas((prev) => ({ ...prev, [kpiId]: stat }));
    } catch (err) {
      // Error silencioso - las estadísticas simplemente no se cargarán
    }
  }, [estadisticas]);

  useEffect(() => {
    if (!authLoading && user) {
      loadBasicData();
    }
  }, [user, authLoading, loadBasicData]);

  // Memoizar KPIs filtrados por componente y tipo
  const kpisFiltrados = useMemo(() => {
    let filtered = allKpis;

    // Filtrar por componente
    if (selectedComponentId !== null) {
      filtered = filtered.filter((kpi) => kpi.componenteId === selectedComponentId);
    }

    // Filtrar por tipo de componente
    if (selectedTipo !== null) {
      filtered = filtered.filter((kpi) => {
        const component = components.find((c) => c.id === kpi.componenteId);
        return component?.tipo === selectedTipo;
      });
    }

    return filtered;
  }, [selectedComponentId, selectedTipo, allKpis, components]);

  useEffect(() => {
    setKpis(kpisFiltrados);
    setCurrentPage(1); // Resetear a la primera página cuando cambian los filtros
  }, [kpisFiltrados]);

  // Calcular paginación
  const totalPages = Math.ceil(kpis.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedKpis = kpis.slice(startIndex, endIndex);

  // Calcular estadísticas de KPIs por tipo y componente
  const estadisticasKPIs = useMemo<EstadisticasKPIs>(() => {
    const porTipo: Record<string, number> = {
      CONTRACTUAL: 0,
      ADMINISTRATIVO: 0,
    };

    const porComponente: Record<number, { nombre: string; tipo: string; count: number }> = {};

    allKpis.forEach((kpi) => {
      const component = components.find((c) => c.id === kpi.componenteId);
      if (component) {
        // Contar por tipo
        if (component.tipo === 'CONTRACTUAL' || component.tipo === 'ADMINISTRATIVO') {
          porTipo[component.tipo] = (porTipo[component.tipo] || 0) + 1;
        }

        // Contar por componente
        if (!porComponente[component.id]) {
          porComponente[component.id] = {
            nombre: component.nombre,
            tipo: component.tipo,
            count: 0,
          };
        }
        porComponente[component.id].count++;
      }
    });

    return { porTipo, porComponente };
  }, [allKpis, components]);

  const handleOpenModal = useCallback((kpi: KPI) => {
    setSelectedKpi(kpi);
    setFormData({
      kpiId: kpi.id,
      valor: 0,
      fecha: new Date().toISOString().split('T')[0],
      observaciones: '',
    });
    setShowModal(true);
    setError('');
    setSuccess('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedKpi(null);
    setError('');
    setSuccess('');
  }, []);

  const handleToggleDetail = useCallback((kpiId: number) => {
    router.push(`/reportes/detalle/${kpiId}`);
  }, [router]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await reportesKPIsService.create(formData);
      setSuccess('Reporte creado exitosamente');
      handleCloseModal();
      
      // Recargar solo los datos necesarios
      const userRole = user?.role?.tipo;
      const puedeVerDashboardActual = userRole === 'ADMIN' || userRole === 'CONSULTA';
      
      if (puedeVerDashboardActual) {
        // Recargar reportes y estadísticas del KPI afectado
        const [reportesData, stat] = await Promise.all([
          reportesKPIsService.getAll(),
          reportesKPIsService.getEstadisticas(formData.kpiId),
        ]);
        setReportes(reportesData);
        setEstadisticas((prev) => ({ ...prev, [formData.kpiId]: stat }));
      } else {
        const reportesData = await reportesKPIsService.getAll(undefined, user?.id);
        setReportes(reportesData);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error al crear el reporte');
    }
  }, [formData, user, handleCloseModal]);

  const getDatosGrafico = useCallback((kpiId: number) => {
    const fechaFin = new Date();
    const fechaInicio = new Date();
    fechaInicio.setDate(fechaInicio.getDate() - CHART_DAYS);

    const reportesKpi = reportes.filter(
      (r) =>
        r.kpiId === kpiId &&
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
        fecha: new Date(fecha).toLocaleDateString('es-ES', {
          month: 'short',
          day: 'numeric',
        }),
        valor: valores.reduce((a, b) => a + b, 0) / valores.length,
        cantidad: valores.length,
      }))
      .sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  }, [reportes]);

  // Calcular tendencia
  const calcularTendencia = useCallback((stats: EstadisticasKPI): number => {
    if (stats.ultimoValor === null || stats.promedio <= 0) {
      return 0;
    }
    return ((stats.ultimoValor - stats.promedio) / stats.promedio) * 100;
  }, []);

  // Obtener estadísticas de un KPI con valores por defecto
  const getStats = useCallback((kpiId: number): EstadisticasKPI => {
    return estadisticas[kpiId] || DEFAULT_STATS;
  }, [estadisticas]);

  // Handlers de filtros
  const handleTipoFilter = useCallback((tipo: string) => {
    setSelectedTipo(selectedTipo === tipo ? null : tipo);
    setSelectedComponentId(null);
  }, [selectedTipo]);

  const handleComponentFilter = useCallback((componentId: number) => {
    setSelectedComponentId(selectedComponentId === componentId ? null : componentId);
  }, [selectedComponentId]);

  // Obtener título y descripción según el contexto
  const pageTitle = useMemo(() => {
    if (selectedComponentId) {
      const component = components.find((c) => c.id === selectedComponentId);
      return `KPIs - ${component?.nombre || ''}`;
    }
    if (isAdmin || isConsulta) {
      return 'Reportes y Estadísticas de KPIs';
    }
    return 'Mis Reportes de KPIs';
  }, [selectedComponentId, components, isAdmin, isConsulta]);

  const pageDescription = useMemo(() => {
    if (selectedComponentId) {
      return `Mostrando ${kpis.length} KPI${kpis.length !== 1 ? 's' : ''} del componente seleccionado`;
    }
    if (selectedTipo) {
      const tipoNombre = selectedTipo === 'CONTRACTUAL' ? 'Contractual' : 'Administrativo';
      return `Mostrando ${kpis.length} KPI${kpis.length !== 1 ? 's' : ''} de tipo ${tipoNombre}`;
    }
    if (isAdmin) {
      return 'Visualiza contadores, gráficos y crea reportes de avance de los KPIs';
    }
    if (isConsulta) {
      return 'Visualiza contadores y gráficos de comportamiento de los KPIs';
    }
    return 'Reporta tus avances y visualiza tu historial de reportes';
  }, [selectedComponentId, selectedTipo, kpis.length, isAdmin, isConsulta]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Componente de tarjeta de KPI para móvil
  const KpiCard = React.memo(({ kpi }: { kpi: KPI }) => {
    const stats = getStats(kpi.id);
    const tendencia = calcularTendencia(stats);

    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-base font-semibold text-gray-900 mb-1">
            {kpi.kpiNombre}
          </h3>
          <p className="text-sm text-gray-600">{kpi.componenteNombre}</p>
        </div>

        <div className="p-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Último Valor</p>
            <p className="text-lg font-bold text-blue-600">
              {stats.ultimoValor !== null ? stats.ultimoValor.toFixed(2) : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Promedio</p>
            <p className="text-lg font-semibold text-gray-700">
              {stats.promedio.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Reportes</p>
            <p className="text-lg font-semibold text-gray-700">{stats.totalReportes}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Tendencia</p>
            {tendencia !== 0 ? (
              <div
                className={`inline-flex items-center gap-1 text-sm ${
                  tendencia > 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {tendencia > 0 ? (
                  <FiTrendingUp size={16} />
                ) : (
                  <FiTrendingDown size={16} />
                )}
                {Math.abs(tendencia).toFixed(1)}%
              </div>
            ) : (
              <span className="text-sm text-gray-400">-</span>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={() => handleToggleDetail(kpi.id)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors text-sm border border-blue-200 hover:border-blue-300"
            title="Ver Detalle"
          >
            <FiEye size={14} />
            <span>Ver Detalle</span>
          </button>
        </div>
      </div>
    );
  });

  KpiCard.displayName = 'KpiCard';

  // Componente de fila de tabla para desktop
  const TableRow = React.memo(({ kpi }: { kpi: KPI }) => {
    const stats = getStats(kpi.id);
    const tendencia = calcularTendencia(stats);

    return (
      <tr className="hover:bg-gray-50 transition-colors">
        <td className="px-4 py-3">
          <div className="text-sm font-medium text-gray-900">
            {kpi.kpiNombre}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="text-sm text-gray-600">{kpi.componenteNombre}</div>
        </td>
        <td className="px-4 py-3 text-center">
          <span className="text-sm font-bold text-blue-600">
            {stats.ultimoValor !== null ? stats.ultimoValor.toFixed(2) : 'N/A'}
          </span>
        </td>
        <td className="px-4 py-3 text-center">
          <span className="text-sm text-gray-700">
            {stats.promedio.toFixed(2)}
          </span>
        </td>
        <td className="px-4 py-3 text-center">
          <span className="text-sm text-gray-700">{stats.totalReportes}</span>
        </td>
        <td className="px-4 py-3 text-center">
          {tendencia !== 0 ? (
            <div
              className={`inline-flex items-center gap-1 text-xs ${
                tendencia > 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {tendencia > 0 ? (
                <FiTrendingUp size={14} />
              ) : (
                <FiTrendingDown size={14} />
              )}
              {Math.abs(tendencia).toFixed(1)}%
            </div>
          ) : (
            <span className="text-xs text-gray-400">-</span>
          )}
        </td>
        <td className="px-4 py-3 text-center">
          <button
            onClick={() => handleToggleDetail(kpi.id)}
            className="inline-flex items-center gap-1 px-2 py-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors text-xs"
            title="Ver Detalle"
          >
            <FiEye size={14} />
            <span>Ver</span>
          </button>
        </td>
      </tr>
    );
  });

  TableRow.displayName = 'TableRow';

  return (
    <main className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto max-w-7xl">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Contenido principal */}
          <div className="flex-1 transition-all duration-300 min-w-0">
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-2">
                <FiBarChart2 size={32} />
                {pageTitle}
              </h1>
              <p className="text-gray-600 mt-2">{pageDescription}</p>
            </div>

            {/* Indicadores de Filtrado */}
            {puedeVerDashboard && (
              <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total KPIs */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Total KPIs</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">{allKpis.length}</p>
                    </div>
                    <div className="bg-blue-100 rounded-full p-3">
                      <FiBarChart2 className="text-blue-600" size={24} />
                    </div>
                  </div>
                </div>

                {/* KPIs Contractuales */}
                <button
                  onClick={() => handleTipoFilter('CONTRACTUAL')}
                  className={`bg-white rounded-lg shadow-md border-2 p-4 transition-all ${
                    selectedTipo === 'CONTRACTUAL'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Contractuales</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">
                        {estadisticasKPIs.porTipo.CONTRACTUAL || 0}
                      </p>
                    </div>
                    <div className={`rounded-full p-3 ${
                      selectedTipo === 'CONTRACTUAL' ? 'bg-blue-600' : 'bg-orange-100'
                    }`}>
                      <FiBarChart2 className={selectedTipo === 'CONTRACTUAL' ? 'text-white' : 'text-orange-600'} size={24} />
                    </div>
                  </div>
                </button>

                {/* KPIs Administrativos */}
                <button
                  onClick={() => handleTipoFilter('ADMINISTRATIVO')}
                  className={`bg-white rounded-lg shadow-md border-2 p-4 transition-all ${
                    selectedTipo === 'ADMINISTRATIVO'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Administrativos</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">
                        {estadisticasKPIs.porTipo.ADMINISTRATIVO || 0}
                      </p>
                    </div>
                    <div className={`rounded-full p-3 ${
                      selectedTipo === 'ADMINISTRATIVO' ? 'bg-blue-600' : 'bg-green-100'
                    }`}>
                      <FiBarChart2 className={selectedTipo === 'ADMINISTRATIVO' ? 'text-white' : 'text-green-600'} size={24} />
                    </div>
                  </div>
                </button>

                {/* KPIs Filtrados Actuales */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Mostrando</p>
                      <p className="text-2xl font-bold text-blue-600 mt-1">{kpis.length}</p>
                    </div>
                    <div className="bg-blue-100 rounded-full p-3">
                      <FiEye className="text-blue-600" size={24} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                {success}
              </div>
            )}

            {puedeVerDashboard && (
              <>
                {/* Vista de tabla para desktop */}
                <div className="hidden lg:block bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gradient-to-r from-blue-50 to-blue-100 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            KPI
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Componente
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Último Valor
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Promedio
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Total Reportes
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Tendencia
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {kpis.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                              No hay KPIs disponibles
                            </td>
                          </tr>
                        ) : (
                          paginatedKpis.map((kpi) => (
                            <TableRow key={kpi.id} kpi={kpi} />
                          ))
                        )}
                      </tbody>
                    </table>
                    {kpis.length > 0 && (
                      <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                        totalItems={kpis.length}
                        itemsPerPage={ITEMS_PER_PAGE}
                      />
                    )}
                  </div>
                </div>

                {/* Vista de tarjetas para móvil/tablet */}
                <div className="lg:hidden space-y-4">
                  {kpis.length === 0 ? (
                    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 text-center text-gray-500">
                      No hay KPIs disponibles
                    </div>
                  ) : (
                    paginatedKpis.map((kpi) => (
                      <KpiCard key={kpi.id} kpi={kpi} />
                    ))
                  )}
                </div>
              </>
            )}

            {puedeCrearReportes && !puedeVerDashboard && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 border border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-800 mb-4">
                    {isAdmin ? 'Reportes Recientes' : 'Mis Reportes Recientes'}
                  </h2>
                  {reportes.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">
                      {isAdmin ? 'No hay reportes registrados aún' : 'No has creado ningún reporte aún'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {reportes.slice(0, 10).map((reporte) => {
                        const kpi = kpis.find((k) => k.id === reporte.kpiId);
                        return (
                          <div
                            key={reporte.id}
                            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-800">
                                  {kpi?.kpiNombre || 'KPI no encontrado'}
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                  Valor: <span className="font-medium">{reporte.valor}</span> | Fecha:{' '}
                                  {new Date(reporte.fecha).toLocaleDateString('es-ES')}
                                </p>
                                {reporte.observaciones && (
                                  <p className="text-sm text-gray-500 mt-2">{reporte.observaciones}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar de Componentes */}
          {puedeVerDashboard && (
            <>
              <button
                onClick={() => setShowSidebar(!showSidebar)}
                className="lg:hidden fixed bottom-4 right-4 z-40 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 transition-colors"
                aria-label="Toggle sidebar"
              >
                {showSidebar ? <FiXCircle size={24} /> : <FiMenu size={24} />}
              </button>

              <aside
                className={`fixed lg:sticky top-16 lg:top-0 w-full lg:w-[320px] h-[calc(100vh-64px)] bg-white rounded-lg shadow-md border border-gray-200 z-30 transition-transform duration-300 overflow-hidden flex flex-col ${
                  showSidebar ? 'translate-x-0' : 'translate-x-full'
                } lg:translate-x-0`}
              >
                <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-lg">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      <FiBarChart2 size={20} />
                      Componentes
                    </h2>
                    <button
                      onClick={() => setShowSidebar(false)}
                      className="lg:hidden text-gray-500 hover:text-gray-700"
                      aria-label="Cerrar sidebar"
                    >
                      <FiX size={20} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {/* Lista de Componentes */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3 px-2">
                      Componentes
                    </h3>
                    <div className="space-y-2">
                      {components
                        .filter((comp) => {
                          // Si hay filtro por tipo, solo mostrar componentes de ese tipo
                          if (selectedTipo) {
                            return comp.tipo === selectedTipo;
                          }
                          return true;
                        })
                        .map((component) => {
                          const kpisCount = estadisticasKPIs.porComponente[component.id]?.count || 0;
                          const isSelected = selectedComponentId === component.id;

                          return (
                            <button
                              key={component.id}
                              onClick={() => handleComponentFilter(component.id)}
                              className={`w-full text-left px-4 py-3 rounded-lg transition-colors border ${
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-700 shadow-md'
                                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-sm truncate">{component.nombre}</div>
                                  <div
                                    className={`text-xs mt-1 ${
                                      isSelected ? 'opacity-80' : 'text-gray-500'
                                    }`}
                                  >
                                    {component.tipo === 'CONTRACTUAL'
                                      ? 'Contractual'
                                      : 'Administrativo'}
                                  </div>
                                </div>
                                <div
                                  className={`flex-shrink-0 ml-2 px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-blue-100 text-blue-700'
                                  }`}
                                >
                                  {kpisCount}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {selectedComponentId && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-xs text-blue-800">
                        Mostrando {kpis.length} KPI{kpis.length !== 1 ? 's' : ''} del componente
                        seleccionado
                      </p>
                    </div>
                  )}
                </div>
              </aside>

              {showSidebar && (
                <div
                  className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-20"
                  onClick={() => setShowSidebar(false)}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal para crear reporte */}
      {showModal && selectedKpi && puedeCrearReportes && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 lg:p-8 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <FiBarChart2 size={24} />
                Reportar Avance
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                title="Cerrar"
              >
                <FiX size={24} />
              </button>
            </div>

            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <p className="font-semibold text-gray-800">{selectedKpi.kpiNombre}</p>
              <p className="text-sm text-gray-600">{selectedKpi.componenteNombre}</p>
              {selectedKpi.formula && (
                <p className="text-xs text-gray-500 mt-1 font-mono">{selectedKpi.formula}</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Valor *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.valor}
                  onChange={(e) =>
                    setFormData({ ...formData, valor: parseFloat(e.target.value) || 0 })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Fecha *
                </label>
                <input
                  type="date"
                  value={formData.fecha}
                  onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                  required
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Observaciones
                </label>
                <textarea
                  value={formData.observaciones}
                  onChange={(e) =>
                    setFormData({ ...formData, observaciones: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Observaciones adicionales sobre el reporte (opcional)"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors"
                >
                  <FiSave size={18} />
                  Guardar Reporte
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2 transition-colors"
                >
                  <FiX size={18} />
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ReportesPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'AGENTE', 'CONSULTA']}>
      <ReportesPageContent />
    </ProtectedRoute>
  );
}
