import type { ReactNode } from 'react';

/** Alto que ocupa el encabezado público flotante: 20 px de margen + 64 px. */
const HEADER_OFFSET = 'pt-[84px] -mt-[84px]';

/**
 * Fondo de identidad oscuro con geometría tonal (CAP-06, CAP-13). Se
 * extiende por debajo del encabezado público flotante, como en la
 * referencia, sin alterar el flujo del encabezado.
 */
export function IdentityBackdrop({
  children,
  className = '',
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'main';
}) {
  return <Tag className={`fondo-identidad relative ${HEADER_OFFSET} ${className}`}>{children}</Tag>;
}

/**
 * Página completa de acceso, recuperación y avisos (D-04): fondo de
 * identidad y tarjeta blanca centrada, de hasta 480 px (§5.4).
 */
export function AuthLayout({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <IdentityBackdrop as="main" className="min-h-[calc(100vh-1px)]">
      <div className="flex justify-center px-6 pb-14 pt-4 sm:px-8 sm:pb-20 sm:pt-12 lg:pt-16">
        <div className={`w-full ${wide ? 'max-w-[640px]' : 'max-w-formulario'}`}>{children}</div>
      </div>
    </IdentityBackdrop>
  );
}

/**
 * Tarjeta blanca de acceso (CAP-06): antetítulo, título principal y
 * descripción breve centrados; el contenido debajo.
 */
export function AuthCard({
  eyebrow,
  title,
  description,
  icon,
  children,
  titleId = 'titulo-pagina',
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  titleId?: string;
}) {
  return (
    <section aria-labelledby={titleId} className="rounded-2xl bg-white p-6 shadow-flotante sm:p-8">
      <header className="text-center">
        {icon ? (
          <span
            aria-hidden="true"
            className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-verde-100 text-verde-900"
          >
            {icon}
          </span>
        ) : null}
        <p className="text-antetitulo font-bold uppercase text-verde-700">{eyebrow}</p>
        <h1 id={titleId} className="mt-2 text-titulo font-extrabold text-verde-950 sm:text-[2.25rem] sm:leading-[2.75rem]">
          {title}
        </h1>
        {description ? <div className="mt-3 text-cuerpo text-slate-600">{description}</div> : null}
      </header>
      {children ? <div className="mt-7">{children}</div> : null}
    </section>
  );
}
