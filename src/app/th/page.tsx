'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { thRegistrosService } from '@/services/th-registros.service';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import {
  ThRegistro,
  CreateThRegistroRequest,
  UpdateThRegistroRequest,
} from '@/types/th-registro';
import { DiviDepartamento } from '@/types/divi-departamento';
import { FiX, FiSave, FiUserPlus, FiEdit } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

const ITEMS_PER_PAGE = 10;

const OPCIONES_TIPO = [
  'Apoyo territorio',
  'Apoyo comunicaciones',
  'Apoyo fuerza pública',
] as const;

const OPCIONES_ESTADO_DOCUMENTACION = ['Completa', 'Incompleta'] as const;

const OPCIONES_ESTADO_CONTRATO = ['Contratado', 'En proceso', 'Desiste'] as const;

const emptyForm: CreateThRegistroRequest = {
  tipo: '',
  nombreRecurso: '',
  codigoDepartamento: '',
  rol: '',
  celular: '',
  correo: '',
  estadoDocumentacion: '',
  estadoContrato: '',
  urlHojaVida: '',
  observaciones: '',
};

function ThPageContent() {
  const { canAccessModule } = useAuth();
  const puedeEditar = canAccessModule('TH', 'AGENTE');
  const puedeEliminar = canAccessModule('TH', 'ADMIN');
  const [items, setItems] = useState<ThRegistro[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ThRegistro | null>(null);
  const [formData, setFormData] = useState<CreateThRegistroRequest>(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [registros, deps] = await Promise.all([
        thRegistrosService.getAll(),
        diviDepartamentosService.getAll(),
      ]);
      setItems(Array.isArray(registros) ? registros : []);
      setDepartamentos(Array.isArray(deps) ? deps : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los registros');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return items.slice(start, start + ITEMS_PER_PAGE);
  }, [items, currentPage]);
  const totalItems = items.length;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const handleOpenModal = useCallback((item?: ThRegistro) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        tipo: item.tipo ?? '',
        nombreRecurso: item.nombreRecurso ?? '',
        codigoDepartamento: item.codigoDepartamento ?? '',
        rol: item.rol ?? '',
        celular: item.celular ?? '',
        correo: item.correo ?? '',
        estadoDocumentacion: item.estadoDocumentacion ?? '',
        estadoContrato: item.estadoContrato ?? '',
        urlHojaVida: item.urlHojaVida ?? '',
        observaciones: item.observaciones ?? '',
      });
    } else {
      setEditingItem(null);
      setFormData(emptyForm);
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
      setError('');
      setSuccess('');
      const payload = {
        tipo: formData.tipo.trim(),
        nombreRecurso: formData.nombreRecurso.trim(),
        codigoDepartamento: formData.codigoDepartamento.trim(),
        rol: formData.rol?.trim() || undefined,
        celular: formData.celular?.trim() || undefined,
        correo: formData.correo?.trim() || undefined,
        estadoDocumentacion: formData.estadoDocumentacion?.trim() || undefined,
        estadoContrato: formData.estadoContrato?.trim() || undefined,
        urlHojaVida: formData.urlHojaVida?.trim() || undefined,
        observaciones: formData.observaciones?.trim() || undefined,
      };
      try {
        if (editingItem) {
          await thRegistrosService.update(editingItem.id, payload as UpdateThRegistroRequest);
          setSuccess('Registro actualizado correctamente');
        } else {
          await thRegistrosService.create(payload);
          setSuccess('Registro creado correctamente');
        }
        handleCloseModal();
        loadData();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al guardar');
      }
    },
    [editingItem, formData, handleCloseModal, loadData]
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
      await thRegistrosService.delete(deleteConfirmId);
      setSuccess('Registro eliminado correctamente');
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
            <h1 className="app-page-title">TH - Registros</h1>
            {puedeEditar && (
              <button type="button" onClick={() => handleOpenModal()} className="app-btn-primary">
                <FiUserPlus size={20} aria-hidden />
                Nuevo registro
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

          <div className="app-table-wrap hidden lg:block max-w-full overflow-x-auto">
            <table className="w-full border-collapse app-table min-w-[900px]">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Tipo</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Nombre del recurso</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Departamento</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Rol</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Celular</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Correo</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Est. doc.</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Est. contrato</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No hay registros. {puedeEditar && 'Use "Nuevo registro" para crear uno.'}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 font-medium">{item.tipo || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.nombreRecurso || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.nombreDepartamento || item.codigoDepartamento || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.rol || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.celular || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.correo || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.estadoDocumentacion || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.estadoContrato || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">
                        <div className="app-actions-cell">
                          {puedeEditar && <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />}
                          {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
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
            {paginatedItems.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No hay registros. {puedeEditar && 'Use "Nuevo registro" para crear uno.'}
              </p>
            ) : (
              paginatedItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">{item.nombreRecurso || '—'}</h3>
                    <span className="text-xs text-gray-500">{item.tipo || '—'}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{item.nombreDepartamento || item.codigoDepartamento || '—'}</p>
                  {item.rol && <p className="text-sm text-gray-600 mb-1">Rol: {item.rol}</p>}
                  {item.celular && <p className="text-sm text-gray-600 mb-1">Cel: {item.celular}</p>}
                  {item.correo && <p className="text-sm text-gray-600 mb-2">Correo: {item.correo}</p>}
                  <div className="app-actions-cell justify-end pt-3 border-t border-gray-200">
                    {puedeEditar && <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />}
                    {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />}
                  </div>
                </div>
              ))
            )}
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

      <Modal
        open={showModal}
        onClose={handleCloseModal}
        title={
          editingItem ? (
            <>
              <FiEdit size={24} />
              Editar registro
            </>
          ) : (
            <>
              <FiUserPlus size={24} />
              Nuevo registro
            </>
          )
        }
        size="md"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-th"
              className="flex-1 app-btn-primary flex items-center justify-center gap-2"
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
        }
      >
        <form id="form-th" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Tipo *</label>
            <select
              value={formData.tipo}
              onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Seleccione tipo</option>
              {OPCIONES_TIPO.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Nombre del recurso *</label>
            <input
              type="text"
              value={formData.nombreRecurso}
              onChange={(e) => setFormData({ ...formData, nombreRecurso: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Nombre completo"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Departamento *</label>
            <select
              value={formData.codigoDepartamento}
              onChange={(e) => setFormData({ ...formData, codigoDepartamento: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Seleccione departamento</option>
              {departamentos.map((d) => (
                <option key={d.codigoDepartamento} value={d.codigoDepartamento}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Rol</label>
            <input
              type="text"
              value={formData.rol ?? ''}
              onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Rol o cargo"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Celular</label>
              <input
                type="text"
                value={formData.celular ?? ''}
                onChange={(e) => setFormData({ ...formData, celular: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Número de celular"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Correo</label>
              <input
                type="email"
                value={formData.correo ?? ''}
                onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="correo@ejemplo.com"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Estado documentación</label>
              <select
                value={formData.estadoDocumentacion ?? ''}
                onChange={(e) => setFormData({ ...formData, estadoDocumentacion: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione</option>
                {OPCIONES_ESTADO_DOCUMENTACION.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Estado contrato</label>
              <select
                value={formData.estadoContrato ?? ''}
                onChange={(e) => setFormData({ ...formData, estadoContrato: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione</option>
                {OPCIONES_ESTADO_CONTRATO.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">URL hoja de vida</label>
            <input
              type="url"
              value={formData.urlHojaVida ?? ''}
              onChange={(e) => setFormData({ ...formData, urlHojaVida: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Observaciones</label>
            <textarea
              value={formData.observaciones ?? ''}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Observaciones (opcional)"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar registro"
        message="¿Está seguro de eliminar este registro? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function ThPage() {
  return (
    <ProtectedRoute moduleCode="TH" requiredRole="CONSULTA">
      <ThPageContent />
    </ProtectedRoute>
  );
}
