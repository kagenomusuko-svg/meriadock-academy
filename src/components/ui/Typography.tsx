import type { ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';

type Tone = 'light' | 'dark';

/** Antetítulo en mayúsculas espaciadas (§5.2). `dark` = sobre identidad. */
export function Eyebrow({
  children,
  tone = 'light',
  icon,
  className = '',
}: {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`flex items-center gap-2 text-antetitulo font-bold uppercase ${
        tone === 'dark' ? 'text-plata' : 'text-verde-700'
      } ${className}`}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </p>
  );
}

/**
 * Título con punto de acento (CAP-02, CAP-04). El punto es decorativo:
 * verde-400 sobre claro, plata sobre identidad.
 */
export function AccentTitle({
  children,
  as: Tag = 'h1',
  tone = 'light',
  size = 'page',
  accent = true,
  className = '',
  id,
}: {
  children: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  tone?: Tone;
  size?: 'page' | 'course' | 'section';
  accent?: boolean;
  className?: string;
  id?: string;
}) {
  const sizes = {
    page: 'text-titulo font-extrabold lg:text-titulo-lg',
    course: 'text-titulo-curso font-extrabold lg:text-titulo-curso-lg',
    section: 'text-seccion font-bold lg:text-seccion-lg',
  } as const;
  return (
    <Tag
      id={id}
      className={`${sizes[size]} ${tone === 'dark' ? 'text-white' : 'text-verde-950'} ${className}`}
    >
      {children}
      {accent ? (
        <span aria-hidden="true" className={tone === 'dark' ? 'text-plata' : 'text-verde-400'}>
          .
        </span>
      ) : null}
    </Tag>
  );
}

/** Encabezado de página: antetítulo institucional y fecha (CAP-02). */
export function PageHeading({
  eyebrow,
  date,
  children,
}: {
  eyebrow: string;
  /** Fecha ya formateada; sólo la fecha actual o un dato real. */
  date?: string;
  children?: ReactNode;
}) {
  return (
    <header className="space-y-2">
      <Eyebrow>{eyebrow}</Eyebrow>
      {date ? (
        <p className="flex items-center gap-2 text-auxiliar text-slate-600">
          <CalendarDays aria-hidden="true" size={16} />
          {date}
        </p>
      ) : null}
      {children}
    </header>
  );
}
