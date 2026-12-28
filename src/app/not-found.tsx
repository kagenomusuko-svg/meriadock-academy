import type { Metadata } from 'next';
import { Compass, GraduationCap, Home } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { AuthCard, AuthLayout } from '@/components/ui/PublicShell';

export const metadata: Metadata = {
  title: 'Página no encontrada · Instituto Politécnico Meriadock',
};

/**
 * Página no encontrada (fase 06, ampliación correctiva 01, V-03): en
 * español, con el sistema visual institucional, región principal, un único
 * h1 y navegación de retorno. Sustituye a la página predeterminada de
 * Next.js, también cuando una ruta llama a notFound().
 */
export default function PaginaNoEncontrada() {
  return (
    <AuthLayout>
      <AuthCard
        eyebrow="Error 404"
        title="Página no encontrada"
        icon={<Compass size={28} />}
        description="La dirección no corresponde a ninguna página del Instituto Politécnico Meriadock. Revisa el enlace o continúa desde la portada."
      >
        <nav aria-label="Navegación de retorno" className="mt-6 grid gap-3">
          <ButtonLink href="/" fullWidth icon={<Home size={18} />}>
            Ir a la portada
          </ButtonLink>
          <ButtonLink href="/formacion" variant="outline" fullWidth icon={<GraduationCap size={18} />}>
            Ir a Formación
          </ButtonLink>
        </nav>
      </AuthCard>
    </AuthLayout>
  );
}
