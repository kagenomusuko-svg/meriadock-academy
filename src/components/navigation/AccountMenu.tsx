'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CircleUser, Home, LogOut } from 'lucide-react';
import type { PortalSession } from './usePortalSession';

/**
 * Avatar con iniciales y navegación de cuenta (CAP-02; FD-01: sin
 * fotografía). Patrón de divulgación: botón con aria-expanded y lista de
 * enlaces. El correo sólo se muestra a la persona titular de la sesión.
 */
export function AccountMenu({ session, onSignOut }: { session: PortalSession; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!session.checked || !session.authenticated) {
    return <span aria-hidden="true" className="h-11 w-11 shrink-0 rounded-full border-2 border-verde-100 bg-verde-50" />;
  }

  const name = session.displayName ?? session.email ?? 'Mi cuenta';

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="menu-cuenta"
        aria-label={`Cuenta de ${name}`}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-verde-200 bg-verde-100 text-lg font-bold text-verde-900 transition hover:border-verde-700"
      >
        <span aria-hidden="true">{session.initials}</span>
      </button>

      {open ? (
        <div
          id="menu-cuenta"
          className="absolute right-0 top-[calc(100%+10px)] z-[70] w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-200 bg-white p-2 text-left shadow-flotante"
        >
          <div className="flex items-center gap-3 border-b border-slate-200 px-3 pb-3 pt-2">
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-verde-200 bg-verde-100 text-lg font-bold text-verde-900"
            >
              {session.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-etiqueta font-semibold text-verde-950">{name}</p>
              {session.email && session.email !== name ? (
                <p className="truncate text-auxiliar text-slate-500">{session.email}</p>
              ) : null}
            </div>
          </div>
          <ul className="py-2">
            <li>
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-[1.0625rem] text-verde-900 hover:bg-verde-50"
              >
                <Home aria-hidden="true" size={18} /> Resumen académico
              </Link>
            </li>
            <li>
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-[1.0625rem] text-verde-900 hover:bg-verde-50"
              >
                <CircleUser aria-hidden="true" size={18} /> Mi perfil
              </Link>
            </li>
          </ul>
          <div className="border-t border-slate-200 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[1.0625rem] font-semibold text-verde-900 hover:bg-verde-50"
            >
              <LogOut aria-hidden="true" size={18} /> Cerrar sesión
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
