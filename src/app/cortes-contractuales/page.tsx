'use client';

import { useState, useEffect, useMemo } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { cortesContractualesService } from '@/services/cortes-contractuales.service';
import {
  CorteContractual,
  CreateCorteContractualRequest,
  UpdateCorteContractualRequest,
} from '@/types/corte-contractual';
import { FiEdit, FiTrash2, FiPower, FiX, FiSave, FiClipboard } from 'react-icons/fi';
import Pagination from '@/components/Pagination';

function CortesContractualesPageContent() {
  const [items, setItems] = useState<CorteContractual[]>([]);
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
  const itemsPerPage = 10;

  useEffect(() => {
    loadData();
  }, []);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(items.length / itemsPerPage)), [items.length]);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return items.slice(start, start + itemsPerPage);
  }, [items, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [items.length]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await cortesContractualesService.getAll();
      setItems(data);
    } catch (err: unknown) {
      setError('Error al cargar los cortes contractuales');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (item?: CorteContractual) => {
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
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Está seguro de eliminar este corte contractual?')) return;
    try {
      await cortesContractualesService.delete(id);
      setSuccess('Corte contractual eliminado correctamente');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      await cortesContractualesService.toggleActive(id);
      loadData();
    } catch (err: unknown) {
      setError('Error al cambiar el estado');
    }
  };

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
        <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
              Cortes contractuales (tabla paramétrica)
            </h1>
            <button
              onClick={() => handleOpenModal()}
              className="w-full sm:w-auto bg-blue-600 text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <FiClipboard size={20} />
              Nuevo corte contractual
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
          )}
          {success && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">{success}</div>
          )}

          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full border-collapse">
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
                {paginatedItems.map((item) => (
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
                      <div className="flex gap-3 items-center justify-center">
                        <button
                          onClick={() => handleOpenModal(item)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <FiEdit size={18} />
                        </button>
                        <button
                          onClick={() => handleToggleActive(item.id)}
                          className={`p-2 rounded-lg transition-colors ${
                            item.activo ? 'text-yellow-600 hover:bg-yellow-50' : 'text-green-600 hover:bg-green-50'
                          }`}
                          title={item.activo ? 'Desactivar' : 'Activar'}
                        >
                          <FiPower size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar"
                        >
                          <FiTrash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={items.length}
                itemsPerPage={itemsPerPage}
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
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200">
                  <button onClick={() => handleOpenModal(item)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                    <FiEdit size={18} />
                  </button>
                  <button onClick={() => handleToggleActive(item.id)} className="p-2 rounded-lg">
                    <FiPower size={18} />
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                    <FiTrash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            {items.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={items.length}
                itemsPerPage={itemsPerPage}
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
