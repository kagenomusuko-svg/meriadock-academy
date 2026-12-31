import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IdentityBackdrop } from '@/components/ui/PublicShell';
import { AccentTitle } from '@/components/ui/Typography';
import { DIVISIONES_VISIBLES, divisionVisible, TIPOS_DE_PROGRAMA } from '@/lib/divisiones';
import { NOMBRE_INSTITUTO } from '@/lib/institucional';

const BASE = '/instituto-politecnico-meriadock';

type Props = { params: { slug: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return DIVISIONES_VISIBLES.map(({ slug }) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const division = divisionVisible(params.slug);
  return division
    ? { title: `${division.nombre} · ${NOMBRE_INSTITUTO}`, description: `Cursos, diplomados y talleres de la división de ${division.nombre}.` }
    : {};
}

/** Página de una división: cursos, diplomados y talleres. */
export default function DivisionPage({ params }: Props) {
  const division = divisionVisible(params.slug);
  if (!division) notFound();

  return (
    <main className="bg-verde-50">
      <IdentityBackdrop as="section" className="text-white">
        <div className="mx-auto max-w-marco-escritorio px-6 py-10 sm:px-8 lg:px-10 lg:py-14">
          <Link href="/" className="inline-block rounded-boton transition-opacity hover:opacity-75">
            <img
              src={`${BASE}/marca/instituto-politecnico-horizontal-plateado.svg`}
              alt={`Volver al ${NOMBRE_INSTITUTO}`}
              width={1604}
              height={604}
              className="h-auto w-[210px]"
            />
          </Link>
          <AccentTitle tone="dark" className="mt-8">
            {division.nombre}
          </AccentTitle>
        </div>
      </IdentityBackdrop>

      <section aria-label="Programas" className="mx-auto max-w-marco-escritorio px-6 py-12 sm:px-8 lg:px-10 lg:py-16">
        <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {TIPOS_DE_PROGRAMA.map(({ slug, nombre }) => (
            <li key={slug} className="relative overflow-hidden rounded-tarjeta shadow-tarjeta">
              <img src={`${BASE}/programas/${slug}.webp`} alt={nombre} width={1000} height={1000} className="h-auto w-full" />
              {/* Logotipos sobre la zona clara de la imagen; proporcionales a la tarjeta. */}
              <span aria-hidden="true" className="absolute right-[4%] top-[2.5%] flex h-[14.5%] items-center gap-[3.5%]">
                <img src={`${BASE}/marca/instituto-politecnico-horizontal-verde.svg`} alt="" width={1604} height={604} className="h-full w-auto" />
                <span className="h-[80%] w-px shrink-0 bg-verde-900/40" />
                <img src={`${BASE}/marca/sello-ac-verde.svg`} alt="" width={648} height={648} className="h-full w-auto" />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
