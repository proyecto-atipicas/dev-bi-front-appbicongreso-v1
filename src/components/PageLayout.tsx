'use client';

/**
 * Layout estándar para páginas de gestión: mismo contenedor, card, título y zona de acción.
 * Garantiza experiencia uniforme en toda la aplicación.
 */
export interface PageLayoutProps {
  /** Título principal de la página (h1) */
  title: string;
  /** Descripción o subtítulo opcional debajo del título */
  description?: string;
  /** Acción principal (ej. botón "Nuevo") a la derecha del título en desktop */
  action?: React.ReactNode;
  /** Contenido de la página (filtros, tabla, cards, etc.) */
  children: React.ReactNode;
  /** Si true, no envuelve children en app-page-card (para páginas con layout propio) */
  noCard?: boolean;
  /** Clase adicional para el contenedor principal */
  className?: string;
}

export default function PageLayout({
  title,
  description,
  action,
  children,
  noCard = false,
  className = '',
}: PageLayoutProps) {
  return (
    <main className={`app-main ${className}`.trim()} role="main">
      <div className="app-container">
        {noCard ? (
          <div className="app-main__content">{children}</div>
        ) : (
          <div className="app-page-card">
            <div className="app-page-header">
              <div>
                <h1 className="app-page-title">{title}</h1>
                {description && (
                  <p className="mt-1 text-sm text-gray-500">{description}</p>
                )}
              </div>
              {action && <div className="flex-shrink-0">{action}</div>}
            </div>
            <div className="app-main__content">{children}</div>
          </div>
        )}
      </div>
    </main>
  );
}
