import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { IdentityBackdrop } from '@/components/ui/PublicShell';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';
import { NOMBRE_INSTITUTO } from '@/lib/institucional';
import { PREGUNTAS_FRECUENTES, type Enlace } from '@/lib/preguntas-frecuentes';

export const metadata: Metadata = {
  title: `Preguntas frecuentes · ${NOMBRE_INSTITUTO}`,
  description: 'Respuestas sobre la cuenta, Formación, certificados y la Biblioteca del Instituto Politécnico Meriadock.',
};

const enlace =
  'inline-flex min-h-[44px] items-center gap-2 rounded-boton border border-verde-200 bg-verde-50 px-4 text-etiqueta font-semibold text-verde-900 hover:border-verde-700 hover:bg-white';

function Accion({ e }: { e: Enlace }) {
  const nueva = e.href.startsWith('http');
  const contenido = (
    <>
      <span className="break-all">{e.texto}</span>
      {nueva ? <ArrowUpRight aria-hidden="true" size={16} className="shrink-0" /> : <ArrowRight aria-hidden="true" size={16} className="shrink-0" />}
      {nueva ? <span className="sr-only">(se abre en una pestaña nueva)</span> : null}
    </>
  );
  return e.externo ? (
    <a href={e.href} className={enlace} {...(nueva ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {contenido}
    </a>
  ) : (
    <Link href={e.href} className={enlace}>
      {contenido}
    </Link>
  );
}

/**
 * F07-03 — Preguntas frecuentes (FD-11; D-44): página pública, sin sesión.
 * Cada pregunta es un `<details>`: funciona sin JavaScript y con teclado.
 */
export default function PreguntasFrecuentesPage() {
  return (
    <main className="bg-verde-50">
      <IdentityBackdrop as="section" className="text-white">
        <div className="mx-auto max-w-marco-escritorio px-6 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:px-10 lg:pb-20 lg:pt-16">
          <Eyebrow tone="dark">Ayuda</Eyebrow>
          <AccentTitle tone="dark" className="mt-3">
            Preguntas frecuentes
          </AccentTitle>
          <p className="mt-4 max-w-2xl text-lectura text-white/85">
            Cómo funcionan la cuenta, Formación, los certificados y la Biblioteca del {NOMBRE_INSTITUTO}.
          </p>
          <nav aria-label="Temas" className="mt-8">
            <ul className="flex flex-wrap gap-3">
              {PREGUNTAS_FRECUENTES.map((g) => (
                <li key={g.id}>
                  <a
                    href={`#${g.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 bg-white/10 px-5 text-etiqueta font-semibold text-white hover:bg-white/20"
                  >
                    {g.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </IdentityBackdrop>

      <div className="mx-auto max-w-marco-escritorio space-y-10 px-6 py-12 sm:px-8 lg:space-y-14 lg:px-10 lg:py-16">
        {PREGUNTAS_FRECUENTES.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-titulo`} className="scroll-mt-28">
            <AccentTitle as="h2" size="section" id={`${g.id}-titulo`}>
              {g.titulo}
            </AccentTitle>
            <ul className="mt-6 space-y-3">
              {g.preguntas.map((p) => (
                <li key={p.id}>
                  <details id={p.id} className="group scroll-mt-28 rounded-tarjeta border border-slate-200/80 bg-white shadow-tarjeta open:border-verde-200">
                    <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 rounded-tarjeta px-5 py-4 text-etiqueta-lg font-semibold text-verde-950 hover:bg-verde-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-verde-700/40 sm:px-6 [&::-webkit-details-marker]:hidden">
                      <h3 className="text-etiqueta-lg font-semibold">{p.pregunta}</h3>
                      <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-verde-700 transition group-open:rotate-180" />
                    </summary>
                    <div className="space-y-3 border-t border-slate-200 px-5 pb-5 pt-4 sm:px-6">
                      {p.respuesta.map((parrafo, i) => (
                        <p key={i} className="text-lectura text-slate-700">
                          {parrafo}
                        </p>
                      ))}
                      {p.enlaces?.length ? (
                        <ul className="flex flex-wrap gap-3 pt-1">
                          {p.enlaces.map((e) => (
                            <li key={e.href} className="max-w-full">
                              <Accion e={e} />
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
