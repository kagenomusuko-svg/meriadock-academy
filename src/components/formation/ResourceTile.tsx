import Link from 'next/link';
import { BookOpen, Calculator, ClipboardCheck, FileText, Lightbulb, LockKeyhole, PencilLine } from 'lucide-react';
import type { GitHubContentKind } from '@/lib/content/github';
import { ETIQUETA_DE_TIPO } from '@/lib/formation/presentacion';

/**
 * Tarjeta de recurso (fase 05, R-27): derivada de los mosaicos de dato y del
 * indicador (CAP-02, CAP-07). El tipo se distingue por ícono y etiqueta,
 * no sólo por color (F-ACA-02); se suprimen los colores ajenos a la
 * identidad (§3.15 de la correspondencia visual).
 */
const ICONOS: Record<GitHubContentKind, typeof FileText> = {
  content: FileText,
  reading: BookOpen,
  activity: PencilLine,
  private_tool: LockKeyhole,
  practice: Calculator,
  assessment: ClipboardCheck,
  supplemental: Lightbulb,
};

const TINTES: Record<GitHubContentKind, string> = {
  content: 'bg-verde-100 text-verde-900',
  reading: 'bg-tinte-verde text-verde-900',
  activity: 'bg-tinte-gris text-verde-900',
  private_tool: 'bg-plata/40 text-verde-950',
  practice: 'bg-tinte-verde text-verde-900',
  assessment: 'bg-verde-900 text-white',
  supplemental: 'bg-verde-100 text-verde-900',
};

export function ResourceTile({
  title,
  kind,
  href,
  subtitle,
  detail,
}: {
  title: string;
  kind: GitHubContentKind;
  href: string;
  /** Etiqueta del tipo; por omisión, la vigente del tipo de recurso. */
  subtitle?: string;
  /** Dato adicional comprobado (p. ej., criterio de la autoevaluación). */
  detail?: string;
}) {
  const Icono = ICONOS[kind];
  return (
    <Link
      href={href}
      className="group flex h-full min-h-[96px] items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-tarjeta transition hover:border-verde-200 hover:bg-superficie lg:p-5"
    >
      <span aria-hidden="true" className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TINTES[kind]}`}>
        <Icono size={22} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-antetitulo font-bold uppercase text-verde-700">{subtitle ?? ETIQUETA_DE_TIPO[kind]}</span>
        <span className="mt-1 block text-etiqueta font-semibold text-verde-950 [overflow-wrap:anywhere] group-hover:underline group-hover:underline-offset-4 lg:text-etiqueta-lg">
          {title}
        </span>
        {detail ? <span className="mt-1 block text-auxiliar text-slate-600">{detail}</span> : null}
      </span>
    </Link>
  );
}
