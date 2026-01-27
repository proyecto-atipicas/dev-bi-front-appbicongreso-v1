// Componente para mostrar mensajes de error mejorado
// Estilo consistente y moderno para errores

import { FiAlertCircle, FiX } from 'react-icons/fi';

interface ErrorMessageProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
  title?: string;
}

export default function ErrorMessage({
  message,
  onDismiss,
  className = '',
  title = 'Error',
}: ErrorMessageProps) {
  return (
    <div
      className={`bg-gradient-to-r from-red-50 to-red-50/50 border-l-4 border-red-500 text-red-800 px-4 sm:px-6 py-4 rounded-xl shadow-sm flex items-start gap-3 animate-slide-down ${className}`}
      role="alert"
    >
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
          <FiAlertCircle className="text-red-600" size={20} />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-red-900 mb-1">{title}</p>
        <p className="text-sm sm:text-base text-red-700">{message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg p-1 transition-all duration-200"
          aria-label="Cerrar"
        >
          <FiX size={18} />
        </button>
      )}
    </div>
  );
}
