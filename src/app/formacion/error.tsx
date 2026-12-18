'use client';

import { RotateCw, AlertTriangle } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Error inesperado en una ruta de Formación (fase 05, O-03-04). No se
 * presenta como inexistencia ni como sesión cerrada; no muestra detalles
 * técnicos.
 */
export default function ErrorDeFormacion({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="marco py-10 sm:py-14 lg:py-16">
      <section
        aria-labelledby="estado-formacion-titulo"
        data-estado="fallo"
        className="mx-auto max-w-formulario rounded-tarjeta border border-slate-200/80 bg-white p-6 text-center shadow-tarjeta sm:p-8"
      >
        <span aria-hidden="true" className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900">
          <AlertTriangle size={28} />
        </span>
        <Eyebrow className="justify-center">Formación</Eyebrow>
        <AccentTitle as="h1" size="section" className="mt-2" id="estado-formacion-titulo">
          No se pudo mostrar esta página
        </AccentTitle>
        <p role="alert" className="mt-3 text-cuerpo text-slate-600">
          Ocurrió un error al preparar la información académica. Tu avance registrado no se modificó: inténtalo de nuevo.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button onClick={reset} fullWidth icon={<RotateCw size={18} />}>
            Reintentar
          </Button>
          <ButtonLink href="/formacion" variant="outline" fullWidth>
            Volver a Formación
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
