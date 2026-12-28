import {
  INICIO_URL,
  NOMBRE_CENTRO,
  NOMBRE_INSTITUTO,
  RAZON_SOCIAL,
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
      aria-label={`${NOMBRE_INSTITUTO}, ${NOMBRE_CENTRO}: ir al sitio principal`}
    >
      <Seal size={sealSize} />
      {/* Fase 06, ampliación correctiva 01 (V-02): la denominación nunca se
          recorta con puntos suspensivos. La denominación puede ocupar dos
          renglones; el subtítulo institucional se oculta en el encabezado por
          debajo de 400 px y, donde se muestra, puede partirse en renglones.
          La identificación accesible completa está en aria-label. */}
      <span className="min-w-0 leading-tight">
        <span className="block text-[1.0625rem] font-bold text-verde-900 sm:text-lg">{NOMBRE_INSTITUTO}</span>
        <span className={`block text-[0.8125rem] font-medium text-verde-700 sm:text-sm ${compact ? 'max-[399px]:hidden' : ''}`}>
          {NOMBRE_CENTRO}
        </span>
      </span>
    </a>
  );
}

/** Identidad del encabezado, idéntica a la del sitio de la Asociación y la Editorial. */
export function AssociationLockup() {
  return (
    <a
      href={INICIO_URL}
      className="flex min-h-[44px] min-w-0 items-center gap-3 rounded-lg text-plata focus-visible:outline-white"
      aria-label="Ir al inicio de Meriadock"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SELLO_URL}
        alt={SELLO_ALT}
        width={54}
        height={54}
        className="h-11 w-11 shrink-0 rounded-full object-contain sm:h-[54px] sm:w-[54px]"
      />
      <span className="min-w-0 leading-[1.3]">
        <strong className="block text-[14.4px] font-semibold sm:text-[15.75px]">{NOMBRE_CENTRO}</strong>
        <small className="block text-[13px] max-[399px]:hidden">{RAZON_SOCIAL}</small>
      </span>
    </a>
  );
}
