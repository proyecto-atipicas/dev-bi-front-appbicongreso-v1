'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import ProtectedRoute from '@/components/ProtectedRoute';
import { actividadesCronogramaService } from '@/services/actividades-cronograma.service';
import { componentsService } from '@/services/components.service';
import { usersService } from '@/services/users.service';
import { ActividadCronograma } from '@/types/actividad-cronograma';
import { Component } from '@/types/component';
import type { User } from '@/types/auth';
import { FiTrendingUp, FiLayers, FiCheckSquare, FiFilter, FiX, FiClock, FiUsers } from 'react-icons/fi';

const CronogramaFrappeGantt = dynamic(
  () => import('@/components/CronogramaFrappeGantt').then((mod) => mod.default),
  { ssr: false, loading: () => <div className="h-[320px] flex items-center justify-center text-gray-500">Cargando cronograma...</div> },
);
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

/* Paleta del sistema (globals.css): primary, secondary, warning, error, primary-dark, secondary-dark, primary-light, secondary-light */
const CHART_COLORS = ['#2563eb', '#16a34a', '#eab308', '#ef4444', '#1e40af', '#15803d', '#3b82f6', '#22c55e'];

function SeguimientoContent() {
  const [actividades, setActividades] = useState<ActividadCronograma[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState<{
    componenteId: number | '';
    responsableId: number | '';
    estadoEjecucion: string;
    estadoPlazo: string;
  }>({
    componenteId: '',
    responsableId: '',
    estadoEjecucion: '',
    estadoPlazo: '',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [actResult, compResult, usersResult] = await Promise.allSettled([
        actividadesCronogramaService.getAll(undefined, 'CLIENTE'),
        componentsService.getAll(),
        usersService.getAll(),
      ]);
      setActividades(actResult.status === 'fulfilled' && Array.isArray(actResult.value) ? actResult.value : []);
      setComponents(compResult.status === 'fulfilled' && Array.isArray(compResult.value) ? compResult.value.filter((c: Component) => c.activo) : []);
      setUsers(usersResult.status === 'fulfilled' && Array.isArray(usersResult.value) ? usersResult.value : []);
      const errMsg = actResult.status === 'rejected' ? (actResult.reason?.message || 'Error al cargar actividades') : compResult.status === 'rejected' ? (compResult.reason?.message || 'Error al cargar componentes') : '';
      if (errMsg) setError(errMsg);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
      setActividades([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const actividadesFiltradas = useMemo(() => {
    return actividades.filter((a) => {
      if (filtros.componenteId !== '' && a.componenteId !== filtros.componenteId) return false;
      if (filtros.responsableId !== '' && a.usuarioId !== filtros.responsableId) return false;
      if (filtros.estadoEjecucion !== '' && (a.estadoActividadEjecucion || '') !== filtros.estadoEjecucion) return false;
      if (filtros.estadoPlazo !== '' && (a.estadoActividadPlazo || '') !== filtros.estadoPlazo) return false;
      return true;
    });
  }, [actividades, filtros]);

  const componentesEnFiltro = useMemo(() => {
    const ids = new Set(actividadesFiltradas.map((a) => a.componenteId));
    return ids.size;
  }, [actividadesFiltradas]);

  const enPlazoCount = useMemo(() => {
    return actividadesFiltradas.filter((a) => (a.estadoActividadPlazo || '').toUpperCase().trim() === 'EN PLAZO').length;
  }, [actividadesFiltradas]);

  const responsablesCount = useMemo(() => {
    return new Set(actividadesFiltradas.map((a) => a.usuarioId)).size;
  }, [actividadesFiltradas]);

  const datosPorComponente = useMemo(() => {
    const porComponente = new Map<number, number>();
    actividadesFiltradas.forEach((a) => {
      porComponente.set(a.componenteId, (porComponente.get(a.componenteId) ?? 0) + 1);
    });
    return Array.from(porComponente.entries())
      .map(([componenteId, total]) => {
        const comp = components.find((c) => c.id === componenteId);
        const nombre = comp?.nombre ?? `Componente ${componenteId}`;
        return { nombre, total, componenteId };
      })
      .sort((a, b) => b.total - a.total);
  }, [actividadesFiltradas, components]);

  const totalActividadesFiltradas = actividadesFiltradas.length;
  const hayFiltrosActivos = filtros.componenteId !== '' || filtros.responsableId !== '' || filtros.estadoEjecucion !== '' || filtros.estadoPlazo !== '';

  const opcionesEstadoEjecucion = useMemo(() => {
    const set = new Set(actividades.map((a) => a.estadoActividadEjecucion).filter(Boolean));
    return Array.from(set).sort();
  }, [actividades]);

  const opcionesEstadoPlazo = useMemo(() => {
    const set = new Set(actividades.map((a) => a.estadoActividadPlazo).filter(Boolean));
    return Array.from(set).sort();
  }, [actividades]);

  const responsablesEnActividades = useMemo(() => {
    const ids = new Set(actividades.map((a) => a.usuarioId));
    return users.filter((u) => ids.has(u.id));
  }, [actividades, users]);

  const datosPorResponsable = useMemo(() => {
    const porUsuario = new Map<number, number>();
    actividadesFiltradas.forEach((a) => {
      porUsuario.set(a.usuarioId, (porUsuario.get(a.usuarioId) ?? 0) + 1);
    });
    return Array.from(porUsuario.entries())
      .map(([usuarioId, total]) => {
        const user = users.find((u) => u.id === usuarioId);
        const nombre = user ? `${user.nombres} ${user.apellidos}`.trim() || user?.email || `Usuario ${usuarioId}` : `Usuario ${usuarioId}`;
        return { nombre, total, usuarioId };
      })
      .sort((a, b) => b.total - a.total);
  }, [actividadesFiltradas, users]);

  const datosPorEstado = useMemo(() => {
    const porEstado = new Map<string, number>();
    actividadesFiltradas.forEach((a) => {
      const estado = a.estadoActividadEjecucion || 'Sin estado';
      porEstado.set(estado, (porEstado.get(estado) ?? 0) + 1);
    });
    return Array.from(porEstado.entries())
      .map(([nombre, total]) => ({ nombre, total }))
      .sort((a, b) => b.total - a.total);
  }, [actividadesFiltradas]);

  const limpiarFiltros = () => {
    setFiltros({
      componenteId: '',
      responsableId: '',
      estadoEjecucion: '',
      estadoPlazo: '',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-80px)] bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto max-w-7xl space-y-6">
        {/* Fila 1: Título */}
        <header>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-3">
            <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-white shadow-sm border border-gray-200">
              <FiTrendingUp className="text-blue-600" size={28} />
            </span>
            Seguimiento - Cronograma cliente
          </h1>
        </header>

        {/* Fila 2: Filtros en barra contenida */}
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
            <span className="text-xs font-medium text-gray-500 flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
              <FiFilter size={14} />
              Filtros
            </span>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <select
                value={filtros.componenteId}
                onChange={(e) => setFiltros((f) => ({ ...f, componenteId: e.target.value === '' ? '' : Number(e.target.value) }))}
                className="w-full min-w-0 max-w-[200px] sm:max-w-[180px] px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white text-gray-700 truncate"
                title="Componente"
              >
                <option value="">Componente: Todos</option>
                {components.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
              <select
                value={filtros.responsableId}
                onChange={(e) => setFiltros((f) => ({ ...f, responsableId: e.target.value === '' ? '' : Number(e.target.value) }))}
                className="w-full min-w-0 max-w-[200px] sm:max-w-[180px] px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white text-gray-700 truncate"
                title="Responsable"
              >
                <option value="">Responsable: Todos</option>
                {responsablesEnActividades.map((u) => (
                  <option key={u.id} value={u.id}>{`${u.nombres} ${u.apellidos}`.trim() || u.email}</option>
                ))}
              </select>
              <select
                value={filtros.estadoEjecucion}
                onChange={(e) => setFiltros((f) => ({ ...f, estadoEjecucion: e.target.value }))}
                className="w-full min-w-0 max-w-[200px] sm:max-w-[160px] px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white text-gray-700 truncate"
                title="Estado ejecución"
              >
                <option value="">Estado: Todos</option>
                {opcionesEstadoEjecucion.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              <select
                value={filtros.estadoPlazo}
                onChange={(e) => setFiltros((f) => ({ ...f, estadoPlazo: e.target.value }))}
                className="w-full min-w-0 max-w-[200px] sm:max-w-[160px] px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white text-gray-700 truncate"
                title="Plazo"
              >
                <option value="">Plazo: Todos</option>
                {opcionesEstadoPlazo.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              {hayFiltrosActivos && (
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-colors shrink-0"
                >
                  <FiX size={14} />
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
        )}

        {hayFiltrosActivos && (
          <p className="text-sm text-gray-500">
            Mostrando {totalActividadesFiltradas} de {actividades.length} actividades
            {componentesEnFiltro !== components.length && ` · ${componentesEnFiltro} componente(s)`}
          </p>
        )}

        {/* Fila 2: 4 tarjetas de resumen (icono izquierda, texto derecha) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-xl shadow-sm border border-emerald-200/80 p-3 flex flex-row items-center gap-3 bg-emerald-50/90">
            <div className="w-10 h-10 rounded-lg bg-emerald-100/90 flex items-center justify-center shrink-0 border border-emerald-200/50">
              <FiCheckSquare className="text-emerald-700" size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex flex-col gap-0.5">
              <p className="text-[9px] font-medium text-emerald-800/90 uppercase tracking-wide leading-tight">
                Total Entregables
              </p>
              <p className="text-lg font-bold text-gray-900 leading-tight">{totalActividadesFiltradas}</p>
            </div>
          </div>
          <div className="rounded-xl shadow-sm border border-blue-200/80 p-3 flex flex-row items-center gap-3 bg-blue-50/90">
            <div className="w-10 h-10 rounded-lg bg-blue-100/90 flex items-center justify-center shrink-0 border border-blue-200/50">
              <FiLayers className="text-blue-700" size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex flex-col gap-0.5">
              <p className="text-[9px] font-medium text-blue-800/90 uppercase tracking-wide leading-tight">
                Componentes
              </p>
              <p className="text-lg font-bold text-gray-900 leading-tight">
                {hayFiltrosActivos ? componentesEnFiltro : components.length}
              </p>
            </div>
          </div>
          <div className="rounded-xl shadow-sm border border-slate-200 p-3 flex flex-row items-center gap-3 bg-slate-50">
            <div className="w-10 h-10 rounded-lg bg-slate-200/90 flex items-center justify-center shrink-0 border border-slate-300/50">
              <FiClock className="text-slate-700" size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex flex-col gap-0.5">
              <p className="text-[9px] font-medium text-slate-600 uppercase tracking-wide leading-tight">
                EN PLAZO
              </p>
              <p className="text-lg font-bold text-gray-900 leading-tight">{enPlazoCount}</p>
            </div>
          </div>
          <div className="rounded-xl shadow-sm border border-violet-200/80 p-3 flex flex-row items-center gap-3 bg-violet-50/90">
            <div className="w-10 h-10 rounded-lg bg-violet-100/90 flex items-center justify-center shrink-0 border border-violet-200/50">
              <FiUsers className="text-violet-700" size={20} strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex flex-col gap-0.5">
              <p className="text-[9px] font-medium text-violet-800/90 uppercase tracking-wide leading-tight">
                Responsables
              </p>
              <p className="text-lg font-bold text-gray-900 leading-tight">{responsablesCount}</p>
            </div>
          </div>
        </section>

        {/* Fila 3: 3 gráficas de barras horizontales */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">Actividades por Componente</h3>
            {datosPorComponente.length === 0 ? (
              <p className="text-gray-500 text-xs py-8 text-center">No hay datos para mostrar.</p>
            ) : (
              <div className="h-56 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={datosPorComponente}
                    margin={{ top: 2, right: 12, left: 2, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                    <YAxis type="category" dataKey="nombre" width={120} tick={{ fontSize: 9 }} tickFormatter={(v) => (v.length > 24 ? `${v.slice(0, 22)}...` : v)} />
                    <Tooltip formatter={(value: number) => [value, 'Actividades']} contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="total" name="Actividades" radius={[0, 3, 3, 0]} barSize={14}>
                      {datosPorComponente.map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">Actividades por Estado de Ejecución</h3>
            {datosPorEstado.length === 0 ? (
              <p className="text-gray-500 text-xs py-8 text-center">No hay datos para mostrar.</p>
            ) : (
              <div className="h-56 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={datosPorEstado}
                    margin={{ top: 2, right: 12, left: 2, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                    <YAxis type="category" dataKey="nombre" width={120} tick={{ fontSize: 9 }} tickFormatter={(v) => (v.length > 24 ? `${v.slice(0, 22)}...` : v)} />
                    <Tooltip formatter={(value: number) => [value, 'Actividades']} contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="total" name="Actividades" radius={[0, 3, 3, 0]} barSize={14}>
                      {datosPorEstado.map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">Actividades por Responsable</h3>
            {datosPorResponsable.length === 0 ? (
              <p className="text-gray-500 text-xs py-8 text-center">No hay datos para mostrar.</p>
            ) : (
              <div className="h-56 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={datosPorResponsable}
                    margin={{ top: 2, right: 12, left: 2, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} width={28} />
                    <YAxis type="category" dataKey="nombre" width={120} tick={{ fontSize: 9 }} tickFormatter={(v) => (v.length > 24 ? `${v.slice(0, 22)}...` : v)} />
                    <Tooltip formatter={(value: number) => [value, 'Actividades']} contentStyle={{ fontSize: 11 }} />
                    <Bar dataKey="total" name="Actividades" radius={[0, 3, 3, 0]} barSize={14}>
                      {datosPorResponsable.map((_, index) => (
                        <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>

        {/* Fila 4: Cronograma Gantt a ancho completo */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6 overflow-hidden">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Cronograma interno (vista Gantt)</h2>
            {hayFiltrosActivos && (
              <p className="text-sm text-gray-500 mt-1">
                {actividadesFiltradas.length} {actividadesFiltradas.length === 1 ? 'actividad' : 'actividades'} según filtros aplicados
              </p>
            )}
          </div>
          <div className="min-w-0 w-full">
            <CronogramaFrappeGantt
              actividades={actividadesFiltradas}
              height={Math.min(Math.max(320, actividadesFiltradas.length * 36), 520)}
              defaultViewMode="Week"
            />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function SeguimientoPage() {
  return (
    <ProtectedRoute moduleCode="CRONOGRAMA_CLIENTE" requiredRole="CONSULTA">
      <SeguimientoContent />
    </ProtectedRoute>
  );
}
