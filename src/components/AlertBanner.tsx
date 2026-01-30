'use client';

import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export type AlertVariant = 'error' | 'success' | 'info' | 'warning';

export interface AlertBannerProps {
  message: string;
  variant?: AlertVariant;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles = {
  error: {
    wrapper: 'bg-red-50 border-red-200 text-red-800',
    icon: FiAlertCircle,
    iconClass: 'text-red-500',
  },
  success: {
    wrapper: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon: FiCheckCircle,
    iconClass: 'text-emerald-500',
  },
  info: {
    wrapper: 'bg-blue-50 border-blue-200 text-blue-800',
    icon: FiInfo,
    iconClass: 'text-blue-500',
  },
  warning: {
    wrapper: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: FiAlertCircle,
    iconClass: 'text-amber-500',
  },
};

export default function AlertBanner({
  message,
  variant = 'error',
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const style = variantStyles[variant];
  const Icon = style.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 px-4 py-3 rounded-xl border ${style.wrapper} ${className}`}
    >
      <Icon size={22} className={`flex-shrink-0 mt-0.5 ${style.iconClass}`} />
      <p className="flex-1 min-w-0 text-sm font-medium leading-relaxed">
        {message}
      </p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="flex-shrink-0 p-1.5 rounded-lg opacity-70 hover:opacity-100 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-currentColor"
          aria-label="Cerrar mensaje"
        >
          <FiX size={18} />
        </button>
      )}
    </div>
  );
}
