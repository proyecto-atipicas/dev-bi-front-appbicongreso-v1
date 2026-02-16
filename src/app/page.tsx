'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Link from 'next/link';
import { 
  FiUsers, 
  FiLayers, 
  FiBarChart2, 
  FiFileText,
  FiList,
  FiTrendingUp,
  FiArrowRight,
  FiCheckCircle,
  FiActivity
} from 'react-icons/fi';

function HomePageContent() {
  const { user, canAccessModule, isSuperUser, getModuleRole } = useAuth();
  const router = useRouter();

  const tieneAdmin = canAccessModule('USUARIOS', 'CONSULTA') || canAccessModule('COMPONENTES', 'CONSULTA') || canAccessModule('CORTES_CONTRACTUALES', 'CONSULTA') || canAccessModule('KPIS', 'CONSULTA');
  const soloReportes = user && !isSuperUser && !tieneAdmin && canAccessModule('SEGUIMIENTO_KPIS', 'CONSULTA');

  useEffect(() => {
    if (soloReportes) {
      router.replace('/reportes');
    }
  }, [soloReportes, router]);

  if (soloReportes) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const quickLinks = [
    ...(canAccessModule('USUARIOS', 'CONSULTA') ? [{
      href: '/usuarios',
      label: 'Gestión de Usuarios',
      description: 'Administra usuarios y permisos',
      icon: FiUsers,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600',
    }] : []),
    ...(canAccessModule('COMPONENTES', 'CONSULTA') ? [
      { href: '/componentes', label: 'Componentes', description: 'Gestiona componentes del sistema', icon: FiLayers, color: 'from-blue-500 to-blue-600', bgColor: 'bg-blue-50', iconColor: 'text-blue-600' },
    ] : []),
    ...(canAccessModule('KPIS', 'CONSULTA') ? [
      { href: '/kpis', label: 'KPIs', description: 'Parametrización de indicadores', icon: FiBarChart2, color: 'from-green-500 to-green-600', bgColor: 'bg-green-50', iconColor: 'text-green-600' },
    ] : []),
    ...(canAccessModule('SEGUIMIENTO_KPIS', 'CONSULTA') ? [{
      href: '/reportes',
      label: 'Reportes',
      description: canAccessModule('SEGUIMIENTO_KPIS', 'AGENTE') ? 'Visualiza y crea reportes de KPIs' : 'Consulta reportes y estadísticas',
      icon: FiFileText,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      iconColor: 'text-orange-600',
    }] : []),
    ...(canAccessModule('CRONOGRAMA_ACTIVIDADES', 'CONSULTA') || canAccessModule('CRONOGRAMA_INTERNO', 'CONSULTA') ? [
      { href: '/cronograma/actividades', label: 'Actividades', description: 'Crear y gestionar actividades del cronograma', icon: FiList, color: 'from-teal-500 to-teal-600', bgColor: 'bg-teal-50', iconColor: 'text-teal-600' },
      { href: '/cronograma/seguimiento', label: 'Seguimiento', description: 'Ver cronograma en vista Gantt', icon: FiTrendingUp, color: 'from-cyan-500 to-cyan-600', bgColor: 'bg-cyan-50', iconColor: 'text-cyan-600' },
    ] : []),
  ];

  const permissions = [
    {
      icon: FiCheckCircle,
      text: isSuperUser
        ? 'Acceso completo al sistema'
        : canAccessModule('SEGUIMIENTO_KPIS', 'AGENTE') || canAccessModule('CRONOGRAMA_ACTIVIDADES', 'AGENTE') || canAccessModule('CRONOGRAMA_INTERNO', 'AGENTE') || canAccessModule('REGISTROS_MEDIOS', 'AGENTE')
        ? 'Puedes diligenciar información'
        : 'Puedes consultar reportes',
      color: 'text-green-600',
    },
    {
      icon: FiTrendingUp,
      text: 'Visualización de métricas en tiempo real',
      color: 'text-blue-600',
    },
    {
      icon: FiActivity,
      text: 'Seguimiento de indicadores de gestión',
      color: 'text-purple-600',
    },
  ];

  return (
    <main className="min-h-[calc(100vh-var(--app-nav-height))]" role="main">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm mb-6">
              <FiBarChart2 size={32} />
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 animate-fade-in">
              Bienvenido, {user?.nombres}
            </h1>
            <p className="text-xl sm:text-2xl text-blue-100 mb-6">
              App BI
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm font-medium">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              {user?.role.nombre}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links Section */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
        <div className="mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
            Accesos Rápidos
          </h2>
          <p className="text-gray-600">
            Navega rápidamente a las secciones principales del sistema
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="group relative bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-gray-200 overflow-hidden"
              >
                {/* Background Gradient on Hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${link.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
                
                <div className="relative">
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl ${link.bgColor} mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className={link.iconColor} size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                    {link.label}
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    {link.description}
                  </p>
                  <div className="flex items-center text-blue-600 font-medium text-sm group-hover:gap-2 transition-all">
                    <span>Acceder</span>
                    <FiArrowRight className="ml-1 group-hover:translate-x-1 transition-transform" size={16} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Permissions Section */}
      <div className="bg-gray-50 border-t border-gray-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 text-center">
              Permisos y Capacidades
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {permissions.map((permission, index) => {
                const Icon = permission.icon;
                return (
                  <div
                    key={index}
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center"
                  >
                    <Icon className={`${permission.color} mx-auto mb-3`} size={32} />
                    <p className="text-sm text-gray-700 font-medium">
                      {permission.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <ProtectedRoute>
      <HomePageContent />
    </ProtectedRoute>
  );
}
