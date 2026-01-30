'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { cortesContractualesService } from '@/services/cortes-contractuales.service';
import {
  CorteContractual,
  CreateCorteContractualRequest,
  UpdateCorteContractualRequest,
} from '@/types/corte-contractual';
import { FiX, FiSave, FiClipboard, FiEdit } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

const ITEMS_PER_PAGE = 10;

function CortesContractualesPageContent() {
  const [items, setItems] = useState<CorteContractual[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<CorteContractual | null>(null);
  const [formData, setFormData] = useState<CreateCorteContractualRequest>({
    nombre: '',
    fechaCorte: '',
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
      const result = await cortesContractualesService.getPage(page, ITEMS_PER_PAGE);
      setItems(result.data);
      setTotalItems(result.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los cortes contractuales');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(currentPage);
  }, [currentPage, loadData]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const handleOpenModal = useCallback((item?: CorteContractual) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        nombre: item.nombre,
        fechaCorte: item.fechaCorte ? item.fechaCorte.slice(0, 10) : '',
        descripcion: item.descripcion ?? '',
        activo: item.activo,
      });
    } else {
      setEditingItem(null);
      setFormData({ nombre: '', fechaCorte: '', descripcion: '', activo: true });
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingItem(null);
    setError('');
    setSuccess('');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingItem) {
        await cortesContractualesService.update(editingItem.id, formData as UpdateCorteContractualRequest);
        setSuccess('Corte contractual actualizado correctamente');
      } else {
        await cortesContractualesService.create(formData);
        setSuccess('Corte contractual creado correctamente');
      }
      handleCloseModal();
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  }, [editingItem, formData, handleCloseModal, loadData, currentPage]);

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await cortesContractualesService.delete(deleteConfirmId);
      setSuccess('Corte contractual eliminado correctamente');
      setDeleteConfirmId(null);
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData, currentPage]);

  const handleToggleActive = useCallback(async (id: number) => {
    try {
      await cortesContractualesService.toggleActive(id);
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cambiar el estado');
    }
  }, [loadData, currentPage]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto">
        <div className="app-page-card">
          <div className="app-page-header">
            <h1 className="app-page-title">Cortes contractuales</h1>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="app-btn-primary"
            >
              <FiClipboard size={20} aria-hidden />
              Nuevo corte contractual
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

          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full border-collapse app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Nombre</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Fecha del corte</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Descripción</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Estado</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-3 font-medium">{item.nombre}</td>
                    <td className="border border-gray-300 px-4 py-3 text-gray-600">
                      {item.fechaCorte ? new Date(item.fechaCorte).toLocaleDateString('es-CO') : '-'}
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.descripcion || '-'}</td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          item.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {item.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="app-actions-cell">
                        <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />
                        <ActionIconButton
                          variant="toggle"
                          onClick={() => handleToggleActive(item.id)}
                          active={item.activo}
                        />
                        <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />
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

          <div className="lg:hidden space-y-4">
            {items.map((item) => (
              <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="font-semibold text-gray-800">{item.nombre}</h3>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      item.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {item.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                {item.fechaCorte && (
                  <p className="text-sm text-gray-600 mb-1">
                    Fecha del corte: {new Date(item.fechaCorte).toLocaleDateString('es-CO')}
                  </p>
                )}
                {item.descripcion && <p className="text-sm text-gray-600 mb-3">{item.descripcion}</p>}
                <div className="app-actions-cell justify-end pt-3 border-t border-gray-200">
                  <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />
                  <ActionIconButton
                    variant="toggle"
                    onClick={() => handleToggleActive(item.id)}
                    active={item.activo}
                  />
                  <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />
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

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 lg:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {editingItem ? (
                  <>
                    <FiEdit size={24} />
                    Editar corte contractual
                  </>
                ) : (
                  <>
                    <FiClipboard size={24} />
                    Nuevo corte contractual
                  </>
                )}
              </h2>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600" title="Cerrar">
                <FiX size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombre *</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Mensual, Trimestral"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fecha del corte</label>
                <input
                  type="date"
                  value={formData.fechaCorte ?? ''}
                  onChange={(e) => setFormData({ ...formData, fechaCorte: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descripción</label>
                <textarea
                  value={formData.descripcion ?? ''}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Descripción (opcional)"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="activo"
                  checked={formData.activo ?? true}
                  onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                  className="mr-2"
                />
                <label htmlFor="activo" className="text-sm">Activo</label>
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                >
                  <FiSave size={18} />
                  {editingItem ? 'Actualizar' : 'Crear'}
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
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar corte contractual"
        message="¿Está seguro de eliminar este corte contractual? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function CortesContractualesPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <CortesContractualesPageContent />
    </ProtectedRoute>
  );
}
