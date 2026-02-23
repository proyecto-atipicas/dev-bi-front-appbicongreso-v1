'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { actividadesCronogramaService } from '@/services/actividades-cronograma.service';
import { componentsService } from '@/services/components.service';
import { cortesContractualesService } from '@/services/cortes-contractuales.service';
import { usersService } from '@/services/users.service';
import { reportesAvanceService } from '@/services/reportes-avance.service';
import { ActividadCronograma, CreateActividadCronogramaRequest, UpdateActividadCronogramaRequest, TipoCronograma } from '@/types/actividad-cronograma';
import { CreateReporteAvanceRequest } from '@/types/reporte-avance';
import { Component } from '@/types/component';
import { CorteContractual } from '@/types/corte-contractual';
import { User } from '@/types/auth';
import { formatFechaDiaMesAnio } from '@/utils/format';
import { calcularEstadoActividadPlazo } from '@/utils/estado-actividad-plazo';
import Pagination from '@/components/Pagination';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import AlertBanner from '@/components/AlertBanner';
import ActionIconButton from '@/components/ActionIconButton';
import { documentosService, Documento } from '@/services/documentos.service';
import { FiFolderPlus, FiSave, FiX, FiFileText, FiEdit2, FiUploadCloud, FiTrash2, FiDownload, FiExternalLink } from 'react-icons/fi';

const OPCIONES_ESTADO_PLAZO = [
  'VENCIDO', 'VENCE HOY', 'CRÍTICO', 'ALERTA', 'PRONTO A VENCER', 'EN PLAZO',
] as const;

const OPCIONES_ESTADO_EJECUCION = [
  'NO EJECUTADA',
  'EN EJECUCIÓN',
  'EVIDENCIA PENDIENTE',
  'EVIDENCIA EN REVISION',
  'EVIDENCIA EN AJUSTE',
  'APROBADO',
] as const;

const OPCIONES_TIPO_ELECCION = [
  'Todas',
  'Congreso de la República',
  'Presidente y Vicepresidente de la República',
] as const;

/** Estado del formulario de creación: corteContractualId puede ser '' para "Ninguno"; actividadConCliente define si se crea como CLIENTE */
type FormDataActividad = Omit<CreateActividadCronogramaRequest, 'corteContractualId'> & {
  corteContractualId?: number | '';
  actividadConCliente?: boolean;
};

function ActividadesContent() {
  const router = useRouter();
  const { canAccessModule, user } = useAuth();
  const userDisplayName = user
    ? [user.nombres, user.apellidos].filter(Boolean).join(' ').trim() || user.email || ''
    : '';

  const [actividades, setActividades] = useState<ActividadCronograma[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [cortesContractuales, setCortesContractuales] = useState<CorteContractual[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [componenteIdFilter, setComponenteIdFilter] = useState<number | ''>('');
  const [esActividadClienteFilter, setEsActividadClienteFilter] = useState<'' | 'INTERNO' | 'CLIENTE'>('');
  const [estadoPlazoFilter, setEstadoPlazoFilter] = useState<string>('');
  const [estadoEjecucionFilter, setEstadoEjecucionFilter] = useState<string>('');
  const [responsableFilter, setResponsableFilter] = useState<string>('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<FormDataActividad>({
    componenteId: 0,
    actividad: '',
    fechaInicio: new Date().toISOString().split('T')[0],
    fechaFin: new Date().toISOString().split('T')[0],
    tipoEleccion: '',
    corteContractualId: '',
    usuarioId: 0,
    estadoActividadEjecucion: 'NO EJECUTADA',
    actividadConCliente: false,
  });
  const [editForm, setEditForm] = useState<Partial<UpdateActividadCronogramaRequest>>({});
  const [showReporteModal, setShowReporteModal] = useState(false);
  const [actividadReporte, setActividadReporte] = useState<ActividadCronograma | null>(null);
  const [reporteFormData, setReporteFormData] = useState<CreateReporteAvanceRequest & { actividadCronogramaId: number }>({
    actividadCronogramaId: 0,
    fechaRegistro: new Date().toISOString().split('T')[0],
    fechaInicioReal: '',
    fechaEjecucionReal: '',
    evidenciaRecibida: false,
    evidenciaUrl: '',
    fechaRecepcionEvidencia: '',
    fechaEvidenciaFinalizada: '',
    observacionesHallazgos: '',
    tramitadaPorUsuarioId: undefined,
    evidenciaAprobada: false,
  });
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ─── Estados para archivos de evidencia en el modal de reporte ────
  const MAX_FILES = 3;
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingDocs, setExistingDocs] = useState<Documento[]>([]);
  const [deletingDocId, setDeletingDocId] = useState<number | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [fileValidationError, setFileValidationError] = useState('');

  // ADMIN: crear, editar, eliminar actividades y reportar avance
  const puedeCrear =
    canAccessModule('CRONOGRAMA_ACTIVIDADES', 'ADMIN') ||
    canAccessModule('CRONOGRAMA_INTERNO', 'ADMIN') ||
    canAccessModule('CRONOGRAMA_CLIENTE', 'ADMIN');
  const puedeEliminar = puedeCrear;
  // AGENTE o ADMIN: pueden reportar avance. CONSULTA solo ve.
  const puedeReportarAvance =
    canAccessModule('CRONOGRAMA_ACTIVIDADES', 'AGENTE') ||
    canAccessModule('CRONOGRAMA_INTERNO', 'AGENTE') ||
    canAccessModule('CRONOGRAMA_CLIENTE', 'AGENTE');
  // Solo Super Admin y Admin pueden ver y marcar "Aprobación de la evidencia cargada"
  const puedeAprobarEvidencia = !!user?.isSuperUser || puedeCrear;

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      // Una sola llamada con tipo=all devuelve todas las actividades (INTERNO + CLIENTE); admin y super usuario ven las mismas.
      const [listActividades, compData, cortesData, usersData] = await Promise.all([
        actividadesCronogramaService.getAll(undefined, 'all'),
        componentsService.getAll(),
        cortesContractualesService.getAll().catch(() => []),
        usersService.getAll().catch(() => []),
      ]);
      const list = Array.isArray(listActividades) ? listActividades : [];
      setActividades(list.sort((a, b) => b.id - a.id));
      setComponents(Array.isArray(compData) ? compData.filter((c) => c.activo) : []);
      setCortesContractuales(Array.isArray(cortesData) ? cortesData.filter((c) => c.activo) : []);
      setUsers(Array.isArray(usersData) ? usersData.filter((u) => u.activo) : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
      setActividades([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const puedeAcceder =
    canAccessModule('CRONOGRAMA_ACTIVIDADES', 'CONSULTA') ||
    canAccessModule('CRONOGRAMA_INTERNO', 'CONSULTA') ||
    canAccessModule('CRONOGRAMA_CLIENTE', 'CONSULTA');
  useEffect(() => {
    if (!puedeAcceder && !loading) router.replace('/');
  }, [puedeAcceder, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!formData.componenteId || !formData.actividad.trim() || !formData.fechaInicio || !formData.fechaFin ||
        !formData.tipoEleccion?.trim() || !formData.usuarioId) {
      setError('Complete todos los campos requeridos, incluido el responsable.');
      return;
    }
    if (new Date(formData.fechaInicio) > new Date(formData.fechaFin)) {
      setError('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }
    const tipoParaCrear: TipoCronograma = formData.actividadConCliente ? 'CLIENTE' : 'INTERNO';
    const { actividadConCliente: _, ...dataSinCheck } = formData;
    try {
      await actividadesCronogramaService.create({
        ...dataSinCheck,
        componenteId: formData.componenteId,
        corteContractualId: (formData.corteContractualId === '' || formData.corteContractualId == null) ? undefined : Number(formData.corteContractualId),
        estadoActividadPlazo: calcularEstadoActividadPlazo(formData.fechaFin),
        tipoCronograma: tipoParaCrear,
      }, tipoParaCrear);
      setSuccess('Actividad registrada correctamente.');
      setShowForm(false);
      setFormData({
        componenteId: components[0]?.id ?? 0,
        actividad: '',
        fechaInicio: new Date().toISOString().split('T')[0],
        fechaFin: new Date().toISOString().split('T')[0],
        tipoEleccion: '',
        corteContractualId: '',
        usuarioId: 0,
        estadoActividadEjecucion: 'NO EJECUTADA',
        actividadConCliente: false,
      });
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editingId || !editForm) return;
    const actividad = actividades.find((a) => a.id === id);
    // Usar el tipo actual de la actividad para el endpoint (el backend valida que la actividad pertenezca a ese cronograma).
    // El nuevo valor de tipoCronograma se envía en el body y el backend lo persiste.
    const tipoEndpoint = (actividad?.tipoCronograma ?? 'INTERNO') as TipoCronograma;
    const payload = { ...editForm, tipoCronograma: (editForm.tipoCronograma ?? actividad?.tipoCronograma ?? 'INTERNO') as TipoCronograma };
    setError('');
    setSuccess('');
    try {
      await actividadesCronogramaService.update(id, payload, tipoEndpoint);
      setSuccess('Actividad actualizada.');
      setEditingId(null);
      setEditForm({});
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al actualizar');
    }
  };

  const handleDeleteClick = (id: number) => setDeleteConfirmId(id);
  const handleDeleteCancel = () => {
    if (!deleteLoading) setDeleteConfirmId(null);
  };
  const handleDeleteConfirm = async () => {
    if (deleteConfirmId == null) return;
    const actividad = actividades.find((a) => a.id === deleteConfirmId);
    const tipoAct = (actividad?.tipoCronograma ?? 'INTERNO') as TipoCronograma;
    setDeleteLoading(true);
    setError('');
    setSuccess('');
    try {
      await actividadesCronogramaService.delete(deleteConfirmId, tipoAct);
      setSuccess('Actividad eliminada.');
      setEditingId(null);
      setDeleteConfirmId(null);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleOpenReporteModal = async (a: ActividadCronograma) => {
    setActividadReporte(a);
    setShowReporteModal(true);
    setError('');
    setSuccess('');
    setSelectedFiles([]);
    setFileValidationError('');
    const hoy = new Date().toISOString().split('T')[0];
    const defaults = {
      actividadCronogramaId: a.id,
      fechaRegistro: hoy,
      fechaInicioReal: '',
      fechaEjecucionReal: '',
      evidenciaRecibida: false,
      evidenciaUrl: '',
      fechaRecepcionEvidencia: '',
      fechaEvidenciaFinalizada: '',
      observacionesHallazgos: '',
      tramitadaPorUsuarioId: user?.id ?? undefined,
    };
    // Cargar documentos existentes de la actividad
    try {
      const docs = await documentosService.getByReference('actividades_cronograma', a.id);
      setExistingDocs(Array.isArray(docs) ? docs : []);
    } catch {
      setExistingDocs([]);
    }
    try {
      const reportes = await reportesAvanceService.getByActividadId(a.id);
      const ultimo = reportes[0] ?? null;
      if (ultimo) {
        const toDate = (v: string | null | undefined) =>
          (v && String(v).trim()) ? String(v).slice(0, 10) : '';
        setReporteFormData({
          ...defaults,
          fechaInicioReal: toDate(ultimo.fechaInicioReal),
          fechaEjecucionReal: toDate(ultimo.fechaEjecucionReal),
          evidenciaRecibida: ultimo.evidenciaRecibida ?? false,
          evidenciaUrl: ultimo.evidenciaUrl ?? '',
          fechaRecepcionEvidencia: toDate(ultimo.fechaRecepcionEvidencia),
          fechaEvidenciaFinalizada: toDate(ultimo.fechaEvidenciaFinalizada),
          observacionesHallazgos: ultimo.observacionesHallazgos ?? '',
          tramitadaPorUsuarioId: user?.id ?? undefined,
          evidenciaAprobada: ultimo.evidenciaAprobada ?? false,
        });
      } else {
        setReporteFormData(defaults);
      }
    } catch {
      setReporteFormData(defaults);
    }
  };

  const handleCloseReporteModal = () => {
    setShowReporteModal(false);
    setActividadReporte(null);
    setSelectedFiles([]);
    setExistingDocs([]);
    setFileValidationError('');
  };

  const totalFilesCount = existingDocs.length + selectedFiles.length;

  const handleFileSelect = (files: FileList | null) => {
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
      const slotsAvailable = MAX_FILES - existingDocs.length - prev.length;
      if (slotsAvailable <= 0) return prev;
      return [...prev, ...valid.slice(0, slotsAvailable)];
    });
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeleteExistingDoc = async (docId: number) => {
    setDeletingDocId(docId);
    try {
      await documentosService.deleteById(docId);
      setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar el documento');
    } finally {
      setDeletingDocId(null);
    }
  };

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

  const handleSubmitReporte = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reporteFormData.fechaRegistro?.trim()) {
      setError('La fecha de registro es requerida.');
      return;
    }

    // Validar evidencia obligatoria cuando se marca "evidencia recibida"
    if (reporteFormData.evidenciaRecibida && existingDocs.length + selectedFiles.length === 0) {
      setFileValidationError('Debe adjuntar al menos un archivo de evidencia.');
      return;
    }
    setFileValidationError('');

    setError('');
    setSuccess('');
    try {
      await reportesAvanceService.create({
        actividadCronogramaId: reporteFormData.actividadCronogramaId,
        fechaRegistro: reporteFormData.fechaRegistro,
        fechaInicioReal: reporteFormData.fechaInicioReal || undefined,
        fechaEjecucionReal: reporteFormData.fechaEjecucionReal || undefined,
        evidenciaRecibida: reporteFormData.evidenciaRecibida,
        evidenciaUrl: reporteFormData.evidenciaRecibida ? (reporteFormData.evidenciaUrl || undefined) : undefined,
        fechaRecepcionEvidencia: reporteFormData.evidenciaRecibida ? (reporteFormData.fechaRecepcionEvidencia || undefined) : undefined,
        fechaEvidenciaFinalizada: reporteFormData.evidenciaRecibida ? (reporteFormData.fechaEvidenciaFinalizada || undefined) : undefined,
        observacionesHallazgos: reporteFormData.observacionesHallazgos?.trim() || undefined,
        tramitadaPorUsuarioId: reporteFormData.tramitadaPorUsuarioId ?? user?.id ?? null,
        evidenciaAprobada: puedeAprobarEvidencia ? reporteFormData.evidenciaAprobada : false,
      });

      // Subir archivos adjuntos si hay seleccionados
      if (selectedFiles.length > 0 && actividadReporte) {
        try {
          setUploadingFiles(true);
          await documentosService.uploadMultiple(selectedFiles, actividadReporte.id, 'actividades_cronograma');
        } catch (uploadErr: unknown) {
          const uploadMsg = uploadErr instanceof Error ? uploadErr.message : 'Error al subir archivos';
          setError(`Reporte guardado, pero hubo un error al subir evidencias: ${uploadMsg}`);
          setUploadingFiles(false);
          loadData();
          return;
        } finally {
          setUploadingFiles(false);
        }
      }

      setSuccess('Reporte de avance registrado correctamente.');
      handleCloseReporteModal();
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar el reporte');
    }
  };

  const responsablesUnicos = useMemo(() => {
    const nombres = new Set<string>();
    actividades.forEach((a) => {
      const nombre = a.responsable?.nombreCompleto?.trim();
      if (nombre) nombres.add(nombre);
    });
    return Array.from(nombres).sort((a, b) => a.localeCompare(b));
  }, [actividades]);

  const actividadesFiltradas = useMemo(() => {
    return actividades.filter((a) => {
      const matchComponente = componenteIdFilter === '' || a.componenteId === componenteIdFilter;
      const matchTipoActividad = esActividadClienteFilter === '' || (a.tipoCronograma ?? 'INTERNO') === esActividadClienteFilter;
      const matchPlazo = estadoPlazoFilter === '' || (a.estadoActividadPlazo === estadoPlazoFilter);
      const matchEjecucion = estadoEjecucionFilter === '' || (a.estadoActividadEjecucion === estadoEjecucionFilter);
      const matchResponsable = responsableFilter === '' || (a.responsable?.nombreCompleto === responsableFilter);
      return matchComponente && matchTipoActividad && matchPlazo && matchEjecucion && matchResponsable;
    });
  }, [actividades, componenteIdFilter, esActividadClienteFilter, estadoPlazoFilter, estadoEjecucionFilter, responsableFilter]);

  const actividadEdit = useMemo(
    () => (editingId != null ? actividades.find((a) => a.id === editingId) ?? null : null),
    [actividades, editingId],
  );

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = useMemo(() => Math.max(1, Math.ceil(actividadesFiltradas.length / itemsPerPage)), [actividadesFiltradas.length, itemsPerPage]);
  const paginatedActividades = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return actividadesFiltradas.slice(start, start + itemsPerPage);
  }, [actividadesFiltradas, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [componenteIdFilter, esActividadClienteFilter, estadoPlazoFilter, estadoEjecucionFilter, responsableFilter, actividadesFiltradas.length]);

  if (!puedeAcceder) return null;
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
            <h1 className="app-page-title">Actividades del cronograma</h1>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {puedeCrear && (
                <button
                  type="button"
                  onClick={() => { setShowForm(true); setError(''); setSuccess(''); setFormData((prev) => ({ ...prev, actividadConCliente: false })); }}
                  className="app-btn-primary"
                >
                  <FiFolderPlus size={20} aria-hidden />
                  Nueva Actividad
                </button>
              )}
            </div>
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

          {actividades.length > 0 && (
            <div className="app-filters-panel">
              <div className="app-filters-field">
                <label className="app-filters-label">Filtrar por componente</label>
                <select
                  value={componenteIdFilter}
                  onChange={(e) => setComponenteIdFilter(e.target.value === '' ? '' : Number(e.target.value))}
                  className="app-filters-select"
                >
                  <option value="">Todos los componentes</option>
                  {components.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="app-filters-field">
                <label className="app-filters-label">¿Es actividad con cliente?</label>
                <select
                  value={esActividadClienteFilter}
                  onChange={(e) => setEsActividadClienteFilter((e.target.value === 'INTERNO' || e.target.value === 'CLIENTE') ? e.target.value : '')}
                  className="app-filters-select"
                >
                  <option value="">Todas</option>
                  <option value="INTERNO">Solo internas</option>
                  <option value="CLIENTE">Solo con cliente</option>
                </select>
              </div>
              <div className="app-filters-field">
                <label className="app-filters-label">Estado plazo</label>
                <select
                  value={estadoPlazoFilter}
                  onChange={(e) => setEstadoPlazoFilter(e.target.value)}
                  className="app-filters-select"
                >
                  <option value="">Todos</option>
                  {OPCIONES_ESTADO_PLAZO.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div className="app-filters-field">
                <label className="app-filters-label">Estado ejecución</label>
                <select
                  value={estadoEjecucionFilter}
                  onChange={(e) => setEstadoEjecucionFilter(e.target.value)}
                  className="app-filters-select"
                >
                  <option value="">Todos</option>
                  {OPCIONES_ESTADO_EJECUCION.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div className="app-filters-field">
                <label className="app-filters-label">Responsable</label>
                <select
                  value={responsableFilter}
                  onChange={(e) => setResponsableFilter(e.target.value)}
                  className="app-filters-select"
                >
                  <option value="">Todos</option>
                  {responsablesUnicos.map((nombre) => (
                    <option key={nombre} value={nombre}>{nombre}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Vista escritorio - Tabla */}
          <div className="app-table-wrap hidden lg:block max-w-full">
            {actividadesFiltradas.length === 0 ? (
              <p className="text-gray-500 py-8 text-center">No hay actividades registradas.</p>
            ) : (
              <>
                <table className="w-full border-collapse app-table">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-300 px-4 py-3 text-left">Código Actividad</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Componente</th>
                      <th className="border border-gray-300 px-4 py-3 text-left min-w-[220px]">Actividad</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Inicio</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Fin</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Estado plazo</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Estado ejecución</th>
                      <th className="border border-gray-300 px-4 py-3 text-left">Responsable</th>
                      {(puedeCrear || puedeEliminar) && <th className="border border-gray-300 px-4 py-3 text-left">Acciones</th>}
                      <th className="border border-gray-300 px-4 py-3 text-left">Reportar avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedActividades.map((a) => (
                      <tr key={a.id} className="hover:bg-gray-50">
                        <td className="border border-gray-300 px-4 py-3 text-gray-600">{a.id ?? 'n/a'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600">{a.componenteNombre ?? '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 font-medium text-gray-800 min-w-[220px]" title={a.actividad}>
                          <span className="line-clamp-3">{a.actividad}</span>
                        </td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600 whitespace-nowrap">{(a.fechaInicio && formatFechaDiaMesAnio(String(a.fechaInicio))) || '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600 whitespace-nowrap">{(a.fechaFin && formatFechaDiaMesAnio(String(a.fechaFin))) || '-'}</td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600">{a.estadoActividadPlazo}</td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600">{a.estadoActividadEjecucion}</td>
                        <td className="border border-gray-300 px-4 py-3 text-gray-600">{a.responsable?.nombreCompleto ?? '-'}</td>
                        {(puedeCrear || puedeEliminar) && (
                          <td className="border border-gray-300 px-4 py-3">
                            <div className="app-actions-cell">
                              {puedeCrear && (
                                <ActionIconButton
                                  variant="edit"
                                  onClick={() => {
                                  setEditingId(a.id);
                                  setEditForm({
                                    componenteId: a.componenteId,
                                    corteContractualId: a.corteContractualId ?? undefined,
                                    actividad: a.actividad,
                                    fechaInicio: (a.fechaInicio && String(a.fechaInicio).slice(0, 10)) || '',
                                    fechaFin: (a.fechaFin && String(a.fechaFin).slice(0, 10)) || '',
                                    tipoEleccion: a.tipoEleccion,
                                    usuarioId: a.usuarioId,
                                    estadoActividadPlazo: a.estadoActividadPlazo,
                                    estadoActividadEjecucion: a.estadoActividadEjecucion,
                                    tipoCronograma: a.tipoCronograma ?? 'INTERNO',
                                  });
                                }}
                                />
                              )}
                              {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(a.id)} />}
                            </div>
                          </td>
                        )}
                        <td className="border border-gray-300 px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500 tabular-nums" title="Reportes de avance">
                              {a.cantidadReportes != null ? a.cantidadReportes : 0} {a.cantidadReportes === 1 ? 'reporte' : 'reportes'}
                            </span>
                            {puedeReportarAvance && (
                              <button
                                onClick={() => handleOpenReporteModal(a)}
                                className="inline-flex items-center justify-center gap-1 w-9 h-9 rounded-lg transition-colors focus:outline-none focus:ring-2 text-green-600 hover:bg-green-50 focus:ring-green-500/30"
                                title="Reportar avance"
                                aria-label="Reportar avance"
                              >
                                <FiFileText size={18} aria-hidden />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  totalItems={actividadesFiltradas.length}
                  itemsPerPage={itemsPerPage}
                />
              </>
            )}
          </div>

          {/* Vista móvil - Cards */}
          <div className="lg:hidden space-y-4">
            {actividadesFiltradas.length === 0 ? (
              <p className="text-gray-500 py-8 text-center">No hay actividades registradas.</p>
            ) : (
              paginatedActividades.map((a) => (
                <div key={a.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-medium text-gray-600">{a.componenteNombre ?? '-'}</span>
                  </div>
                  {a.corteContractualNombre && (
                    <p className="text-xs text-gray-500 mb-1">Cortes contractuales: {a.corteContractualNombre}</p>
                  )}
                  <h3 className="font-semibold text-gray-800 line-clamp-2 mb-2">{a.actividad}</h3>
                  <p className="text-sm text-gray-600 mb-1">
                    {(a.fechaInicio && formatFechaDiaMesAnio(String(a.fechaInicio))) || '-'} – {(a.fechaFin && formatFechaDiaMesAnio(String(a.fechaFin))) || '-'}
                  </p>
                  <div className="flex flex-wrap gap-1 mb-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-gray-200 text-gray-700">{a.estadoActividadPlazo}</span>
                    <span className="px-2 py-0.5 rounded text-xs bg-gray-200 text-gray-700">{a.estadoActividadEjecucion}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    <span className="font-medium">Responsable:</span> {a.responsable?.nombreCompleto ?? '-'}
                  </p>
                  {(puedeCrear || puedeEliminar || puedeReportarAvance) && (
                    <div className="app-actions-cell justify-end gap-2 pt-3 border-t border-gray-200">
                      {puedeCrear && (
                        <ActionIconButton
                          variant="edit"
                          onClick={() => {
                            setEditingId(a.id);
                            setEditForm({
                              componenteId: a.componenteId,
                              corteContractualId: a.corteContractualId ?? undefined,
                              actividad: a.actividad,
                              fechaInicio: (a.fechaInicio && String(a.fechaInicio).slice(0, 10)) || '',
                              fechaFin: (a.fechaFin && String(a.fechaFin).slice(0, 10)) || '',
                              tipoEleccion: a.tipoEleccion,
                              usuarioId: a.usuarioId,
                              estadoActividadPlazo: a.estadoActividadPlazo,
                              estadoActividadEjecucion: a.estadoActividadEjecucion,
                              tipoCronograma: a.tipoCronograma,
                            });
                          }}
                        />
                      )}
                      {puedeEliminar && <ActionIconButton variant="delete" onClick={() => handleDeleteClick(a.id)} />}
                      <span className="text-xs text-gray-500 tabular-nums">
                        {a.cantidadReportes != null ? a.cantidadReportes : 0} {a.cantidadReportes === 1 ? 'reporte' : 'reportes'}
                      </span>
                      {puedeReportarAvance && (
                        <button
                          onClick={() => handleOpenReporteModal(a)}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors focus:outline-none focus:ring-2 text-green-600 hover:bg-green-50 focus:ring-green-500/30"
                          title="Reportar avance"
                          aria-label="Reportar avance"
                        >
                          <FiFileText size={18} aria-hidden />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            {actividadesFiltradas.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={actividadesFiltradas.length}
                itemsPerPage={itemsPerPage}
              />
            )}
          </div>

        {/* Modal nueva actividad */}
        <Modal
          open={showForm}
          onClose={() => setShowForm(false)}
          title={
            <>
              <FiFolderPlus size={24} />
              Nueva Actividad
            </>
          }
          size="sm"
          footer={
            <div className="flex gap-4 w-full">
              <button type="submit" form="form-nueva-actividad" className="flex-1 app-btn-primary flex items-center justify-center gap-2">
                <FiSave size={18} />
                Crear
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2">
                <FiX size={18} />
                Cancelar
              </button>
            </div>
          }
        >
          <form id="form-nueva-actividad" onSubmit={handleSubmit} className="space-y-4">
                {components.length === 0 && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
                    No hay componentes activos. Cree al menos uno en <strong>Componentes</strong> para registrar actividades.
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">Componente *</label>
                  <select
                    required
                    value={formData.componenteId || ''}
                    onChange={(e) => setFormData({ ...formData, componenteId: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={components.length === 0}
                  >
                    <option value="">Seleccione</option>
                    {components.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Actividad *</label>
                  <textarea
                    required
                    value={formData.actividad}
                    onChange={(e) => setFormData({ ...formData, actividad: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Descripción de la actividad"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha inicio *</label>
                    <input
                      type="date"
                      required
                      value={formData.fechaInicio}
                      onChange={(e) => setFormData({ ...formData, fechaInicio: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha fin *</label>
                    <input
                      type="date"
                      required
                      value={formData.fechaFin}
                      onChange={(e) => setFormData({ ...formData, fechaFin: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tipo de elección *</label>
                  <select
                    required
                    value={formData.tipoEleccion}
                    onChange={(e) => setFormData({ ...formData, tipoEleccion: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccione</option>
                    {OPCIONES_TIPO_ELECCION.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cortes contractuales</label>
                  <select
                    value={formData.corteContractualId === '' || formData.corteContractualId == null ? '' : String(formData.corteContractualId)}
                    onChange={(e) => setFormData({ ...formData, corteContractualId: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Ninguno</option>
                    {cortesContractuales.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Responsable *</label>
                  <select
                    required
                    value={formData.usuarioId || ''}
                    onChange={(e) => setFormData({ ...formData, usuarioId: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={users.length === 0}
                  >
                    <option value="">Seleccione</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {[u.nombres, u.apellidos].filter(Boolean).join(' ').trim() || u.email || `Usuario ${u.id}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado (plazo)</label>
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
                    {calcularEstadoActividadPlazo(formData.fechaFin)}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Calculado según la fecha de fin (se actualiza cada día).</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado actividad (ejecución)</label>
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
                    {formData.estadoActividadEjecucion || 'NO EJECUTADA'}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Se calcula automáticamente según los reportes de avance (nueva actividad = NO EJECUTADA).</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="actividad-con-cliente"
                    checked={!!formData.actividadConCliente}
                    onChange={(e) => setFormData({ ...formData, actividadConCliente: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="actividad-con-cliente" className="text-sm font-medium text-gray-700">
                    Es una actividad con cliente
                  </label>
                </div>
              </form>
        </Modal>

        {/* Modal editar actividad */}
        {editingId != null && actividadesFiltradas.some((a) => a.id === editingId) && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-4 sm:p-6 lg:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <FiEdit2 size={24} />
                  Editar Actividad
                </h2>
                <button onClick={() => { setEditingId(null); setEditForm({}); }} className="text-gray-400 hover:text-gray-600 transition-colors" title="Cerrar">
                  <FiX size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Componente *</label>
                  <select
                    value={editForm.componenteId ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, componenteId: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccione</option>
                    {components.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Actividad</label>
                  <textarea
                    value={editForm.actividad ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, actividad: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha inicio</label>
                    <input type="date" value={editForm.fechaInicio ?? ''} onChange={(e) => setEditForm({ ...editForm, fechaInicio: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha fin</label>
                    <input type="date" value={editForm.fechaFin ?? ''} onChange={(e) => setEditForm({ ...editForm, fechaFin: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tipo de elección</label>
                  <select
                    value={editForm.tipoEleccion ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, tipoEleccion: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Seleccione</option>
                    {OPCIONES_TIPO_ELECCION.map((op) => (
                      <option key={op} value={op}>{op}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cortes contractuales</label>
                  <select
                    value={editForm.corteContractualId != null ? String(editForm.corteContractualId) : ''}
                    onChange={(e) => setEditForm({ ...editForm, corteContractualId: e.target.value === '' ? undefined : Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Ninguno</option>
                    {cortesContractuales.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Responsable</label>
                  <select
                    value={editForm.usuarioId ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, usuarioId: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={users.length === 0}
                  >
                    <option value="">Seleccione</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {[u.nombres, u.apellidos].filter(Boolean).join(' ').trim() || u.email || `Usuario ${u.id}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado (plazo)</label>
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
                    {calcularEstadoActividadPlazo(editForm.fechaFin ?? '')}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Calculado según la fecha de fin.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado ejecución</label>
                  <div className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
                    {editForm.estadoActividadEjecucion ?? actividadEdit?.estadoActividadEjecucion ?? '—'}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Se calcula automáticamente según los reportes de avance.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="edit-actividad-con-cliente"
                    checked={(editForm.tipoCronograma ?? actividadEdit?.tipoCronograma ?? 'INTERNO') === 'CLIENTE'}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        tipoCronograma: e.target.checked ? 'CLIENTE' : 'INTERNO',
                      })
                    }
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="edit-actividad-con-cliente" className="text-sm font-medium text-gray-700">
                    Es una actividad con cliente
                  </label>
                </div>
              </div>
              {/* Footer con botones */}
              <div className="flex gap-4 w-full mt-6 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => handleUpdate(editingId)}
                  className="flex-1 app-btn-primary flex items-center justify-center gap-2"
                >
                  <FiSave size={18} />
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setEditForm({}); }}
                  className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2"
                >
                  <FiX size={18} />
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Reportar avance */}
        <Modal
          open={!!(showReporteModal && actividadReporte)}
          onClose={handleCloseReporteModal}
          title={
            <>
              <FiFileText size={24} />
              Reportar avance
            </>
          }
          size="lg"
          footer={
            <div className="flex gap-4 w-full">
              <button
                type="submit"
                form="form-reporte-avance"
                disabled={uploadingFiles}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {uploadingFiles ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Subiendo archivos…
                  </>
                ) : (
                  <>
                    <FiSave size={18} />
                    Guardar reporte
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCloseReporteModal}
                disabled={uploadingFiles}
                className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <FiX size={18} />
                Cancelar
              </button>
            </div>
          }
        >
          {actividadReporte && (
            <>
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">Actividad: {actividadReporte.actividad}</p>
              <form id="form-reporte-avance" onSubmit={handleSubmitReporte} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha de registro *</label>
                  <input
                    type="date"
                    required
                    readOnly
                    value={reporteFormData.fechaRegistro}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha inicio real</label>
                    <input
                      type="date"
                      value={reporteFormData.fechaInicioReal}
                      onChange={(e) => setReporteFormData({ ...reporteFormData, fechaInicioReal: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fecha finalización real</label>
                    <input
                      type="date"
                      value={reporteFormData.fechaEjecucionReal}
                      onChange={(e) => setReporteFormData({ ...reporteFormData, fechaEjecucionReal: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="evidenciaRecibida"
                    checked={reporteFormData.evidenciaRecibida}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setReporteFormData({
                        ...reporteFormData,
                        evidenciaRecibida: checked,
                        ...(checked ? {} : { evidenciaUrl: '', fechaRecepcionEvidencia: '', fechaEvidenciaFinalizada: '' }),
                      });
                    }}
                    className="mr-2"
                  />
                  <label htmlFor="evidenciaRecibida" className="text-sm">Evidencia recibida</label>
                </div>
                {reporteFormData.evidenciaRecibida && (
                  <>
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

                      {/* Campo para URL de evidencia (opcional) */}
                      <div className="mt-3">
                        <label className="block text-sm font-medium mb-1">URL de evidencia (opcional)</label>
                        <input
                          type="url"
                          value={reporteFormData.evidenciaUrl}
                          onChange={(e) => setReporteFormData({ ...reporteFormData, evidenciaUrl: e.target.value })}
                          placeholder="https://ejemplo.com/evidencia"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Usa este campo si la evidencia está en un enlace externo (Drive, SharePoint, etc.).
                        </p>
                      </div>

                      {/* Lista de archivos nuevos seleccionados */}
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
                    {/* Información automática tipo log */}
                    <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50/50 p-3">
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Información automática</div>
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-gray-400 shrink-0"></span>
                        <div className="flex-1 min-w-0">
                          <span className="text-gray-600 font-medium">Fecha recepción evidencia:</span>{' '}
                          <span className="text-gray-800">
                            {reporteFormData.fechaRecepcionEvidencia
                              ? formatFechaDiaMesAnio(reporteFormData.fechaRecepcionEvidencia)
                              : 'Se registrará al guardar'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-gray-400 shrink-0"></span>
                        <div className="flex-1 min-w-0">
                          <span className="text-gray-600 font-medium">Fecha evidencia finalizada:</span>{' '}
                          <span className="text-gray-800">
                            {reporteFormData.fechaEvidenciaFinalizada
                              ? formatFechaDiaMesAnio(reporteFormData.fechaEvidenciaFinalizada)
                              : reporteFormData.evidenciaAprobada
                                ? 'Se registrará al guardar'
                                : 'Pendiente de aprobación'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
                {puedeAprobarEvidencia && (
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="evidenciaAprobada"
                      checked={reporteFormData.evidenciaAprobada ?? false}
                      onChange={(e) => setReporteFormData({ ...reporteFormData, evidenciaAprobada: e.target.checked })}
                      className="mr-2"
                    />
                    <label htmlFor="evidenciaAprobada" className="text-sm font-medium">Aprobación de la evidencia cargada</label>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium mb-1">Observaciones o hallazgos</label>
                  <textarea
                    value={reporteFormData.observacionesHallazgos ?? ''}
                    onChange={(e) => setReporteFormData({ ...reporteFormData, observacionesHallazgos: e.target.value })}
                    placeholder="Observaciones o hallazgos del reporte (opcional)"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y min-h-[80px]"
                  />
                </div>
                {/* Información de tramitación tipo log */}
                <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-3">
                  <div className="flex items-start gap-2 text-sm">
                    <span className="text-gray-400 shrink-0"></span>
                    <div className="flex-1 min-w-0">
                      <span className="text-gray-600 font-medium">Tramitada por:</span>{' '}
                      <span className="text-gray-800">{userDisplayName || '—'}</span>
                    </div>
                  </div>
                </div>
              </form>
            </>
          )}
        </Modal>
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmId != null}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Eliminar actividad"
        message="¿Está seguro de eliminar esta actividad? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        variant="danger"
        loading={deleteLoading}
      />
    </main>
  );
}

export default function ActividadesPage() {
  return (
    <ProtectedRoute>
      <ActividadesContent />
    </ProtectedRoute>
  );
}
