'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lock, LogIn, Mail, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useHidratado } from '@/lib/useHidratado';
import { mensajeAuth } from '@/lib/auth-mensajes';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Field } from '@/components/ui/Controls';
import { ErrorAlert } from '@/components/ui/States';

/**
 * Registro (CAP-03; D-04). Conserva el contrato vigente: signUp con
 * first_name y last_name en los metadatos y actualización posterior de
 * user_profiles. Sólo recoge los datos que el registro vigente requiere.
 */
export function RegisterForm() {
  const router = useRouter();
  const hidratado = useHidratado();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Campos no controlados: conservan lo escrito o autocompletado antes de
    // la hidratación.
    const datos = new FormData(event.currentTarget);
    const firstName = String(datos.get('first_name') ?? '');
    const lastName = String(datos.get('last_name') ?? '');
    const email = String(datos.get('email') ?? '');
    const password = String(datos.get('password') ?? '');
    const confirmPassword = String(datos.get('confirm_password') ?? '');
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
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (signUpError) {
        setError(mensajeAuth(signUpError.message, 'No fue posible crear la cuenta.'));
        setLoading(false);
        return;
      }

      // Resultado comprobado del alta (ampliación correctiva 01). Según
      // auth-js 2.112.3 (documentación de signUp):
      // - con «Confirm email» activo se devuelve el usuario sin sesión;
      // - sin confirmación se devuelven usuario y sesión;
      // - si el correo ya existe y la confirmación está activa, puede
      //   devolverse un usuario ofuscado sin error.
      // Por eso «Cuenta creada» sólo se afirma cuando hay sesión.
      let perfil: 'guardado' | 'sin-confirmar' = 'sin-confirmar';
      if (data.user) {
        // Contrato vigente: actualizar user_profiles por user_id. Se pide el
        // número de filas afectadas para no suponer que se guardó.
        const { error: perfilError, count } = await supabase
          .from('user_profiles')
          .update(
            {
              first_name: firstName,
              last_name: lastName,
            },
            { count: 'exact' },
          )
          .eq('user_id', data.user.id);
        if (!perfilError && (count ?? 0) > 0) perfil = 'guardado';
      }

      if (data.session) {
        // Cuenta activa con sesión iniciada: se entra al resumen académico
        // sin volver a pedir las credenciales (fase 04, ajuste de
        // integración). Si no se comprobó la actualización del perfil, el
        // resumen lo indica con acceso a «Mi perfil».
        router.push(perfil === 'guardado' ? '/dashboard?registro=1' : '/dashboard?registro=1&perfil=pendiente');
      } else {
        // Sin sesión: no se afirma que la cuenta exista ni que el perfil se
        // haya guardado; depende de la confirmación por correo.
        router.push('/login?registro=confirmar');
      }
    } catch {
      setError('Ocurrió un error inesperado. Inténtalo de nuevo.');
      setLoading(false);
    }
  };

  return (
    <>
      {error ? <ErrorAlert title="No se pudo crear la cuenta" message={error} /> : null}

      <form method="post" onSubmit={handleRegister} className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            variant="underline"
            label="Nombre"
            name="first_name"
            icon={<User size={18} />}
            autoComplete="given-name"
            required
            disabled={loading}
          />
          <Field
            variant="underline"
            label="Apellido"
            name="last_name"
            icon={<User size={18} />}
            autoComplete="family-name"
            required
            disabled={loading}
          />
        </div>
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
          hint="Al menos 6 caracteres."
          error={fieldErrors.password}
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
          autoComplete="new-password"
          required
          disabled={loading}
        />

        <Button type="submit" fullWidth arrow={loading ? undefined : 'next'} disabled={!hidratado || loading} className="mt-2">
          {loading ? 'Creando cuenta…' : 'Crear cuenta'}
        </Button>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-6 text-center">
        <p className="text-cuerpo text-slate-600">¿Ya tienes cuenta?</p>
        <ButtonLink href="/login" variant="outline" fullWidth icon={<LogIn size={18} />} className="mt-3">
          Iniciar sesión
        </ButtonLink>
      </div>
    </>
  );
}
