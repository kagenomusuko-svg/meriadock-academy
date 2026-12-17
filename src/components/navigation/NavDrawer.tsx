'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { LogIn, LogOut, UserPlus, X } from 'lucide-react';
import { InstitutionalLockup } from '@/components/ui/Identity';
import { ADMIN_ITEMS, PORTAL_ITEMS, PUBLIC_ITEMS, isActive, type NavItem } from './items';
import type { PortalSession } from './usePortalSession';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function DrawerLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate: () => void }) {
  const active = isActive(item, pathname);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={`flex h-12 items-center gap-5 rounded-lg px-4 text-[1.0625rem] transition ${
          active ? 'bg-verde-900 font-semibold text-white' : 'text-verde-900 hover:bg-verde-50'
        }`}
      >
        <Icon aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    </li>
  );
}

/**
 * Cajón de navegación (CAP-05). Se usa en todos los tamaños (D-02):
 * panel izquierdo con velo, foco atrapado, cierre con Escape, con el velo
 * o con el botón de cerrar, y devolución del foco al botón que lo abrió.
 */
export function NavDrawer({
  open,
  onClose,
  pathname,
  session,
  onSignOut,
  onLogin,
  onRegister,
}: {
  open: boolean;
  onClose: () => void;
  pathname: string;
  session: PortalSession;
  onSignOut: () => void;
  onLogin: () => void;
  onRegister: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('nav a, nav button') ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === firstNode) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && document.activeElement === lastNode) {
        event.preventDefault();
        firstNode.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const authenticated = session.authenticated;
  const items = authenticated ? PORTAL_ITEMS : PUBLIC_ITEMS;

  return (
    <div className="fixed inset-0 z-[80]">
      <div aria-hidden="true" className="cajon-velo absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div
        ref={panelRef}
        id="cajon-navegacion"
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        className="cajon-panel absolute inset-y-0 left-0 flex w-cajon max-w-[320px] flex-col overflow-y-auto bg-white shadow-cajon"
      >
        <div className="flex items-center justify-between gap-2 px-5 pb-6 pt-6">
          <InstitutionalLockup sealSize={44} wrap />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-hamburguesa text-slate-500 transition hover:bg-verde-50 hover:text-verde-900"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 px-3">
          <ul className="space-y-1.5">
            {items.map((item) => (
              <DrawerLink key={item.href} item={item} pathname={pathname} onNavigate={onClose} />
            ))}
          </ul>

          {authenticated && session.isAdmin ? (
            <div className="mt-6">
              <p className="px-4 pb-2 text-antetitulo font-bold uppercase text-slate-500">Administración</p>
              <ul className="space-y-1.5">
                {ADMIN_ITEMS.map((item) => (
                  <DrawerLink key={item.href} item={item} pathname={pathname} onNavigate={onClose} />
                ))}
              </ul>
            </div>
          ) : null}
        </nav>

        <div className="mx-3 mt-6 space-y-3 border-t border-slate-200 pb-6 pt-4">
          {authenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex h-12 w-full items-center gap-4 rounded-lg bg-verde-900 px-6 text-[1.0625rem] font-bold uppercase tracking-[0.06em] text-white transition hover:bg-verde-950"
            >
              <LogOut aria-hidden="true" size={20} />
              Cerrar sesión
            </button>
          ) : session.checked ? (
            <>
              <button
                type="button"
                onClick={onLogin}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-verde-900 px-6 text-[1.0625rem] font-semibold text-white transition hover:bg-verde-950"
              >
                <LogIn aria-hidden="true" size={20} />
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={onRegister}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border-2 border-verde-900 px-6 text-[1.0625rem] font-semibold text-verde-900 transition hover:bg-verde-50"
              >
                <UserPlus aria-hidden="true" size={20} />
                Registrarse
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
