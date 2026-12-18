import type { InputHTMLAttributes, ReactNode } from 'react';

/**
 * Gran tarjeta de identidad con degradado y geometría tonal propia
 * (CAP-02, CAP-04, CAP-07, CAP-09). Relleno 24/32/40 según tamaño (§5.4).
 */
export function IdentityCard({
  children,
  className = '',
  as: Tag = 'section',
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'header';
  labelledBy?: string;
}) {
  return (
    <Tag
      aria-labelledby={labelledBy}
      className={`relative isolate overflow-hidden rounded-tarjeta bg-gradient-to-tr from-verde-950 to-verde-800 p-6 text-white shadow-tarjeta sm:p-8 lg:p-10 ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-24 -z-10 h-80 w-80 rounded-full border border-white/[0.07] bg-white/[0.025]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -top-28 -z-10 h-72 w-72 rounded-full border border-white/[0.06]"
      />
      {children}
    </Tag>
  );
}

/** Tarjeta blanca de sección (CAP-09, CAP-11). */
export function SectionCard({
  children,
  className = '',
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={`rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-8 lg:p-10 ${className}`}
    >
      {children}
    </section>
  );
}

const tints = {
  verde: 'bg-verde-100 text-verde-900',
  gris: 'bg-tinte-gris text-verde-900',
  verdeGris: 'bg-tinte-verde text-verde-900',
  plata: 'bg-plata/40 text-verde-900',
} as const;
export type Tint = keyof typeof tints;

/** Mosaico de ícono 36 px (§5.3). */
export function IconTile({ children, tint = 'verde', large = false }: { children: ReactNode; tint?: Tint; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center ${
        large ? 'h-16 w-16 rounded-2xl' : 'h-9 w-9 rounded-[10px]'
      } ${tints[tint]}`}
    >
      {children}
    </span>
  );
}

/** Indicador (CAP-02): ícono, cifra, etiqueta y fuente. */
export function StatCard({
  icon,
  tint,
  value,
  label,
  detail,
}: {
  icon: ReactNode;
  tint?: Tint;
  value: ReactNode;
  label: string;
  detail?: string;
}) {
  return (
    // Ícono a la izquierda (CAP-02) desde 640 px. En móvil, con dos
    // indicadores por fila, el mosaico pasa encima del texto para que las
    // etiquetas dispongan de toda la anchura de la tarjeta y no se partan
    // innecesariamente («Autoevaluaciones»).
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-4 shadow-tarjeta min-[400px]:px-4 sm:flex-row lg:p-5">
      <IconTile tint={tint}>{icon}</IconTile>
      <div className="min-w-0">
        <p className="text-cifra font-extrabold text-verde-950 lg:text-cifra-lg">{value}</p>
        {/* Palabras largas («Autoevaluaciones») no rebasan la tarjeta: en
            móvil estrecho, guiones del idioma y, si faltan, corte. Desde
            640 px caben enteras y no se parten (Firefox partía «aprobadas»
            aunque cupiera en la línea siguiente). */}
        <p className="mt-1 hyphens-auto text-etiqueta font-semibold text-slate-700 [overflow-wrap:anywhere] sm:hyphens-manual lg:text-etiqueta-lg">{label}</p>
        {detail ? <p className="mt-1 hyphens-auto text-auxiliar text-slate-500 [overflow-wrap:anywhere] sm:hyphens-manual">{detail}</p> : null}
      </div>
    </div>
  );
}

/** Mosaico de dato sobre la tarjeta de identidad (CAP-07). */
export function DataTile({ icon, label, value }: { icon?: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex min-h-[56px] items-center gap-3 rounded-xl bg-white/[0.86] px-4 py-3 text-verde-950">
      {icon ? <span aria-hidden="true" className="shrink-0 text-verde-900">{icon}</span> : null}
      <div className="min-w-0">
        <p className="text-auxiliar font-bold uppercase tracking-wide text-slate-600">{label}</p>
        <p className="text-etiqueta font-bold">{value}</p>
      </div>
    </div>
  );
}

/**
 * Ficha con banda sólida y pares etiqueta/valor (CAP-01, CAP-08).
 * `band="header"` (fase 04) coloca antetítulo y título dentro de la banda
 * verde, como en CAP-01; la acción queda bajo la banda.
 */
export function DataSheet({
  eyebrow,
  title,
  children,
  action,
  id,
  band = 'strip',
  icon,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  id?: string;
  band?: 'strip' | 'header';
  icon?: ReactNode;
}) {
  if (band === 'header') {
    return (
      <section aria-labelledby={id} className="overflow-hidden rounded-tarjeta border border-slate-200/80 bg-white shadow-tarjeta">
        <div className="bg-verde-900 px-6 py-5 text-white sm:px-8 lg:px-10">
          <p className="flex items-center gap-2 text-antetitulo font-bold uppercase text-plata">
            {icon ? <span aria-hidden="true">{icon}</span> : null}
            {eyebrow}
          </p>
          <h2 id={id} className="mt-1 text-seccion font-bold text-white lg:text-seccion-lg">
            {title}
          </h2>
        </div>
        {action ? <div className="flex flex-wrap justify-end gap-3 px-6 pt-5 sm:px-8 lg:px-10">{action}</div> : null}
        <dl className="grid px-6 pb-4 sm:px-8 lg:grid-cols-2 lg:gap-x-10 lg:px-10">{children}</dl>
      </section>
    );
  }
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-tarjeta border border-slate-200/80 bg-white shadow-tarjeta">
      <div className="h-2 bg-verde-900" aria-hidden="true" />
      <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-2 pt-6 sm:px-8 lg:px-10">
        <div>
          <p className="text-antetitulo font-bold uppercase text-verde-700">{eyebrow}</p>
          <h2 id={id} className="mt-1 text-seccion font-bold text-verde-950 lg:text-seccion-lg">
            {title}
          </h2>
        </div>
        {action}
      </div>
      <dl className="grid px-6 pb-4 sm:px-8 lg:grid-cols-2 lg:gap-x-10 lg:px-10">{children}</dl>
    </section>
  );
}

export function DataRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="border-b border-slate-200 py-5 last:border-b-0 lg:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
      <dt className="text-campo font-semibold text-verde-900">{label}</dt>
      <dd className="mt-1 break-words text-valor text-slate-700">{value}</dd>
    </div>
  );
}

/** Tarjeta de requisito (CAP-11). El tono «logro» se reserva a lo alcanzado (D-21). */
export function RequirementCard({
  icon,
  eyebrow,
  title,
  description,
  achieved = false,
  children,
}: {
  icon: ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  achieved?: boolean;
  children?: ReactNode;
}) {
  return (
    // Fase 06, ampliación correctiva 01 (V-01): por debajo de 400 px el
    // mosaico pasa encima del texto (como en StatCard) y las palabras largas
    // del título («Autoevaluaciones») pueden partirse: la tarjeta no rebasa
    // la vista desde 320 px.
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-4 min-[400px]:flex-row min-[400px]:gap-4 min-[400px]:p-5 ${
        achieved ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200/80 bg-superficie'
      }`}
    >
      <IconTile tint={achieved ? 'verde' : 'gris'} large>
        {icon}
      </IconTile>
      <div className="min-w-0 flex-1">
        {eyebrow ? <p className="text-antetitulo font-bold uppercase text-verde-700">{eyebrow}</p> : null}
        <p className="mt-1 hyphens-auto text-seccion font-bold text-verde-950 [overflow-wrap:anywhere] min-[400px]:hyphens-manual">{title}</p>
        {description ? <p className="mt-1 text-cuerpo text-slate-600">{description}</p> : null}
        {children}
      </div>
    </div>
  );
}

/** Tarjeta de opción seleccionable con área táctil completa (CAP-03). */
export function OptionCard({
  label,
  description,
  ...input
}: { label: string; description?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  return (
    <label className="flex min-h-[56px] cursor-pointer items-start gap-3 rounded-xl border-2 border-slate-200 bg-white p-4 transition hover:border-verde-200 has-[:checked]:border-verde-900 has-[:checked]:bg-verde-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-verde-700">
      <input {...input} className="mt-1 h-5 w-5 shrink-0 accent-verde-900 focus-visible:outline-none" />
      <span>
        <span className="block text-etiqueta font-semibold text-verde-950">{label}</span>
        {description ? <span className="mt-1 block text-auxiliar text-slate-600">{description}</span> : null}
      </span>
    </label>
  );
}
