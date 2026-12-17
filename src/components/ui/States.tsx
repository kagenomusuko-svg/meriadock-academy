import type { ReactNode } from 'react';
import { AlertCircle, FolderOpen, X } from 'lucide-react';

/** Estado de carga común (fase 02, punto 10). */
export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center px-6 py-16">
      <div className="flex flex-col items-center gap-4">
        <span
          aria-hidden="true"
          className="h-12 w-12 animate-spin rounded-full border-4 border-verde-100 border-t-verde-900"
        />
        <p className="text-cuerpo text-slate-600">{label}</p>
      </div>
    </div>
  );
}

/**
 * Estado vacío (CAP-09, CAP-12): ícono en mosaico, texto centrado.
 * `dashed` reproduce la caja de borde discontinuo de CAP-09.
 */
export function EmptyState({
  title,
  description,
  icon,
  dashed = false,
  children,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  dashed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 py-10 text-center ${
        dashed ? 'rounded-2xl border border-dashed border-slate-300 bg-superficie' : ''
      }`}
    >
      <span
        aria-hidden="true"
        className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900 [&>svg]:h-7 [&>svg]:w-7"
      >
        {icon ?? <FolderOpen />}
      </span>
      <p className="text-etiqueta font-semibold text-verde-950 lg:text-etiqueta-lg">{title}</p>
      {description ? <p className="mt-2 max-w-md text-cuerpo text-slate-600">{description}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

/** Aviso de error: semántico, con ícono y texto (D-21). */
export function ErrorAlert({
  title = 'Ocurrió un error',
  message,
  onClose,
}: {
  title?: string;
  message: string;
  onClose?: () => void;
}) {
  return (
    <div role="alert" className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-red-700" size={20} />
        <div className="flex-1">
          <p className="text-etiqueta font-semibold text-red-900">{title}</p>
          <p className="mt-1 text-cuerpo text-red-800">{message}</p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso"
            className="inline-flex h-11 w-11 items-center justify-center rounded-boton text-red-700 hover:bg-red-100"
          >
            <X aria-hidden="true" size={18} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
