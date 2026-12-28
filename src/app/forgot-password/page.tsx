'use client';

import { useState } from 'react';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useHidratado } from '@/lib/useHidratado';
import { getSiteUrl } from '@/lib/urls';
import { mensajeAuth } from '@/lib/auth-mensajes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Callout, Field } from '@/components/ui/Controls';
import { ErrorAlert } from '@/components/ui/States';
import { AuthCard, AuthLayout } from '@/components/ui/PublicShell';

/**
 * Recuperación de contraseña. Contrato vigente: resetPasswordForEmail con
 * redirectTo = `${getSiteUrl()}/reset-password`.
 */
export default function ForgotPasswordPage() {
  const hidratado = useHidratado();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Campo no controlado: conserva lo escrito antes de la hidratación.
    const email = String(new FormData(event.currentTarget).get('email') ?? '');
    setEmail(email);
    setError('');
    setLoading(true);

    try {
      const supabase = createClient();
      const siteUrl = getSiteUrl();

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${siteUrl}/reset-password`,
      });

      if (resetError) {
        setError(mensajeAuth(resetError.message, 'No fue posible enviar el correo.'));
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setError('Ocurrió un error inesperado. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Recuperación de contraseña"
          title="Revisa tu correo"
          icon={<MailCheck size={28} />}
          description={
            <p role="status">
              Si existe una cuenta asociada a <strong className="break-all text-verde-950">{email}</strong>, recibirás un
              enlace para restablecer tu contraseña.
            </p>
          }
        >
          <Callout eyebrow="Si no ves el correo">
            Revisa tu carpeta de correo no deseado o solicita otro enlace en unos minutos.
          </Callout>
          <ButtonLink href="/login" fullWidth className="mt-6" arrow="next">
            Volver al acceso
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthCard
        eyebrow="Instituto Politécnico Meriadock"
        title="Recuperar contraseña"
        description="Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña."
      >
        {error ? <ErrorAlert title="No se pudo enviar el enlace" message={error} /> : null}

        <form method="post" onSubmit={handleSubmit} className="space-y-6">
          <Field
            variant="underline"
            label="Correo electrónico"
            type="email"
            name="email"
            icon={<Mail size={18} />}
            autoComplete="email"
            inputMode="email"
            required
            disabled={loading}
          />
          <Button type="submit" fullWidth arrow={loading ? undefined : 'next'} disabled={!hidratado || loading} className="mt-2">
            {loading ? 'Enviando…' : 'Enviar enlace de recuperación'}
          </Button>
        </form>

        <ButtonLink href="/login" variant="outline" fullWidth icon={<ArrowLeft size={18} />} className="mt-4">
          Volver al acceso
        </ButtonLink>
      </AuthCard>
    </AuthLayout>
  );
}
