'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { kpisService } from '@/services/kpis.service';
import { usersService } from '@/services/users.service';
import { KPI, CreateKPIRequest, UpdateKPIRequest } from '@/types/kpi';
import { componentsService } from '@/services/components.service';
import { Component, ComponentType } from '@/types/component';
import { User } from '@/types/auth';
import { FiEdit, FiX, FiSave, FiBarChart2, FiSearch } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

const ITEMS_PER_PAGE = 10;

function KPIsPageContent() {
  const { canAccessModule } = useAuth();
  const puedeEliminar = canAccessModule('KPIS', 'ADMIN');
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingKPI, setEditingKPI] = useState<KPI | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterComponente, setFilterComponente] = useState<string>('');
  const [filterEstado, setFilterEstado] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [formData, setFormData] = useState<CreateKPIRequest>({
    componenteId: 0,
    kpiNombre: '',
    objetivo: '',
    queResponde: '',
    queMide: '',
    baseContractual: '',
    formula: '',
    unidad: '',
    fuente: '',
    frecuencia: '',
    metaUmbral: '',
    responsableDatoUsuarioId: undefined,
    herramienta: '',
    riesgoControl: '',
    accionMitigacion: '',
    inicioMedicion: '',
    activo: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await kpisService.getAll();
      setKpis(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los KPIs');
      setKpis([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadComponents = useCallback(async () => {
    try {
      const data = await componentsService.getAll();
      setComponents(data);
    } catch {
      setComponents([]);
    }
  }, []);

  useEffect(() => {
    loadComponents();
  }, [loadComponents]);

  const loadUsers = useCallback(async () => {
    try {
      const data = await usersService.getAll();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  /** Nombre para mostrar en desplegable: nombres + apellidos o email */
  const getUserDisplayName = (u: User) =>
    [u.nombres, u.apellidos].filter(Boolean).join(' ').trim() || u.email || `Usuario ${u.id}`;

  // Obtener todos los componentes activos
  const getActiveComponents = () => {
    return components.filter(comp => comp.activo);
  };

  // Manejar cambio de componente - usar ID en lugar de nombre
  const handleComponenteChange = (componenteId: number) => {
    setFormData({
      ...formData,
      componenteId: componenteId,
    });
  };

  const handleOpenModal = (kpi?: KPI) => {
    if (kpi) {
      setEditingKPI(kpi);
      setFormData({
        componenteId: kpi.componenteId,
        kpiNombre: kpi.kpiNombre,
        objetivo: kpi.objetivo || '',
        queResponde: kpi.queResponde || '',
        queMide: kpi.queMide || '',
        baseContractual: kpi.baseContractual || '',
        formula: kpi.formula || '',
        unidad: kpi.unidad || '',
        fuente: kpi.fuente || '',
        frecuencia: kpi.frecuencia || '',
        metaUmbral: kpi.metaUmbral || '',
        responsableDatoUsuarioId: kpi.responsableDatoUsuarioId ?? undefined,
        herramienta: kpi.herramienta || '',
        riesgoControl: kpi.riesgoControl || '',
        accionMitigacion: kpi.accionMitigacion || '',
        inicioMedicion: kpi.inicioMedicion || '',
        activo: kpi.activo,
      });
    } else {
      setEditingKPI(null);
      setFormData({
        componenteId: 0,
        kpiNombre: '',
        objetivo: '',
        queResponde: '',
        queMide: '',
        baseContractual: '',
        formula: '',
        unidad: '',
        fuente: '',
        frecuencia: '',
        metaUmbral: '',
        responsableDatoUsuarioId: undefined,
        herramienta: '',
        riesgoControl: '',
        accionMitigacion: '',
        inicioMedicion: '',
        activo: true,
      });
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingKPI(null);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const payload = { ...formData } as Record<string, unknown>;
    if (!payload.inicioMedicion) delete payload.inicioMedicion;
    payload.responsableDatoUsuarioId = formData.responsableDatoUsuarioId ?? null;
    delete payload.responsableDato; // ya no se usa; el backend espera responsableDatoUsuarioId

    try {
      if (editingKPI) {
        await kpisService.update(editingKPI.id, payload as unknown as UpdateKPIRequest);
        setSuccess('KPI actualizado exitosamente');
      } else {
        await kpisService.create(payload as unknown as CreateKPIRequest);
        setSuccess('KPI creado exitosamente');
      }
      handleCloseModal();
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Error al guardar el KPI'
      );
    }
  };

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await kpisService.delete(deleteConfirmId);
      setSuccess('KPI eliminado exitosamente');
      setDeleteConfirmId(null);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el KPI');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData]);

  const handleToggleActive = async (id: number) => {
    try {
      await kpisService.toggleActive(id);
      loadData();
    } catch (err: any) {
      setError('Error al cambiar el estado del KPI');
    }
  };

  // Filtrar KPIs sobre la lista completa (búsqueda, componente y estado)
  const filteredKPIs = useMemo(() => {
    const term = (searchTerm || '').trim().toLowerCase();
    return kpis.filter((kpi) => {
      const matchesSearch = !term ||
        (kpi.kpiNombre || '').toLowerCase().includes(term) ||
        (kpi.componenteNombre || '').toLowerCase().includes(term);
      const matchesComponente = !filterComponente || (kpi.componenteNombre || '') === filterComponente;
      const matchesEstado =
        !filterEstado ||
        (filterEstado === 'activo' && kpi.activo) ||
        (filterEstado === 'inactivo' && !kpi.activo);
      return matchesSearch && matchesComponente && matchesEstado;
    });
  }, [kpis, searchTerm, filterComponente, filterEstado]);

  // Paginación sobre los resultados filtrados
  const totalFiltered = filteredKPIs.length;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalFiltered / ITEMS_PER_PAGE)), [totalFiltered]);
  const paginatedKPIs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredKPIs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredKPIs, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterComponente, filterEstado]);

  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-2">
              <FiBarChart2 size={32} />
              Parametrización de KPIs
            </h1>
            <button
              onClick={() => handleOpenModal()}
              className="w-full sm:w-auto bg-blue-600 text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <FiBarChart2 size={20} />
              Nuevo KPI
            </button>
          </div>

          {/* Filtros */}
          <div className="app-filters-panel">
            <div className="app-filters-field-wide">
              <label className="app-filters-label">Buscar por nombre o componente</label>
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="app-filters-input pl-9"
                />
              </div>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Filtrar por componente</label>
              <select
                value={filterComponente}
                onChange={(e) => setFilterComponente(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos los componentes</option>
                {components.map((comp) => (
                  <option key={comp.id} value={comp.nombre}>
                    {comp.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Estado</label>
              <select
                value={filterEstado}
                onChange={(e) => setFilterEstado(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos los estados</option>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-4">
              <AlertBanner message={error} variant="error" onDismiss={() => setError('')} />
            </div>
          )}

          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              {success}
            </div>
          )}

          {/* Vista de escritorio - Tabla */}
          <div className="app-table-wrap hidden lg:block max-w-full">
            <table className="w-full border-collapse app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Componente</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Nombre KPI</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Fórmula</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Unidad</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Estado</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedKPIs.map((kpi) => (
                  <tr key={kpi.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-3 font-medium">
                      {kpi.componenteNombre}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="max-w-xs min-w-0" title={kpi.kpiNombre}>
                        {kpi.kpiNombre}
                      </div>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-sm text-gray-600">
                      <div className="max-w-xs min-w-0" title={kpi.formula || '-'}>
                        {kpi.formula || '-'}
                      </div>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      {kpi.unidad || '-'}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          kpi.activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {kpi.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="app-actions-cell">
                        <ActionIconButton variant="edit" onClick={() => handleOpenModal(kpi)} />
                        <ActionIconButton
                          variant="toggle"
                          onClick={() => handleToggleActive(kpi.id)}
                          active={kpi.activo}
                        />
                        {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(kpi.id)} />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalFiltered > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={totalFiltered}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>

          {/* Vista móvil - Cards */}
          <div className="lg:hidden space-y-4">
            {paginatedKPIs.map((kpi) => (
              <div
                key={kpi.id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          kpi.activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {kpi.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-1">{kpi.kpiNombre}</h3>
                    <p className="text-sm text-gray-600 mb-2">{kpi.componenteNombre}</p>
                    {kpi.formula && (
                      <p className="text-xs text-gray-500 mb-1">{kpi.formula}</p>
                    )}
                  </div>
                  <div className="app-actions-cell">
                    <ActionIconButton variant="edit" onClick={() => handleOpenModal(kpi)} />
                    <ActionIconButton
                      variant="toggle"
                      onClick={() => handleToggleActive(kpi.id)}
                      active={kpi.activo}
                    />
                    {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(kpi.id)} />}
                  </div>
                </div>
              </div>
            ))}
            {totalFiltered > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={totalFiltered}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>

          {filteredKPIs.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No se encontraron KPIs
            </div>
          )}
        </div>
      </div>

      <Modal
        open={showModal}
        onClose={handleCloseModal}
        title={
          editingKPI ? (
            <>
              <FiEdit size={24} />
              Editar KPI
            </>
          ) : (
            <>
              <FiBarChart2 size={24} />
              Nuevo KPI
            </>
          )
        }
        size="xl"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-kpi"
              className="flex-1 app-btn-primary flex items-center justify-center gap-2"
            >
              {editingKPI ? (
                <>
                  <FiSave size={18} />
                  Actualizar
                </>
              ) : (
                <>
                  <FiBarChart2 size={18} />
                  Crear
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2"
            >
              <FiX size={18} />
              Cancelar
            </button>
          </div>
        }
      >
        <form id="form-kpi" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Componente *
                  </label>
                  <select
                    value={formData.componenteId}
                    onChange={(e) => handleComponenteChange(Number(e.target.value))}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="0">Seleccione un componente</option>
                    {getActiveComponents().map((comp) => (
                      <option key={comp.id} value={comp.id}>
                        {comp.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Tipo de Componente
                  </label>
                  <input
                    type="text"
                    value={
                      formData.componenteId > 0
                        ? (() => {
                            const componenteSeleccionado = components.find(comp => comp.id === formData.componenteId);
                            return componenteSeleccionado 
                              ? (componenteSeleccionado.tipo === ComponentType.CONTRACTUAL ? 'CONTRACTUAL' : 'ADMINISTRATIVO')
                              : 'Seleccione un componente primero';
                          })()
                        : 'Seleccione un componente primero'
                    }
                    disabled
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Nombre del KPI *
                </label>
                <input
                  type="text"
                  value={formData.kpiNombre}
                  onChange={(e) =>
                    setFormData({ ...formData, kpiNombre: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: KPI. Disponibilidad del Módulo"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Inicio medición
                </label>
                <input
                  type="date"
                  value={formData.inicioMedicion || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, inicioMedicion: e.target.value || undefined })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Objetivo
                </label>
                <textarea
                  value={formData.objetivo}
                  onChange={(e) =>
                    setFormData({ ...formData, objetivo: e.target.value })
                  }
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Objetivo del KPI"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    ¿Qué Responde?
                  </label>
                  <textarea
                    value={formData.queResponde}
                    onChange={(e) =>
                      setFormData({ ...formData, queResponde: e.target.value })
                    }
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="¿Qué pregunta responde este KPI?"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    ¿Qué Mide?
                  </label>
                  <textarea
                    value={formData.queMide}
                    onChange={(e) =>
                      setFormData({ ...formData, queMide: e.target.value })
                    }
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="¿Qué mide este KPI?"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Base Contractual
                </label>
                <textarea
                  value={formData.baseContractual}
                  onChange={(e) =>
                    setFormData({ ...formData, baseContractual: e.target.value })
                  }
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Base contractual del KPI"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Fórmula
                  </label>
                  <textarea
                    value={formData.formula}
                    onChange={(e) =>
                      setFormData({ ...formData, formula: e.target.value })
                    }
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                    placeholder="Ej: ((Total - Indisponibilidad) / Total) × 100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Unidad
                  </label>
                  <input
                    type="text"
                    value={formData.unidad}
                    onChange={(e) =>
                      setFormData({ ...formData, unidad: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ej: %, Minutos, Días"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Fuente
                  </label>
                  <input
                    type="text"
                    value={formData.fuente}
                    onChange={(e) =>
                      setFormData({ ...formData, fuente: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Fuente de datos"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Frecuencia
                  </label>
                  <input
                    type="text"
                    value={formData.frecuencia}
                    onChange={(e) =>
                      setFormData({ ...formData, frecuencia: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ej: Diario, Semanal, Mensual"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Meta y Umbral
                </label>
                <textarea
                  value={formData.metaUmbral}
                  onChange={(e) =>
                    setFormData({ ...formData, metaUmbral: e.target.value })
                  }
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: 🟢 ≥ 99.5% · 🟡 99.0–99.49% · 🔴 < 99.0%"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Responsable del Dato
                </label>
                <select
                  value={formData.responsableDatoUsuarioId ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData({
                      ...formData,
                      responsableDatoUsuarioId: v === '' ? undefined : Number(v),
                    });
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Seleccione</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {getUserDisplayName(u)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Herramienta
                </label>
                <input
                  type="text"
                  value={formData.herramienta}
                  onChange={(e) =>
                    setFormData({ ...formData, herramienta: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Herramienta utilizada para el KPI"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Riesgo y Control
                </label>
                <textarea
                  value={formData.riesgoControl}
                  onChange={(e) =>
                    setFormData({ ...formData, riesgoControl: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Descripción de riesgos y controles asociados"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Acción de Mitigación
                </label>
                <textarea
                  value={formData.accionMitigacion}
                  onChange={(e) =>
                    setFormData({ ...formData, accionMitigacion: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Acciones de mitigación para los riesgos identificados"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="activo"
                  checked={formData.activo}
                  onChange={(e) =>
                    setFormData({ ...formData, activo: e.target.checked })
                  }
                  className="mr-2"
                />
                <label htmlFor="activo" className="text-sm">
                  KPI activo
                </label>
              </div>

            </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar KPI"
        message="¿Está seguro de eliminar este KPI? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function KPIsPage() {
  return (
    <ProtectedRoute moduleCode="KPIS" requiredRole="CONSULTA">
      <KPIsPageContent />
    </ProtectedRoute>
  );
}
