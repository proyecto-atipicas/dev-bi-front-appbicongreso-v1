'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { componentsService } from '@/services/components.service';
import { Component, ComponentType, CreateComponentRequest, UpdateComponentRequest } from '@/types/component';
import { FiEdit, FiX, FiSave, FiFolderPlus } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

const ITEMS_PER_PAGE = 10;

function ComponentesPageContent() {
  const [components, setComponents] = useState<Component[]>([]);
  const [totalItems, setTotalItems] = useState(0);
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
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = useCallback(async (page: number = 1) => {
    try {
      setLoading(true);
      setError('');
      const result = await componentsService.getPage(page, ITEMS_PER_PAGE);
      setComponents(result.data);
      setTotalItems(result.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los componentes');
      setComponents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(currentPage);
  }, [currentPage, loadData]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const handleOpenModal = useCallback((component?: Component) => {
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
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingComponent(null);
    setError('');
    setSuccess('');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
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
  }, [editingComponent, formData, handleCloseModal, loadData]);

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await componentsService.delete(deleteConfirmId);
      setSuccess('Componente eliminado exitosamente');
      setDeleteConfirmId(null);
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el componente');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData, currentPage]);

  const handleToggleActive = useCallback(async (id: number) => {
    try {
      await componentsService.toggleActive(id);
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado del componente');
    }
  }, [loadData, currentPage]);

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
        <div className="app-page-card">
          <div className="app-page-header">
            <h1 className="app-page-title">Componentes del Proyecto</h1>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="app-btn-primary"
            >
              <FiFolderPlus size={20} aria-hidden />
              Nuevo Componente
            </button>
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

          {/* Vista de escritorio - Tabla */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full border-collapse app-table">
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
                {components.map((component) => (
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
                      <div className="app-actions-cell">
                        <ActionIconButton variant="edit" onClick={() => handleOpenModal(component)} />
                        <ActionIconButton
                          variant="toggle"
                          onClick={() => handleToggleActive(component.id)}
                          active={component.activo}
                        />
                        <ActionIconButton variant="delete" onClick={() => handleDeleteClick(component.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalItems > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={totalItems}
                itemsPerPage={ITEMS_PER_PAGE}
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
                <div className="app-actions-cell justify-end pt-3 border-t border-gray-200">
                  <ActionIconButton variant="edit" onClick={() => handleOpenModal(component)} />
                  <ActionIconButton
                    variant="toggle"
                    onClick={() => handleToggleActive(component.id)}
                    active={component.activo}
                  />
                  <ActionIconButton variant="delete" onClick={() => handleDeleteClick(component.id)} />
                </div>
              </div>
            ))}
            {totalItems > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={totalItems}
                itemsPerPage={ITEMS_PER_PAGE}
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

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar componente"
        message="¿Está seguro de eliminar este componente? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function ComponentesPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <ComponentesPageContent />
    </ProtectedRoute>
  );
}
