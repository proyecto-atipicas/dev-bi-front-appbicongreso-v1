'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { registrosPrensaService } from '@/services/registros-prensa.service';
import {
  RegistroPrensa,
  CreateRegistroPrensaRequest,
  UpdateRegistroPrensaRequest,
} from '@/types/registro-prensa';
import { FiX, FiSave, FiRadio } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';
import { useAuth } from '@/contexts/AuthContext';
import { usersService } from '@/services/users.service';
import { User } from '@/types/auth';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { diviMunicipiosService } from '@/services/divi-municipios.service';
import { DiviDepartamento } from '@/types/divi-departamento';
import { DiviMunicipio } from '@/types/divi-municipio';

const today = () => new Date().toISOString().split('T')[0];

const OPCIONES_MEDIO = ['TV', 'RADIO', 'P. WEB', 'REDES S.', 'PRENSA'] as const;
const OPCIONES_TIPO_MEDIO = ['REGIONAL', 'COMUNITARIO'] as const;

const ITEMS_PER_PAGE = 10;

function nombreCompletoUsuario(u: User): string {
  const nombre = `${u.nombres ?? ''} ${u.apellidos ?? ''}`.trim();
  return nombre || u.email || '';
}

function RegistrosPrensaPageContent() {
  const { canAccessModule, user, isSuperUser } = useAuth();
  const nombreQuienReporta = user ? nombreCompletoUsuario(user) : '';
  const puedeSeleccionarDirector = isSuperUser || canAccessModule('REGISTROS_MEDIOS', 'ADMIN');

  const [items, setItems] = useState<RegistroPrensa[]>([]);
  const [usuarios, setUsuarios] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<RegistroPrensa | null>(null);
  const [formData, setFormData] = useState<CreateRegistroPrensaRequest>({
    fecha: today(),
    departamento: '',
    municipio: '',
    nombreMedio: '',
    tipoMedio: '',
    citrep: 'false',
    medio: '',
    titular: '',
    evidencia: '',
    usuarioReportaId: undefined,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [municipios, setMunicipios] = useState<DiviMunicipio[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [filterDepartamento, setFilterDepartamento] = useState('');
  const [filterMunicipio, setFilterMunicipio] = useState('');
  const [filterTipoMedio, setFilterTipoMedio] = useState('');
  const [filterMedio, setFilterMedio] = useState('');
  const [filterSearch, setFilterSearch] = useState('');
  const [municipiosFiltro, setMunicipiosFiltro] = useState<DiviMunicipio[]>([]);

  const hasFilters = filterDepartamento !== '' || filterMunicipio !== '' || filterTipoMedio !== '' || filterMedio !== '' || filterSearch.trim() !== '';

  const applyFiltersToData = useCallback((data: RegistroPrensa[]) => {
    let list = Array.isArray(data) ? data : [];
    if (filterDepartamento !== '') {
      list = list.filter((r) => (r.departamento ?? '') === filterDepartamento);
    }
    if (filterMunicipio !== '') {
      list = list.filter((r) => (r.municipio ?? '') === filterMunicipio);
    }
    if (filterTipoMedio !== '') {
      list = list.filter((r) => (r.tipoMedio ?? '') === filterTipoMedio);
    }
    if (filterMedio !== '') {
      list = list.filter((r) => (r.medio ?? '') === filterMedio);
    }
    if (filterSearch.trim() !== '') {
      const q = filterSearch.trim().toLowerCase();
      list = list.filter((r) => (r.nombreMedio ?? '').toLowerCase().includes(q) || (r.titular ?? '').toLowerCase().includes(q));
    }
    return list;
  }, [filterDepartamento, filterMunicipio, filterTipoMedio, filterMedio, filterSearch]);

  const itemsFiltrados = useMemo(() => applyFiltersToData(items), [items, applyFiltersToData]);

  // Igual que cronograma actividades: cargar todo con getAll() una vez, filtrar y paginar en cliente
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const all = await registrosPrensaService.getAll();
      setItems(Array.isArray(all) ? all : []);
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

  useEffect(() => {
    if (filterDepartamento.trim() === '') {
      setMunicipiosFiltro([]);
      setFilterMunicipio('');
      return;
    }
    diviMunicipiosService.getByDepartamento(filterDepartamento).then(setMunicipiosFiltro).catch(() => setMunicipiosFiltro([]));
  }, [filterDepartamento]);

  useEffect(() => {
    diviDepartamentosService.getAll().then(setDepartamentos).catch(() => setDepartamentos([]));
  }, []);

  useEffect(() => {
    if (!showModal || !formData.departamento?.trim()) {
      setMunicipios([]);
      return;
    }
    diviMunicipiosService.getByDepartamento(formData.departamento).then(setMunicipios).catch(() => setMunicipios([]));
  }, [showModal, formData.departamento]);

  useEffect(() => {
    if (showModal && puedeSeleccionarDirector) {
      usersService.getListaParaReporta().then(setUsuarios).catch(() => setUsuarios([]));
    }
  }, [showModal, puedeSeleccionarDirector]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(itemsFiltrados.length / ITEMS_PER_PAGE)),
    [itemsFiltrados.length],
  );
  const handlePageChange = useCallback((page: number) => setCurrentPage(page), []);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return itemsFiltrados.slice(start, start + ITEMS_PER_PAGE);
  }, [itemsFiltrados, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterDepartamento, filterMunicipio, filterTipoMedio, filterMedio, filterSearch]);

  // Si tras filtrar o cargar hay menos páginas, no dejar currentPage fuera de rango
  useEffect(() => {
    if (totalPages >= 1 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const applyFilters = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilterDepartamento('');
    setFilterMunicipio('');
    setFilterTipoMedio('');
    setFilterMedio('');
    setFilterSearch('');
    setCurrentPage(1);
  }, []);

  const nombreDepartamento = useCallback(
    (codigoONombre: string) =>
      departamentos.find((d) => d.codigoDepartamento === codigoONombre)?.nombre ?? codigoONombre,
    [departamentos],
  );

  const handleOpenModal = useCallback((item?: RegistroPrensa) => {
    if (item) {
      setEditingItem(item);
      const depCode = departamentos.find((d) => d.codigoDepartamento === item.departamento || d.nombre === item.departamento)?.codigoDepartamento ?? item.departamento ?? '';
      setFormData({
        fecha: item.fecha ? String(item.fecha).slice(0, 10) : today(),
        departamento: depCode,
        municipio: item.municipio ?? '',
        nombreMedio: item.nombreMedio ?? '',
        tipoMedio: item.tipoMedio ?? '',
        citrep: String(item.citrep) === 'true' ? 'true' : 'false',
        medio: item.medio ?? '',
        titular: item.titular ?? '',
        evidencia: item.evidencia ?? '',
        usuarioReportaId: item.usuarioReportaId ?? user?.id ?? undefined,
      });
    } else {
      setEditingItem(null);
      setFormData({
        fecha: today(),
        departamento: '',
        municipio: '',
        nombreMedio: '',
        tipoMedio: '',
        citrep: 'false',
        medio: '',
        titular: '',
        evidencia: '',
        usuarioReportaId: user?.id ?? undefined,
      });
    }
    setShowModal(true);
    setError('');
    setSuccess('');
  }, [departamentos, user?.id]);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setEditingItem(null);
    setError('');
    setSuccess('');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fecha?.trim() || !formData.departamento?.trim() || !formData.municipio?.trim() ||
        !formData.nombreMedio?.trim() || !formData.tipoMedio?.trim()) {
      setError('Complete los campos requeridos: Fecha, Departamento, Municipio, Nombre de medio, Tipo de medio.');
      return;
    }
    // Admin/Super: usan el usuario seleccionado en el dropdown. Agente: siempre el usuario actual (campo no editable).
    const usuarioReportaId = puedeSeleccionarDirector
      ? (formData.usuarioReportaId != null && formData.usuarioReportaId > 0 ? formData.usuarioReportaId : (user?.id ?? null))
      : (user?.id ?? null);
    const payload = {
      fecha: formData.fecha,
      departamento: formData.departamento,
      municipio: formData.municipio,
      nombreMedio: formData.nombreMedio,
      tipoMedio: formData.tipoMedio,
      citrep: formData.citrep,
      medio: formData.medio,
      titular: formData.titular,
      evidencia: formData.evidencia,
      usuarioReportaId,
    };
    setError('');
    setSuccess('');
    try {
      if (editingItem) {
        await registrosPrensaService.update(editingItem.id, payload as UpdateRegistroPrensaRequest);
        setSuccess('Registro actualizado correctamente');
      } else {
        await registrosPrensaService.create(payload as CreateRegistroPrensaRequest);
        setSuccess('Registro creado correctamente');
      }
      handleCloseModal();
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  }, [editingItem, formData, user?.id, handleCloseModal, loadData]);

  const handleDeleteClick = useCallback((id: number) => setDeleteConfirmId(id), []);
  const handleDeleteCancel = useCallback(() => {
    if (!deleteLoading) setDeleteConfirmId(null);
  }, [deleteLoading]);
  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirmId == null) return;
    setDeleteLoading(true);
    setError('');
    try {
      await registrosPrensaService.delete(deleteConfirmId);
      setSuccess('Registro eliminado correctamente');
      setDeleteConfirmId(null);
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteConfirmId, loadData]);

  const puedeEditar = canAccessModule('REGISTROS_MEDIOS', 'AGENTE');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div role="main" className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto">
        <div className="app-page-card">
          <div className="app-page-header">
            <h1 className="app-page-title">Prensa</h1>
            {puedeEditar && (
              <button
                type="button"
                onClick={() => handleOpenModal()}
                className="app-btn-primary"
              >
                <FiRadio size={20} aria-hidden />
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

          {/* Filtros */}
          <div className="app-filters-panel">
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
              <label className="app-filters-label">Municipio</label>
              <select
                value={filterMunicipio}
                onChange={(e) => setFilterMunicipio(e.target.value)}
                className="app-filters-select"
                disabled={!filterDepartamento.trim()}
              >
                <option value="">Todos</option>
                {municipiosFiltro.map((m) => (
                  <option key={m.codigoMunicipio} value={m.codigoMunicipio}>{m.desMunicipio ?? m.codigoMunicipio}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Tipo de medio</label>
              <select
                value={filterTipoMedio}
                onChange={(e) => setFilterTipoMedio(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {OPCIONES_TIPO_MEDIO.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Medio</label>
              <select
                value={filterMedio}
                onChange={(e) => setFilterMedio(e.target.value)}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {OPCIONES_MEDIO.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
            <div className="app-filters-field-wide">
              <label className="app-filters-label">Nombre de medio o titular</label>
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

          {/* Tabla desktop */}
          <div className="app-table-wrap hidden lg:block max-w-full">
            <table className="w-full border-collapse min-w-[900px] app-table">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Fecha</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Departamento</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Municipio</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Nombre de medio</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Tipo de medio</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">CITREP</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Medio</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Titular</th>
                  <th className="border border-gray-300 px-3 py-2 text-left text-sm">Director regional</th>
                  {puedeEditar && <th className="border border-gray-300 px-3 py-2 text-left text-sm">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={puedeEditar ? 10 : 9} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No hay registros. {puedeEditar && 'Use "Nuevo registro" para agregar uno.'}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 whitespace-nowrap text-sm">
                        {item.fecha ? new Date(item.fecha).toLocaleDateString('es-CO') : '-'}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm">{(item.nombreDepartamento ?? nombreDepartamento(item.departamento)) || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm">{(item.nombreMunicipio ?? item.municipio) || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 font-medium text-gray-800 text-sm max-w-[180px] min-w-0" title={item.nombreMedio}>{item.nombreMedio || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm">{item.tipoMedio || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm">{String(item.citrep) === 'true' ? 'Sí' : 'No'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm max-w-[120px] min-w-0">{item.medio || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm max-w-[150px] min-w-0" title={item.titular ?? ''}>{(item.titular ?? '') || '-'}</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-sm max-w-[120px] min-w-0">{item.directorRegional || '-'}</td>
                      {puedeEditar && (
                        <td className="border border-gray-300 px-3 py-2">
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
            {itemsFiltrados.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={itemsFiltrados.length}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>

          {/* Cards móvil */}
          <div className="lg:hidden space-y-4">
            {itemsFiltrados.length === 0 ? (
              <p className="text-gray-500 py-8 text-center">No hay registros. {puedeEditar && 'Use "Nuevo registro" para agregar uno.'}</p>
            ) : (
              paginatedItems.map((item) => (
                <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-semibold text-gray-800">{item.nombreMedio || 'Sin nombre'}</span>
                    <span className="text-sm text-gray-600">{item.fecha ? new Date(item.fecha).toLocaleDateString('es-CO') : '-'}</span>
                  </div>
                  <p className="text-sm text-gray-600"><span className="font-medium">Departamento:</span> {nombreDepartamento(item.departamento) || '-'}</p>
                  <p className="text-sm text-gray-600"><span className="font-medium">Municipio:</span> {(item.nombreMunicipio ?? item.municipio) || '-'}</p>
                  <p className="text-sm text-gray-600"><span className="font-medium">Tipo:</span> {item.tipoMedio || '-'}</p>
                  <p className="text-sm text-gray-600"><span className="font-medium">CITREP:</span> {String(item.citrep) === 'true' ? 'Sí' : 'No'}</p>
                  {item.titular && <p className="text-sm text-gray-600 truncate"><span className="font-medium">Titular:</span> {item.titular}</p>}
                  {item.directorRegional && <p className="text-sm text-gray-600"><span className="font-medium">Director regional:</span> {item.directorRegional}</p>}
                  {puedeEditar && (
                    <div className="app-actions-cell justify-end pt-3 border-t border-gray-200 mt-3">
                      <ActionIconButton variant="edit" onClick={() => handleOpenModal(item)} />
                      <ActionIconButton variant="delete" onClick={() => handleDeleteClick(item.id)} />
                    </div>
                  )}
                </div>
              ))
            )}
            {itemsFiltrados.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={itemsFiltrados.length}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>
        </div>
      </div>

      {/* Modal crear/editar */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <FiRadio size={24} />
                {editingItem ? 'Editar registro de prensa' : 'Nuevo registro de prensa'}
              </h2>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600" title="Cerrar"><FiX size={24} /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha *</label>
                  <input type="date" required value={formData.fecha} onChange={(e) => setFormData({ ...formData, fecha: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Departamento *</label>
                  <select required value={formData.departamento ?? ''} onChange={(e) => setFormData((prev) => ({ ...prev, departamento: e.target.value, municipio: '' }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="">Seleccione departamento...</option>
                    {departamentos.map((d) => (
                      <option key={d.codigoDepartamento} value={d.codigoDepartamento}>{d.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Municipio *</label>
                  <select required value={formData.municipio ?? ''} onChange={(e) => setFormData({ ...formData, municipio: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" disabled={!formData.departamento?.trim()}>
                    <option value="">{formData.departamento?.trim() ? 'Seleccione municipio...' : 'Seleccione primero un departamento'}</option>
                    {(Array.isArray(municipios) ? municipios : []).map((m) => (
                      <option key={m.codigoMunicipio} value={m.codigoMunicipio}>{m.desMunicipio ?? m.codigoMunicipio}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Nombre de medio *</label>
                  <input type="text" required value={formData.nombreMedio ?? ''} onChange={(e) => setFormData({ ...formData, nombreMedio: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Nombre del medio" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tipo de medio *</label>
                  <select required value={formData.tipoMedio ?? ''} onChange={(e) => setFormData({ ...formData, tipoMedio: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="">Seleccione tipo de medio...</option>
                    {OPCIONES_TIPO_MEDIO.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="citrep" checked={formData.citrep === 'true'} onChange={(e) => setFormData({ ...formData, citrep: e.target.checked ? 'true' : 'false' })} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                  <label htmlFor="citrep" className="text-sm font-medium text-gray-700">CITREP</label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Medio</label>
                  <select value={formData.medio ?? ''} onChange={(e) => setFormData({ ...formData, medio: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="">Seleccione...</option>
                    {OPCIONES_MEDIO.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Director regional (quien reporta)</label>
                  {puedeSeleccionarDirector ? (
                    <select
                      value={formData.usuarioReportaId ?? ''}
                      onChange={(e) => setFormData({ ...formData, usuarioReportaId: e.target.value ? Number(e.target.value) : undefined })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Seleccione usuario...</option>
                      {usuarios.filter((u) => u.activo !== false).map((u) => (
                        <option key={u.id} value={u.id}>
                          {nombreCompletoUsuario(u)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      value={nombreQuienReporta}
                      title="Solo lectura: usted es quien reporta"
                      aria-readonly="true"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-700 cursor-not-allowed"
                    />
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Titular</label>
                <input type="text" value={formData.titular ?? ''} onChange={(e) => setFormData({ ...formData, titular: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="Titular" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Evidencia</label>
                <input type="text" value={formData.evidencia ?? ''} onChange={(e) => setFormData({ ...formData, evidencia: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" placeholder="URL o texto de evidencia" />
              </div>
              <div className="flex gap-4 pt-4">
                <button type="submit" className="flex-1 app-btn-primary flex items-center justify-center gap-2">
                  <FiSave size={18} />
                  {editingItem ? 'Actualizar' : 'Crear'}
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
        title="Eliminar registro de prensa"
        message="¿Está seguro de eliminar este registro? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}

export default function RegistrosPrensaPage() {
  return (
    <ProtectedRoute moduleCode="REGISTROS_MEDIOS" requiredRole="CONSULTA">
      <RegistrosPrensaPageContent />
    </ProtectedRoute>
  );
}
