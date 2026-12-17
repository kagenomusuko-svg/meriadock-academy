'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle2, Link2Off, Lock } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { mensajeAuth } from '@/lib/auth-mensajes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Controls';
import { ErrorAlert, Loading } from '@/components/ui/States';
import { AuthCard, AuthLayout } from '@/components/ui/PublicShell';

/**
 * Restablecimiento de contraseña. Contrato vigente: el enlace de Supabase
 * abre una sesión de recuperación; sin usuario, el enlace no es válido;
 * con usuario, updateUser({ password }) y regreso al acceso.
 */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [linkState, setLinkState] = useState<'checking' | 'valid' | 'invalid'>('checking');

  useEffect(() => {
    let active = true;
    const checkLink = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (active) setLinkState(user ? 'valid' : 'invalid');
    };
    checkLink();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => router.push('/login'), 2000);
    return () => clearTimeout(timer);
  }, [success, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);

    if (password !== confirmPassword) {
      setFieldErrors({ confirm: 'Las contraseñas no coinciden.' });
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setFieldErrors({ password: 'La contraseña debe tener al menos 6 caracteres.' });
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        setError(mensajeAuth(updateError.message, 'No fue posible cambiar la contraseña.'));
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch {
      setError('Ocurrió un error inesperado. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  if (linkState === 'checking') {
    return (
      <AuthLayout>
        <div className="rounded-2xl bg-white shadow-flotante">
          <Loading label="Verificando el enlace…" />
        </div>
      </AuthLayout>
    );
  }

  if (linkState === 'invalid') {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="Enlace no válido"
          icon={<Link2Off size={28} />}
          description="Este enlace de recuperación no es válido o ha expirado."
        >
          <ButtonLink href="/forgot-password" fullWidth arrow="next">
            Solicitar un nuevo enlace
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  if (success) {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="Contraseña actualizada"
          icon={<CheckCircle2 size={28} />}
          description={
            <p role="status">
              Tu contraseña se restableció correctamente. En unos segundos volverás a la página de acceso.
            </p>
          }
        >
          <ButtonLink href="/login" fullWidth arrow="next">
            Ir al acceso
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthCard
        eyebrow="Academia Meriadock"
        title="Restablecer contraseña"
        description="Escribe tu nueva contraseña y confírmala."
      >
        {error ? <ErrorAlert title="No se pudo cambiar la contraseña" message={error} /> : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Field
            variant="underline"
            label="Nueva contraseña"
            type="password"
            name="password"
            icon={<Lock size={18} />}
            hint="Al menos 6 caracteres."
            error={fieldErrors.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            required
            disabled={loading}
          />
          <Field
            variant="underline"
            label="Confirmar contraseña"
            type="password"
            name="confirm_password"
            icon={<Lock size={18} />}
            error={fieldErrors.confirm}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
            disabled={loading}
          />
          <Button type="submit" fullWidth arrow={loading ? undefined : 'next'} disabled={loading} className="mt-2">
            {loading ? 'Actualizando…' : 'Restablecer contraseña'}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
