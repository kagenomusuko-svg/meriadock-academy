'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

/** Botón-pestaña sobre la tarjeta de identidad (CAP-09; D-20). */
export function TabButton({
  children,
  icon,
  active = false,
  onClick,
  controls,
}: {
  children: ReactNode;
  icon?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  controls?: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={controls}
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-boton border px-4 text-etiqueta font-semibold transition ${
        active
          ? 'border-white bg-white text-verde-900'
          : 'border-white/25 bg-white/5 text-white hover:bg-white/10'
      }`}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </button>
  );
}

/**
 * Campo de formulario con ícono, 48 px de alto (CAP-06; F-A11Y-03).
 * - `box`: borde rectangular completo (catálogo, formularios del portal).
 * - `underline`: línea inferior de la pantalla de acceso de la referencia;
 *   al recibir el foco la línea se engrosa y cambia a verde-900.
 */
export function Field({
  label,
  icon,
  hint,
  error,
  id,
  variant = 'box',
  ...input
}: {
  label: string;
  icon?: ReactNode;
  hint?: string;
  error?: string;
  variant?: 'box' | 'underline';
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = [hint ? `${inputId}-hint` : '', error ? `${inputId}-error` : ''].filter(Boolean).join(' ');
  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-campo font-semibold text-verde-900">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-500">
            {icon}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`h-12 w-full text-valor text-slate-800 placeholder:text-slate-500 focus:outline-none ${
            variant === 'underline'
              ? `rounded-t-md border-0 border-b-2 bg-superficie focus:border-verde-900 focus:bg-white focus:shadow-[0_2px_0_0_#1E4C45] ${
                  error ? 'border-red-700' : 'border-slate-400'
                }`
              : `rounded-boton border bg-white focus:border-verde-900 focus:ring-2 focus:ring-verde-700/30 ${
                  error ? 'border-red-600' : 'border-slate-300'
                }`
          } ${icon ? 'pl-12 pr-4' : 'px-4'}`}
          {...input}
        />
      </div>
      {hint ? (
        <p id={`${inputId}-hint`} className="mt-1 text-auxiliar text-slate-600">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="mt-1 text-auxiliar text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Píldora de estado (D-21): neutra para estados operativos; «logro» sólo
 * para logros alcanzados. Siempre con texto e ícono, nunca sólo color.
 */
export function StatusPill({
  children,
  tone = 'neutral',
  icon,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'achievement' | 'onIdentity';
  icon?: ReactNode;
}) {
  const tones = {
    neutral: 'border-slate-300 bg-white text-slate-700',
    achievement: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    onIdentity: 'border-white/30 bg-white/90 text-verde-950',
  } as const;
  return (
    <span className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-4 text-etiqueta font-semibold ${tones[tone]}`}>
      <span aria-hidden="true">{icon ?? (tone === 'achievement' ? <CheckCircle2 size={16} /> : <Info size={16} />)}</span>
      {children}
    </span>
  );
}

/** Aviso destacado (CAP-12). */
export function Callout({
  eyebrow,
  children,
  icon,
  tone = 'info',
}: {
  eyebrow: string;
  children: ReactNode;
  icon?: ReactNode;
  tone?: 'info' | 'warning';
}) {
  const box = tone === 'warning' ? 'border-amber-200 bg-amber-50' : 'border-verde-200 bg-verde-50';
  const head = tone === 'warning' ? 'text-amber-800' : 'text-verde-700';
  return (
    <div className={`rounded-2xl border p-5 sm:p-6 ${box}`}>
      <p className={`flex items-center gap-2 text-antetitulo font-bold uppercase ${head}`}>
        <span aria-hidden="true">{icon ?? <AlertCircle size={16} />}</span>
        {eyebrow}
      </p>
      <div className="mt-2 text-cuerpo text-slate-700">{children}</div>
    </div>
  );
}
