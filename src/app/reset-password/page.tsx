'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Link2Off, Lock, UserCheck, WifiOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { mensajeAuth } from '@/lib/auth-mensajes';
import { cerrarSesion, PARAMETRO_CIERRE_SIN_CONFIRMAR, type ResultadoCierre } from '@/lib/cerrar-sesion';
import {
  concluirRecuperacion,
  enlaceConError,
  identificadorDeSesion,
  olvidarRecuperacion,
  recordarRecuperacion,
  verificarEnlace,
  type EstadoEnlace,
} from '@/lib/recuperacion';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Callout, Field } from '@/components/ui/Controls';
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
 *
 * Fase 04 (ajuste de integración): tras cambiar la contraseña se muestra
 * la confirmación, se concluye la recuperación (su prueba ya no habilita
 * el formulario) y se cierra la sesión de recuperación con el tratamiento
 * comprobado de src/lib/cerrar-sesion.ts antes de volver al acceso. Sólo
 * se afirma el cierre que pudo comprobarse. Un cierre o un nuevo acceso en
 * otra pestaña invalida el estado de la página y obliga a verificar de
 * nuevo.
 */
/** Reintentos (y espera entre ellos) cuando la verificación contradice el
 * último cambio de sesión anunciado; agotados, prevalece la verificación. */
const REINTENTOS_DE_CONTRASTE = 8;
const ESPERA_DE_CONTRASTE_MS = 250;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cierre, setCierre] = useState<'cerrando' | ResultadoCierre | null>(null);
  const [linkState, setLinkState] = useState<'checking' | EstadoEnlace>('checking');
  const [intento, setIntento] = useState(0);
  // Se lee una sola vez, antes de que auth-js limpie la dirección.
  const conError = useRef<boolean | null>(null);
  const sesionRecuperada = useRef<string | null>(null);
  // Sesión con la que se resolvió la verificación y estado vigente, para
  // detectar cambios de sesión posteriores.
  const sesionVerificada = useRef<string | null>(null);
  const estado = useRef<'checking' | EstadoEnlace>('checking');
  // Mientras se concluye la recuperación, el cierre propio no invalida.
  const concluyendo = useRef(false);

  // Último cambio de sesión anunciado (en esta pestaña o desde otra) y
  // reintentos de verificación que ha motivado. El aviso de otra pestaña
  // puede llegar antes de que el almacenamiento compartido lo refleje (en
  // Firefox la cookie se propaga entre procesos de forma asíncrona): una
  // verificación que lo contradice se repite tras una breve espera.
  const ultimoEvento = useRef<{ tipo: 'SIGNED_IN' | 'SIGNED_OUT'; id: string | null } | null>(null);
  const reintentos = useRef(0);

  // Suscripción única a los eventos de Supabase Auth (también los que llegan
  // de otras pestañas), activa antes de la primera verificación.
  useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, session) => {
      if (evento === 'PASSWORD_RECOVERY' && session) {
        sesionRecuperada.current = identificadorDeSesion(session);
        recordarRecuperacion(session);
        // Si el aviso llega después de la verificación, prevalece.
        if (estado.current === 'sesion-ordinaria' && !concluyendo.current) {
          estado.current = 'recuperacion';
          sesionVerificada.current = sesionRecuperada.current;
          setLinkState('recuperacion');
        }
      }
      if (evento === 'SIGNED_OUT') {
        olvidarRecuperacion();
        sesionRecuperada.current = null;
      }
      if (concluyendo.current || (evento !== 'SIGNED_IN' && evento !== 'SIGNED_OUT')) return;
      const id = identificadorDeSesion(session);
      ultimoEvento.current = { tipo: evento, id };
      reintentos.current = 0;
      // La verificación en curso lo contrasta al terminar.
      if (estado.current === 'checking') return;
      // Cambio de sesión tras la verificación (p. ej. cierre o acceso en
      // otra pestaña): el estado mostrado ya no corresponde; se verifica
      // de nuevo y se descartan los datos escritos.
      if (evento === 'SIGNED_OUT' || id !== sesionVerificada.current) {
        estado.current = 'checking';
        setPassword('');
        setConfirmPassword('');
        setError('');
        setFieldErrors({});
        setLoading(false);
        setIntento((n) => n + 1);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    if (conError.current === null) conError.current = enlaceConError(window.location.href);
    let espera: ReturnType<typeof setTimeout> | undefined;
    estado.current = 'checking';
    setLinkState('checking');
    const supabase = createClient();
    verificarEnlace(supabase, {
      conError: Boolean(conError.current),
      eventoRecuperacion: () => sesionRecuperada.current,
    })
      .then(async (resultado) => {
        if (!active) return;
        let id: string | null = null;
        if (resultado === 'recuperacion' || resultado === 'sesion-ordinaria') {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!active) return;
          id = identificadorDeSesion(session);
        }
        // El resultado debe corresponder al último cambio de sesión
        // anunciado: tras un cierre, ninguna sesión; tras un acceso, esa
        // sesión. Si lo contradice (el aviso llegó durante la verificación
        // o antes que el almacenamiento), se verifica de nuevo.
        const ultimo = ultimoEvento.current;
        const conSesion = resultado === 'recuperacion' || resultado === 'sesion-ordinaria';
        const contradice =
          ultimo !== null &&
          !conError.current &&
          (resultado === 'invalido' || conSesion) &&
          (ultimo.tipo === 'SIGNED_OUT' ? conSesion : !conSesion || id !== ultimo.id);
        if (contradice && reintentos.current < REINTENTOS_DE_CONTRASTE) {
          reintentos.current += 1;
          espera = setTimeout(() => setIntento((n) => n + 1), ESPERA_DE_CONTRASTE_MS);
          return;
        }
        sesionVerificada.current = id;
        estado.current = resultado;
        setLinkState(resultado);
      })
      .catch(() => {
        if (!active) return;
        sesionVerificada.current = null;
        estado.current = 'fallo-transitorio';
        setLinkState('fallo-transitorio');
      });
    return () => {
      active = false;
      if (espera) clearTimeout(espera);
    };
  }, [intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  const cerrarRecuperacion = useCallback(async () => {
    setCierre('cerrando');
    const { resultado } = await cerrarSesion(createClient());
    setCierre(resultado);
  }, []);

  useEffect(() => {
    // Sólo se vuelve al acceso cuando la sesión de recuperación ya no está
    // guardada en este dispositivo.
    if (cierre !== 'cerrada' && cierre !== 'sin-confirmar') return;
    const destino = cierre === 'cerrada' ? '/login' : `/login?sesion=${PARAMETRO_CIERRE_SIN_CONFIRMAR}`;
    const timer = setTimeout(() => {
      router.push(destino);
      router.refresh();
    }, 2000);
    return () => clearTimeout(timer);
  }, [cierre, router]);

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

      // Contraseña cambiada: se concluye la recuperación y se cierra la
      // sesión con que se hizo.
      concluyendo.current = true;
      concluirRecuperacion(sesionVerificada.current);
      sesionRecuperada.current = null;
      setSuccess(true);
      await cerrarRecuperacion();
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
    const enCurso = cierre === 'cerrando' || cierre === null;
    return (
      <AuthLayout>
        <AuthCard
          eyebrow="Restablecimiento de contraseña"
          title="Contraseña actualizada"
          icon={<CheckCircle2 size={28} />}
          description={
            <div role="status" aria-live="polite" className="space-y-3">
              <p>Tu contraseña se restableció correctamente.</p>
              {enCurso ? <p>Cerrando la sesión de recuperación…</p> : null}
              {cierre === 'cerrada' ? (
                <p>La sesión de recuperación se cerró. En unos segundos volverás a la página de acceso.</p>
              ) : null}
              {cierre === 'sin-confirmar' ? (
                <p>
                  La sesión de recuperación se cerró en este dispositivo, pero el servicio no confirmó el cierre. En
                  unos segundos volverás a la página de acceso.
                </p>
              ) : null}
            </div>
          }
        >
          {cierre === 'vigente' ? (
            <div className="space-y-4">
              <div role="alert">
                <Callout eyebrow="La sesión de recuperación sigue abierta" tone="warning" icon={<AlertTriangle size={16} />}>
                  No fue posible cerrar la sesión de recuperación en este dispositivo. Revisa tu conexión e inténtalo
                  de nuevo en un momento. Tu nueva contraseña ya está guardada.
                </Callout>
              </div>
              <Button fullWidth onClick={cerrarRecuperacion} arrow="next">
                Cerrar la sesión de recuperación
              </Button>
            </div>
          ) : enCurso ? null : (
            <ButtonLink
              href={cierre === 'sin-confirmar' ? `/login?sesion=${PARAMETRO_CIERRE_SIN_CONFIRMAR}` : '/login'}
              fullWidth
              arrow="next"
            >
              Ir al acceso
            </ButtonLink>
          )}
        </AuthCard>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthCard
        eyebrow="Instituto Politécnico Meriadock"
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
