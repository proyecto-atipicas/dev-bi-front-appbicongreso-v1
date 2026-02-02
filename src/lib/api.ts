import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // Timeout de 30 segundos (aumentado para operaciones pesadas)
});

// Interceptor para agregar el token a las peticiones
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token && config.headers) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar errores de autenticación y conexión
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Extraer data si viene envuelta en { success, data } (igual que actividades-cronograma)
    if (response.data && typeof response.data === 'object' && 'success' in response.data && 'data' in response.data) {
      return { ...response, data: (response.data as { data: unknown }).data };
    }
    return response;
  },
  (error: AxiosError) => {
    // Error de autenticación
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Solo redirigir si no estamos ya en la página de login
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    
    // Error de conexión - manejado silenciosamente, el error se propaga
    
    // Mejorar mensajes de error
    if (error.response?.data) {
      const errorData = error.response.data as any;
      error.message = errorData.message || error.message || 'Error desconocido';
    }
    
    return Promise.reject(error);
  }
);

// Función helper para manejar errores de forma consistente
export function handleApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string }>;
    return (
      axiosError.response?.data?.message ||
      axiosError.message ||
      'Error al comunicarse con el servidor'
    );
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'Ocurrió un error inesperado';
}
