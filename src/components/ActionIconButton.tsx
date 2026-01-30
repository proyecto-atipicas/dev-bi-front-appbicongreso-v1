'use client';

import { FiEdit, FiTrash2, FiEye, FiPower } from 'react-icons/fi';

export type ActionVariant = 'edit' | 'delete' | 'view' | 'toggle';

const ICON_SIZE = 18;

const variantConfig: Record<
  ActionVariant,
  { Icon: typeof FiEdit; label: string; titleKey: string; className: string }
> = {
  edit: {
    Icon: FiEdit,
    label: 'Editar',
    titleKey: 'Editar',
    className: 'text-blue-600 hover:bg-blue-50 focus:ring-blue-500/30',
  },
  delete: {
    Icon: FiTrash2,
    label: 'Eliminar',
    titleKey: 'Eliminar',
    className: 'text-red-600 hover:bg-red-50 focus:ring-red-500/30',
  },
  view: {
    Icon: FiEye,
    label: 'Ver detalle',
    titleKey: 'Ver detalle',
    className: 'text-blue-600 hover:bg-blue-50 focus:ring-blue-500/30',
  },
  toggle: {
    Icon: FiPower,
    label: 'Activar/Desactivar',
    titleKey: 'Activar/Desactivar',
    className: 'text-amber-600 hover:bg-amber-50 focus:ring-amber-500/30',
  },
};

export interface ActionIconButtonProps {
  variant: ActionVariant;
  onClick: () => void;
  title?: string;
  size?: number;
  disabled?: boolean;
  /** Si es toggle, indica si está activo (para título "Desactivar" vs "Activar") */
  active?: boolean;
}

export default function ActionIconButton({
  variant,
  onClick,
  title,
  size = ICON_SIZE,
  disabled = false,
  active,
}: ActionIconButtonProps) {
  const config = variantConfig[variant];
  const Icon = config.Icon;
  const displayTitle =
    title ??
    (variant === 'toggle'
      ? active
        ? 'Desactivar'
        : 'Activar'
      : config.titleKey);
  const buttonClass =
    variant === 'toggle'
      ? active
        ? 'text-amber-600 hover:bg-amber-50 focus:ring-amber-500/30'
        : 'text-emerald-600 hover:bg-emerald-50 focus:ring-emerald-500/30'
      : config.className;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={displayTitle}
      aria-label={displayTitle}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors focus:outline-none focus:ring-2 disabled:opacity-50 disabled:pointer-events-none ${buttonClass}`}
    >
      <Icon size={size} aria-hidden />
    </button>
  );
}
