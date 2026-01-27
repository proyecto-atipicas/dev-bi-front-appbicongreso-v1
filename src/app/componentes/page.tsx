'use client';

import { useState, useEffect, useMemo } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { componentsService } from '@/services/components.service';
import { Component, ComponentType, CreateComponentRequest, UpdateComponentRequest } from '@/types/component';
import { FiEdit, FiTrash2, FiPower, FiX, FiSave, FiFolderPlus } from 'react-icons/fi';
import Pagination from '@/components/Pagination';

function ComponentesPageContent() {
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<Component | null>(null);
  const [formData, setFormData] = useState<CreateComponentRequest>({
    nombre: '',
    tipo: ComponentType.CONTRACTUAL,
    descripcion: '',
    activo: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadData();
  }, []);

  // Calcular paginación
  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(components.length / itemsPerPage));
  }, [components.length, itemsPerPage]);

  const paginatedComponents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return components.slice(startIndex, endIndex);
  }, [components, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1); // Resetear a la primera página cuando cambian los componentes
  }, [components.length]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await componentsService.getAll();
      setComponents(data);
    } catch (err: any) {
      setError('Error al cargar los componentes');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (component?: Component) => {
    if (component) {
      setEditingComponent(component);
      setFormData({
        nombre: component.nombre,
        tipo: component.tipo,
        descripcion: component.descripcion || '',
        activo: component.activo,
      });
    } else {
      setEditingComponent(null);
      setFormData({
        nombre: '',
        tipo: ComponentType.CONTRACTUAL,
        descripcion: '',
        activo: true,
      });
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingComponent(null);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingComponent) {
        await componentsService.update(editingComponent.id, formData);
        setSuccess('Componente actualizado exitosamente');
      } else {
        await componentsService.create(formData);
        setSuccess('Componente creado exitosamente');
      }
      handleCloseModal();
      loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Error al guardar el componente'
      );
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de eliminar este componente?')) {
      return;
    }

    try {
      await componentsService.delete(id);
      setSuccess('Componente eliminado exitosamente');
      loadData();
    } catch (err: any) {
      setError('Error al eliminar el componente');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await componentsService.toggleActive(id);
      loadData();
    } catch (err: any) {
      setError('Error al cambiar el estado del componente');
    }
  };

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
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
              Componentes del Proyecto
            </h1>
            <button
              onClick={() => handleOpenModal()}
              className="w-full sm:w-auto bg-blue-600 text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <FiFolderPlus size={20} />
              Nuevo Componente
            </button>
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
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Nombre
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Tipo
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Descripción
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Estado
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedComponents.map((component) => (
                  <tr key={component.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-3 font-medium">
                      {component.nombre}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          component.tipo === ComponentType.CONTRACTUAL
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {component.tipo === ComponentType.CONTRACTUAL
                          ? 'Contractual'
                          : 'Administrativo'}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-gray-600">
                      {component.descripcion || '-'}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          component.activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {component.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="flex gap-3 items-center justify-center">
                        <button
                          onClick={() => handleOpenModal(component)}
                          className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar componente"
                        >
                          <FiEdit size={18} />
                        </button>
                        <button
                          onClick={() => handleToggleActive(component.id)}
                          className={`p-2 rounded-lg transition-colors ${
                            component.activo
                              ? 'text-yellow-600 hover:text-yellow-800 hover:bg-yellow-50'
                              : 'text-green-600 hover:text-green-800 hover:bg-green-50'
                          }`}
                          title={component.activo ? 'Desactivar componente' : 'Activar componente'}
                        >
                          <FiPower size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(component.id)}
                          className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar componente"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {components.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={components.length}
                itemsPerPage={itemsPerPage}
              />
            )}
          </div>

          {/* Vista móvil - Cards */}
          <div className="lg:hidden space-y-4">
            {components.map((component) => (
              <div
                key={component.id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 mb-1">
                      {component.nombre}
                    </h3>
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs ${
                        component.tipo === ComponentType.CONTRACTUAL
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {component.tipo === ComponentType.CONTRACTUAL
                        ? 'Contractual'
                        : 'Administrativo'}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      component.activo
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {component.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                {component.descripcion && (
                  <p className="text-sm text-gray-600 mb-3">
                    {component.descripcion}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => handleOpenModal(component)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <FiEdit size={18} />
                  </button>
                  <button
                    onClick={() => handleToggleActive(component.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      component.activo
                        ? 'text-yellow-600 hover:bg-yellow-50'
                        : 'text-green-600 hover:bg-green-50'
                    }`}
                    title={component.activo ? 'Desactivar' : 'Activar'}
                  >
                    <FiPower size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(component.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Eliminar"
                  >
                    <FiTrash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            {components.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={components.length}
                itemsPerPage={itemsPerPage}
              />
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 lg:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {editingComponent ? (
                  <>
                    <FiEdit size={24} />
                    Editar Componente
                  </>
                ) : (
                  <>
                    <FiFolderPlus size={24} />
                    Nuevo Componente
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
              <div>
                <label className="block text-sm font-medium mb-1">
                  Nombre del Componente *
                </label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) =>
                    setFormData({ ...formData, nombre: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Componente de Infraestructura"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Tipo *
                </label>
                <select
                  value={formData.tipo}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      tipo: e.target.value as ComponentType,
                    })
                  }
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={ComponentType.CONTRACTUAL}>Contractual</option>
                  <option value={ComponentType.ADMINISTRATIVO}>
                    Administrativo
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Descripción
                </label>
                <textarea
                  value={formData.descripcion}
                  onChange={(e) =>
                    setFormData({ ...formData, descripcion: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Descripción del componente (opcional)"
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
                  Componente activo
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors"
                >
                  {editingComponent ? (
                    <>
                      <FiSave size={18} />
                      Actualizar
                    </>
                  ) : (
                    <>
                      <FiFolderPlus size={18} />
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

export default function ComponentesPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'AGENTE']}>
      <ComponentesPageContent />
    </ProtectedRoute>
  );
}
