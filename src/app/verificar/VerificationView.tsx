import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { AuthLayout } from '@/components/ui/PublicShell';

/**
 * Presentación pública de la verificación de certificados (R-30; D-12).
 * Sólo presenta: cada ruta conserva su consulta a verify_certificate, sus
 * campos y sus textos.
 */
export function VerificationCard({
  title,
  description,
  status,
  statusLabel,
  children,
}: {
  title: string;
  description?: string;
  /** valid: vigente · revoked: revocado · invalid: no corresponde · unavailable: la consulta falló (O-03-04). */
  status: EstadoDeVerificacion;
  /** Texto del distintivo de estado; conserva el texto de cada ruta. */
  statusLabel: string;
  children?: ReactNode;
}) {
  return (
    <AuthLayout wide>
      <section aria-labelledby="titulo-pagina" className="overflow-hidden rounded-2xl bg-white shadow-flotante">
        <header className="px-6 pb-6 pt-8 text-center sm:px-10">
          <span
            aria-hidden="true"
            className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-verde-100 text-verde-900"
          >
            <ShieldCheck size={28} />
          </span>
          <p className="text-antetitulo font-bold uppercase text-verde-700">Centro Multidisciplinario Meriadock</p>
          <h1 id="titulo-pagina" className="mt-2 text-titulo font-extrabold text-verde-950 sm:text-[2.25rem] sm:leading-[2.75rem]">
            {title}
          </h1>
          {description ? <p className="mx-auto mt-3 max-w-lg text-cuerpo text-slate-600">{description}</p> : null}
          <div className="mt-5 flex justify-center">
            <VerificationStatus status={status} label={statusLabel} />
          </div>
        </header>
        {children}
      </section>
    </AuthLayout>
  );
}

type EstadoDeVerificacion = 'valid' | 'revoked' | 'invalid' | 'unavailable';

function VerificationStatus({ status, label }: { status: EstadoDeVerificacion; label: string }) {
  if (status === 'unavailable') {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 text-etiqueta font-semibold text-slate-700">
        <AlertTriangle aria-hidden="true" size={18} />
        {label}
      </span>
    );
  }
  if (status === 'valid') {
    return (
      <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 text-etiqueta font-semibold text-emerald-800">
        <CheckCircle2 aria-hidden="true" size={18} />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 text-etiqueta font-semibold text-red-800">
      <XCircle aria-hidden="true" size={18} />
      {label}
    </span>
  );
}

export function VerificationData({ children }: { children: ReactNode }) {
  return <dl className="border-t border-slate-200 px-6 sm:px-10">{children}</dl>;
}

export function VerificationRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-slate-200 py-5 last:border-b-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-campo font-semibold text-verde-900">{label}</dt>
      <dd className="break-words text-valor text-slate-800">{children}</dd>
    </div>
  );
}

export function VerificationNote({ children }: { children: ReactNode }) {
  return <p className="border-t border-slate-200 bg-superficie px-6 py-5 text-auxiliar text-slate-600 sm:px-10">{children}</p>;
}
