'use client';

import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Beaker, BookOpen, Users } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { IconTile } from '@/components/ui/Cards';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';
import { DIVISIONES_VISIBLES } from '@/lib/divisiones';
import { NOMBRE_INSTITUTO } from '@/lib/institucional';

/** Pilares institucionales; textos vigentes de la portada anterior. */
const PILARES = [
  {
    icon: BookOpen,
    titulo: 'Formación',
    texto:
      'Programas educativos estructurados, cursos especializados y espacios de aprendizaje colaborativo diseñados para potenciar tus capacidades.',
  },
  {
    icon: Beaker,
    titulo: 'Investigación y Desarrollo',
    texto:
      'Generamos conocimiento y desarrollamos herramientas que amplíen nuestra capacidad para comprender y resolver problemas complejos.',
  },
  {
    icon: Users,
    titulo: 'Trabajo Comunitario',
    texto:
      'Diseñamos e implementamos iniciativas que generan condiciones materiales de posibilidad para personas y comunidades.',
  },
] as const;

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        router.push('/dashboard');
      }
    };

    checkAuth();
  }, [router]);

  return (
    <main className="bg-verde-50">
      {/* Portada: el logotipo va en un cuadro de vidrio para distinguirse de la foto.
          En teléfono el cuadro queda bajo la imagen, sin tapar a los personajes.
          La altura es común a los tres heros (Asociación, Editorial e Instituto). */}
      <section className="relative min-h-[540px] bg-verde-900 pb-8 min-[769px]:h-[clamp(440px,40vw,620px)] min-[769px]:min-h-0 sm:pb-0">
        <img
          src="/instituto-politecnico-meriadock/marca/instituto-portada-2.webp"
          alt=""
          width={1672}
          height={941}
          fetchPriority="high"
          className="h-[324px] w-full object-cover object-[56%_0%] sm:absolute sm:inset-0 sm:h-full sm:object-[40%_18%]"
        />
        <div className="relative -mt-12 pr-6 sm:absolute sm:bottom-8 sm:left-0 sm:mt-0 sm:pr-0 lg:bottom-10">
          <h1 className="rounded-r-[28px] border border-l-0 border-white/25 bg-verde-900/70 py-5 pl-6 pr-6 shadow-flotante backdrop-blur-xl sm:py-6 sm:pl-8 sm:pr-10 lg:pl-10">
            <img
              src="/instituto-politecnico-meriadock/marca/instituto-politecnico-horizontal-plateado.svg"
              alt={NOMBRE_INSTITUTO}
              width={1604}
              height={604}
              className="h-auto w-full sm:w-[clamp(240px,28vw,420px)]"
            />
          </h1>
        </div>
        <div className="relative mt-6 flex gap-3 px-6 max-sm:[&>*]:flex-1 sm:absolute sm:flex-col sm:bottom-8 sm:right-8 sm:mt-0 sm:px-0 lg:bottom-10 lg:right-10">
          <ButtonLink href="/register" variant="light">
            Crear cuenta
          </ButtonLink>
          <ButtonLink href="/login" variant="primary" className="border border-white/40">
            Iniciar sesión
          </ButtonLink>
        </div>
      </section>

      {DIVISIONES_VISIBLES.length > 0 ? (
        <section aria-labelledby="titulo-divisiones" className="mx-auto max-w-marco-escritorio px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
          <AccentTitle as="h2" size="section" id="titulo-divisiones">
            Divisiones
          </AccentTitle>
          {/* El nombre de cada división viene dentro de su imagen. */}
          <ul className="mt-8 flex flex-wrap justify-center gap-4">
            {DIVISIONES_VISIBLES.map(({ slug, nombre }) => (
              <li
                key={slug}
                className="w-full overflow-hidden rounded-tarjeta shadow-tarjeta sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]"
              >
                <img
                  src={`/instituto-politecnico-meriadock/divisiones/${slug}.webp`}
                  alt={nombre}
                  width={1200}
                  height={800}
                  loading="lazy"
                  className="h-auto w-full"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="titulo-pilares" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-marco-escritorio px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
          <Eyebrow>Ejes institucionales</Eyebrow>
          <AccentTitle as="h2" size="section" id="titulo-pilares" className="mt-2">
            Pilares del Instituto Politécnico Meriadock
          </AccentTitle>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {PILARES.map(({ icon: Icon, titulo, texto }) => (
              <li key={titulo} className="rounded-tarjeta border border-slate-200/80 bg-superficie p-6 sm:p-8">
                <IconTile large>
                  <Icon size={28} strokeWidth={1.75} />
                </IconTile>
                <h3 className="mt-5 text-seccion font-bold text-verde-950">{titulo}</h3>
                <p className="mt-3 text-cuerpo text-slate-600">{texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
