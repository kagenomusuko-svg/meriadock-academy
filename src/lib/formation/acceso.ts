import 'server-only';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { esFalloTransitorio } from '@/lib/fallos';

/**
 * Acceso a Formación (fase 05, O-03-04). Comprobación de servidor común a
 * todas las rutas de Formación:
 *
 * - sin sesión (ausencia comprobada) → /login;
 * - fallo de comunicación con Auth → `fallo-sesion` (la sesión no se da por
 *   cerrada ni se redirige);
 * - error al consultar el estado de la cuenta → `fallo-cuenta`;
 * - cuenta suspendida o inactiva → sus avisos, como en el resumen académico.
 *
 * Al ser una lectura de servidor ligada a la navegación, una respuesta
 * tardía de una página abandonada no puede redirigir la navegación
 * posterior. La cancelación de la solicitud la resuelve el enrutador.
 */
export type AccesoAFormacion =
  | { estado: 'ok'; supabase: ReturnType<typeof createClient>; user: User }
  | { estado: 'fallo-sesion' }
  | { estado: 'fallo-cuenta' };

export async function comprobarAccesoAFormacion(): Promise<AccesoAFormacion> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (!user) {
    if (esFalloTransitorio(error)) return { estado: 'fallo-sesion' };
    redirect('/login');
  }
  const { data, error: errorCuenta } = await supabase.rpc('get_my_account_status');
  if (errorCuenta) return { estado: 'fallo-cuenta' };
  const cuenta = (Array.isArray(data) ? data[0] : data) as { status?: string } | null;
  if (cuenta?.status === 'suspended') redirect('/account-suspended');
  if (cuenta?.status === 'inactive') redirect('/account-inactive');
  return { estado: 'ok', supabase, user };
}
