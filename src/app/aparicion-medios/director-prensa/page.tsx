'use client';

import { useState, useEffect, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { directorPrensaService } from '@/services/director-prensa.service';
import { PrensaDirectorDepartamento, CreateDirectorPrensaRequest } from '@/types/director-prensa';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { usersService } from '@/services/users.service';
import { DiviDepartamento } from '@/types/divi-departamento';
import { User } from '@/types/auth';
import { FiX, FiSave, FiUserPlus, FiEdit } from 'react-icons/fi';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';
import { useAuth } from '@/contexts/AuthContext';

function nombreCompletoUsuario(u: User): string {
  const n = `${u.nombres ?? ''} ${u.apellidos ?? ''}`.trim();
  return n || u.email || '';
}

function DirectorPrensaPageContent() {
  const { canAccessModule } = useAuth();
  const puedeEditar = canAccessModule('REGISTROS_MEDIOS', 'ADMIN');

  const [items, setItems] = useState<PrensaDirectorDepartamento[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [usuarios, setUsuarios] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<PrensaDirectorDepartamento | null>(null);
  const [formData, setFormData] = useState<CreateDirectorPrensaRequest>({
    codigo_departamento: '',
    user_id: 0,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [list, deps, users] = await Promise.all([
        directorPrensaService.getAll(),
        diviDepartamentosService.getAll(),
        usersService.getListaParaReporta(),
      ]);
      setItems(Array.isArray(list) ? list : []);
      setDepartamentos(Array.isArray(deps) ? deps : []);
      setUsuarios(Array.isArray(users) ? users : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenModal = useCallback((item?: PrensaDirectorDepartamento) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        codigo_departamento: item.codigoDepartamento,
        user_id: item.userId,
      });
    } else {
      setEditingItem(null);
      setFormData({ codigo_departamento: '', user_id: 0 });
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

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.codigo_departamento?.trim() || !formData.user_id) {
        setError('Seleccione departamento y usuario.');
        return;
      }
      setError('');
      setSuccess('');
      try {
        await directorPrensaService.create(formData);
        setSuccess(editingItem ? 'Director actualizado correctamente.' : 'Director asignado correctamente.');
        handleCloseModal();
        loadData();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al guardar');
      }
    },
    [formData, editingItem, handleCloseModal, loadData]
  );

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await directorPrensaService.delete(deleteConfirmId);
      setSuccess('Director eliminado correctamente.');
      setDeleteConfirmId(null);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData]);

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
            <h1 className="app-page-title">Director prensa</h1>
            {puedeEditar && (
              <button
                type="button"
                onClick={() => handleOpenModal()}
                className="app-btn-primary"
              >
                <FiUserPlus size={20} aria-hidden />
                Asignar director
              </button>
            )}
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

          <div className="app-table-wrap hidden lg:block max-w-full">
            <table className="w-full border-collapse app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Departamento</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Director</th>
                  {puedeEditar && (
                    <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={puedeEditar ? 3 : 2} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No hay directores asignados. {puedeEditar && 'Use "Asignar director" para agregar uno.'}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 font-medium">
                        {item.departamentoNombre || item.codigoDepartamento}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.userNombre || `Usuario #${item.userId}`}
                      </td>
                      {puedeEditar && (
                        <td className="border border-gray-300 px-4 py-3">
                          <div className="app-actions-cell">
                            <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />
                            <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="lg:hidden space-y-4">
            {items.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                No hay directores asignados. {puedeEditar && 'Use "Asignar director" para agregar uno.'}
              </p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">
                      {item.departamentoNombre || item.codigoDepartamento}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    {item.userNombre || `Usuario #${item.userId}`}
                  </p>
                  {puedeEditar && (
                    <div className="app-actions-cell justify-end pt-3 border-t border-gray-200">
                      <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />
                      <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <Modal
        open={showModal}
        onClose={handleCloseModal}
        title={
          editingItem ? (
            <>
              <FiEdit size={24} />
              Editar director de prensa
            </>
          ) : (
            <>
              <FiUserPlus size={24} />
              Asignar director de prensa
            </>
          )
        }
        size="sm"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-director-prensa"
              className="flex-1 app-btn-primary flex items-center justify-center gap-2"
            >
              <FiSave size={18} />
              {editingItem ? 'Actualizar' : 'Guardar'}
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
        <form id="form-director-prensa" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Departamento *</label>
            <select
              value={formData.codigo_departamento}
              onChange={(e) => setFormData({ ...formData, codigo_departamento: e.target.value })}
              required
              disabled={!!editingItem}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
            >
              <option value="">Seleccione departamento</option>
              {departamentos.map((d) => (
                <option key={d.codigoDepartamento} value={d.codigoDepartamento}>
                  {d.nombre}
                </option>
              ))}
            </select>
            {editingItem && (
              <p className="mt-1 text-xs text-gray-500">No se puede cambiar el departamento al editar.</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Usuario director *</label>
            <select
              value={formData.user_id || ''}
              onChange={(e) => setFormData({ ...formData, user_id: parseInt(e.target.value, 10) || 0 })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Seleccione usuario</option>
              {usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {nombreCompletoUsuario(u)}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar asignación"
        message="¿Está seguro de eliminar esta asignación de director de prensa?"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function DirectorPrensaPage() {
  return (
    <ProtectedRoute moduleCode="REGISTROS_MEDIOS" requiredRole="CONSULTA">
      <DirectorPrensaPageContent />
    </ProtectedRoute>
  );
}
