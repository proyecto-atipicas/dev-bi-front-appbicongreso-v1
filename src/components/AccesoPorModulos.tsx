'use client';

import React, { useMemo, useState } from 'react';
import { ModuleRoleType } from '@/types/auth';

export interface ModuloAcceso {
  id: number;
  codigo: string;
  nombre: string;
}

const MODULE_ROLE_OPTIONS: { value: '' | ModuleRoleType; label: string }[] = [
  { value: '', label: 'Sin acceso' },
  { value: 'CONSULTA', label: 'Consulta' },
  { value: 'AGENTE', label: 'Agente' },
  { value: 'ADMIN', label: 'Admin' },
];

/** Agrupación de módulos para el panel de asignación (orden de aparición). */
const MODULE_GROUPS: { key: string; label: string; codigos: string[] }[] = [
  { key: 'admin', label: 'Administración', codigos: ['USUARIOS', 'ROLES', 'COMPONENTES', 'CORTES_CONTRACTUALES'] },
  { key: 'kpis', label: 'KPIs y reportes', codigos: ['KPIS', 'SEGUIMIENTO_KPIS'] },
  { key: 'cronograma', label: 'Cronograma', codigos: ['CRONOGRAMA_ACTIVIDADES', 'CRONOGRAMA_INTERNO', 'CRONOGRAMA_CLIENTE'] },
  { key: 'prensa', label: 'Prensa', codigos: ['REGISTROS_MEDIOS'] },
  { key: 'otros', label: 'Otros', codigos: ['DIVISION_TERRITORIAL', 'TH', 'SEDES'] },
];

function getGroupKey(codigo: string): string {
  const g = MODULE_GROUPS.find((gr) => gr.codigos.includes(codigo));
  return g?.key ?? 'otros';
}

function getGroupOrder(codigo: string): number {
  const idx = MODULE_GROUPS.findIndex((gr) => gr.codigos.includes(codigo));
  return idx >= 0 ? idx : MODULE_GROUPS.length;
}

export interface AccesoPorModulosProps {
  /** Lista de módulos del sistema */
  modulos: ModuloAcceso[];
  /** Mapa código de módulo -> rol asignado (vacío = sin acceso) */
  value: Record<string, ModuleRoleType>;
  /** Callback al cambiar el rol de un módulo */
  onChange: (moduleRoles: Record<string, ModuleRoleType>) => void;
  /** Muestra "Cargando..." en lugar de la lista */
  loading?: boolean;
  /** Descripción opcional (por defecto texto para usuario) */
  descripcion?: string;
}

const DESCRIPCION_DEFAULT =
  'Asigne a qué módulos tiene acceso este usuario y con qué rol (Admin, Agente o Consulta).';

export default function AccesoPorModulos({
  modulos,
  value,
  onChange,
  loading = false,
  descripcion,
}: AccesoPorModulosProps) {
  const [filter, setFilter] = useState('');

  const { grouped, groupLabels } = useMemo(() => {
    const byGroup = new Map<string, ModuloAcceso[]>();
    const labels = new Map<string, string>();

    MODULE_GROUPS.forEach((g) => {
      byGroup.set(g.key, []);
      labels.set(g.key, g.label);
    });
    byGroup.set('otros', []);
    if (!labels.has('otros')) labels.set('otros', 'Otros');

    const sorted = [...modulos].sort((a, b) => {
      const orderA = getGroupOrder(a.codigo);
      const orderB = getGroupOrder(b.codigo);
      if (orderA !== orderB) return orderA - orderB;
      return a.nombre.localeCompare(b.nombre);
    });

    const q = filter.trim().toLowerCase();
    const filtered = q ? sorted.filter((m) => m.nombre.toLowerCase().includes(q) || m.codigo.toLowerCase().includes(q)) : sorted;

    filtered.forEach((m) => {
      const key = getGroupKey(m.codigo);
      if (!byGroup.get(key)) byGroup.set(key, []);
      byGroup.get(key)!.push(m);
    });

    const order: string[] = MODULE_GROUPS.map((g) => g.key);
    if (!order.includes('otros')) order.push('otros');

    return {
      grouped: order.map((key) => ({ key, items: byGroup.get(key) ?? [] })).filter((g) => g.items.length > 0),
      groupLabels: labels,
    };
  }, [modulos, filter]);

  const handleChange = (codigo: string, v: '' | ModuleRoleType) => {
    const next = { ...value };
    if (v === '') delete next[codigo];
    else next[codigo] = v;
    onChange(next);
  };

  return (
    <div className="border border-gray-200 rounded-lg bg-gray-50 p-4 mt-4">
      <h3 className="text-sm font-semibold text-gray-800 mb-1">
        Acceso por módulos
      </h3>
      <p className="text-xs text-gray-500 mb-3">
        {descripcion ?? DESCRIPCION_DEFAULT}
      </p>
      {loading ? (
        <p className="text-sm text-gray-500">Cargando...</p>
      ) : modulos.length === 0 ? (
        <p className="text-sm text-gray-500">No hay módulos configurados.</p>
      ) : (
        <>
          {modulos.length > 5 && (
            <input
              type="search"
              placeholder="Buscar módulo..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full mb-3 px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white placeholder:text-gray-400"
              aria-label="Buscar módulo"
            />
          )}
          <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-sm" role="grid" aria-label="Asignación de roles por módulo">
              <thead className="sticky top-0 bg-gray-100 z-10">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-gray-700 w-[55%]">Módulo</th>
                  <th className="text-left py-2 px-3 font-semibold text-gray-700">Rol</th>
                </tr>
              </thead>
              <tbody>
                {grouped.map(({ key, items }) => (
                  <React.Fragment key={key}>
                    <tr className="bg-gray-100/80">
                      <td colSpan={2} className="py-1.5 px-3 font-medium text-gray-600 text-xs uppercase tracking-wide">
                        {groupLabels.get(key) ?? key}
                      </td>
                    </tr>
                    {items.map((m) => (
                      <tr key={m.id} className="border-t border-gray-100 hover:bg-gray-50/80">
                        <td className="py-2 px-3 text-gray-800">{m.nombre}</td>
                        <td className="py-2 px-3">
                          <select
                            value={value[m.codigo] ?? ''}
                            onChange={(e) => handleChange(m.codigo, e.target.value as '' | ModuleRoleType)}
                            className="w-full max-w-[140px] px-2 py-1.5 border border-gray-200 rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            aria-label={`Rol para ${m.nombre}`}
                          >
                            {MODULE_ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value || 'none'} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
