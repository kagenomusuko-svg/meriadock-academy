'use client';

import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Beaker, BookOpen, CircleUser, Home as HomeIcon, ShieldCheck, Users } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { IconTile } from '@/components/ui/Cards';
import { Seal } from '@/components/ui/Identity';
import { IdentityBackdrop } from '@/components/ui/PublicShell';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';
import { DESCRIPCION_ACADEMIA, NOMBRE_CENTRO } from '@/lib/institucional';

/**
 * Funciones reales del portal (fase 03). Cada entrada describe una ruta
 * existente; no se anuncian programas, convocatorias ni cifras.
 */
const FUNCIONES = [
  {
    icon: HomeIcon,
    titulo: 'Resumen académico',
    texto: 'Consulta el estado de tu cuenta y los roles y ámbitos que tienes asignados.',
  },
  {
    icon: BookOpen,
    titulo: 'Formación',
    texto: 'Recorre los diplomados en los que participas: módulos, recursos, evaluaciones y avance.',
  },
  {
    icon: CircleUser,
    titulo: 'Mi perfil',
    texto: 'Actualiza tu nombre, el nombre que se muestra, tu teléfono y tu puesto o cargo.',
  },
  {
    icon: ShieldCheck,
    titulo: 'Certificados verificables',
    texto: 'Cada certificado emitido incluye un código QR de verificación pública en el registro institucional.',
  },
] as const;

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
      <IdentityBackdrop as="section" className="text-white">
        <div className="mx-auto grid max-w-marco-escritorio items-center gap-10 px-6 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1fr_auto] lg:px-10 lg:pb-24 lg:pt-20">
          <div className="max-w-2xl">
            <Eyebrow tone="dark">{NOMBRE_CENTRO}</Eyebrow>
            <AccentTitle tone="dark" className="mt-3 sm:text-[3rem] sm:leading-[3.5rem]">
              Academia Meriadock
            </AccentTitle>
            <p className="mt-5 text-lectura text-white/85 lg:text-lectura-lg">{DESCRIPCION_ACADEMIA}</p>
            <p className="mt-3 text-cuerpo text-plata">
              Una plataforma integral de formación, investigación y desarrollo tecnológico.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/register" variant="light" arrow="next">
                Crear cuenta
              </ButtonLink>
              <ButtonLink href="/login" variant="outlineLight">
                Iniciar sesión
              </ButtonLink>
            </div>
          </div>
          <div aria-hidden="true" className="hidden justify-center lg:flex">
            <span className="inline-flex rounded-full bg-white p-4 shadow-flotante">
              <Seal size={184} />
            </span>
          </div>
        </div>
      </IdentityBackdrop>

      <section aria-labelledby="titulo-portal" className="mx-auto max-w-marco-escritorio px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
        <Eyebrow>El portal académico</Eyebrow>
        <AccentTitle as="h2" size="section" id="titulo-portal" className="mt-2">
          Desde tu cuenta puedes
        </AccentTitle>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FUNCIONES.map(({ icon: Icon, titulo, texto }) => (
            <li key={titulo} className="rounded-tarjeta border border-slate-200/80 bg-white p-6 shadow-tarjeta">
              <IconTile>
                <Icon size={20} strokeWidth={1.75} />
              </IconTile>
              <h3 className="mt-4 text-etiqueta-lg font-bold text-verde-950">{titulo}</h3>
              <p className="mt-2 text-cuerpo text-slate-600">{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-pilares" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-marco-escritorio px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
          <Eyebrow>Ejes institucionales</Eyebrow>
          <AccentTitle as="h2" size="section" id="titulo-pilares" className="mt-2">
            Pilares de Academia Meriadock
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
