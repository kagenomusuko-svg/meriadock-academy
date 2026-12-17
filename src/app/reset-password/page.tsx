'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Link2Off, Lock, UserCheck, WifiOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { mensajeAuth } from '@/lib/auth-mensajes';
import {
  enlaceConError,
  identificadorDeSesion,
  olvidarRecuperacion,
  recordarRecuperacion,
  verificarEnlace,
  type EstadoEnlace,
} from '@/lib/recuperacion';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Controls';
import { ErrorAlert, Loading } from '@/components/ui/States';
import { AuthCard, AuthLayout } from '@/components/ui/PublicShell';

/**
 * Restablecimiento de contraseña. Contrato vigente: el enlace de Supabase
 * abre una sesión de recuperación y updateUser({ password }) cambia la
 * contraseña; después se regresa al acceso.
 *
 * Ampliación correctiva 01: el formulario sólo se ofrece a una sesión
 * obtenida mediante el enlace de recuperación (src/lib/recuperacion.ts).
 * Una sesión ordinaria, un enlace inválido o expirado y un fallo de
 * comunicación se presentan por separado.
 */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [linkState, setLinkState] = useState<'checking' | EstadoEnlace>('checking');
  const [intento, setIntento] = useState(0);
  // Se lee una sola vez, antes de que auth-js limpie la dirección.
  const conError = useRef<boolean | null>(null);
  const sesionRecuperada = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    if (conError.current === null) conError.current = enlaceConError(window.location.href);
    setLinkState('checking');
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === 'PASSWORD_RECOVERY' && session) {
        sesionRecuperada.current = identificadorDeSesion(session);
        recordarRecuperacion(session);
        // Si el aviso llega después de la verificación, prevalece.
        if (active) setLinkState((previo) => (previo === 'sesion-ordinaria' ? 'recuperacion' : previo));
      }
      if (evento === 'SIGNED_OUT') olvidarRecuperacion();
    });
    verificarEnlace(supabase, {
      conError: Boolean(conError.current),
      eventoRecuperacion: () => sesionRecuperada.current,
    })
      .then((estado) => {
        if (active) setLinkState(estado);
      })
      .catch(() => {
        if (active) setLinkState('fallo-transitorio');
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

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

      olvidarRecuperacion();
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

  if (linkState === 'invalido') {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="Enlace no válido"
          icon={<Link2Off size={28} />}
          description={
            <p>
              Este enlace de recuperación no es válido o ha expirado. Los enlaces sólo pueden usarse una vez y en el
              mismo navegador en que se solicitaron.
            </p>
          }
        >
          <ButtonLink href="/forgot-password" fullWidth arrow="next">
            Solicitar un nuevo enlace
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  if (linkState === 'fallo-transitorio') {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="No se pudo verificar el enlace"
          icon={<WifiOff size={28} />}
          description={
            <p role="status">
              No fue posible comunicarse con el servicio de cuentas. Revisa tu conexión e inténtalo de nuevo. Si el
              problema continúa, solicita un nuevo enlace.
            </p>
          }
        >
          <Button fullWidth onClick={reintentar} arrow="next">
            Reintentar
          </Button>
          <ButtonLink href="/forgot-password" variant="outline" fullWidth className="mt-4">
            Solicitar un nuevo enlace
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  if (linkState === 'fallo-en-canje') {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="No se pudo validar el enlace"
          icon={<WifiOff size={28} />}
          description={
            <p role="status">
              No fue posible comunicarse con el servicio de cuentas para validar el enlace. Por seguridad, este enlace
              ya no puede usarse en este navegador: revisa tu conexión y solicita uno nuevo.
            </p>
          }
        >
          <ButtonLink href="/forgot-password" fullWidth arrow="next">
            Solicitar un nuevo enlace
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  if (linkState === 'sesion-ordinaria') {
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="Esta página requiere un enlace de recuperación"
          icon={<UserCheck size={28} />}
          description={
            <p>
              Tu sesión está iniciada, pero no se abrió con un enlace de recuperación vigente. Para restablecer tu
              contraseña, solicita un enlace y ábrelo desde tu correo.
            </p>
          }
        >
          <ButtonLink href="/forgot-password" fullWidth arrow="next">
            Solicitar un enlace
          </ButtonLink>
          <ButtonLink href="/dashboard" variant="outline" fullWidth className="mt-4">
            Ir al resumen académico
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

        <form method="post" onSubmit={handleSubmit} className="space-y-6">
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
