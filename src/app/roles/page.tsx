'use client';

import { useState, useEffect, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { rolesService, UpdateRoleRequest } from '@/services/roles.service';
import { Role } from '@/types/auth';
import { FiX, FiSave, FiShield } from 'react-icons/fi';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

function RolesPageContent() {
  const { canAccessModule } = useAuth();
  const puedeEditar = canAccessModule('ROLES', 'ADMIN');

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<UpdateRoleRequest>({
    nombre: '',
    descripcion: '',
    activo: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await rolesService.getAllForAdmin();
      setRoles(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los roles');
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const handleOpenModal = useCallback((role?: Role) => {
    if (role) {
      setEditingRole(role);
      setFormData({
        nombre: role.nombre,
        descripcion: role.descripcion ?? '',
        activo: role.activo,
      });
    } else {
      setEditingRole(null);
      setFormData({ nombre: '', descripcion: '', activo: true });
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingRole(null);
    setError('');
    setSuccess('');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    setError('');
    setSuccess('');
    setSubmitLoading(true);
    try {
      await rolesService.update(editingRole.id, formData);
      setSuccess('Rol actualizado correctamente');
      loadRoles();
      setTimeout(handleCloseModal, 800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el rol');
    } finally {
      setSubmitLoading(false);
    }
  }, [editingRole, formData, loadRoles, handleCloseModal]);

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
            <h1 className="app-page-title">Gestión de Roles</h1>
            <p className="text-sm text-gray-600 mt-1">
              Edite nombre, descripción y estado de cada rol. El acceso por módulo se asigna en Usuarios.
            </p>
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

          <div className="app-table-wrap overflow-x-auto max-w-full">
            <table className="w-full border-collapse app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Rol</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Tipo</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Descripción</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Estado</th>
                  {puedeEditar && (
                    <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-3 font-medium">{role.nombre}</td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {role.tipo}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-sm text-gray-600 max-w-xs min-w-0">
                      {role.descripcion || '—'}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          role.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {role.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    {puedeEditar && (
                      <td className="border border-gray-300 px-4 py-3">
                        <ActionIconButton
                          variant="edit"
                          onClick={() => handleOpenModal(role)}
                          title="Editar rol"
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {roles.length === 0 && (
            <p className="text-center text-gray-500 py-8">No hay roles configurados.</p>
          )}
        </div>
      </div>

      <Modal
        open={showModal && !!editingRole}
        onClose={handleCloseModal}
        title={
          <>
            <FiShield size={24} />
            Editar Rol: {editingRole?.nombre ?? ''}
          </>
        }
        size="sm"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-role"
              disabled={submitLoading}
              className="flex-1 app-btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <FiSave size={18} />
              {submitLoading ? 'Guardando...' : 'Guardar'}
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
        <form id="form-role" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre *</label>
            <input
              type="text"
              value={formData.nombre ?? ''}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Descripción</label>
            <textarea
              value={formData.descripcion ?? ''}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="activo-role"
              checked={formData.activo ?? true}
              onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              className="mr-2"
            />
            <label htmlFor="activo-role" className="text-sm">
              Rol activo
            </label>
          </div>
        </form>
      </Modal>
    </main>
  );
}

export default function RolesPage() {
  return (
    <ProtectedRoute moduleCode="ROLES" requiredRole="ADMIN">
      <RolesPageContent />
    </ProtectedRoute>
  );
}
