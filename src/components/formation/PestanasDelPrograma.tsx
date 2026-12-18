'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { IdentityCard } from '@/components/ui/Cards';

/**
 * Seguimiento académico del programa (fase 05, CAP-09, D-20 opción A):
 * secciones de una misma página con botones-pestaña sobre la tarjeta de
 * identidad. Patrón ARIA de pestañas: flechas, Inicio y Fin mueven y
 * activan; tabulador entra en la pestaña activa y después en su panel. La
 * sección activa se refleja en el fragmento de la URL (#resumen, …) para
 * conservarla al recargar o volver, sin rutas adicionales.
 */
export type Pestana = { id: string; etiqueta: string; icono: ReactNode; panel: ReactNode };

export function PestanasDelPrograma({ identidad, pestanas, tituloId }: { identidad: ReactNode; pestanas: Pestana[]; tituloId: string }) {
  const [activa, setActiva] = useState(pestanas[0]?.id);
  const botones = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const desdeFragmento = () => {
      const id = window.location.hash.replace(/^#/, '');
      if (pestanas.some((p) => p.id === id)) setActiva(id);
    };
    desdeFragmento();
    window.addEventListener('hashchange', desdeFragmento);
    return () => window.removeEventListener('hashchange', desdeFragmento);
  }, [pestanas]);

  const seleccionar = useCallback((id: string, enfocar = false) => {
    setActiva(id);
    window.history.replaceState(window.history.state, '', `#${id}`);
    if (enfocar) botones.current[id]?.focus();
  }, []);

  const alTeclado = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const ultimo = pestanas.length - 1;
    const destino =
      evento.key === 'ArrowRight' || evento.key === 'ArrowDown'
        ? indice === ultimo ? 0 : indice + 1
        : evento.key === 'ArrowLeft' || evento.key === 'ArrowUp'
          ? indice === 0 ? ultimo : indice - 1
          : evento.key === 'Home'
            ? 0
            : evento.key === 'End'
              ? ultimo
              : null;
    if (destino === null) return;
    evento.preventDefault();
    seleccionar(pestanas[destino].id, true);
  };

  return (
    <>
      <IdentityCard as="header" labelledBy={tituloId}>
        {identidad}
        <div role="tablist" aria-label="Secciones del programa" className="mt-6 flex flex-wrap gap-2 sm:gap-3">
          {pestanas.map((p, i) => {
            const seleccionada = p.id === activa;
            return (
              <button
                key={p.id}
                ref={(el) => {
                  botones.current[p.id] = el;
                }}
                type="button"
                role="tab"
                id={`pestana-${p.id}`}
                aria-selected={seleccionada}
                aria-controls={`panel-${p.id}`}
                tabIndex={seleccionada ? 0 : -1}
                onClick={() => seleccionar(p.id)}
                onKeyDown={(e) => alTeclado(e, i)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-boton border px-4 text-etiqueta font-semibold transition focus-visible:outline-plata ${
                  seleccionada ? 'border-white bg-white text-verde-900' : 'border-white/25 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <span aria-hidden="true">{p.icono}</span>
                {p.etiqueta}
              </button>
            );
          })}
        </div>
      </IdentityCard>
      {pestanas.map((p) => (
        <div
          key={p.id}
          role="tabpanel"
          id={`panel-${p.id}`}
          aria-labelledby={`pestana-${p.id}`}
          tabIndex={0}
          hidden={p.id !== activa}
          className="rounded-tarjeta focus-visible:outline-offset-4"
        >
          {p.panel}
        </div>
      ))}
    </>
  );
}
