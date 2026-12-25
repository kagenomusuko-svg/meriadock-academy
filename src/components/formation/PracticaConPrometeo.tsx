import { Calculator, ChevronDown, Mail } from 'lucide-react';
import { CORREO_CONTACTO } from '@/lib/institucional';
import { URL_DE_PROMETEO, estaHabilitado } from '@/lib/prometeo/contrato';
import type { LecturaDePrometeo } from '@/lib/prometeo/servidor';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Controls';

/**
 * Práctica guiada con Prometeo (etapa funcional 01, EF-03; D-57). Academia
 * presenta el caso, la consigna y la solución comentada; el cálculo se hace
 * en la isla de Prometeo con la misma cuenta. Acceso por concesión
 * individual (G-3): sin acceso, la práctica se estudia igual y se indica
 * cómo pedirlo. Un fallo de lectura se informa como tal (O-03-04).
 */
export function AccesoParaLaPractica({ lectura }: { lectura: LecturaDePrometeo }) {
  if (lectura.estado === 'error') {
    return (
      <Callout eyebrow="Práctica con Prometeo" icon={<Calculator size={16} />} tone="warning">
        No pudimos comprobar tu acceso a Prometeo en este momento. Puedes estudiar el caso y la solución comentada; vuelve a intentarlo
        más tarde para calcularlo.
      </Callout>
    );
  }
  if (estaHabilitado(lectura.fila)) {
    return (
      <Callout eyebrow="Práctica con Prometeo" icon={<Calculator size={16} />}>
        <p>
          Construye y calcula el caso en Prometeo, el calculador de Metrología causal del Centro. Se abre en su propio espacio
          institucional: inicia sesión allí con esta misma cuenta. Lo que hagas en Prometeo no se envía a Academia ni se califica.
        </p>
        <div className="mt-4">
          <ButtonLink href={URL_DE_PROMETEO} arrow="external">
            Abrir Prometeo
          </ButtonLink>
        </div>
      </Callout>
    );
  }
  return (
    <Callout eyebrow="Práctica con Prometeo" icon={<Calculator size={16} />}>
      <p>
        Tu cuenta no tiene habilitado Prometeo. Puedes estudiar el caso y la solución comentada; para calcularlo, solicita el acceso
        escribiendo a {CORREO_CONTACTO}.
      </p>
      <div className="mt-4">
        <a href={`mailto:${CORREO_CONTACTO}`} className={buttonClasses('outline').replace('h-12', 'min-h-[48px] py-2 text-center')}>
          <Mail aria-hidden="true" size={18} />
          Solicitar acceso por correo
        </a>
      </div>
    </Callout>
  );
}

/** Solución comentada, plegada: se consulta después del intento. */
export function SolucionPlegada({
  markdown,
  rotulo = 'Mostrar la solución comentada',
}: {
  markdown: string;
  rotulo?: string;
}) {
  return (
    <details className="group rounded-tarjeta border border-slate-200/80 bg-white shadow-tarjeta open:border-verde-200">
      <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 rounded-tarjeta px-5 py-4 font-semibold text-verde-950 hover:bg-verde-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-verde-700/40 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="text-etiqueta-lg">{rotulo}</span>
        <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-verde-700 transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-200 px-5 pb-8 pt-6 sm:px-10">
        <p className="mb-4 text-auxiliar text-slate-600">Consúltala después de tu propio intento.</p>
        <MarkdownArticle markdown={markdown} />
      </div>
    </details>
  );
}
