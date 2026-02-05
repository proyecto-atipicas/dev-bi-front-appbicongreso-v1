'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import ProtectedRoute from '@/components/ProtectedRoute';
import { registrosPrensaService } from '@/services/registros-prensa.service';
import { diviDepartamentosService } from '@/services/divi-departamentos.service';
import { RegistroPrensa } from '@/types/registro-prensa';
import { DiviDepartamento } from '@/types/divi-departamento';
import { FiRadio, FiMapPin, FiBarChart2, FiBriefcase } from 'react-icons/fi';
import Pagination from '@/components/Pagination';
import AlertBanner from '@/components/AlertBanner';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { LEYENDA_RANGOS } from '@/components/MapColombiaLeaflet';
import { formatFechaDiaMesAnio } from '@/utils/format';

const MapColombiaLeaflet = dynamic(
  () => import('@/components/MapColombiaLeaflet'),
  { ssr: false, loading: () => <div className="w-full h-[360px] flex items-center justify-center bg-gray-100 rounded-lg border border-gray-200"><div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent" /></div> },
);

const ITEMS_PER_PAGE = 15;
const TOTAL_DEPARTAMENTOS = 33;

function SeguimientoPrensaPageContent() {
  const [registros, setRegistros] = useState<RegistroPrensa[]>([]);
  const [departamentos, setDepartamentos] = useState<DiviDepartamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterFechaDesde, setFilterFechaDesde] = useState('');
  const [filterFechaHasta, setFilterFechaHasta] = useState('');
  const [filterDepartamento, setFilterDepartamento] = useState('');
  const [filterTipoMedio, setFilterTipoMedio] = useState('');
  const [filterMedio, setFilterMedio] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDepto, setSelectedDepto] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [list, deps] = await Promise.all([
        registrosPrensaService.getAll(),
        diviDepartamentosService.getAll(),
      ]);
      setRegistros(Array.isArray(list) ? list : []);
      setDepartamentos(Array.isArray(deps) ? deps : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos');
      setRegistros([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const nombreDepartamento = useCallback(
    (codigo: string) => departamentos.find((d) => d.codigoDepartamento === codigo)?.nombre ?? codigo,
    [departamentos],
  );

  const registrosFiltrados = useMemo(() => {
    let list = [...registros];
    if (filterFechaDesde) {
      list = list.filter((r) => r.fecha && String(r.fecha).slice(0, 10) >= filterFechaDesde);
    }
    if (filterFechaHasta) {
      list = list.filter((r) => r.fecha && String(r.fecha).slice(0, 10) <= filterFechaHasta);
    }
    if (filterDepartamento) {
      list = list.filter((r) => (r.departamento ?? '') === filterDepartamento);
    }
    if (filterTipoMedio) {
      list = list.filter((r) => (r.tipoMedio ?? '') === filterTipoMedio);
    }
    if (filterMedio) {
      list = list.filter((r) => (r.medio ?? '') === filterMedio);
    }
    return list;
  }, [registros, filterFechaDesde, filterFechaHasta, filterDepartamento, filterTipoMedio, filterMedio]);

  const countByDepartamento = useMemo(() => {
    const map: Record<string, number> = {};
    departamentos.forEach((d) => {
      map[d.codigoDepartamento] = 0;
    });
    registrosFiltrados.forEach((r) => {
      const cod = r.departamento ?? '';
      if (cod && map[cod] !== undefined) map[cod]++;
      else if (cod) map[cod] = (map[cod] ?? 0) + 1;
    });
    return map;
  }, [departamentos, registrosFiltrados]);

  const departamentosConRegistros = useMemo(
    () => Object.values(countByDepartamento).filter((c) => c > 0).length,
    [countByDepartamento],
  );
  const coberturaPorcentaje = useMemo(
    () => Math.round((departamentosConRegistros / TOTAL_DEPARTAMENTOS) * 100),
    [departamentosConRegistros],
  );
  const totalRegistros = registrosFiltrados.length;

  const datosCoberturaDonut = useMemo(
    () => [
      { name: 'Con registros', value: coberturaPorcentaje, fill: '#f97316' },
      { name: 'Sin registros', value: 100 - coberturaPorcentaje, fill: '#e5e7eb' },
    ],
    [coberturaPorcentaje],
  );

  const datosTipoMedio = useMemo(() => {
    const byTipo: Record<string, number> = {};
    registrosFiltrados.forEach((r) => {
      const t = r.tipoMedio ?? 'Sin tipo';
      byTipo[t] = (byTipo[t] ?? 0) + 1;
    });
    const colors = ['#3b82f6', '#22c55e', '#f97316', '#8b5cf6'];
    return Object.entries(byTipo).map(([name, value], i) => ({
      name,
      value,
      fill: colors[i % colors.length],
    }));
  }, [registrosFiltrados]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(registrosFiltrados.length / ITEMS_PER_PAGE)),
    [registrosFiltrados.length],
  );
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return registrosFiltrados.slice(start, start + ITEMS_PER_PAGE);
  }, [registrosFiltrados, currentPage]);

  const applyFilters = useCallback(() => setCurrentPage(1), []);
  const clearFilters = useCallback(() => {
    setFilterFechaDesde('');
    setFilterFechaHasta('');
    setFilterDepartamento('');
    setFilterTipoMedio('');
    setFilterMedio('');
    setSelectedDepto(null);
    setCurrentPage(1);
  }, []);

  const handleSelectDepto = useCallback((codigo: string) => {
    setSelectedDepto((prev) => (prev === codigo ? null : codigo));
    setFilterDepartamento((prev) => (prev === codigo ? '' : codigo));
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    if (currentPage > totalPages && totalPages >= 1) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-slate-100 to-slate-200 p-4 sm:p-6 lg:p-8">
      <div className="container mx-auto max-w-7xl">
        <div className="app-page-card">
          <div className="app-page-header">
            <h1 className="app-page-title">Seguimiento prensa</h1>
          </div>

          {error && (
            <div className="mb-4">
              <AlertBanner message={error} variant="error" onDismiss={() => setError('')} />
            </div>
          )}

          {/* Filtros compactos */}
          <div className="app-filters-panel mb-6">
            <div className="app-filters-field">
              <label className="app-filters-label">Fecha desde</label>
              <input
                type="date"
                value={filterFechaDesde}
                onChange={(e) => setFilterFechaDesde(e.target.value)}
                className="app-filters-input"
              />
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Fecha hasta</label>
              <input
                type="date"
                value={filterFechaHasta}
                onChange={(e) => setFilterFechaHasta(e.target.value)}
                className="app-filters-input"
              />
            </div>
            <div className="app-filters-field">
              <label className="app-filters-label">Departamento</label>
              <select
                value={filterDepartamento}
                onChange={(e) => {
                  setFilterDepartamento(e.target.value);
                  setSelectedDepto(e.target.value || null);
                }}
                className="app-filters-select"
              >
                <option value="">Todos</option>
                {departamentos.map((d) => (
                  <option key={d.codigoDepartamento} value={d.codigoDepartamento}>
                    {d.nombre}
                  </option>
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
                <option value="REGIONAL">REGIONAL</option>
                <option value="COMUNITARIO">COMUNITARIO</option>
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
                <option value="TV">TV</option>
                <option value="RADIO">RADIO</option>
                <option value="P. WEB">P. WEB</option>
                <option value="REDES S.">REDES S.</option>
                <option value="PRENSA">PRENSA</option>
              </select>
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

          {/* Dashboard: 3 columnas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            {/* Columna izquierda: Card + Leyenda */}
            <div className="lg:col-span-3 space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <FiRadio className="text-blue-600" size={22} />
                  <h2 className="font-semibold text-gray-800">Seguimiento prensa</h2>
                </div>
                <p className="text-sm text-gray-600">
                  Selecciona un departamento para ver los registros de aparición en medios asignados.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-3 text-sm">Registros por departamento</h3>
                <ul className="space-y-2">
                  {LEYENDA_RANGOS.map((item) => (
                    <li key={item.label} className="flex items-center gap-2 text-sm">
                      <span
                        className="w-4 h-4 rounded flex-shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-gray-700">{item.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Columna central: Mapa Leaflet */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 mb-3">
                  <FiMapPin className="text-gray-500" size={18} />
                  <span className="text-sm font-medium text-gray-700">Distribución por departamento</span>
                </div>
                <div className="rounded-lg overflow-hidden border border-gray-200 min-h-[320px]">
                  <MapColombiaLeaflet
                    countByDepartamento={countByDepartamento}
                    selectedDepto={selectedDepto}
                    onSelectDepto={handleSelectDepto}
                    height={340}
                  />
                </div>
              </div>
            </div>

            {/* Columna derecha: KPIs + Tipo de medio */}
            <div className="lg:col-span-3 space-y-4">
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <h2 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
                  <FiRadio size={18} />
                  Resumen
                </h2>
                <div className="flex justify-center my-4">
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie
                        data={datosCoberturaDonut}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={60}
                        paddingAngle={2}
                      >
                        {datosCoberturaDonut.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`${value}%`, '']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-center text-sm font-medium text-gray-700">Cobertura nacional</p>
                <p className="text-center text-xs text-gray-500">
                  {departamentosConRegistros}/{TOTAL_DEPARTAMENTOS} departamentos con registros
                </p>
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-sm text-gray-600 flex items-center gap-1">
                    <FiBarChart2 size={16} className="text-blue-600" />
                    Total
                  </span>
                  <span className="text-lg font-bold text-blue-600">{totalRegistros}</span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm text-gray-600 flex items-center gap-1">
                    <FiMapPin size={16} className="text-orange-500" />
                    Dptos.
                  </span>
                  <span className="text-lg font-bold text-orange-600">
                    {departamentosConRegistros}/{TOTAL_DEPARTAMENTOS}
                  </span>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2 text-sm">
                  <FiBriefcase size={18} />
                  Tipo de medio
                </h3>
                {datosTipoMedio.length === 0 ? (
                  <p className="text-sm text-gray-500">Sin datos de tipo de medio</p>
                ) : (
                  <div className="space-y-2">
                    {datosTipoMedio.map((item) => (
                      <div key={item.name} className="flex justify-between items-center text-sm">
                        <span className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: item.fill }}
                          />
                          {item.name}
                        </span>
                        <span className="font-medium">{item.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabla de detalle */}
          <div className="mb-4 flex flex-wrap items-center gap-4">
            <span className="text-sm font-medium text-gray-700">
              Total registros: <strong>{registrosFiltrados.length}</strong>
              {selectedDepto && (
                <span className="ml-2 text-gray-500">
                  · {nombreDepartamento(selectedDepto)}
                </span>
              )}
            </span>
          </div>

          <div className="app-table-wrap hidden lg:block max-w-full">
            <table className="w-full border-collapse app-table min-w-[800px]">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-4 py-3 text-left">Fecha</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Departamento</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Municipio</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Nombre de medio</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Tipo</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Medio</th>
                  <th className="border border-gray-300 px-4 py-3 text-left">Director regional</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                      No hay registros con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm whitespace-nowrap">
                        {r.fecha ? formatFechaDiaMesAnio(String(r.fecha)) : '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm">
                        {(r.nombreDepartamento ?? nombreDepartamento(r.departamento ?? '')) || '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm">
                        {r.nombreMunicipio ?? r.municipio ?? '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 font-medium text-gray-800 text-sm">
                        {r.nombreMedio ?? '—'}
                      </td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm">{r.tipoMedio ?? '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm">{r.medio ?? '—'}</td>
                      <td className="border border-gray-300 px-4 py-3 text-gray-600 text-sm">
                        {r.directorRegional ?? '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {registrosFiltrados.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={registrosFiltrados.length}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>

          <div className="lg:hidden space-y-4">
            {paginatedItems.length === 0 ? (
              <p className="text-gray-500 py-8 text-center">No hay registros con los filtros seleccionados.</p>
            ) : (
              paginatedItems.map((r) => (
                <div key={r.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-semibold text-gray-800">{r.nombreMedio ?? 'Sin nombre'}</span>
                    <span className="text-sm text-gray-600">
                      {r.fecha ? formatFechaDiaMesAnio(String(r.fecha)) : '—'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Departamento:</span>{' '}
                    {(r.nombreDepartamento ?? nombreDepartamento(r.departamento ?? '')) || '—'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Municipio:</span> {r.nombreMunicipio ?? r.municipio ?? '—'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Tipo:</span> {r.tipoMedio ?? '—'} ·{' '}
                    <span className="font-medium">Medio:</span> {r.medio ?? '—'}
                  </p>
                  {r.directorRegional && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Director regional:</span> {r.directorRegional}
                    </p>
                  )}
                </div>
              ))
            )}
            {registrosFiltrados.length > 0 && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={registrosFiltrados.length}
                itemsPerPage={ITEMS_PER_PAGE}
              />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SeguimientoPrensaPage() {
  return (
    <ProtectedRoute moduleCode="REGISTROS_MEDIOS" requiredRole="CONSULTA">
      <SeguimientoPrensaPageContent />
    </ProtectedRoute>
  );
}
