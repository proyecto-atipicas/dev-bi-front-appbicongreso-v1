'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
import { FiX, FiSave, FiUserPlus, FiEdit, FiUploadCloud, FiTrash2, FiFileText, FiDownload, FiExternalLink } from 'react-icons/fi';
import { documentosService, Documento } from '@/services/documentos.service';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';

const ITEMS_PER_PAGE = 10;
const MAX_FILES = 1;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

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
  numeroDocumento: 0,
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
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [existingDocs, setExistingDocs] = useState<Documento[]>([]);
  const [deletingDocId, setDeletingDocId] = useState<number | null>(null);
  const [fileValidationError, setFileValidationError] = useState('');

  const [filterTipo, setFilterTipo] = useState('');
  const [filterDepartamento, setFilterDepartamento] = useState('');
  const [filterEstadoDoc, setFilterEstadoDoc] = useState('');
  const [filterEstadoContrato, setFilterEstadoContrato] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterDocumento, setFilterDocumento] = useState('');
  const appliedDocumentoRef = useRef('');
  const [appliedClientFilters, setAppliedClientFilters] = useState({
    tipo: '',
    departamento: '',
    estadoDoc: '',
    estadoContrato: '',
    search: '',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const doc = appliedDocumentoRef.current;
      const [registros, deps] = await Promise.all([
        thRegistrosService.getAll({
          documento: doc || undefined,
        }),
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

  const filteredItems = useMemo(() => {
    let list = [...items];
    const f = appliedClientFilters;
    if (f.tipo !== '') {
      list = list.filter((r) => (r.tipo ?? '') === f.tipo);
    }
    if (f.departamento !== '') {
      list = list.filter((r) => (r.codigoDepartamento ?? '') === f.departamento);
    }
    if (f.estadoDoc !== '') {
      list = list.filter((r) => (r.estadoDocumentacion ?? '').toLowerCase() === f.estadoDoc.toLowerCase());
    }
    if (f.estadoContrato !== '') {
      list = list.filter((r) => (r.estadoContrato ?? '').toLowerCase() === f.estadoContrato.toLowerCase());
    }
    if (f.search.trim() !== '') {
      const q = f.search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.nombreRecurso ?? '').toLowerCase().includes(q) ||
          (r.correo ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [items, appliedClientFilters]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, currentPage]);
  const totalItems = filteredItems.length;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const applyFilters = useCallback(() => {
    appliedDocumentoRef.current = filterDocumento.trim();
    setAppliedClientFilters({
      tipo: filterTipo,
      departamento: filterDepartamento,
      estadoDoc: filterEstadoDoc,
      estadoContrato: filterEstadoContrato,
      search: filterSearch,
    });
    setCurrentPage(1);
    loadData();
  }, [filterTipo, filterDepartamento, filterEstadoDoc, filterEstadoContrato, filterSearch, filterDocumento, loadData]);

  const clearFilters = useCallback(() => {
    setFilterTipo('');
    setFilterDepartamento('');
    setFilterEstadoDoc('');
    setFilterEstadoContrato('');
    setFilterSearch('');
    setFilterDocumento('');
    appliedDocumentoRef.current = '';
    setAppliedClientFilters({ tipo: '', departamento: '', estadoDoc: '', estadoContrato: '', search: '' });
    setCurrentPage(1);
    loadData();
  }, [loadData]);

  const handleOpenModal = useCallback(async (item?: ThRegistro) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        tipo: item.tipo ?? '',
        nombreRecurso: item.nombreRecurso ?? '',
        numeroDocumento: item.numeroDocumento ?? 0,
        codigoDepartamento: item.codigoDepartamento ?? '',
        rol: item.rol ?? '',
        celular: item.celular ?? '',
        correo: item.correo ?? '',
        estadoDocumentacion: item.estadoDocumentacion ?? '',
        estadoContrato: item.estadoContrato ?? '',
        urlHojaVida: item.urlHojaVida ?? '',
        observaciones: item.observaciones ?? '',
      });
      try {
        const docs = await documentosService.getByReference('th_registros', item.id);
        setExistingDocs(Array.isArray(docs) ? docs : []);
      } catch {
        setExistingDocs([]);
      }
    } else {
      setEditingItem(null);
      setFormData(emptyForm);
      setExistingDocs([]);
    }
    setSelectedFiles([]);
    setShowModal(true);
    setError('');
    setSuccess('');
    setFileValidationError('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingItem(null);
    setSelectedFiles([]);
    setExistingDocs([]);
    setFileValidationError('');
    setError('');
    setSuccess('');
  }, []);

  const totalFilesCount = existingDocs.length + selectedFiles.length;

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.type !== 'application/pdf') {
      setError('Solo se permiten archivos en formato PDF.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(`El archivo "${file.name}" supera el límite de 10 MB.`);
      return;
    }
    setFileValidationError('');
    setSelectedFiles((prev) => {
      const slotsAvailable = MAX_FILES - existingDocs.length - prev.length;
      if (slotsAvailable <= 0) return prev;
      return [file];
    });
  }, [existingDocs.length]);

  const handleRemoveFile = useCallback(() => {
    setSelectedFiles([]);
  }, []);

  const handleDeleteExistingDoc = useCallback(async (docId: number) => {
    setDeletingDocId(docId);
    try {
      await documentosService.deleteById(docId);
      setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el documento');
    } finally {
      setDeletingDocId(null);
    }
  }, []);

  const getDocFileSize = (doc: Documento): number => {
    if (doc.tamanoBytes) return Number(doc.tamanoBytes) || 0;
    return doc.tamanio ?? 0;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleViewDoc = (doc: Documento) => {
    const url = doc.urlPrefirmada || doc.urlCompleta || doc.s3Url;
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadDoc = async (doc: Documento) => {
    const url = doc.urlPrefirmada || doc.urlCompleta || doc.s3Url;
    if (!url) return;
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = doc.nombreOriginal || doc.nombreArchivo;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setSuccess('');
      const numDoc = Number(formData.numeroDocumento) || 0;
      if (numDoc < 1) {
        setError('El número de documento es requerido y debe ser mayor a 0');
        return;
      }
      // Validar que haya al menos 1 archivo (nuevo o existente)
      if (existingDocs.length + selectedFiles.length === 0) {
        setFileValidationError('Debe adjuntar la hoja de vida en formato PDF.');
        return;
      }
      setFileValidationError('');

      const payload = {
        tipo: formData.tipo.trim(),
        nombreRecurso: formData.nombreRecurso.trim(),
        numeroDocumento: numDoc,
        codigoDepartamento: formData.codigoDepartamento.trim(),
        rol: formData.rol?.trim() || undefined,
        celular: formData.celular?.trim() || undefined,
        correo: formData.correo?.trim() || undefined,
        estadoDocumentacion: formData.estadoDocumentacion?.trim() || undefined,
        estadoContrato: formData.estadoContrato?.trim() || undefined,
        urlHojaVida: formData.urlHojaVida?.trim() || 'Realizar consulta en tabla de documentos, para obtener enlace del archivo alojado en el S3',
        observaciones: formData.observaciones?.trim() || undefined,
      };
      try {
        let savedId: number;
        if (editingItem) {
          const updated = await thRegistrosService.update(editingItem.id, payload as UpdateThRegistroRequest);
          savedId = updated?.id ?? editingItem.id;
          setSuccess('Registro actualizado correctamente');
        } else {
          const created = await thRegistrosService.create(payload);
          savedId = created.id;
          setSuccess('Registro creado correctamente');
        }
        // Subir archivo adjunto si hay seleccionado
        if (selectedFiles.length > 0) {
          try {
            setUploadingFiles(true);
            await documentosService.uploadMultiple(selectedFiles, savedId, 'th_registros');
          } catch (uploadErr: unknown) {
            const uploadMsg = uploadErr instanceof Error ? uploadErr.message : 'Error al subir archivo';
            setError(`Registro guardado, pero hubo un error al subir la hoja de vida: ${uploadMsg}`);
            setUploadingFiles(false);
            loadData();
            return;
          } finally {
            setUploadingFiles(false);
          }
        }
        handleCloseModal();
        loadData();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error al guardar');
      }
    },
    [editingItem, formData, selectedFiles, existingDocs.length, handleCloseModal, loadData]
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
    <main className="app-main" role="main">
      <div className="app-container">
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

          <div className="app-filters-panel">
            <div className="app-filters-field">
              <label className="app-filters-label">Tipo</label>
              <select
                value={filterTipo}
                onChange={(e) => setFilterTipo(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {OPCIONES_TIPO.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Departamento</label>
              <select
                value={filterDepartamento}
                onChange={(e) => setFilterDepartamento(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {departamentos.map((d) => (
                  <option key={d.codigoDepartamento} value={d.codigoDepartamento}>{d.nombre}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Est. documentación</label>
              <select
                value={filterEstadoDoc}
                onChange={(e) => setFilterEstadoDoc(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {OPCIONES_ESTADO_DOCUMENTACION.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Est. contrato</label>
              <select
                value={filterEstadoContrato}
                onChange={(e) => setFilterEstadoContrato(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {OPCIONES_ESTADO_CONTRATO.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Nº documento</label>
              <input
                type="text"
                value={filterDocumento}
                onChange={(e) => setFilterDocumento(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                placeholder="Buscar por documento"
                className="app-filters-input"
              />
            </div>
            <div className="app-filters-field-wide">
              <label className="app-filters-label">Buscar (nombre, correo)</label>
              <input
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                placeholder="Buscar..."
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

          <div className="app-table-wrap hidden lg:block max-w-full overflow-x-auto">
            <table className="w-full border-collapse app-table min-w-[900px]">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Tipo</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Nombre del recurso</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Nº documento</th>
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
                    <td colSpan={10} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      {filteredItems.length === 0 && (appliedClientFilters.tipo || appliedClientFilters.departamento || appliedClientFilters.estadoDoc || appliedClientFilters.estadoContrato || appliedClientFilters.search.trim())
                        ? 'No hay registros que coincidan con los filtros. Pruebe con otros criterios o limpie los filtros.'
                        : `No hay registros. ${puedeEditar ? 'Use "Nuevo registro" para crear uno.' : ''}`}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 font-medium">{item.tipo || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.nombreRecurso || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.numeroDocumento != null ? item.numeroDocumento : '—'}</td>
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
                {filteredItems.length === 0 && (appliedClientFilters.tipo || appliedClientFilters.departamento || appliedClientFilters.estadoDoc || appliedClientFilters.estadoContrato || appliedClientFilters.search.trim())
                  ? 'No hay registros que coincidan con los filtros.'
                  : `No hay registros. ${puedeEditar ? 'Use "Nuevo registro" para crear uno.' : ''}`}
              </p>
            ) : (
              paginatedItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">{item.nombreRecurso || '—'}</h3>
                    <span className="text-xs text-gray-500">{item.tipo || '—'}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{item.nombreDepartamento || item.codigoDepartamento || '—'}</p>
                  {item.numeroDocumento != null && <p className="text-sm text-gray-600 mb-1">Documento: {item.numeroDocumento}</p>}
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
              disabled={uploadingFiles}
              className="flex-1 app-btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {uploadingFiles ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Subiendo archivo…
                </>
              ) : (
                <>
                  <FiSave size={18} />
                  {editingItem ? 'Actualizar' : 'Crear'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={uploadingFiles}
              className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2 disabled:opacity-60"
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
            <label className="block text-sm font-medium mb-1">Número de documento *</label>
            <input
              type="number"
              min={1}
              value={formData.numeroDocumento || ''}
              onChange={(e) => {
                const raw = e.target.value;
                setFormData({ ...formData, numeroDocumento: raw === '' ? 0 : parseInt(raw, 10) || 0 });
              }}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Número de documento"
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
            <label className="block text-sm font-medium mb-1">
              Hoja de vida (PDF) — máx. 1 archivo, 10 MB *
            </label>
            {fileValidationError && (
              <p className="text-sm text-red-600 mb-1">{fileValidationError}</p>
            )}

            {/* Zona de arrastrar / seleccionar archivo */}
            {totalFilesCount < MAX_FILES && (
              <label
                className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleFileSelect(e.dataTransfer.files);
                }}
              >
                <FiUploadCloud className="text-gray-400 mb-1" size={28} />
                <span className="text-sm text-gray-500">
                  Arrastra el archivo aquí o <span className="text-blue-600 font-medium">selecciona</span>
                </span>
                <span className="text-xs text-gray-400 mt-0.5">
                  Solo PDF — {totalFilesCount}/{MAX_FILES} archivo
                </span>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    handleFileSelect(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            )}

            {/* Documento existente (guardado en el servidor) */}
            {existingDocs.length > 0 && (
              <ul className="mt-2 space-y-1">
                {existingDocs.map((doc) => (
                  <li
                    key={`existing-${doc.id}`}
                    className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FiFileText className="text-green-600 shrink-0" size={16} />
                      <span className="truncate">{doc.nombreOriginal || doc.nombreArchivo}</span>
                      <span className="text-xs text-gray-400 shrink-0">
                        ({formatFileSize(getDocFileSize(doc))})
                      </span>
                      <span className="text-xs text-green-600 shrink-0 font-medium">Guardado</span>
                    </div>
                    <div className="flex items-center gap-1 ml-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleViewDoc(doc)}
                        className="text-blue-400 hover:text-blue-600 transition-colors"
                        title="Visualizar archivo"
                      >
                        <FiExternalLink size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadDoc(doc)}
                        className="text-green-500 hover:text-green-700 transition-colors"
                        title="Descargar archivo"
                      >
                        <FiDownload size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExistingDoc(doc.id)}
                        disabled={deletingDocId === doc.id}
                        className="text-red-400 hover:text-red-600 transition-colors disabled:opacity-50"
                        title="Eliminar archivo"
                      >
                        {deletingDocId === doc.id ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-400 border-t-transparent" />
                        ) : (
                          <FiTrash2 size={16} />
                        )}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Archivo nuevo seleccionado */}
            {selectedFiles.length > 0 && (
              <ul className={`${existingDocs.length > 0 ? 'mt-1' : 'mt-2'} space-y-1`}>
                {selectedFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FiFileText className="text-blue-500 shrink-0" size={16} />
                      <span className="truncate">{file.name}</span>
                      <span className="text-xs text-gray-400 shrink-0">
                        ({formatFileSize(file.size)})
                      </span>
                      <span className="text-xs text-blue-500 shrink-0 font-medium">Nuevo</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile()}
                      className="text-red-400 hover:text-red-600 ml-2 shrink-0"
                      title="Quitar archivo"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Indicador cuando se alcanzó el máximo */}
            {totalFilesCount >= MAX_FILES && (
              <p className="text-xs text-amber-600 mt-1">
                Ya tiene un archivo cargado. Elimínelo para subir otro.
              </p>
            )}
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
