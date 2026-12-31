'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Division } from '@/lib/divisiones';

const FLECHA =
  'absolute top-1/2 z-10 hidden sm:grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-verde-900 shadow-flotante transition-opacity disabled:pointer-events-none disabled:opacity-0';

/** Divisiones en una pista deslizable; el nombre viene dentro de cada imagen. */
export function CarruselDivisiones({ divisiones }: { divisiones: readonly Division[] }) {
  const pista = useRef<HTMLUListElement>(null);
  const [extremos, setExtremos] = useState({ inicio: true, fin: true });

  const medir = useCallback(() => {
    const el = pista.current;
    if (!el) return;
    setExtremos({
      inicio: el.scrollLeft <= 4,
      fin: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [medir]);

  // Una división por toque, igual que en los carruseles de la Editorial.
  const mover = (sentido: 1 | -1) => {
    const el = pista.current;
    if (!el) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [primera, segunda] = Array.from(el.children) as HTMLElement[];
    const paso = segunda ? segunda.offsetLeft - primera.offsetLeft : el.clientWidth;
    el.scrollBy({ left: sentido * paso, behavior: quieto ? 'auto' : 'smooth' });
  };

  return (
    <div className="relative mt-8">
      <ul
        ref={pista}
        onScroll={medir}
        tabIndex={0}
        aria-label="Divisiones del Instituto"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {divisiones.map(({ slug, nombre }) => (
          <li key={slug} className="w-[84%] shrink-0 snap-start overflow-hidden rounded-tarjeta sm:w-[46%] lg:w-[31%]">
            <Link href={`/divisiones/${slug}`} className="group block">
              <img
                src={`/instituto-politecnico-meriadock/divisiones/${slug}.webp`}
                alt={nombre}
                width={1200}
                height={800}
                loading="lazy"
                className="h-auto w-full transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>
          </li>
        ))}
      </ul>
      <button type="button" aria-label="Divisiones anteriores" disabled={extremos.inicio} onClick={() => mover(-1)} className={`${FLECHA} left-2 lg:-left-5`}>
        <ChevronLeft aria-hidden="true" size={22} />
      </button>
      <button type="button" aria-label="Divisiones siguientes" disabled={extremos.fin} onClick={() => mover(1)} className={`${FLECHA} right-2 lg:-right-5`}>
        <ChevronRight aria-hidden="true" size={22} />
      </button>
    </div>
  );
}
