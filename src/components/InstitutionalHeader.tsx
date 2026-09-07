'use client';

import { useState } from 'react';

const SITE_URL = 'https://www.meriadock.org.mx';

export function InstitutionalHeader() {
  const [openNosotros, setOpenNosotros] = useState(false);
  const [openEjes, setOpenEjes] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const dropdownClass =
    'absolute left-0 top-full z-50 mt-2 min-w-[220px] rounded border border-[#174036] bg-[#1E4C45] p-2 text-white shadow-sm';

  return (
    <header className="site-header sticky top-0 z-[60] border-b border-white/10">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-6 px-4 py-3">
        <a href={`${SITE_URL}/home`} className="flex min-w-0 items-center gap-3" aria-label="Centro Multidisciplinario Meriadock">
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

        <nav className="hidden md:block" aria-label="Navegación institucional">
          <ul className="flex items-center gap-6 text-sm text-[var(--meriadock-silver)]">
            <li>
              <a className="transition hover:text-white" href={`${SITE_URL}/home`}>Inicio</a>
            </li>

            <li
              className="relative"
              onMouseEnter={() => setOpenNosotros(true)}
              onMouseLeave={() => setOpenNosotros(false)}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openNosotros}
                className="transition hover:text-white focus:outline-none"
                onFocus={() => setOpenNosotros(true)}
                onBlur={() => setOpenNosotros(false)}
              >
                Nosotros ▾
              </button>
              {openNosotros && (
                <ul role="menu" className={dropdownClass}>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/nosotros/historia`}>Historia</a></li>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/nosotros/marco-institucional`}>Marco institucional</a></li>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/nosotros/directorio`}>Directorio</a></li>
                </ul>
              )}
            </li>

            <li
              className="relative"
              onMouseEnter={() => setOpenEjes(true)}
              onMouseLeave={() => setOpenEjes(false)}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openEjes}
                className="transition hover:text-white focus:outline-none"
                onFocus={() => setOpenEjes(true)}
                onBlur={() => setOpenEjes(false)}
              >
                Ejes ▾
              </button>
              {openEjes && (
                <ul role="menu" className={dropdownClass}>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/programas/eco`}>RED</a></li>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/programas/manos`}>MANOS</a></li>
                  <li className="px-3 py-1.5"><a href={`${SITE_URL}/programas/rio`}>RIO</a></li>
                </ul>
              )}
            </li>

            <li><a className="transition hover:text-white" href={`${SITE_URL}/publicaciones`}>Publicaciones</a></li>
            <li><a className="transition hover:text-white" href={`${SITE_URL}/donaciones`}>Donaciones</a></li>
            <li><a className="transition hover:text-white" href="https://intranet.meriadock.org.mx/login">Intranet</a></li>
          </ul>
        </nav>

        <div className="md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="text-sm text-[var(--meriadock-silver)]"
            aria-expanded={mobileOpen}
            aria-controls="institutional-mobile-menu"
          >
            {mobileOpen ? 'Cerrar ▴' : 'Menú ▾'}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="institutional-mobile-menu" className="border-t border-white/10 bg-[#1E4C45] md:hidden">
          <nav className="mx-auto max-w-[1100px] px-4 py-4 text-sm text-[var(--meriadock-silver)]" aria-label="Navegación institucional móvil">
            <ul className="space-y-2">
              <li><a href={`${SITE_URL}/home`}>Inicio</a></li>
              <li>
                <details>
                  <summary className="cursor-pointer">Nosotros</summary>
                  <ul className="mt-2 space-y-1 pl-4">
                    <li><a href={`${SITE_URL}/nosotros/historia`}>Historia</a></li>
                    <li><a href={`${SITE_URL}/nosotros/marco-institucional`}>Marco institucional</a></li>
                    <li><a href={`${SITE_URL}/nosotros/directorio`}>Directorio</a></li>
                  </ul>
                </details>
              </li>
              <li>
                <details>
                  <summary className="cursor-pointer">Ejes</summary>
                  <ul className="mt-2 space-y-1 pl-4">
                    <li><a href={`${SITE_URL}/programas/eco`}>RED</a></li>
                    <li><a href={`${SITE_URL}/programas/manos`}>MANOS</a></li>
                    <li><a href={`${SITE_URL}/programas/rio`}>RIO</a></li>
                  </ul>
                </details>
              </li>
              <li><a href={`${SITE_URL}/publicaciones`}>Publicaciones</a></li>
              <li><a href={`${SITE_URL}/donaciones`}>Donaciones</a></li>
              <li><a href="https://intranet.meriadock.org.mx/login">Intranet</a></li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
