'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { sedesRegistrosService } from '@/services/sedes-registros.service';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { diviMunicipiosService } from '@/services/divi-municipios.service';
import {
  SedeRegistro,
  CreateSedeRegistroRequest,
  UpdateSedeRegistroRequest,
} from '@/types/sede-registro';
import { DiviDepartamento } from '@/types/divi-departamento';
import { DiviMunicipio } from '@/types/divi-municipio';
import { FiX, FiSave, FiMapPin, FiEdit, FiUploadCloud, FiTrash2, FiFileText, FiDownload, FiExternalLink, FiChevronUp, FiChevronDown } from 'react-icons/fi';
import { documentosService, Documento } from '@/services/documentos.service';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';
import DateRangeFilter, { DateRange } from '@/components/DateRangeFilter';

const ITEMS_PER_PAGE = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const OPCIONES_ASISTIO = ['SI', 'NO'] as const;
const OPCIONES_HORARIO = ['8:00 AM - 5:00PM', 'OTRO HORARIO'] as const;
const OPCIONES_NOVEDAD = ['Ninguna', 'Incapacidad', 'Renuncia', 'Permiso', 'Falta injustificada'] as const;

const emptyForm: CreateSedeRegistroRequest = {
  fecha: '',
  nombreColaborador: '',
  documentoIdentidad: '',
  codigoDepartamento: '',
  codigoMunicipio: '',
  asistioHoy: 'SI',
  horarioJornada: '',
  novedadObservacion: '',
  urlFotoEvidencia: '',
  observaciones: '',
};

export interface SedesRegistrosViewProps {
  pageTitle: string;
}

export function SedesRegistrosView({ pageTitle }: SedesRegistrosViewProps) {
  const { canAccessModule } = useAuth();
  const puedeCrear = canAccessModule('SEDES', 'AGENTE');
  const puedeEditar = canAccessModule('SEDES', 'AGENTE');
  const puedeEliminar = canAccessModule('SEDES', 'ADMIN');
  const [items, setItems] = useState<SedeRegistro[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [municipiosForm, setMunicipiosForm] = useState<DiviMunicipio[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SedeRegistro | null>(null);
  const [formData, setFormData] = useState<CreateSedeRegistroRequest>(emptyForm);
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
  const [filtroFechaRango, setFiltroFechaRango] = useState<DateRange>({ from: '', to: '' });
  const [filtroCodigoDepartamento, setFiltroCodigoDepartamento] = useState('');
  const [filtroDocumento, setFiltroDocumento] = useState('');
  const appliedFiltersRef = useRef({ fechaDesde: '', fechaHasta: '', codigoDepartamento: '', documento: '' });
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [docsToDelete, setDocsToDelete] = useState<number[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const f = appliedFiltersRef.current;
      const [registros, deps] = await Promise.all([
        sedesRegistrosService.getAll({
          fechaDesde: f.fechaDesde || undefined,
          fechaHasta: f.fechaHasta || undefined,
          codigoDepartamento: f.codigoDepartamento || undefined,
          documento: f.documento || undefined,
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

  const handleSort = useCallback((field: string) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField]);

  const sortedItems = useMemo(() => {
    if (!sortField) return items;
    return [...items].sort((a, b) => {
      let valA: string;
      let valB: string;
      if (sortField === 'departamento') {
        valA = a.nombreDepartamento || a.codigoDepartamento || '';
        valB = b.nombreDepartamento || b.codigoDepartamento || '';
      } else {
        valA = String((a as unknown as Record<string, unknown>)[sortField] ?? '');
        valB = String((b as unknown as Record<string, unknown>)[sortField] ?? '');
      }
      const cmp = valA.localeCompare(valB, 'es', { sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [items, sortField, sortDirection]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedItems.slice(start, start + ITEMS_PER_PAGE);
  }, [sortedItems, currentPage]);
  const totalItems = items.length;
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)),
    [totalItems]
  );
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const handleApplyFilters = useCallback(() => {
    appliedFiltersRef.current = {
      fechaDesde: filtroFechaRango.from,
      fechaHasta: filtroFechaRango.to,
      codigoDepartamento: filtroCodigoDepartamento.trim(),
      documento: filtroDocumento.trim(),
    };
    setCurrentPage(1);
    loadData();
  }, [filtroFechaRango, filtroCodigoDepartamento, filtroDocumento, loadData]);

  const handleClearFilters = useCallback(() => {
    setFiltroFechaRango({ from: '', to: '' });
    setFiltroCodigoDepartamento('');
    setFiltroDocumento('');
    appliedFiltersRef.current = { fechaDesde: '', fechaHasta: '', codigoDepartamento: '', documento: '' };
    setCurrentPage(1);
    loadData();
  }, [loadData]);

  const handleOpenModal = useCallback(async (item?: SedeRegistro) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        fecha: item.fecha?.slice(0, 10) ?? '',
        nombreColaborador: item.nombreColaborador ?? '',
        documentoIdentidad: item.documentoIdentidad ?? '',
        codigoDepartamento: item.codigoDepartamento ?? '',
        codigoMunicipio: item.codigoMunicipio ?? '',
        asistioHoy: item.asistioHoy ?? 'SI',
        horarioJornada: item.horarioJornada ?? '',
        novedadObservacion: item.novedadObservacion ?? '',
        urlFotoEvidencia: item.urlFotoEvidencia ?? '',
        observaciones: item.observaciones ?? '',
      });
      try {
        const docs = await documentosService.getByReference('sedes_asistencia', item.id);
        setExistingDocs(Array.isArray(docs) ? docs : []);
      } catch {
        setExistingDocs([]);
      }
    } else {
      setEditingItem(null);
      const hoy = new Date().toISOString().slice(0, 10);
      setFormData({ ...emptyForm, fecha: hoy });
      setExistingDocs([]);
    }
    setSelectedFiles([]);
    setShowModal(true);
    setError('');
    setSuccess('');
  }, []);

  useEffect(() => {
    if (!showModal || !formData.codigoDepartamento) {
      setMunicipiosForm([]);
      return;
    }
    diviMunicipiosService.getByDepartamento(formData.codigoDepartamento).then(setMunicipiosForm);
  }, [showModal, formData.codigoDepartamento]);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingItem(null);
    setSelectedFiles([]);
    setExistingDocs([]);
    setDocsToDelete([]);
    setFileValidationError('');
    setError('');
    setSuccess('');
  }, []);

  const MAX_FILES = 3;

  const visibleDocs = useMemo(
    () => existingDocs.filter(d => !docsToDelete.includes(d.id)),
    [existingDocs, docsToDelete]
  );
  const totalFilesCount = visibleDocs.length + selectedFiles.length;

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newFiles = Array.from(files);
    const rejected: string[] = [];
    const valid: File[] = [];
    for (const f of newFiles) {
      if (f.size > MAX_FILE_SIZE) {
        rejected.push(f.name);
      } else {
        valid.push(f);
      }
    }
    if (rejected.length > 0) {
      setError(`Los siguientes archivos superan el límite de 10 MB y no se agregaron: ${rejected.join(', ')}`);
    }
    if (valid.length === 0) return;
    setFileValidationError('');
    setSelectedFiles((prev) => {
      const slotsAvailable = MAX_FILES - visibleDocs.length - prev.length;
      if (slotsAvailable <= 0) return prev;
      return [...prev, ...valid.slice(0, slotsAvailable)];
    });
  }, [visibleDocs.length]);

  const handleRemoveFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleDeleteExistingDoc = useCallback((docId: number) => {
    setDocsToDelete((prev) => [...prev, docId]);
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

  const renderSortHeader = (field: string, label: string) => (
    <th
      className="border border-gray-300 px-4 py-3 text-left cursor-pointer select-none hover:bg-gray-100 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortField === field ? (
          sortDirection === 'asc' ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />
        ) : (
          <FiChevronDown size={14} className="opacity-30" />
        )}
      </div>
    </th>
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setSuccess('');

      // Validar que haya al menos 1 archivo (nuevo o existente, excluyendo los marcados para eliminar)
      if (visibleDocs.length + selectedFiles.length === 0) {
        setFileValidationError('Debe adjuntar al menos un archivo de evidencia.');
        return;
      }
      setFileValidationError('');

      const payload = {
        fecha: formData.fecha.trim(),
        nombreColaborador: formData.nombreColaborador.trim(),
        documentoIdentidad: formData.documentoIdentidad.trim(),
        codigoDepartamento: formData.codigoDepartamento.trim(),
        codigoMunicipio: formData.codigoMunicipio?.trim() || undefined,
        asistioHoy: formData.asistioHoy?.trim() || 'SI',
        horarioJornada: formData.horarioJornada?.trim() || undefined,
        novedadObservacion: formData.novedadObservacion?.trim() || undefined,
        urlFotoEvidencia: formData.urlFotoEvidencia?.trim() || 'Realizar consulta en tabla de documentos, para obtener enlace del archvio alojado en el S3',
        observaciones: formData.observaciones?.trim() || undefined,
      };
      try {
        let savedId: number;
        if (editingItem) {
          const updated = await sedesRegistrosService.update(editingItem.id, payload as UpdateSedeRegistroRequest);
          savedId = updated?.id ?? editingItem.id;
          setSuccess('Registro actualizado correctamente');
        } else {
          const created = await sedesRegistrosService.create(payload);
          savedId = created.id;
          setSuccess('Registro creado correctamente');
        }
        // Eliminar archivos marcados para borrar
        if (docsToDelete.length > 0) {
          try {
            await Promise.all(docsToDelete.map(id => documentosService.deleteById(id)));
          } catch {
            // Continuar aunque falle alguna eliminación
          }
        }

        // Subir archivos adjuntos si hay seleccionados
        if (selectedFiles.length > 0) {
          try {
            setUploadingFiles(true);
            await documentosService.uploadMultiple(selectedFiles, savedId, 'sedes_asistencia');
          } catch (uploadErr: unknown) {
            const uploadMsg = uploadErr instanceof Error ? uploadErr.message : 'Error al subir archivos';
            setError(`Registro guardado, pero hubo un error al subir evidencias: ${uploadMsg}`);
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
    [editingItem, formData, selectedFiles, docsToDelete, visibleDocs.length, handleCloseModal, loadData]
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
      // Eliminar documentos relacionados antes de eliminar el registro
      try {
        const docs = await documentosService.getByReference('sedes_asistencia', deleteConfirmId);
        if (Array.isArray(docs) && docs.length > 0) {
          await Promise.all(docs.map(d => documentosService.deleteById(d.id)));
        }
      } catch {
        // Continuar con la eliminación del registro aunque fallen las eliminaciones de documentos
      }
      await sedesRegistrosService.delete(deleteConfirmId);
      setSuccess('Registro eliminado correctamente');
      setDeleteConfirmId(null);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData]);

  const formatFecha = (s: string | null) => (s ? s.slice(0, 10) : '—');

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
            <h1 className="app-page-title">Sedes - {pageTitle}</h1>
            {(puedeCrear || puedeEditar) && (
              <button
                type="button"
                onClick={() => handleOpenModal()}
                className="app-btn-primary"
              >
                <FiMapPin size={20} aria-hidden />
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

          <div className="mb-4 grid grid-cols-1 lg:grid-cols-[1fr_auto_auto_auto] gap-3 items-end">
            <DateRangeFilter
              value={filtroFechaRango}
              onChange={setFiltroFechaRango}
            />
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Documento</label>
              <input
                type="text"
                value={filtroDocumento}
                onChange={(e) => setFiltroDocumento(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                placeholder="Buscar por documento"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Departamento</label>
              <select
                value={filtroCodigoDepartamento}
                onChange={(e) => setFiltroCodigoDepartamento(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Todos</option>
                {departamentos.map((d) => (
                  <option key={d.codigoDepartamento} value={d.codigoDepartamento}>
                    {d.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleApplyFilters}
                className="w-full sm:w-auto px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium"
              >
                Aplicar filtros
              </button>
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full sm:w-auto px-4 py-2 bg-gray-50 text-gray-500 rounded-lg hover:bg-gray-100 text-sm font-medium"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="app-table-wrap hidden lg:block max-w-full overflow-x-auto">
            <table className="w-full border-collapse app-table min-w-[900px]">
              <thead>
                <tr className="bg-gray-50">
                  {renderSortHeader('fecha', 'Fecha')}
                  {renderSortHeader('nombreColaborador', 'Colaborador')}
                  {renderSortHeader('documentoIdentidad', 'Documento')}
                  {renderSortHeader('departamento', 'Departamento')}
                  {renderSortHeader('asistioHoy', 'Asistió')}
                  {renderSortHeader('horarioJornada', 'Horario')}
                  <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="border border-gray-300 px-4 py-8 text-center text-gray-500"
                    >
                      No hay registros. {puedeEditar && 'Use "Nuevo registro" para crear uno.'}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 font-medium">
                        {formatFecha(item.fecha)}
                      </td>
                      <td className="border border-gray-300 px-4 py-3">{item.nombreColaborador || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.documentoIdentidad || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.nombreDepartamento || item.codigoDepartamento || '—'}
                        {item.nombreMunicipio || item.codigoMunicipio ? ` / ${item.nombreMunicipio || item.codigoMunicipio}` : ''}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.asistioHoy || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.horarioJornada || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3">
                        <div className="app-actions-cell">
                          {puedeEditar && (
                            <ActionIconButton
                              variant="edit"
                              onClick={() => handleOpenModal(item)}
                            />
                          )}
                          {puedeEliminar && (
                            <ActionIconButton
                              variant="delete"
                              onClick={() => handleDeleteClick(item.id)}
                            />
                          )}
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
                <div
                  key={item.id}
                  className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">
                      {item.nombreColaborador || '—'}
                    </h3>
                    <span className="text-xs text-gray-500">{formatFecha(item.fecha)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">
                        {item.nombreDepartamento || item.codigoDepartamento || '—'}
                        {item.nombreMunicipio || item.codigoMunicipio ? ` / ${item.nombreMunicipio || item.codigoMunicipio}` : ''}
                  </p>
                  <p className="text-sm text-gray-600 mb-1">Doc: {item.documentoIdentidad || '—'}</p>
                  <p className="text-sm text-gray-600 mb-2">
                    Asistió: {item.asistioHoy || '—'} · {item.horarioJornada || '—'}
                  </p>
                  <div className="app-actions-cell justify-end pt-3 border-t border-gray-200">
                    {puedeEditar && (
                      <ActionIconButton
                        variant="edit"
                        onClick={() => handleOpenModal(item)}
                      />
                    )}
                    {puedeEliminar && (
                      <ActionIconButton
                        variant="delete"
                        onClick={() => handleDeleteClick(item.id)}
                      />
                    )}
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
              Editar {pageTitle.toLowerCase()}
            </>
          ) : (
            <>
              <FiMapPin size={24} />
              Nuevo {pageTitle.toLowerCase()}
            </>
          )
        }
        size="lg"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-sedes"
              disabled={uploadingFiles}
              className="flex-1 app-btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {uploadingFiles ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  Subiendo archivos…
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
        <form id="form-sedes" onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Fecha *</label>
              <input
                type="date"
                value={formData.fecha}
                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                required
                readOnly={!!editingItem}
                className={`w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${editingItem ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''}`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Documento de identidad *</label>
              <input
                type="number"
                value={formData.documentoIdentidad}
                onChange={(e) => setFormData({ ...formData, documentoIdentidad: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Número de documento"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Nombre del colaborador *</label>
            <input
              type="text"
              value={formData.nombreColaborador}
              onChange={(e) => setFormData({ ...formData, nombreColaborador: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Nombre completo"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">¿Asistió hoy? *</label>
              <select
                value={formData.asistioHoy ?? 'SI'}
                onChange={(e) => setFormData({ ...formData, asistioHoy: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {OPCIONES_ASISTIO.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Horario jornada *</label>
              <select
                value={formData.horarioJornada ?? ''}
                onChange={(e) => setFormData({ ...formData, horarioJornada: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione</option>
                {OPCIONES_HORARIO.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Departamento *</label>
              <select
                value={formData.codigoDepartamento}
                onChange={(e) => setFormData({ ...formData, codigoDepartamento: e.target.value, codigoMunicipio: '' })}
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
              <label className="block text-sm font-medium mb-1">Municipio *</label>
              <select
                value={formData.codigoMunicipio ?? ''}
                onChange={(e) => setFormData({ ...formData, codigoMunicipio: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione municipio</option>
                {municipiosForm.map((m) => (
                  <option key={m.codigoMunicipio} value={m.codigoMunicipio}>
                    {m.desMunicipio || m.codigoMunicipio}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">¿Hubo alguna novedad? *</label>
            <select
              value={formData.novedadObservacion ?? ''}
              onChange={(e) => setFormData({ ...formData, novedadObservacion: e.target.value })}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Seleccione</option>
              {OPCIONES_NOVEDAD.map((opcion) => (
                <option key={opcion} value={opcion}>{opcion}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Evidencias (fotos, videos o documentos) — máx. {MAX_FILES} archivos, 10 MB c/u *
            </label>
            {fileValidationError && (
              <p className="text-sm text-red-600 mb-1">{fileValidationError}</p>
            )}

            {/* Zona de arrastrar / seleccionar archivos */}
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
                  Arrastra archivos aquí o <span className="text-blue-600 font-medium">selecciona</span>
                </span>
                <span className="text-xs text-gray-400 mt-0.5">
                  {totalFilesCount}/{MAX_FILES} archivos
                </span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                  onChange={(e) => {
                    handleFileSelect(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            )}

            {/* Lista de archivos existentes (guardados en el servidor) */}
            {visibleDocs.length > 0 && (
              <ul className="mt-2 space-y-1">
                {visibleDocs.map((doc) => (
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
                        className="text-red-400 hover:text-red-600 transition-colors"
                        title="Eliminar archivo"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Lista de archivos nuevos seleccionados */}
            {selectedFiles.length > 0 && (
              <ul className={`${visibleDocs.length > 0 ? 'mt-1' : 'mt-2'} space-y-1`}>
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
                      onClick={() => handleRemoveFile(idx)}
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
                Se alcanzó el límite de {MAX_FILES} archivos. Elimine uno para agregar otro.
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Observaciones</label>
            <textarea
              value={formData.observaciones ?? ''}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Observaciones"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar registro"
        message="¿Está seguro de eliminar este registro de sede? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}
