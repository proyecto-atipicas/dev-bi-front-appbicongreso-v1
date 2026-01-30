'use client';

import Link from 'next/link';
import { FiEye } from 'react-icons/fi';

const ICON_SIZE = 16;

export interface DetailButtonProps {
  href?: string;
  onClick?: () => void;
  label?: string;
  /** compact = solo icono en tabla; full = icono + "Ver detalle" */
  variant?: 'compact' | 'full';
  className?: string;
}

export default function DetailButton({
  href,
  onClick,
  label = 'Ver detalle',
  variant = 'full',
  className = '',
}: DetailButtonProps) {
  const baseClass =
    'inline-flex items-center justify-center gap-1.5 font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/30';
  const sizeClass = variant === 'compact' ? 'px-2 py-1.5 text-xs min-w-[2.25rem] min-h-[2.25rem]' : 'px-3 py-2 text-sm';
  const combinedClass = `${baseClass} ${sizeClass} ${className}`.trim();

  const content = (
    <>
      <FiEye size={ICON_SIZE} aria-hidden />
      {variant === 'full' && <span>{label}</span>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={combinedClass} title={label} aria-label={label}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={combinedClass}
      title={label}
      aria-label={label}
    >
      {content}
    </button>
  );
}
