import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Callout } from '@/components/ui/Controls';

/**
 * Aviso del resumen académico tras un alta con sesión iniciada (fase 04,
 * ajuste de integración de redirecciones). Sólo se afirma «Cuenta creada»
 * porque el alta devolvió sesión; si la actualización del perfil no pudo
 * comprobarse, se indica y se ofrece «Mi perfil».
 */
export function AvisoAlta({ perfilPendiente }: { perfilPendiente: boolean }) {
  return (
    <div role="status">
      <Callout eyebrow="Cuenta creada" icon={<CheckCircle2 size={16} />} tone={perfilPendiente ? 'warning' : 'info'}>
        <p>Tu cuenta quedó registrada y la sesión se inició.</p>
        {perfilPendiente ? (
          <p className="mt-2">
            No fue posible confirmar que tu nombre se guardara en el perfil. Revísalo en{' '}
            <Link href="/profile" className="font-semibold text-verde-900 underline underline-offset-4">
              Mi perfil
            </Link>
            .
          </p>
        ) : null}
      </Callout>
    </div>
  );
}
