import {
  INICIO_URL,
  NOMBRE_ACADEMIA,
  NOMBRE_CENTRO,
  SELLO_ALT,
  SELLO_URL,
} from '@/lib/institucional';

/**
 * Sello oficial: original, circular y sin filtros. Siempre enlazado a
 * https://www.meriadock.org.mx/home desde encabezado y pie.
 */
export function Seal({ size }: { size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={SELLO_URL}
      alt={SELLO_ALT}
      width={size}
      height={size}
      className="shrink-0 rounded-full object-contain"
      style={{ width: size, height: size }}
    />
  );
}

/**
 * Identidad institucional: sello + denominación en verde y EB Garamond
 * (D-01). El conjunto enlaza al sitio principal.
 */
export function InstitutionalLockup({
  sealSize = 40,
  compact = false,
}: {
  sealSize?: number;
  /** Oculta el subtítulo institucional por debajo de 400 px (encabezado). */
  compact?: boolean;
  /** Conservado por compatibilidad: desde la ampliación correctiva 01 de la fase 06 la denominación nunca se recorta. */
  wrap?: boolean;
}) {
  return (
    <a
      href={INICIO_URL}
      className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg"
      aria-label={`${NOMBRE_ACADEMIA}, ${NOMBRE_CENTRO}: ir al sitio principal`}
    >
      <Seal size={sealSize} />
      {/* Fase 06, ampliación correctiva 01 (V-02): la denominación nunca se
          recorta con puntos suspensivos. «Academia Meriadock» puede ocupar dos
          renglones; el subtítulo institucional se oculta en el encabezado por
          debajo de 400 px y, donde se muestra, puede partirse en renglones.
          La identificación accesible completa está en aria-label. */}
      <span className="min-w-0 leading-tight">
        <span className="block text-[1.0625rem] font-bold text-verde-900 sm:text-lg">{NOMBRE_ACADEMIA}</span>
        <span className={`block text-[0.8125rem] font-medium text-verde-700 sm:text-sm ${compact ? 'max-[399px]:hidden' : ''}`}>
          {NOMBRE_CENTRO}
        </span>
      </span>
    </a>
  );
}
