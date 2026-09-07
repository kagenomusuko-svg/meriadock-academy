'use client';

import { useAuthModal } from '@/components/AuthModalProvider';

const SITE_URL = 'https://www.meriadock.org.mx';

export function InstitutionalHeader() {
  const { openLogin, openRegister } = useAuthModal();

  return (
    <header className="site-header sticky top-0 z-[60] border-b border-white/10">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-6 px-4 py-3">
        <a
          href={`${SITE_URL}/home`}
          className="flex min-w-0 items-center gap-3"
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
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[var(--meriadock-silver)]">
              Centro Multidisciplinario Meriadock
            </div>
            <div className="truncate text-xs text-[var(--meriadock-silver)]">
              Formación y Asesoría A.C.
            </div>
          </div>
        </a>

        <nav
          className="flex shrink-0 items-center gap-2 sm:gap-4"
          aria-label="Acceso a Academia Meriadock"
        >
          <button
            type="button"
            onClick={openLogin}
            className="rounded-md px-3 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-white/10 hover:text-white"
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={openRegister}
            className="rounded-md border border-[var(--meriadock-silver)] px-3 py-2 text-sm font-medium text-[var(--meriadock-silver)] transition hover:bg-[var(--meriadock-silver)] hover:text-[#1E4C45]"
          >
            Registrarse
          </button>
        </nav>
      </div>
    </header>
  );
}
