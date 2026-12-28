'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { AssociationLockup } from '@/components/ui/Identity';
import { ErrorAlert } from '@/components/ui/States';
import { MENSAJE_CIERRE_VIGENTE, PARAMETRO_CIERRE_SIN_CONFIRMAR } from '@/lib/cerrar-sesion';
import { AccountMenu } from './AccountMenu';
import { NavDrawer } from './NavDrawer';
import { isPortalRoute } from './items';
import { usePortalSession } from './usePortalSession';

/**
 * Encabezado del Instituto: la misma franja verde del sitio de la Asociación
 * y de la Editorial, en las páginas públicas y en las de sesión iniciada.
 * La clase `site-header` se conserva: el certificado la oculta al imprimir.
 */
export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { session, signOut } = usePortalSession();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cierreFallido, setCierreFallido] = useState(false);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    setDrawerOpen(false);
    setCierreFallido(false);
  }, [pathname]);

  const handleSignOut = useCallback(async () => {
    setDrawerOpen(false);
    setCierreFallido(false);
    const resultado = await signOut();
    if (resultado === 'vigente') {
      // La sesión sigue abierta: se informa y no se navega.
      setCierreFallido(true);
      return;
    }
    router.push(resultado === 'cerrada' ? '/' : `/login?sesion=${PARAMETRO_CIERRE_SIN_CONFIRMAR}`);
    router.refresh();
  }, [router, signOut]);

  const avisoCierre = cierreFallido ? (
    <div className="mx-auto w-full max-w-[1120px] px-3 pb-3 sm:px-0">
      <ErrorAlert
        title="No se pudo cerrar la sesión"
        message={MENSAJE_CIERRE_VIGENTE}
        onClose={() => setCierreFallido(false)}
      />
    </div>
  ) : null;

  const enlace =
    'inline-flex h-11 items-center rounded-boton text-[15.75px] text-plata underline-offset-[6px] transition hover:underline focus-visible:outline-white';

  return (
    <header
      data-marco={isPortalRoute(pathname) ? 'autenticado' : 'publico'}
      className="site-header sticky top-0 z-[60] bg-verde-900"
    >
      <div className="mx-auto flex h-[82px] w-full items-center justify-between gap-4 px-5 sm:px-8 lg:max-w-marco-escritorio lg:px-10">
        <AssociationLockup />
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link href="/" className={`${enlace} hidden sm:inline-flex`}>
            Instituto
          </Link>
          {session.checked && !session.authenticated ? (
            <>
              <Link
                href="/login"
                aria-current={pathname === '/login' ? 'page' : undefined}
                className={`${enlace} hidden sm:inline-flex`}
              >
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                aria-current={pathname === '/register' ? 'page' : undefined}
                className={`${enlace} hidden sm:inline-flex`}
              >
                Registrarse
              </Link>
            </>
          ) : session.authenticated ? (
            <AccountMenu session={session} onSignOut={handleSignOut} />
          ) : null}
          <button
            type="button"
            aria-label="Abrir menú de navegación"
            aria-expanded={drawerOpen}
            aria-controls="cajon-navegacion"
            onClick={() => setDrawerOpen(true)}
            className="-mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-hamburguesa text-plata transition hover:bg-white/10 focus-visible:outline-white"
          >
            <Menu aria-hidden="true" size={24} />
          </button>
        </div>
      </div>
      {avisoCierre}
      <NavDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        pathname={pathname}
        session={session}
        onSignOut={handleSignOut}
      />
    </header>
  );
}
