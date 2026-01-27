// Constantes de la aplicación
// Centraliza valores que se usan en múltiples lugares

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_ITEMS_PER_PAGE: 10,
  MAX_ITEMS_PER_PAGE: 100,
} as const;

export const DEBOUNCE_DELAY = {
  SEARCH: 300,
  FILTER: 200,
} as const;

export const API_TIMEOUT = 30000; // 30 segundos

export const DATE_FORMATS = {
  DISPLAY: 'DD/MM/YYYY',
  API: 'YYYY-MM-DD',
  DATETIME: 'DD/MM/YYYY HH:mm',
} as const;

export const ROLES = {
  ADMIN: 'ADMIN',
  AGENTE: 'AGENTE',
  CONSULTA: 'CONSULTA',
} as const;

export const COMPONENT_TYPES = {
  CONTRACTUAL: 'CONTRACTUAL',
  ADMINISTRATIVO: 'ADMINISTRATIVO',
} as const;
