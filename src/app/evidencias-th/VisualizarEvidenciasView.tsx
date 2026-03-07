'use client';

import { useState, useEffect, useCallback } from 'react';
import { documentosEvidenciasThService } from '@/services/documentos-evidencias-th.service';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { diviMunicipiosService } from '@/services/divi-municipios.service';
import { DocumentoEvidenciaTh } from '@/types/evidencia-th';
import { DiviDepartamento } from '@/types/divi-departamento';
import { DiviMunicipio } from '@/types/divi-municipio';
import { FiX, FiChevronLeft, FiChevronRight, FiMaximize2, FiImage } from 'react-icons/fi';
import AlertBanner from '@/components/AlertBanner';

function isVideo(url: string): boolean {
  const lower = url.split('?')[0].toLowerCase();
  return /\.(mp4|webm|ogg|mov|avi|mkv)$/.test(lower);
}

export default function VisualizarEvidenciasView() {
  const [items, setItems] = useState<DocumentoEvidenciaTh[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [municipios, setMunicipios] = useState<DiviMunicipio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filtroDepartamento, setFiltroDepartamento] = useState('');
  const [filtroMunicipio, setFiltroMunicipio] = useState('');

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadData = useCallback(async (deptCode?: string, munCode?: string) => {
    try {
      setLoading(true);
      setError('');
      const data = await documentosEvidenciasThService.getAll({
        departamentoCode: deptCode || undefined,
        municipioCode: munCode || undefined,
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar las evidencias');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([
      loadData(),
      diviDepartamentosService.getAll().then(setDepartamentos),
    ]);
  }, [loadData]);

  useEffect(() => {
    if (!filtroDepartamento) { setMunicipios([]); return; }
    diviMunicipiosService.getByDepartamento(filtroDepartamento).then(setMunicipios);
  }, [filtroDepartamento]);

  const handleApplyFilters = useCallback(() => {
    loadData(filtroDepartamento, filtroMunicipio);
  }, [filtroDepartamento, filtroMunicipio, loadData]);

  const handleClearFilters = useCallback(() => {
    setFiltroDepartamento('');
    setFiltroMunicipio('');
    loadData();
  }, [loadData]);

  // Lightbox navigation
  const openLightbox = useCallback((idx: number) => setLightboxIndex(idx), []);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  const goNext = useCallback(() => {
    setLightboxIndex(prev => prev !== null ? (prev + 1) % items.length : null);
  }, [items.length]);
  const goPrev = useCallback(() => {
    setLightboxIndex(prev => prev !== null ? (prev - 1 + items.length) % items.length : null);
  }, [items.length]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightboxIndex, closeLightbox, goNext, goPrev]);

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
            <h1 className="app-page-title">Evidencias TH - Visualizar Evidencias</h1>
          </div>

          {error && (
            <div className="mb-4">
              <AlertBanner message={error} variant="error" onDismiss={() => setError('')} />
            </div>
          )}

          {/* Filters */}
          <div className="mb-6 flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  {municipios.map((m) => (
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

          {/* Stats bar */}
          <div className="mb-4 flex items-center gap-2 text-sm text-gray-500">
            <FiImage size={16} />
            <span>{items.length} evidencia{items.length !== 1 ? 's' : ''} encontrada{items.length !== 1 ? 's' : ''}</span>
          </div>

          {/* Collage Grid */}
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <FiImage size={64} className="mb-4 opacity-40" />
              <p className="text-lg font-medium">No se encontraron evidencias</p>
              <p className="text-sm mt-1">Ajuste los filtros o registre nuevas evidencias</p>
            </div>
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-3 space-y-3">
              {items.map((item, idx) => {
                const video = isVideo(item.urlPrefirmada);
                return (
                  <div
                    key={idx}
                    className="break-inside-avoid group relative overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer bg-gray-100 border border-gray-200/60"
                    onClick={() => openLightbox(idx)}
                  >
                    {video ? (
                      <video
                        src={item.urlPrefirmada}
                        className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                        muted
                        preload="metadata"
                        playsInline
                        onMouseEnter={(e) => (e.target as HTMLVideoElement).play().catch(() => {})}
                        onMouseLeave={(e) => { const v = e.target as HTMLVideoElement; v.pause(); v.currentTime = 0; }}
                      />
                    ) : (
                      <img
                        src={item.urlPrefirmada}
                        alt={`Evidencia ${idx + 1}`}
                        className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                    )}
                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                      <div className="flex items-center justify-between">
                        <span className="text-white text-xs font-medium bg-black/30 backdrop-blur-sm rounded-full px-2.5 py-1">
                          {video ? 'Video' : 'Foto'} #{idx + 1}
                        </span>
                        <FiMaximize2 className="text-white/80" size={16} />
                      </div>
                    </div>
                    {/* Video indicator badge */}
                    {video && (
                      <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm text-white text-xs font-medium rounded-full px-2 py-0.5">
                        VIDEO
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && items[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex items-center justify-center"
          onClick={closeLightbox}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={closeLightbox}
            className="absolute top-4 right-4 z-10 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-2 transition-all"
          >
            <FiX size={24} />
          </button>

          {/* Counter */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 text-white/70 text-sm font-medium bg-black/30 backdrop-blur-sm rounded-full px-4 py-1.5">
            {lightboxIndex + 1} / {items.length}
          </div>

          {/* Navigation arrows */}
          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goPrev(); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-3 transition-all"
              >
                <FiChevronLeft size={28} />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goNext(); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-3 transition-all"
              >
                <FiChevronRight size={28} />
              </button>
            </>
          )}

          {/* Content */}
          <div
            className="max-w-[90vw] max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {isVideo(items[lightboxIndex].urlPrefirmada) ? (
              <video
                src={items[lightboxIndex].urlPrefirmada}
                className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={items[lightboxIndex].urlPrefirmada}
                alt={`Evidencia ${lightboxIndex + 1}`}
                className="max-w-full max-h-[85vh] rounded-lg shadow-2xl object-contain"
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
