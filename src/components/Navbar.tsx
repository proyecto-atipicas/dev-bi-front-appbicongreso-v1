'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { 
  FiLogOut, 
  FiUser, 
  FiChevronDown, 
  FiMenu, 
  FiX,
  FiBarChart2,
  FiUsers,
  FiLayers,
  FiFileText,
  FiList,
  FiTrendingUp
} from 'react-icons/fi';

export default function Navbar() {
  const { user, logout, isAuthenticated, hasRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [showMenu, setShowMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    logout();
    router.push('/login');
    setShowMenu(false);
    setShowMobileMenu(false);
  };

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  // Obtener inicial del nombre
  const getInitial = () => {
    if (!user?.nombres) return 'U';
    return user.nombres.charAt(0).toUpperCase();
  };

  // Verificar si el link está activo
  const isActive = (path: string) => pathname === path;

  if (!isAuthenticated) {
    return null;
  }

  // ADMIN: Usuarios, Componentes, KPIs, Reportes | AGENTE: solo Reportes | CONSULTA: solo Reportes
  const navLinks = [
    ...(hasRole('ADMIN') ? [{
      href: '/usuarios',
      label: 'Usuarios',
      icon: FiUsers,
      shortLabel: 'Usu.',
    }] : []),
    ...(hasRole('ADMIN') ? [
      { href: '/componentes', label: 'Componentes', icon: FiLayers, shortLabel: 'Comp.' },
      { href: '/cortes-contractuales', label: 'Cortes contractuales', icon: FiFileText, shortLabel: 'Cortes' },
      { href: '/kpis', label: 'KPIs', icon: FiBarChart2, shortLabel: 'KPIs' },
    ] : []),
    ...((hasRole('ADMIN') || hasRole('AGENTE') || hasRole('CONSULTA')) ? [
      { href: '/reportes', label: 'Reportes', icon: FiFileText, shortLabel: 'Rep.' },
      { href: '/cronograma/actividades', label: 'Actividades', icon: FiList, shortLabel: 'Act.' },
      { href: '/cronograma/seguimiento', label: 'Seguimiento', icon: FiTrendingUp, shortLabel: 'Seg.' },
    ] : []),
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200/50 shadow-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 group"
          >
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105">
              <FiBarChart2 className="text-white" size={20} />
            </div>
            <span className="text-lg lg:text-xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              App BI
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm
                    transition-all duration-200
                    ${active
                      ? 'bg-blue-50 text-blue-700 shadow-sm'
                      : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                    }
                  `}
                >
                  <Icon size={18} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Menu - Desktop */}
          <div className="hidden lg:flex items-center gap-4">
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                aria-label="Menú de usuario"
                aria-expanded={showMenu}
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-semibold text-white shadow-md ring-2 ring-blue-100">
                  {getInitial()}
                </div>
                <div className="text-left hidden xl:block">
                  <p className="text-sm font-medium text-gray-900">
                    {user?.nombres} {user?.apellidos}
                  </p>
                  <p className="text-xs text-gray-500">{user?.role.nombre}</p>
                </div>
                <FiChevronDown
                  className={`text-gray-400 transition-transform duration-200 ${
                    showMenu ? 'rotate-180' : ''
                  }`}
                  size={18}
                />
              </button>

              {/* Dropdown Menu */}
              {showMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden animate-fade-in">
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-semibold text-white text-lg shadow-lg ring-4 ring-blue-100">
                        {getInitial()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900 truncate">
                          {user?.nombres} {user?.apellidos}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {user?.email}
                        </p>
                        <span className="inline-block mt-2 px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-medium shadow-sm">
                          {user?.role.nombre}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="py-2">
                    <Link
                      href="/"
                      onClick={() => setShowMenu(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <FiUser size={18} className="text-gray-400" />
                      <span>Mi Perfil</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <FiLogOut size={18} />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Menú móvil"
          >
            {showMobileMenu ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="lg:hidden border-t border-gray-200 py-4 animate-slide-down">
            <nav className="flex flex-col gap-2">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setShowMobileMenu(false)}
                    className={`
                      flex items-center gap-3 px-4 py-3 rounded-lg font-medium
                      transition-all duration-200
                      ${active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                      }
                    `}
                  >
                    <Icon size={20} />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
              
              {/* User Info Mobile */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-semibold text-white shadow-md">
                    {getInitial()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {user?.nombres} {user?.apellidos}
                    </p>
                    <p className="text-sm text-gray-600 truncate">
                      {user?.email}
                    </p>
                    <span className="inline-block mt-1.5 px-2 py-1 bg-blue-600 text-white rounded text-xs font-medium">
                      {user?.role.nombre}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors mt-2"
                >
                  <FiLogOut size={18} />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
