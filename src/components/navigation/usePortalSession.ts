'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { getMyRoles } from '@/lib/authorization';
import { cerrarSesion, type ResultadoCierre } from '@/lib/cerrar-sesion';
import { EVENTO_PERFIL_ACTUALIZADO } from '@/lib/eventos-portal';

export interface PortalSession {
  /** `false` mientras no se ha consultado la sesión. */
  checked: boolean;
  authenticated: boolean;
  displayName: string | null;
  email: string | null;
  initials: string;
  isAdmin: boolean;
}

const EMPTY: PortalSession = {
  checked: false,
  authenticated: false,
  displayName: null,
  email: null,
  initials: '',
  isAdmin: false,
};

export function initialsFrom(name: string | null, email: string | null): string {
  const source = (name ?? '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0][0];
    return letters.toLocaleUpperCase('es-MX');
  }
  return (email ?? '?')[0].toLocaleUpperCase('es-MX');
}

/**
 * Sesión del portal para el marco de navegación: identidad de la cuenta
 * (sólo para su titular) y rol de administración del sistema. Sólo lee;
 * no altera la autenticación ni la autorización existentes.
 *
 * Fase 03 (revisión de concurrencia):
 * - cada consulta lleva un número de generación; una respuesta que llega
 *   después de otra más reciente, o después de cerrar sesión, se descarta;
 * - al cerrar sesión (o al recibir SIGNED_OUT) el estado se limpia de
 *   inmediato y se invalidan las consultas en curso;
 * - los eventos de Supabase Auth se atienden fuera de la devolución de
 *   llamada de onAuthStateChange, para no bloquear el candado de auth-js;
 * - un fallo de red conserva el estado previo; un fallo al leer los roles
 *   deja el acceso de administración oculto (falla cerrado).
 * - signOut devuelve el resultado comprobado del cierre (cerrar-sesion.ts).
 * - Fase 04: al anunciarse la actualización del perfil
 *   (eventos-portal.ts) se vuelve a leer la identidad mostrada.
 */
export function usePortalSession() {
  const [session, setSession] = useState<PortalSession>(EMPTY);
  const generation = useRef(0);
  const mounted = useRef(true);

  const clear = useCallback(() => {
    generation.current += 1;
    if (mounted.current) setSession({ ...EMPTY, checked: true });
  }, []);

  const load = useCallback(async () => {
    const current = ++generation.current;
    const stale = () => !mounted.current || current !== generation.current;

    try {
      const supabase = createClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (stale()) return;

      if (!user) {
        if (error && isAuthRetryableFetchError(error)) {
          // Sin conexión con Auth: no se infiere un cierre de sesión.
          setSession((previous) => ({ ...previous, checked: true }));
          return;
        }
        setSession({ ...EMPTY, checked: true });
        return;
      }

      const [{ data: profile }, roles] = await Promise.all([
        supabase
          .from('user_profiles')
          .select('display_name, first_name, last_name')
          .eq('user_id', user.id)
          .maybeSingle(),
        getMyRoles(),
      ]);
      if (stale()) return;

      const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
      const displayName = profile?.display_name || fullName || null;
      const email = user.email ?? null;

      setSession({
        checked: true,
        authenticated: true,
        displayName,
        email,
        initials: initialsFrom(fullName || displayName, email),
        isAdmin: roles.some((role) => role.role_name === 'system_admin'),
      });
    } catch {
      if (stale()) return;
      setSession((previous) => ({ ...previous, checked: true }));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();
    const supabase = createClient();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        clear();
        return;
      }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        // Fuera de la devolución de llamada: auth-js mantiene su candado
        // mientras la ejecuta y getUser() lo necesita.
        const timer = setTimeout(() => {
          timers.delete(timer);
          load();
        }, 0);
        timers.add(timer);
      }
      // INITIAL_SESSION y TOKEN_REFRESHED no cambian la identidad mostrada.
    });
    const alActualizarPerfil = () => {
      void load();
    };
    window.addEventListener(EVENTO_PERFIL_ACTUALIZADO, alActualizarPerfil);
    return () => {
      mounted.current = false;
      generation.current += 1;
      timers.forEach(clearTimeout);
      subscription.unsubscribe();
      window.removeEventListener(EVENTO_PERFIL_ACTUALIZADO, alActualizarPerfil);
    };
  }, [clear, load]);

  const signOut = useCallback(async (): Promise<ResultadoCierre> => {
    // Se invalidan las consultas en curso antes de la llamada: ninguna puede
    // restablecer el estado autenticado después del cierre. El estado
    // mostrado no se limpia hasta conocer el resultado (ampliación
    // correctiva 01): un cierre fallido no se presenta como efectuado.
    generation.current += 1;
    const { resultado } = await cerrarSesion(createClient());
    if (resultado === 'vigente') {
      // La sesión sigue guardada: se vuelve a leer el estado real sin
      // retrasar el aviso (sin conexión, auth-js reintenta varios segundos).
      void load();
    } else {
      clear();
    }
    return resultado;
  }, [clear, load]);

  return { session, signOut };
}
