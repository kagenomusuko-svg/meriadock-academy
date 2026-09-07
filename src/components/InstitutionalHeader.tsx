'use client';

import { useAuthModal } from '@/components/AuthModalProvider';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const SITE_URL = 'https://www.meriadock.org.mx';

export function InstitutionalHeader() {
  const { openLogin, openRegister } = useAuthModal();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const loadSession = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setIsAuthenticated(Boolean(user));
      setAuthChecked(true);
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session?.user));
      setAuthChecked(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    router.push('/');
    router.refresh();
  };

  return (
    <header className="site-header sticky top-0 z-[60] border-b border-white/10">
      <div className="mx-auto grid max-w-[1100px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3">
        <a
          href={`${SITE_URL}/home`}
          className="flex min-w-0 items-center gap-3 justify-self-start"
          aria-label="Centro Multidisciplinario Meriadock"
        >
          <img
            src={`${SITE_URL}/logo.svg`}
            alt="Logo AC"
            className="h-12 w-auto shrink-0 object-contain"
            style={{
              filter: 'grayscale(1) brightness(0.95) invert(0.95) saturate(0%)',
              color: '#D9D9D9',
            }}
          />
          <div className="hidden min-w-0 sm:block">
            <div className="truncate text-sm font-semibold text-[var(--meriadock-silver)]">
              Centro Multidisciplinario Meriadock
            </div>
            <div className="truncate text-xs text-[var(--meriadock-silver)]">
              Formación y Asesoría A.C.
            </div>
          </div>
        </a>

        {authChecked && isAuthenticated ? (
          <nav
            className="flex items-center gap-2 justify-self-center sm:gap-6"
            aria-label="Navegación de Academia Meriadock"
          >
            <Link
              href="/dashboard"
              className="rounded-md px-2 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-white/10 hover:text-white sm:px-3"
            >
              Dashboard
            </Link>
            <Link
              href="/profile"
              className="rounded-md px-2 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-white/10 hover:text-white sm:px-3"
            >
              Perfil
            </Link>
          </nav>
        ) : (
          <div aria-hidden="true" />
        )}

        <div className="flex items-center justify-self-end">
          {!authChecked ? (
            <div className="h-9 w-[170px]" aria-hidden="true" />
          ) : isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md px-3 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-white/10 hover:text-white"
            >
              Salir
            </button>
          ) : (
            <nav
              className="flex shrink-0 items-center gap-1 sm:gap-3"
              aria-label="Acceso a Academia Meriadock"
            >
              <button
                type="button"
                onClick={openLogin}
                className="rounded-md px-2 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-white/10 hover:text-white sm:px-3"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={openRegister}
                className="rounded-md border border-[var(--meriadock-silver)] px-2 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-[var(--meriadock-silver)] hover:text-[#1E4C45] sm:px-3"
              >
                Registrarse
              </button>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
