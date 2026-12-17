'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getMyRoles } from '@/lib/authorization';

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

function initialsFrom(name: string | null, email: string | null): string {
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
 */
export function usePortalSession() {
  const [session, setSession] = useState<PortalSession>(EMPTY);

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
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
  }, []);

  useEffect(() => {
    load();
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        load();
      }
    });
    return () => subscription.unsubscribe();
  }, [load]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setSession({ ...EMPTY, checked: true });
  }, []);

  return { session, signOut };
}
