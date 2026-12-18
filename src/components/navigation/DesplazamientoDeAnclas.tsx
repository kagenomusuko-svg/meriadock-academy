'use client';

import { useEffect } from 'react';

/**
 * Desplazamiento suave limitado a los saltos de ancla dentro de la misma
 * página (fase 06, ampliación correctiva 01, RG-26 A / A-2).
 *
 * Antes, `html { scroll-behavior: smooth }` se aplicaba a todo
 * desplazamiento, incluidos los programáticos que acompañan al enfoque y a
 * la activación de controles: la página seguía moviéndose mientras se
 * pulsaba un botón. Ahora el desplazamiento es inmediato por omisión y sólo
 * al activar un enlace a un ancla de la página actual se habilita el
 * desplazamiento suave durante ese salto. No se altera el comportamiento
 * nativo del enlace (dirección, `:target`, punto de partida del foco), y
 * con «reducir movimiento» el salto sigue siendo inmediato.
 */
export function DesplazamientoDeAnclas() {
  useEffect(() => {
    const raiz = document.documentElement;
    const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
    let restablecer: number | undefined;

    const alActivar = (evento: MouseEvent) => {
      if (evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      if (movimientoReducido.matches) return;
      const enlace = (evento.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!enlace || enlace.target === '_blank') return;
      const destino = new URL(enlace.href, window.location.href);
      if (destino.origin !== window.location.origin || destino.pathname !== window.location.pathname || !destino.hash) return;
      const id = decodeURIComponent(destino.hash.slice(1));
      if (!id || !document.getElementById(id)) return;

      raiz.style.scrollBehavior = 'smooth';
      window.clearTimeout(restablecer);
      const terminar = () => {
        raiz.style.scrollBehavior = '';
        window.removeEventListener('scrollend', terminar);
      };
      window.addEventListener('scrollend', terminar, { once: true });
      // Navegadores sin «scrollend»: se restablece tras la animación.
      restablecer = window.setTimeout(terminar, 1200);
    };

    document.addEventListener('click', alActivar, true);
    return () => {
      document.removeEventListener('click', alActivar, true);
      window.clearTimeout(restablecer);
      raiz.style.scrollBehavior = '';
    };
  }, []);

  return null;
}
