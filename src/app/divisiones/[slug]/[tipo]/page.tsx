import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HeroDivision } from '@/components/HeroDivision';
import { ButtonLink } from '@/components/ui/Button';
import { DIVISIONES_VISIBLES, divisionVisible, TIPOS_DE_PROGRAMA } from '@/lib/divisiones';
import { NOMBRE_INSTITUTO } from '@/lib/institucional';

type Props = { params: { slug: string; tipo: string } };

const buscar = ({ slug, tipo }: Props['params']) => ({
  division: divisionVisible(slug),
  programa: TIPOS_DE_PROGRAMA.find((t) => t.slug === tipo),
});

export const dynamicParams = false;

export function generateStaticParams() {
  return DIVISIONES_VISIBLES.flatMap(({ slug }) => TIPOS_DE_PROGRAMA.map((t) => ({ slug, tipo: t.slug })));
}

export function generateMetadata({ params }: Props): Metadata {
  const { division, programa } = buscar(params);
  return division && programa ? { title: `${programa.nombre} · ${division.nombre} · ${NOMBRE_INSTITUTO}` } : {};
}

/** Cursos, diplomados o talleres de una división. */
export default function ProgramasPage({ params }: Props) {
  const { division, programa } = buscar(params);
  if (!division || !programa) notFound();
  const href = `/divisiones/${division.slug}`;

  return (
    <main className="bg-verde-50">
      <HeroDivision titulo={programa.nombre} division={{ nombre: division.nombre, href }} />
      <section className="mx-auto max-w-marco-escritorio px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
        <p className="text-lectura text-slate-700">Aún no hay {programa.nombre.toLowerCase()} publicados en esta división.</p>
        <div className="mt-6">
          <ButtonLink href={href} variant="primary">
            Volver a la división
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
