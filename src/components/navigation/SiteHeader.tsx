'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { IconButton } from '@/components/ui/Button';
import { InstitutionalLockup } from '@/components/ui/Identity';
import { ErrorAlert } from '@/components/ui/States';
import { MENSAJE_CIERRE_VIGENTE, PARAMETRO_CIERRE_SIN_CONFIRMAR } from '@/lib/cerrar-sesion';
import { AccountMenu } from './AccountMenu';
import { NavDrawer } from './NavDrawer';
import { isPortalRoute } from './items';
import { usePortalSession } from './usePortalSession';

/**
 * Encabezado del portal. Dos marcos (R-04):
 * - público (D-01): tarjeta blanca flotante, redondeada y con sombra;
 * - autenticado (D-02): barra blanca a todo el ancho con filete inferior.
 * Ambos usan hamburguesa y cajón en todos los tamaños (D-02, D-16).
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
    <div className="pointer-events-auto mx-auto mt-3 w-full max-w-[1120px] px-3 sm:px-0">
      <ErrorAlert
        title="No se pudo cerrar la sesión"
        message={MENSAJE_CIERRE_VIGENTE}
        onClose={() => setCierreFallido(false)}
      />
    </div>
  ) : null;

  const portal = isPortalRoute(pathname);

  const hamburger = (
    <IconButton
      label="Abrir menú de navegación"
      aria-expanded={drawerOpen}
      aria-controls="cajon-navegacion"
      onClick={() => setDrawerOpen(true)}
      className={portal ? '' : 'border-transparent shadow-none'}
    >
      <Menu aria-hidden="true" size={22} />
    </IconButton>
  );

  const drawer = (
    <NavDrawer
      open={drawerOpen}
      onClose={closeDrawer}
      pathname={pathname}
      session={session}
      onSignOut={handleSignOut}
    />
  );

  if (portal) {
    return (
      <header data-marco="autenticado" className="site-header sticky top-0 z-[60] border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[72px] w-full items-center justify-between gap-3 px-3 sm:max-w-marco-tableta sm:px-8 lg:max-w-marco-escritorio lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            {hamburger}
            <InstitutionalLockup sealSize={40} compact />
          </div>
          <AccountMenu session={session} onSignOut={handleSignOut} />
        </div>
        {avisoCierre}
        {drawer}
      </header>
    );
  }

  return (
    <header data-marco="publico" className="site-header pointer-events-none sticky top-0 z-[60] px-5 pt-5 sm:px-8 lg:px-10">
      <div className="pointer-events-auto mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-3 rounded-lg bg-white pl-4 pr-2 shadow-flotante sm:pl-5 sm:pr-3">
        <InstitutionalLockup sealSize={40} compact />
        <div className="flex shrink-0 items-center gap-2">
          {session.checked && session.authenticated ? (
            <AccountMenu session={session} onSignOut={handleSignOut} />
          ) : session.checked ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                aria-current={pathname === '/login' ? 'page' : undefined}
                className="inline-flex h-11 items-center rounded-boton px-4 text-etiqueta font-semibold text-verde-900 transition hover:bg-verde-50"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/register"
                aria-current={pathname === '/register' ? 'page' : undefined}
                className="inline-flex h-11 items-center rounded-boton bg-verde-900 px-4 text-etiqueta font-semibold text-white shadow-boton transition hover:bg-verde-950"
              >
                Registrarse
              </Link>
            </div>
          ) : null}
          {hamburger}
        </div>
      </div>
      {avisoCierre}
      <div className="pointer-events-auto">{drawer}</div>
    </header>
  );
}
