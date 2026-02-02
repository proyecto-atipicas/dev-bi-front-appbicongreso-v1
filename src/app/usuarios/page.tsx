'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { usersService, UsersPageFilters } from '@/services/users.service';
import { rolesService } from '@/services/roles.service';
import { userModuleRolesService, Modulo } from '@/services/user-module-roles.service';
import { User, Role, CreateUserRequest, UpdateUserRequest, ModuleRoleType } from '@/types/auth';
import { FiEdit, FiX, FiSave, FiUserPlus } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';
import AccesoPorModulos from '@/components/AccesoPorModulos';

const ITEMS_PER_PAGE = 10;

function UsuariosPageContent() {
  const { canAccessModule } = useAuth();
  const puedeGestionarRolesPorModulo = canAccessModule('USUARIOS', 'ADMIN');
  const puedeCrearEditar = canAccessModule('USUARIOS', 'AGENTE');

  const [users, setUsers] = useState<User[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [roles, setRoles] = useState<Role[]>([]);
  const [modulos, setModulos] = useState<Modulo[]>([]);
  const [moduleRolesEdit, setModuleRolesEdit] = useState<Record<string, ModuleRoleType>>({});
  const [loadingModuleRoles, setLoadingModuleRoles] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<CreateUserRequest>({
    username: '',
    email: '',
    password: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    roleId: 0,
    activo: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [filterRoleId, setFilterRoleId] = useState<number | ''>('');
  const [filterActivo, setFilterActivo] = useState<'' | 'true' | 'false'>('');
  const [filterSearch, setFilterSearch] = useState('');

  const filters: UsersPageFilters = useMemo(() => {
    const f: UsersPageFilters = {};
    if (filterRoleId !== '') f.roleId = filterRoleId;
    if (filterActivo === 'true') f.activo = true;
    if (filterActivo === 'false') f.activo = false;
    if (filterSearch.trim() !== '') f.search = filterSearch.trim();
    return f;
  }, [filterRoleId, filterActivo, filterSearch]);

  const loadData = useCallback(async (page: number = 1, filtersToUse?: UsersPageFilters) => {
    try {
      setLoading(true);
      setError('');
      const [pageResult, rolesData] = await Promise.all([
        usersService.getPage(page, ITEMS_PER_PAGE, filtersToUse ?? filters),
        rolesService.getAll(),
      ]);
      setUsers(pageResult.data);
      setTotalItems(pageResult.total);
      setRoles(rolesData);
      if (rolesData.length > 0 && formData.roleId === 0) {
        setFormData((prev) => ({ ...prev, roleId: rolesData[0].id }));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData(currentPage);
  }, [currentPage, loadData]);

  const applyFilters = useCallback(() => {
    setCurrentPage(1);
    loadData(1);
  }, [loadData]);

  const clearFilters = useCallback(() => {
    setFilterRoleId('');
    setFilterActivo('');
    setFilterSearch('');
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    rolesService.getAll().then(setRoles).catch(() => setRoles([]));
  }, []);

  useEffect(() => {
    if (puedeGestionarRolesPorModulo) {
      userModuleRolesService.getModulos().then(setModulos).catch(() => setModulos([]));
    }
  }, [puedeGestionarRolesPorModulo]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const selectedRoleTipo = editingUser
    ? editingUser.role.tipo
    : (roles.find((r) => r.id === formData.roleId)?.tipo ?? null);
  const showModuleRolesSection =
    puedeGestionarRolesPorModulo && selectedRoleTipo !== 'SUPER_USUARIO';

  const handleOpenModal = useCallback((user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        email: user.email,
        password: '',
        nombres: user.nombres,
        apellidos: user.apellidos,
        telefono: user.telefono || '',
        roleId: user.role.id,
        activo: user.activo,
      });
      if (user.role.tipo !== 'SUPER_USUARIO' && puedeGestionarRolesPorModulo) {
        setLoadingModuleRoles(true);
        userModuleRolesService.getByUser(user.id).then((map) => {
          setModuleRolesEdit(map);
          setLoadingModuleRoles(false);
        }).catch(() => {
          setModuleRolesEdit({});
          setLoadingModuleRoles(false);
        });
      } else {
        setModuleRolesEdit({});
      }
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        email: '',
        password: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        roleId: roles[0]?.id || 0,
        activo: true,
      });
      setModuleRolesEdit({});
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  }, [roles, puedeGestionarRolesPorModulo]);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingUser(null);
    setError('');
    setSuccess('');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingUser) {
        const updateData: UpdateUserRequest = { ...formData };
        if (!updateData.password) {
          delete updateData.password;
        }
        await usersService.update(editingUser.id, updateData);
        if (showModuleRolesSection) {
          await userModuleRolesService.setForUser(editingUser.id, moduleRolesEdit);
        }
        setSuccess('Usuario actualizado exitosamente');
      } else {
        const createdUser = await usersService.create(formData);
        if (showModuleRolesSection && Object.keys(moduleRolesEdit).length > 0) {
          await userModuleRolesService.setForUser(createdUser.id, moduleRolesEdit);
        }
        setSuccess('Usuario creado exitosamente');
      }
      handleCloseModal();
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el usuario');
    }
  }, [editingUser, formData, moduleRolesEdit, showModuleRolesSection, handleCloseModal, loadData, currentPage]);

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await usersService.delete(deleteConfirmId);
      setSuccess('Usuario eliminado exitosamente');
      setDeleteConfirmId(null);
      loadData(currentPage);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el usuario');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData, currentPage]);

  const handleToggleActive = useCallback(async (id: number) => {
    try {
      await usersService.toggleActive(id);
      loadData();
    } catch (err: any) {
      setError('Error al cambiar el estado del usuario');
    }
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div role="main" className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto">
        <div className="app-page-card">
          <div className="app-page-header">
            <h1 className="app-page-title">Gestión de Usuarios</h1>
            {puedeCrearEditar && (
              <button type="button" onClick={() => handleOpenModal()} className="app-btn-primary">
                <FiUserPlus size={20} aria-hidden />
                <span className="hidden sm:inline">Nuevo usuario</span>
                <span className="sm:hidden">Nuevo</span>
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

          {/* Filtros */}
          <div className="app-filters-panel">
            <div className="app-filters-field">
              <label className="app-filters-label">Rol</label>
              <select
                value={filterRoleId === '' ? '' : filterRoleId}
                onChange={(e) => setFilterRoleId(e.target.value === '' ? '' : Number(e.target.value))}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.nombre}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Estado</label>
              <select
                value={filterActivo}
                onChange={(e) => setFilterActivo((e.target.value || '') as '' | 'true' | 'false')}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </div>
            <div className="app-filters-field-wide">
              <label className="app-filters-label">Nombre o correo</label>
              <input
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                placeholder="Buscar por nombre, apellido, email o usuario"
                className="app-filters-input"
              />
            </div>
            <div className="app-filters-actions">
              <button type="button" onClick={applyFilters} className="app-filters-btn app-filters-btn-primary">
                Filtrar
              </button>
              <button type="button" onClick={clearFilters} className="app-filters-btn app-filters-btn-secondary">
                Limpiar
              </button>
            </div>
          </div>

          {/* Vista de escritorio - Tabla */}
          <div className="app-table-wrap hidden lg:block max-w-full">
            <table className="w-full border-collapse app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Usuario
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Email
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Nombre Completo
                  </th>
                  <th className="border border-gray-300 px-4 py-3 text-left">
                    Rol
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
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-4 py-3">
                      {user.username}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      {user.email}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      {user.nombres} {user.apellidos}
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {user.role.nombre}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-sm ${
                          user.activo
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {user.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="border border-gray-300 px-4 py-3">
                      <div className="app-actions-cell">
                        <ActionIconButton variant="edit" onClick={() => handleOpenModal(user)} />
                        <ActionIconButton
                          variant="toggle"
                          onClick={() => handleToggleActive(user.id)}
                          active={user.activo}
                        />
                        <ActionIconButton variant="delete" onClick={() => handleDeleteClick(user.id)} />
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
            {users.map((user) => (
              <div
                key={user.id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      {user.nombres} {user.apellidos}
                    </h3>
                    <p className="text-sm text-gray-600">@{user.username}</p>
                    <p className="text-xs text-gray-500 mt-1">{user.email}</p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      user.activo
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {user.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                    {user.role.nombre}
                  </span>
                  <div className="app-actions-cell justify-end">
                    {puedeCrearEditar && <ActionIconButton variant="edit" onClick={() => handleOpenModal(user)} />}
                    {puedeGestionarRolesPorModulo && (
                      <ActionIconButton
                        variant="toggle"
                        onClick={() => handleToggleActive(user.id)}
                        active={user.activo}
                      />
                    )}
                    {puedeGestionarRolesPorModulo && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(user.id)} />}
                  </div>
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
                {editingUser ? (
                  <>
                    <FiEdit size={24} />
                    Editar Usuario
                  </>
                ) : (
                  <>
                    <FiUserPlus size={24} />
                    Nuevo Usuario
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
                  Usuario *
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Contraseña {editingUser ? '(dejar vacío para no cambiar)' : '*'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required={!editingUser}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Nombres *
                </label>
                <input
                  type="text"
                  value={formData.nombres}
                  onChange={(e) =>
                    setFormData({ ...formData, nombres: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Apellidos *
                </label>
                <input
                  type="text"
                  value={formData.apellidos}
                  onChange={(e) =>
                    setFormData({ ...formData, apellidos: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={formData.telefono}
                  onChange={(e) =>
                    setFormData({ ...formData, telefono: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Rol *
                </label>
                <select
                  value={formData.roleId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      roleId: parseInt(e.target.value),
                    })
                  }
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {showModuleRolesSection && (
                <AccesoPorModulos
                  modulos={modulos}
                  value={moduleRolesEdit}
                  onChange={setModuleRolesEdit}
                  loading={!!editingUser && loadingModuleRoles}
                />
              )}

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
                  Usuario activo
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="submit" className="flex-1 app-btn-primary flex items-center justify-center gap-2">
                  {editingUser ? (<><FiSave size={18} /> Actualizar</>) : (<><FiUserPlus size={18} /> Crear</>)}
                </button>
                <button type="button" onClick={handleCloseModal} className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2">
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
        title="Eliminar usuario"
        message="¿Está seguro de eliminar este usuario? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}

export default function UsuariosPage() {
  return (
    <ProtectedRoute moduleCode="USUARIOS" requiredRole="CONSULTA">
      <UsuariosPageContent />
    </ProtectedRoute>
  );
}
