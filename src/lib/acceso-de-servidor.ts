import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { esFalloTransitorio } from '@/lib/fallos';

/**
 * Comprobación de acceso de servidor común al portal autenticado (O-03-04;
 * fase 06, ampliación correctiva 01, RG-26 B / B-1):
 *
 * - sin sesión (ausencia comprobada por Auth, no por la mera existencia de
 *   una cookie) → /login;
 * - fallo de comunicación con Auth → `fallo-sesion` (la sesión no se da por
 *   cerrada ni se redirige);
 * - error al consultar el estado de la cuenta → `fallo-cuenta`;
 * - cuenta suspendida o inactiva → sus avisos.
 *
 * `cache` la ejecuta una sola vez por solicitud: los layouts la llaman por
 * encima de los límites de carga (`loading.tsx`), de modo que una
 * redirección se resuelve como respuesta HTTP antes de transmitir la
 * página, y la página reutiliza el mismo resultado sin repetir consultas.
 */
export type AccesoDeServidor =
  | { estado: 'ok'; supabase: ReturnType<typeof createClient>; user: User }
  | { estado: 'fallo-sesion' }
  | { estado: 'fallo-cuenta' };

export const comprobarAccesoDeServidor = cache(async (): Promise<AccesoDeServidor> => {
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
});

/**
 * Layout que adelanta la comprobación de acceso a la transmisión de la
 * página. No presenta nada propio: los estados de fallo los presenta la
 * página, que recibe el mismo resultado.
 */
export async function adelantarComprobacionDeAcceso() {
  await comprobarAccesoDeServidor();
}
