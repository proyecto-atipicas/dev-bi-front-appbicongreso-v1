'use client';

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

/**
 * Bloque de formulario para asignar acceso por módulos:
 * a qué módulos tiene acceso el usuario y con qué rol (Admin, Agente, Consulta).
 */
const DESCRIPCION_DEFAULT = 'Asigne a qué módulos tiene acceso este usuario y con qué rol (Admin, Agente o Consulta).';

export default function AccesoPorModulos({
  modulos,
  value,
  onChange,
  loading = false,
  descripcion,
}: AccesoPorModulosProps) {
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
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {modulos.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-2">
              <span className="text-sm text-gray-700 flex-1 truncate">{m.nombre}</span>
              <select
                value={value[m.codigo] ?? ''}
                onChange={(e) => {
                  const v = e.target.value as '' | ModuleRoleType;
                  const next = { ...value };
                  if (v === '') delete next[m.codigo];
                  else next[m.codigo] = v;
                  onChange(next);
                }}
                className="px-3 py-1.5 border rounded-lg text-sm min-w-[120px] bg-white"
              >
                {MODULE_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value || 'none'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
