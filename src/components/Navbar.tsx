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
  FiMapPin,
  FiCamera,
  FiImage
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

  // Bloquear scroll del body cuando el menú móvil está abierto
  useEffect(() => {
    if (showMobileMenu) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showMobileMenu]);

  // Cerrar menú móvil al cambiar de ruta
  useEffect(() => {
    setShowMobileMenu(false);
    setOpenMobileGroup(null);
  }, [pathname]);

  // Cerrar menú móvil al redimensionar a desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setShowMobileMenu(false);
        setOpenMobileGroup(null);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
      moduleCodes: ['CRONOGRAMA_ACTIVIDADES', 'CRONOGRAMA_INTERNO', 'CRONOGRAMA_CLIENTE'],
      children: [
        { href: '/cronograma/actividades', label: 'Actividades', icon: FiList, moduleCode: 'CRONOGRAMA_ACTIVIDADES', moduleCodes: ['CRONOGRAMA_ACTIVIDADES', 'CRONOGRAMA_INTERNO', 'CRONOGRAMA_CLIENTE'] },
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
    {
      id: 'evidencias-th',
      label: 'Evidencias TH',
      icon: FiCamera,
      moduleCodes: ['EVIDENCIAS_TH'],
      children: [
        { href: '/evidencias-th/registrar', label: 'Registrar Evidencia', icon: FiCamera, moduleCode: 'EVIDENCIAS_TH' },
        { href: '/evidencias-th/visualizar', label: 'Visualizar Evidencias', icon: FiImage, moduleCode: 'EVIDENCIAS_TH' },
      ],
    },
  ];

  const isSuperUser = user?.isSuperUser === true;

  const visibleNavItems = navStructure
    .filter((item) => {
      if (!isSuperUser) {
        return isGroup(item) && item.id === 'evidencias-th';
      }
      if (isGroup(item)) {
        return item.moduleCodes.some((code) => canAccessModule(code, 'CONSULTA'));
      }
      return canAccessModule((item as NavSingle).moduleCode, 'CONSULTA');
    })
    .map((item) => {
      // For non-super users, only show "Registrar Evidencia" inside Evidencias TH
      if (!isSuperUser && isGroup(item) && item.id === 'evidencias-th') {
        return { ...item, children: item.children.filter((c) => c.href === '/evidencias-th/registrar') };
      }
      return item;
    });

  return (
    <>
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
              className="lg:hidden p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 active:bg-gray-200 transition-colors"
              aria-label="Menú móvil"
              aria-expanded={showMobileMenu}
            >
              {showMobileMenu ? <FiX size={24} /> : <FiMenu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu - Overlay fijo fuera del header */}
      {showMobileMenu && (
        <>
          {/* Backdrop semitransparente */}
          <div
            className="fixed inset-0 bg-black/40 z-40 lg:hidden animate-fade-in"
            style={{ top: 'var(--app-nav-height)' }}
            onClick={() => setShowMobileMenu(false)}
            aria-hidden="true"
          />
          {/* Panel del menú */}
          <div
            className="fixed inset-x-0 bottom-0 z-50 lg:hidden bg-white flex flex-col shadow-2xl animate-mobile-menu-in"
            style={{ top: 'var(--app-nav-height)' }}
            role="dialog"
            aria-label="Menú de navegación"
          >
            {/* Área scrollable de navegación */}
            <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">
              <div className="flex flex-col gap-0.5">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  if (isGroup(item)) {
                    const open = openMobileGroup === item.id;
                    const groupActive = isActiveGroup(item.children.map((c) => c.href));
                    return (
                      <div key={item.id} className="rounded-xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenMobileGroup(open ? null : item.id)}
                          className={`
                            w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl font-medium text-[15px]
                            transition-colors duration-150
                            ${groupActive
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
                            }
                          `}
                        >
                          <span className="flex items-center gap-3">
                            <span className={`flex items-center justify-center w-9 h-9 rounded-lg ${groupActive ? 'bg-blue-100' : 'bg-gray-100'}`}>
                              <Icon size={18} className={groupActive ? 'text-blue-600' : 'text-gray-500'} />
                            </span>
                            {item.label}
                          </span>
                          <FiChevronRight
                            size={16}
                            className={`text-gray-400 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
                          />
                        </button>
                        {open && (
                          <div className="ml-6 pl-4 border-l-2 border-blue-100 py-1 flex flex-col gap-0.5 animate-fade-in">
                            {item.children.filter((child) => (child.moduleCodes ? child.moduleCodes.some((code) => canAccessModule(code, 'CONSULTA')) : canAccessModule(child.moduleCode, 'CONSULTA'))).map((child) => {
                              const ChildIcon = child.icon;
                              const childActive = isActive(child.href);
                              return (
                                <Link
                                  key={child.href}
                                  href={child.href}
                                  onClick={() => setShowMobileMenu(false)}
                                  className={`
                                    flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium
                                    transition-colors duration-150
                                    ${childActive
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'text-gray-600 hover:bg-gray-50 active:bg-gray-100'
                                    }
                                  `}
                                >
                                  <ChildIcon size={16} className={childActive ? 'text-blue-500' : 'text-gray-400'} />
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
                        flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium text-[15px]
                        transition-colors duration-150
                        ${active
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-gray-700 hover:bg-gray-50 active:bg-gray-100'
                        }
                      `}
                    >
                      <span className={`flex items-center justify-center w-9 h-9 rounded-lg ${active ? 'bg-blue-100' : 'bg-gray-100'}`}>
                        <Icon size={18} className={active ? 'text-blue-600' : 'text-gray-500'} />
                      </span>
                      <span>{single.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Sección de usuario fija abajo */}
            <div className="flex-shrink-0 border-t border-gray-200 bg-gradient-to-b from-gray-50/80 to-white px-4 py-4 sm:px-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-semibold text-white shadow-md ring-2 ring-blue-100">
                  {getInitial()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 truncate text-sm">
                    {user?.nombres} {user?.apellidos}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.email}
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-medium shadow-sm flex-shrink-0">
                  {user?.role.nombre}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-red-600 bg-red-50 hover:bg-red-100 active:bg-red-200 rounded-xl transition-colors font-medium text-sm"
              >
                <FiLogOut size={16} />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
