import type { ReactNode } from 'react';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Marco común de las páginas de administración (fase 04, D-09, opción A):
 * contenedor, antetítulo y título del sistema visual. No altera la lógica,
 * los permisos ni los contratos de las páginas.
 */
export function MarcoAdministracion({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  return (
    <main className="marco space-y-5 py-8 sm:space-y-6 sm:py-10 lg:space-y-8 lg:py-12">
      <header className="space-y-2">
        <Eyebrow>Administración</Eyebrow>
        <AccentTitle>{titulo}</AccentTitle>
        {descripcion ? <p className="max-w-3xl text-cuerpo text-slate-600">{descripcion}</p> : null}
      </header>
      {children}
    </main>
  );
}

/** Clases de tabla del sistema visual para la administración. */
export const tabla = {
  contenedor: 'overflow-x-auto rounded-2xl border border-slate-200/80',
  tabla: 'w-full min-w-[640px] border-collapse text-left',
  cabecera: 'bg-superficie',
  th: 'px-4 py-3 text-auxiliar font-bold uppercase tracking-wide text-verde-900',
  fila: 'border-t border-slate-200 hover:bg-verde-50/60',
  td: 'px-4 py-3 text-campo text-slate-700',
};
