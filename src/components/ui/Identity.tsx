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
  wrap = false,
}: {
  sealSize?: number;
  /** Oculta la segunda línea en anchos muy estrechos. */
  compact?: boolean;
  /** Permite que la denominación ocupe dos renglones (cajón). */
  wrap?: boolean;
}) {
  return (
    <a
      href={INICIO_URL}
      className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg"
      aria-label={`${NOMBRE_ACADEMIA}, ${NOMBRE_CENTRO}: ir al sitio principal`}
    >
      <Seal size={sealSize} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[1.0625rem] font-bold text-verde-900 sm:text-lg">{NOMBRE_ACADEMIA}</span>
        <span
          className={`block text-[0.8125rem] font-medium text-verde-700 sm:text-sm ${wrap ? '' : 'truncate'} ${
            compact ? 'max-[359px]:hidden' : ''
          }`}
        >
          {NOMBRE_CENTRO}
        </span>
      </span>
    </a>
  );
}
