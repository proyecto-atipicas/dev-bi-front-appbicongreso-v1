'use client';

import { ReactNode } from 'react';
import { FiX } from 'react-icons/fi';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export interface ModalProps {
  /** Si es false, no se renderiza nada */
  open: boolean;
  /** Al cerrar (botón X o clic fuera) */
  onClose: () => void;
  /** Título del modal (texto o JSX, ej. icono + texto) */
  title: ReactNode;
  /** Ancho máximo: sm=md, md=lg, lg=2xl, xl=4xl */
  size?: ModalSize;
  /** Contenido principal (formulario, texto, etc.) */
  children: ReactNode;
  /** Opcional: zona inferior (botones Crear/Cancelar, etc.) */
  footer?: ReactNode;
  /** Si true, el clic en el fondo no cierra el modal */
  disableBackdropClose?: boolean;
}

/**
 * Modal estándar: overlay oscuro, panel blanco con header (título + cerrar),
 * body con scroll y opcional footer. Misma estructura en toda la app.
 */
export default function Modal({
  open,
  onClose,
  title,
  size = 'md',
  children,
  footer,
  disableBackdropClose = false,
}: ModalProps) {
  if (!open) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (!disableBackdropClose && e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className={`bg-white rounded-xl shadow-xl border border-gray-100 w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 id="modal-title" className="text-xl font-bold text-gray-900 flex items-center gap-2">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Cerrar"
            title="Cerrar"
          >
            <FiX size={22} />
          </button>
        </div>
        <div className="px-4 sm:px-6 py-4 overflow-y-auto flex-1 min-h-0">
          {children}
        </div>
        {footer != null && (
          <div className="px-4 sm:px-6 py-4 border-t border-gray-100 flex-shrink-0 bg-gray-50/50 rounded-b-xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
