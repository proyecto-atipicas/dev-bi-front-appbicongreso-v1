'use client';

import { useState, useEffect, useMemo } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { kpisService } from '@/services/kpis.service';
import { KPI, CreateKPIRequest, UpdateKPIRequest } from '@/types/kpi';
import { componentsService } from '@/services/components.service';
import { Component, ComponentType } from '@/types/component';
import { FiEdit, FiTrash2, FiPower, FiX, FiSave, FiBarChart2, FiSearch } from 'react-icons/fi';
import Pagination from '@/components/Pagination';

function KPIsPageContent() {
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingKPI, setEditingKPI] = useState<KPI | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterComponente, setFilterComponente] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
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
    responsableDato: '',
    herramienta: '',
    riesgoControl: '',
    accionMitigacion: '',
    activo: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadData();
    loadComponents();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await kpisService.getAll();
      setKpis(data);
    } catch (err: any) {
      setError('Error al cargar los KPIs');
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const data = await componentsService.getAll();
      setComponents(data);
    } catch (err: any) {
      // Error silencioso - los componentes simplemente no se cargarán
    }
  };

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
        responsableDato: kpi.responsableDato || '',
        herramienta: kpi.herramienta || '',
        riesgoControl: kpi.riesgoControl || '',
        accionMitigacion: kpi.accionMitigacion || '',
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
        responsableDato: '',
        herramienta: '',
        riesgoControl: '',
        accionMitigacion: '',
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

    try {
      if (editingKPI) {
        await kpisService.update(editingKPI.id, formData);
        setSuccess('KPI actualizado exitosamente');
      } else {
        await kpisService.create(formData);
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

  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de eliminar este KPI?')) {
      return;
    }

    try {
      await kpisService.delete(id);
      setSuccess('KPI eliminado exitosamente');
      loadData();
    } catch (err: any) {
      setError('Error al eliminar el KPI');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await kpisService.toggleActive(id);
      loadData();
    } catch (err: any) {
      setError('Error al cambiar el estado del KPI');
    }
  };

  // Filtrar KPIs
  const filteredKPIs = kpis.filter((kpi) => {
    const matchesSearch = kpi.kpiNombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      kpi.componenteNombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesComponente = !filterComponente || kpi.componenteNombre === filterComponente;
    return matchesSearch && matchesComponente;
  });

  // Calcular paginación
  useEffect(() => {
    setCurrentPage(1); // Resetear a la primera página cuando cambian los filtros
  }, [searchTerm, filterComponente]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredKPIs.length / itemsPerPage));
  }, [filteredKPIs.length, itemsPerPage]);

  const paginatedKPIs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredKPIs.slice(startIndex, endIndex);
  }, [filteredKPIs, currentPage, itemsPerPage]);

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
          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar por nombre o componente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={filterComponente}
              onChange={(e) => setFilterComponente(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos los componentes</option>
              {components.map((comp) => (
                <option key={comp.id} value={comp.nombre}>
                  {comp.nombre}
                </option>
              ))}
            </select>
          </div>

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

          {/* Vista de escritorio - Tabla */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full border-collapse">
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
                      <div className="max-w-xs truncate" title={kpi.kpiNombre}>
                        {kpi.kpiNombre}
                      </div>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-sm text-gray-600">
                      <div className="max-w-xs truncate" title={kpi.formula || '-'}>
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
                      <div className="flex gap-3 items-center justify-center">
                        <button
                          onClick={() => handleOpenModal(kpi)}
                          className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar KPI"
                        >
                          <FiEdit size={18} />
                        </button>
                        <button
                          onClick={() => handleToggleActive(kpi.id)}
                          className={`p-2 rounded-lg transition-colors ${
                            kpi.activo
                              ? 'text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50'
                              : 'text-green-600 hover:text-green-800 hover:bg-green-50'
                          }`}
                          title={kpi.activo ? 'Desactivar KPI' : 'Activar KPI'}
                        >
                          <FiPower size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(kpi.id)}
                          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar KPI"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredKPIs.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={filteredKPIs.length}
                itemsPerPage={itemsPerPage}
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
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenModal(kpi)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Editar"
                    >
                      <FiEdit size={18} />
                    </button>
                    <button
                      onClick={() => handleToggleActive(kpi.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        kpi.activo
                          ? 'text-yellow-600 hover:bg-yellow-50'
                          : 'text-green-600 hover:bg-green-50'
                      }`}
                      title={kpi.activo ? 'Desactivar' : 'Activar'}
                    >
                      <FiPower size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(kpi.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Eliminar"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {filteredKPIs.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={filteredKPIs.length}
                itemsPerPage={itemsPerPage}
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 lg:p-8 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {editingKPI ? (
                  <>
                    <FiEdit size={24} />
                    Editar KPI
                  </>
                ) : (
                  <>
                    <FiBarChart2 size={24} />
                    Nuevo KPI
                  </>
                )}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                title="Cerrar"
              >
                <FiX size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                <input
                  type="text"
                  value={formData.responsableDato}
                  onChange={(e) =>
                    setFormData({ ...formData, responsableDato: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Responsable de proporcionar el dato"
                />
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

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors"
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

export default function KPIsPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <KPIsPageContent />
    </ProtectedRoute>
  );
}
