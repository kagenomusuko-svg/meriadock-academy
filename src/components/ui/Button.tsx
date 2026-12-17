import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

/**
 * Botones del sistema visual (§5.5; CAP-02, CAP-06).
 * - primary: sólido verde-900 sobre fondo claro.
 * - light: blanco con texto verde-900, sobre superficie de identidad.
 * - outline: delineado verde-900 sobre fondo claro.
 * - outlineLight: delineado translúcido sobre superficie de identidad.
 * - link: enlace con flecha (plata sobre identidad o verde sobre claro).
 */
export type ButtonVariant = 'primary' | 'light' | 'outline' | 'outlineLight' | 'link' | 'linkLight';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

const variants: Record<ButtonVariant, string> = {
  primary: 'h-12 rounded-boton bg-verde-900 px-6 text-cuerpo text-white shadow-boton hover:bg-verde-950',
  light: 'h-12 rounded-boton bg-white px-6 text-cuerpo text-verde-900 shadow-boton hover:bg-verde-50',
  outline:
    'h-12 rounded-boton border-2 border-verde-900 bg-white px-6 text-cuerpo text-verde-900 hover:bg-verde-50',
  outlineLight:
    'h-12 rounded-boton border border-white/25 bg-white/5 px-5 text-cuerpo text-white hover:bg-white/10',
  link: 'min-h-[44px] px-1 text-cuerpo text-verde-700 underline-offset-4 hover:underline',
  linkLight: 'min-h-[44px] px-1 text-cuerpo text-plata underline-offset-4 hover:text-white hover:underline',
};

export function buttonClasses(variant: ButtonVariant = 'primary', fullWidth = false, extra = '') {
  return [base, variants[variant], fullWidth ? 'w-full' : '', extra].filter(Boolean).join(' ');
}

type Common = {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  icon?: ReactNode;
  /** Flecha final: «next» (→) o «external» (↗). */
  arrow?: 'next' | 'external';
  children: ReactNode;
};

function Content({ icon, arrow, children }: Pick<Common, 'icon' | 'arrow' | 'children'>) {
  return (
    <>
      {icon ? <span aria-hidden="true" className="shrink-0">{icon}</span> : null}
      <span>{children}</span>
      {arrow === 'next' ? <ArrowRight aria-hidden="true" size={18} className="shrink-0" /> : null}
      {arrow === 'external' ? <ArrowUpRight aria-hidden="true" size={18} className="shrink-0" /> : null}
    </>
  );
}

export function Button({
  variant = 'primary',
  fullWidth,
  icon,
  arrow,
  children,
  className = '',
  type = 'button',
  ...rest
}: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClasses(variant, fullWidth, className)} {...rest}>
      <Content icon={icon} arrow={arrow}>{children}</Content>
    </button>
  );
}

export function ButtonLink({
  href,
  variant = 'primary',
  fullWidth,
  icon,
  arrow,
  children,
  className = '',
  ...rest
}: Common & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  return (
    <Link href={href} className={buttonClasses(variant, fullWidth, className)} {...rest}>
      <Content icon={icon} arrow={arrow}>{children}</Content>
    </Link>
  );
}

/** Botón cuadrado de ícono (hamburguesa, cerrar). Requiere etiqueta accesible. */
export function IconButton({
  label,
  children,
  className = '',
  type = 'button',
  ...rest
}: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      aria-label={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-hamburguesa border border-slate-200 bg-white text-verde-900 shadow-boton transition hover:bg-verde-50 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
