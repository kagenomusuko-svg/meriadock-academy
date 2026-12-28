'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Mail, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useHidratado } from '@/lib/useHidratado';
import { PARAMETRO_CIERRE_SIN_CONFIRMAR } from '@/lib/cerrar-sesion';
import { mensajeAuth } from '@/lib/auth-mensajes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Callout, Field } from '@/components/ui/Controls';
import { ErrorAlert } from '@/components/ui/States';
import { AuthCard } from '@/components/ui/PublicShell';

/**
 * Acceso (CAP-06; D-04). Conserva el contrato vigente:
 * signInWithPassword con correo y contraseña → /dashboard.
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registro = searchParams?.get('registro');
  const registered = registro === '1';
  const registroPorConfirmar = registro === 'confirmar';
  const perfilPendiente = searchParams?.get('perfil') === 'pendiente';
  const cierreSinConfirmar = searchParams?.get('sesion') === PARAMETRO_CIERRE_SIN_CONFIRMAR;
  const hidratado = useHidratado();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Campos no controlados: conservan lo escrito o autocompletado antes de
    // la hidratación.
    const datos = new FormData(event.currentTarget);
    const email = String(datos.get('email') ?? '');
    const password = String(datos.get('password') ?? '');
    setError('');
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        setError(mensajeAuth(signInError.message, 'No fue posible iniciar sesión.'));
        setLoading(false);
        return;
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Ocurrió un error inesperado. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  return (
    <AuthCard
      eyebrow="Instituto Politécnico Meriadock"
      title="Acceso al portal"
      description="Ingresa con tu correo electrónico y tu contraseña para consultar tus programas, sesiones y avance."
    >
      {cierreSinConfirmar ? (
        <div className="mb-6" role="status">
          <Callout eyebrow="Sesión cerrada en este dispositivo" tone="warning">
            El servidor no confirmó el cierre de la sesión. Si usas un equipo compartido, inicia sesión de nuevo y
            ciérrala cuando tengas conexión.
          </Callout>
        </div>
      ) : null}

      {registered ? (
        <div className="mb-6">
          <Callout eyebrow="Cuenta creada" icon={<CheckCircle2 size={16} />}>
            Tu cuenta quedó registrada y la sesión se inició.
            {perfilPendiente
              ? ' No fue posible confirmar que tu nombre se guardara en el perfil; revísalo en «Mi perfil».'
              : null}
          </Callout>
        </div>
      ) : null}

      {registroPorConfirmar ? (
        <div className="mb-6" role="status">
          <Callout eyebrow="Solicitud de registro recibida">
            Si el correo no estaba registrado, recibirás un mensaje para confirmar tu cuenta. Confírmala antes de
            iniciar sesión.
          </Callout>
        </div>
      ) : null}

      {error ? <ErrorAlert title="No se pudo iniciar sesión" message={error} /> : null}

      <form method="post" onSubmit={handleLogin} className="space-y-6">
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
        <Field
          variant="underline"
          label="Contraseña"
          type="password"
          name="password"
          icon={<Lock size={18} />}
          autoComplete="current-password"
          required
          disabled={loading}
        />

        <Button type="submit" fullWidth arrow={loading ? undefined : 'next'} disabled={!hidratado || loading} className="mt-2">
          {loading ? 'Verificando…' : 'Entrar al portal'}
        </Button>
      </form>

      <div className="mt-4 space-y-3">
        <ButtonLink href="/register" variant="outline" fullWidth icon={<UserPlus size={18} />}>
          Crear cuenta
        </ButtonLink>
        <ButtonLink href="/forgot-password" variant="outline" fullWidth icon={<KeyRound size={18} />}>
          Recuperar contraseña
        </ButtonLink>
      </div>
    </AuthCard>
  );
}
