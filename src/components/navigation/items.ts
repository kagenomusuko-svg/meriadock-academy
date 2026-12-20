import { BookOpen, Calculator, CircleUser, FileText, Home, KeyRound, LayoutDashboard, LibraryBig, Network, Ticket, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Activa sólo con coincidencia exacta de la ruta. */
  exact?: boolean;
}

/** Entradas del portal (terminología D-07). */
export const PORTAL_ITEMS: NavItem[] = [
  { label: 'Resumen académico', href: '/dashboard', icon: Home },
  { label: 'Mi perfil', href: '/profile', icon: CircleUser },
  { label: 'Formación', href: '/formacion', icon: BookOpen },
  // Fase 07, F07-01: Biblioteca (sólo con sesión, D-39).
  { label: 'Biblioteca', href: '/biblioteca', icon: LibraryBig },
];

/** Administración: sólo con el rol `system_admin` (antes en Sidebar). */
export const ADMIN_ITEMS: NavItem[] = [
  { label: 'Panel de administración', href: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Usuarios', href: '/admin/users', icon: Users },
  { label: 'Roles', href: '/admin/roles', icon: KeyRound },
  { label: 'Ámbitos', href: '/admin/scopes', icon: Network },
  { label: 'Accesos a programas', href: '/admin/accesos', icon: Ticket },
  { label: 'Acceso a Prometeo', href: '/admin/prometeo', icon: Calculator },
  { label: 'Auditoría', href: '/admin/audit', icon: FileText },
];

/** Entradas del portal público. */
export const PUBLIC_ITEMS: NavItem[] = [{ label: 'Inicio', href: '/', icon: Home, exact: true }];

/** Rutas que usan el marco autenticado (encabezado blanco, fondo claro). */
const PORTAL_PREFIXES = ['/dashboard', '/profile', '/formacion', '/biblioteca', '/admin'];

export function isPortalRoute(pathname: string): boolean {
  return PORTAL_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isActive(item: NavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
