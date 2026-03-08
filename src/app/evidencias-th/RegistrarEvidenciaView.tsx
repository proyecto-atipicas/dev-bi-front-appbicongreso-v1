'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { evidenciasThService } from '@/services/evidencias-th.service';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { diviMunicipiosService } from '@/services/divi-municipios.service';
import { documentosService } from '@/services/documentos.service';
import { EvidenciaTh } from '@/types/evidencia-th';
import { DiviDepartamento } from '@/types/divi-departamento';
import { DiviMunicipio } from '@/types/divi-municipio';
import {
  FiX, FiSave, FiPlus, FiUploadCloud, FiTrash2, FiFileText,
  FiChevronUp, FiChevronDown,
} from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';



const ITEMS_PER_PAGE = 10;
const MAX_FILES = 5;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ACCEPTED_TYPES = 'image/*,video/*';

function getColombiaNow(): string {
  return new Date().toLocaleString('sv-SE', { timeZone: 'America/Bogota' }).replace(' ', 'T');
}

function formatFechaHora(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} – ${hh}:${min}:${ss}`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function RegistrarEvidenciaView() {
  const { canAccessModule } = useAuth();
  const puedeCrear = canAccessModule('EVIDENCIAS_TH', 'AGENTE');

  const [items, setItems] = useState<EvidenciaTh[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [municipiosForm, setMunicipiosForm] = useState<DiviMunicipio[]>([]);
  const [municipiosFiltro, setMunicipiosFiltro] = useState<DiviMunicipio[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Form state
  const [formFechaHora, setFormFechaHora] = useState('');
  const [formCedula, setFormCedula] = useState('');
  const [formNombre, setFormNombre] = useState('');
  const [formCargo, setFormCargo] = useState('');
  const [formArea, setFormArea] = useState('');
  const [formDepartamento, setFormDepartamento] = useState('');
  const [formMunicipio, setFormMunicipio] = useState('');
  const [formPuesto, setFormPuesto] = useState('');
  const [formMesa, setFormMesa] = useState('');

  // File upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [fileValidationError, setFileValidationError] = useState('');

  // Filter state
  const [filtroCedula, setFiltroCedula] = useState('');
  const [filtroDepartamento, setFiltroDepartamento] = useState('');
  const [filtroMunicipio, setFiltroMunicipio] = useState('');
  const appliedFiltersRef = useRef({
    cedula: '', departamentoCode: '', municipioCode: '',
  });

  // Sort state
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const f = appliedFiltersRef.current;
      const [registros, deps] = await Promise.all([
        evidenciasThService.getAll({
          cedula: f.cedula || undefined,
          departamentoCode: f.departamentoCode || undefined,
          municipioCode: f.municipioCode || undefined,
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

  useEffect(() => { loadData(); }, [loadData]);

  // Load municipios for filter when filter department changes
  useEffect(() => {
    if (!filtroDepartamento) { setMunicipiosFiltro([]); return; }
    diviMunicipiosService.getByDepartamento(filtroDepartamento).then(setMunicipiosFiltro);
  }, [filtroDepartamento]);

  // Load municipios for form when form department changes
  useEffect(() => {
    if (!showModal || !formDepartamento) { setMunicipiosForm([]); return; }
    diviMunicipiosService.getByDepartamento(formDepartamento).then(setMunicipiosForm);
  }, [showModal, formDepartamento]);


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
        valA = a.departamentoNombre || a.departamentoCode || '';
        valB = b.departamentoNombre || b.departamentoCode || '';
      } else if (sortField === 'municipio') {
        valA = a.municipioNombre || a.municipioCode || '';
        valB = b.municipioNombre || b.municipioCode || '';
      } else if (sortField === 'puestoDes') {
        valA = a.puestoDes || '';
        valB = b.puestoDes || '';
      } else if (sortField === 'mesaDes') {
        valA = a.mesaDes || '';
        valB = b.mesaDes || '';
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
  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE)), [totalItems]);
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);

  const handleApplyFilters = useCallback(() => {
    appliedFiltersRef.current = {
      cedula: filtroCedula.trim(),
      departamentoCode: filtroDepartamento.trim(),
      municipioCode: filtroMunicipio.trim(),
    };
    setCurrentPage(1);
    loadData();
  }, [filtroCedula, filtroDepartamento, filtroMunicipio, loadData]);

  const handleClearFilters = useCallback(() => {
    setFiltroCedula('');
    setFiltroDepartamento('');
    setFiltroMunicipio('');
    appliedFiltersRef.current = { cedula: '', departamentoCode: '', municipioCode: '' };
    setCurrentPage(1);
    loadData();
  }, [loadData]);

  const handleOpenModal = useCallback(() => {
    const now = getColombiaNow();
    setFormFechaHora(now);
    setFormCedula('');
    setFormNombre('');
    setFormCargo('');
    setFormArea('');
    setFormDepartamento('');
    setFormMunicipio('');
    setFormPuesto('');
    setFormMesa('');
    setSelectedFiles([]);
    setFileValidationError('');
    setShowModal(true);
    setError('');
    setSuccess('');
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedFiles([]);
    setFileValidationError('');
    setError('');
    setSuccess('');
  }, []);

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
      setError(`Los siguientes archivos superan el límite de 20 MB y no se agregaron: ${rejected.join(', ')}`);
    }
    if (valid.length === 0) return;
    setFileValidationError('');
    setSelectedFiles((prev) => {
      const slotsAvailable = MAX_FILES - prev.length;
      if (slotsAvailable <= 0) return prev;
      return [...prev, ...valid.slice(0, slotsAvailable)];
    });
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (selectedFiles.length === 0) {
      setFileValidationError('Debe adjuntar al menos un archivo de evidencia.');
      return;
    }
    setFileValidationError('');

    const fechaISO = new Date(formFechaHora).toISOString();

    const payload = {
      fechaHora: fechaISO,
      cedula: formCedula.trim(),
      nombre: formNombre.trim(),
      cargo: formCargo.trim(),
      area: formArea.trim(),
      puestoDes: formPuesto.trim(),
      mesaDes: formMesa.trim(),
      departamentoCode: formDepartamento.trim(),
      municipioCode: formMunicipio.trim(),
    };

    try {
      const created = await evidenciasThService.create(payload);
      const savedId = created.id;

      if (selectedFiles.length > 0) {
        try {
          setUploadingFiles(true);
          await documentosService.uploadMultiple(selectedFiles, savedId, 'evidencias_th');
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

      setSuccess('Evidencia registrada correctamente');
      handleCloseModal();
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  }, [formFechaHora, formCedula, formNombre, formCargo, formArea, formDepartamento, formMunicipio, formPuesto, formMesa, selectedFiles, handleCloseModal, loadData]);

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
            <h1 className="app-page-title">Evidencias TH - Registrar Evidencia</h1>
            {puedeCrear && (
              <button type="button" onClick={handleOpenModal} className="app-btn-primary">
                <FiPlus size={20} aria-hidden />
                Registrar Evidencia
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

          {/* Filters */}
          <div className="mb-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="min-w-0">
                <label className="block text-xs font-medium text-gray-600 mb-1">Cédula</label>
                <input
                  type="text"
                  value={filtroCedula}
                  onChange={(e) => setFiltroCedula(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                  placeholder="Buscar por cédula"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium text-gray-600 mb-1">Departamento</label>
                <select
                  value={filtroDepartamento}
                  onChange={(e) => { setFiltroDepartamento(e.target.value); setFiltroMunicipio(''); }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent truncate"
                >
                  <option value="">Todos</option>
                  {departamentos.map((d) => (
                    <option key={d.codigoDepartamento} value={d.codigoDepartamento}>{d.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium text-gray-600 mb-1">Municipio</label>
                <select
                  value={filtroMunicipio}
                  onChange={(e) => setFiltroMunicipio(e.target.value)}
                  disabled={!filtroDepartamento}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 truncate"
                >
                  <option value="">Todos</option>
                  {municipiosFiltro.map((m) => (
                    <option key={m.codigoMunicipio} value={m.codigoMunicipio}>{m.desMunicipio || m.codigoMunicipio}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={handleApplyFilters} className="flex-1 sm:flex-none px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium">
                Aplicar filtros
              </button>
              <button type="button" onClick={handleClearFilters} className="flex-1 sm:flex-none px-4 py-2 bg-gray-50 text-gray-500 rounded-lg hover:bg-gray-100 text-sm font-medium">
                Limpiar
              </button>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="app-table-wrap hidden lg:block max-w-full overflow-x-auto">
            <table className="w-full border-collapse app-table min-w-[1100px]">
              <thead>
                <tr className="bg-gray-50">
                  {renderSortHeader('fechaHora', 'Fecha')}
                  {renderSortHeader('cedula', 'Cédula')}
                  {renderSortHeader('nombre', 'Nombre')}
                  {renderSortHeader('cargo', 'Cargo')}
                  {renderSortHeader('area', 'Área')}
                  {renderSortHeader('departamento', 'Departamento')}
                  {renderSortHeader('municipio', 'Municipio')}
                  {renderSortHeader('puestoDes', 'Puesto')}
                  {renderSortHeader('mesaDes', 'Mesa')}
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No hay registros. {puedeCrear && 'Use "Registrar Evidencia" para crear uno.'}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 font-medium">{formatFechaHora(item.fechaHora)}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.cedula || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3">{item.nombre || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.cargo || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">{item.area || '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.departamentoNombre || item.departamentoCode || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.municipioNombre || item.municipioCode || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.puestoDes || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600">
                        {item.mesaDes || '—'}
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

          {/* Mobile Cards */}
          <div className="lg:hidden space-y-4">
            {paginatedItems.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No hay registros. {puedeCrear && 'Use "Registrar Evidencia" para crear uno.'}
              </p>
            ) : (
              paginatedItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-800">{item.nombre || '—'}</h3>
                    <span className="text-xs text-gray-500">{formatFechaHora(item.fechaHora)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-1">Cédula: {item.cedula || '—'}</p>
                  <p className="text-sm text-gray-600 mb-1">Cargo: {item.cargo || '—'} · Área: {item.area || '—'}</p>
                  <p className="text-sm text-gray-600 mb-1">
                    {item.departamentoNombre || item.departamentoCode || '—'}
                    {item.municipioNombre || item.municipioCode ? ` / ${item.municipioNombre || item.municipioCode}` : ''}
                  </p>
                  <p className="text-sm text-gray-600 mb-1">Puesto: {item.puestoDes || '—'}</p>
                  <p className="text-sm text-gray-600">Mesa: {item.mesaDes || '—'}</p>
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

      {/* Modal */}
      <Modal
        open={showModal}
        onClose={handleCloseModal}
        title={
          <>
            <FiPlus size={24} />
            Registrar Evidencia
          </>
        }
        size="lg"
        footer={
          <div className="flex gap-4 w-full">
            <button
              type="submit"
              form="form-evidencia-th"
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
                  Guardar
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
        <form id="form-evidencia-th" onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          {/* Fecha (auto, readonly) */}
          <div>
            <label className="block text-sm font-medium mb-1">Fecha y hora *</label>
            <input
              type="text"
              value={formatFechaHora(formFechaHora)}
              readOnly
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Cédula *</label>
              <input
                type="number"
                value={formCedula}
                onChange={(e) => setFormCedula(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Número de cédula"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <input
                type="text"
                value={formNombre}
                onChange={(e) => setFormNombre(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nombre completo"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Cargo *</label>
              <input
                type="text"
                value={formCargo}
                onChange={(e) => setFormCargo(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Cargo del colaborador"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Área *</label>
              <input
                type="text"
                value={formArea}
                onChange={(e) => setFormArea(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Área del colaborador"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Departamento *</label>
              <select
                value={formDepartamento}
                onChange={(e) => { setFormDepartamento(e.target.value); setFormMunicipio(''); }}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione departamento</option>
                {departamentos.map((d) => (
                  <option key={d.codigoDepartamento} value={d.codigoDepartamento}>{d.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Municipio *</label>
              <select
                value={formMunicipio}
                onChange={(e) => setFormMunicipio(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Seleccione municipio</option>
                {municipiosForm.map((m) => (
                  <option key={m.codigoMunicipio} value={m.codigoMunicipio}>{m.desMunicipio || m.codigoMunicipio}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Puesto *</label>
              <input
                type="text"
                value={formPuesto}
                onChange={(e) => setFormPuesto(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Nombre del puesto"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mesa *</label>
              <input
                type="text"
                value={formMesa}
                onChange={(e) => setFormMesa(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Mesa"
              />
            </div>
          </div>

          {/* File upload */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Evidencias (fotos o videos) — máx. {MAX_FILES} archivos, 20 MB c/u *
            </label>
            {fileValidationError && (
              <p className="text-sm text-red-600 mb-1">{fileValidationError}</p>
            )}

            {selectedFiles.length < MAX_FILES && (
              <label
                className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleFileSelect(e.dataTransfer.files); }}
              >
                <FiUploadCloud className="text-gray-400 mb-1" size={28} />
                <span className="text-sm text-gray-500">
                  Arrastra archivos aquí o <span className="text-blue-600 font-medium">selecciona</span>
                </span>
                <span className="text-xs text-gray-400 mt-0.5">
                  {selectedFiles.length}/{MAX_FILES} archivos
                </span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  accept={ACCEPTED_TYPES}
                  onChange={(e) => { handleFileSelect(e.target.files); e.target.value = ''; }}
                />
              </label>
            )}

            {selectedFiles.length > 0 && (
              <ul className="mt-2 space-y-1">
                {selectedFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FiFileText className="text-blue-500 shrink-0" size={16} />
                      <span className="truncate">{file.name}</span>
                      <span className="text-xs text-gray-400 shrink-0">({formatFileSize(file.size)})</span>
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

            {selectedFiles.length >= MAX_FILES && (
              <p className="text-xs text-amber-600 mt-1">
                Se alcanzó el límite de {MAX_FILES} archivos. Elimine uno para agregar otro.
              </p>
            )}
          </div>
        </form>
      </Modal>
    </main>
  );
}
