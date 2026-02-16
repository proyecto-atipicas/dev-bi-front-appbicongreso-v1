'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { 
  FiLogOut, 
  FiUser, 
  FiChevronDown, 
  FiChevronRight,
  FiMenu, 
  FiX,
  FiHome,
  FiBarChart2,
  FiUsers,
  FiShield,
  FiLayers,
  FiFileText,
  FiList,
  FiTrendingUp,
  FiRadio,
  FiSettings,
  FiMapPin
} from 'react-icons/fi';

type IconType = React.ComponentType<{ size?: number; className?: string }>;
type NavLinkItem = { href: string; label: string; icon: IconType; moduleCode: string; moduleCodes?: string[] };
type NavGroup = { id: string; label: string; icon: IconType; moduleCodes: string[]; children: NavLinkItem[] };
type NavSingle = { id: string; href: string; label: string; icon: IconType; moduleCode: string };
type NavItem = NavGroup | NavSingle;

function isGroup(item: NavItem): item is NavGroup {
  return 'children' in item;
}

export default function Navbar() {
  const { user, logout, isAuthenticated, canAccessModule } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [showMenu, setShowMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    logout();
    router.push('/login');
    setShowMenu(false);
    setShowMobileMenu(false);
  };

  // Cerrar menús al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setShowMenu(false);
      }
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu, openDropdown]);

  const getInitial = () => {
    if (!user?.nombres) return 'U';
    return user.nombres.charAt(0).toUpperCase();
  };

  const isActive = (path: string) => pathname === path;
  const isActiveGroup = (paths: string[]) => paths.some((p) => pathname === p || pathname.startsWith(p + '/'));

  if (!isAuthenticated) {
    return null;
  }

  // Estructura de navegación: Inicio siempre visible; el resto por acceso al módulo
  const navStructure: NavItem[] = [
    { id: 'home', href: '/', label: 'Inicio', icon: FiHome, moduleCode: 'HOME' },
    // Administración
    {
      id: 'admin',
      label: 'Administración',
      icon: FiSettings,
      moduleCodes: ['USUARIOS', 'ROLES', 'COMPONENTES', 'CORTES_CONTRACTUALES'],
      children: [
        { href: '/usuarios', label: 'Usuarios', icon: FiUsers, moduleCode: 'USUARIOS' },
        { href: '/roles', label: 'Roles', icon: FiShield, moduleCode: 'ROLES' },
        { href: '/componentes', label: 'Componentes', icon: FiLayers, moduleCode: 'COMPONENTES' },
        { href: '/cortes-contractuales', label: 'Cortes contractuales', icon: FiFileText, moduleCode: 'CORTES_CONTRACTUALES' },
      ],
    },
    // KPIs y Seguimiento KPIs en un solo módulo agrupado
    {
      id: 'kpis',
      label: 'KPIs',
      icon: FiBarChart2,
      moduleCodes: ['KPIS', 'SEGUIMIENTO_KPIS'],
      children: [
        { href: '/kpis', label: 'Configuración KPIs', icon: FiBarChart2, moduleCode: 'KPIS' },
        { href: '/reportes', label: 'Seguimiento KPIs', icon: FiTrendingUp, moduleCode: 'SEGUIMIENTO_KPIS' },
      ],
    },
    {
      id: 'cronograma',
      label: 'Cronograma',
      icon: FiList,
      moduleCodes: ['CRONOGRAMA_INTERNO', 'CRONOGRAMA_CLIENTE'],
      children: [
        { href: '/cronograma/actividades', label: 'Actividades', icon: FiList, moduleCode: 'CRONOGRAMA_INTERNO', moduleCodes: ['CRONOGRAMA_INTERNO', 'CRONOGRAMA_CLIENTE'] },
        { href: '/cronograma/seguimiento', label: 'Seguimiento interno', icon: FiTrendingUp, moduleCode: 'CRONOGRAMA_INTERNO' },
        { href: '/cronograma-cliente/seguimiento', label: 'Seguimiento cliente', icon: FiTrendingUp, moduleCode: 'CRONOGRAMA_CLIENTE' },
      ],
    },
    {
      id: 'prensa',
      label: 'Prensa',
      icon: FiRadio,
      moduleCodes: ['REGISTROS_MEDIOS'],
      children: [
        { href: '/registros-prensa', label: 'Aparición en medios', icon: FiRadio, moduleCode: 'REGISTROS_MEDIOS' },
        { href: '/aparicion-medios/director-prensa', label: 'Director prensa', icon: FiUser, moduleCode: 'REGISTROS_MEDIOS' },
        { href: '/aparicion-medios/seguimiento-prensa', label: 'Seguimiento prensa', icon: FiFileText, moduleCode: 'REGISTROS_MEDIOS' },
      ],
    },
    {
      id: 'th',
      label: 'TH',
      icon: FiUser,
      moduleCodes: ['TH'],
      children: [
        { href: '/th', label: 'Registros', icon: FiUser, moduleCode: 'TH' },
      ],
    },
    {
      id: 'sedes',
      label: 'Sedes',
      icon: FiMapPin,
      moduleCodes: ['SEDES'],
      children: [
        { href: '/sedes/asistencia', label: 'Registro de asistencia', icon: FiMapPin, moduleCode: 'SEDES' },
        { href: '/sedes/novedades', label: 'Registro de novedades', icon: FiFileText, moduleCode: 'SEDES' },
      ],
    },
  ];

  const visibleNavItems = navStructure.filter((item) => {
    if (isGroup(item)) {
      return item.moduleCodes.some((code) => canAccessModule(code, 'CONSULTA'));
    }
    return canAccessModule((item as NavSingle).moduleCode, 'CONSULTA');
  });

  return (
    <header 
      className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm"
      style={{ height: 'var(--app-nav-height)' }}
    >
      <div className="container mx-auto h-full px-4 sm:px-6 lg:px-8 max-w-[1600px]">
        <div className="flex items-center justify-between h-full">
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

          {/* Desktop Navigation - Agrupado con dropdowns */}
          <nav ref={navRef} className="hidden lg:flex items-center gap-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              if (isGroup(item)) {
                const open = openDropdown === item.id;
                const active = isActiveGroup(item.children.map((c) => c.href));
                return (
                  <div key={item.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(open ? null : item.id)}
                      className={`
                        flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm
                        transition-all duration-200
                        ${active
                          ? 'bg-blue-50 text-blue-700 shadow-sm'
                          : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                        }
                      `}
                      aria-expanded={open}
                      aria-haspopup="true"
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                      <FiChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <div className="absolute left-0 top-full mt-1 py-2 min-w-[200px] bg-white rounded-xl shadow-lg border border-gray-100 z-50 animate-fade-in">
                        {item.children.filter((child) => (child.moduleCodes ? child.moduleCodes.some((code) => canAccessModule(code, 'CONSULTA')) : canAccessModule(child.moduleCode, 'CONSULTA'))).map((child) => {
                          const ChildIcon = child.icon;
                          const childActive = isActive(child.href);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={() => setOpenDropdown(null)}
                              className={`
                                flex items-center gap-2 px-4 py-2.5 text-sm font-medium
                                ${childActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}
                              `}
                            >
                              <ChildIcon size={16} className="text-gray-400" />
                              {child.label}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }
              const single = item as NavSingle;
              const active = isActive(single.href);
              return (
                <Link
                  key={single.id}
                  href={single.href}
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
                  <span>{single.label}</span>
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

        {/* Mobile Menu - Grupos colapsables */}
        {showMobileMenu && (
          <div className="lg:hidden border-t border-gray-200 py-4 animate-slide-down">
            <nav className="flex flex-col gap-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                if (isGroup(item)) {
                  const open = openMobileGroup === item.id;
                  return (
                    <div key={item.id} className="rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenMobileGroup(open ? null : item.id)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={20} className="text-gray-500" />
                          {item.label}
                        </span>
                        <FiChevronRight size={18} className={`text-gray-400 transition-transform ${open ? 'rotate-90' : ''}`} />
                      </button>
                      {open && (
                        <div className="pl-4 pr-2 pb-2 flex flex-col gap-1">
                          {item.children.filter((child) => (child.moduleCodes ? child.moduleCodes.some((code) => canAccessModule(code, 'CONSULTA')) : canAccessModule(child.moduleCode, 'CONSULTA'))).map((child) => {
                            const ChildIcon = child.icon;
                            const childActive = isActive(child.href);
                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setShowMobileMenu(false)}
                                className={`
                                  flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium
                                  ${childActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}
                                `}
                              >
                                <ChildIcon size={18} className="text-gray-400" />
                                {child.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }
                const single = item as NavSingle;
                const active = isActive(single.href);
                return (
                  <Link
                    key={single.id}
                    href={single.href}
                    onClick={() => setShowMobileMenu(false)}
                    className={`
                      flex items-center gap-3 px-4 py-3 rounded-lg font-medium
                      ${active ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'}
                    `}
                  >
                    <Icon size={20} />
                    <span>{single.label}</span>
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
