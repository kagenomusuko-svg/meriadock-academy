import Link from 'next/link';
import { NOMBRE_INSTITUTO } from '@/lib/institucional';

const BASE = '/instituto-politecnico-meriadock';

/**
 * Hero de las divisiones y de sus cursos, diplomados y talleres.
 * Misma altura que los heros de la Asociación, la Editorial y el Instituto.
 */
export function HeroDivision({ titulo, division }: { titulo: string; division?: { nombre: string; href: string } }) {
  return (
    <section className="relative min-h-[540px] bg-verde-900 pb-8 min-[769px]:h-[clamp(440px,40vw,620px)] min-[769px]:min-h-0 sm:pb-0">
      <img
        src={`${BASE}/divisiones/portada-programas.webp`}
        alt=""
        width={1859}
        height={846}
        fetchPriority="high"
        className="h-[340px] w-full object-cover object-[46%_0%] sm:absolute sm:inset-0 sm:h-full sm:object-[50%_20%]"
      />
      <div className="relative -mt-12 pr-6 sm:absolute sm:bottom-8 sm:left-0 sm:mt-0 sm:w-[46%] sm:pr-0 lg:bottom-10 lg:w-[38%]">
        <div className="rounded-r-[28px] border border-l-0 border-white/25 bg-verde-900/80 py-6 pl-6 pr-6 text-white shadow-flotante backdrop-blur-xl sm:pl-8 sm:pr-8 lg:pl-10">
          <Link href="/" className="inline-block rounded-boton transition-opacity hover:opacity-75">
            <img
              src={`${BASE}/marca/instituto-politecnico-horizontal-plateado.svg`}
              alt={`Volver al ${NOMBRE_INSTITUTO}`}
              width={1604}
              height={604}
              className="h-auto w-[clamp(180px,17vw,260px)]"
            />
          </Link>
          {division ? (
            <p className="mt-4">
              <Link href={division.href} className="inline-block py-1 text-lectura leading-snug text-white/90 underline decoration-white/40 underline-offset-4 hover:decoration-white">
                {division.nombre}
              </Link>
            </p>
          ) : null}
          <h1 className={`${division ? 'mt-1' : 'mt-4'} text-[clamp(1.75rem,2.7vw,2.5rem)] font-semibold leading-tight text-balance`}>{titulo}</h1>
        </div>
      </div>
    </section>
  );
}
