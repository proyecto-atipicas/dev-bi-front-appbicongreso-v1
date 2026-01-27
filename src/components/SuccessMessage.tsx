// Componente para mostrar mensajes de éxito mejorado
// Estilo consistente y moderno para mensajes exitosos

import { FiCheckCircle, FiX } from 'react-icons/fi';

interface SuccessMessageProps {
  message: string;
  onDismiss?: () => void;
  className?: string;
  title?: string;
}

export default function SuccessMessage({
  message,
  onDismiss,
  className = '',
  title = 'Éxito',
}: SuccessMessageProps) {
  return (
    <div
      className={`bg-gradient-to-r from-green-50 to-emerald-50/50 border-l-4 border-green-500 text-green-800 px-4 sm:px-6 py-4 rounded-xl shadow-sm flex items-start gap-3 animate-slide-down ${className}`}
      role="alert"
    >
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
          <FiCheckCircle className="text-green-600" size={20} />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-green-900 mb-1">{title}</p>
        <p className="text-sm sm:text-base text-green-700">{message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-green-400 hover:text-green-600 hover:bg-green-100 rounded-lg p-1 transition-all duration-200"
          aria-label="Cerrar"
        >
          <FiX size={18} />
        </button>
      )}
    </div>
  );
}
