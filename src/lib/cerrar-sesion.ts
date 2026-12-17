import type { createClient } from '@/lib/supabase/client';

/**
 * Resultado comprobado de un cierre de sesión (ampliación correctiva 01).
 *
 * - `cerrada`: Supabase no devolvió error. Incluye los casos en que el
 *   servidor responde 401, 403 o 404, que auth-js trata como sesión ya
 *   inexistente y retira localmente.
 * - `sin-confirmar`: el servidor devolvió un error o no respondió, pero
 *   auth-js retiró la sesión de este dispositivo (se emitió SIGNED_OUT). El
 *   servidor no confirmó la revocación de la sesión.
 * - `vigente`: la operación falló y la sesión sigue guardada en este
 *   dispositivo (no se emitió SIGNED_OUT), p. ej. si no pudo renovarse un
 *   token caducado por un fallo de red.
 *
 * Comportamiento verificado en @supabase/auth-js 2.112.3
 * (GoTrueClient._signOut y _removeSession, que emite SIGNED_OUT).
 */
export type ResultadoCierre = 'cerrada' | 'sin-confirmar' | 'vigente';

export async function cerrarSesion(
  supabase: ReturnType<typeof createClient>,
): Promise<{ resultado: ResultadoCierre; error: unknown }> {
  let retirada = false;
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((evento) => {
    if (evento === 'SIGNED_OUT') retirada = true;
  });

  let error: unknown = null;
  try {
    ({ error } = await supabase.auth.signOut());
  } catch (excepcion) {
    error = excepcion;
  } finally {
    subscription.unsubscribe();
  }

  if (!error) return { resultado: 'cerrada', error: null };
  return { resultado: retirada ? 'sin-confirmar' : 'vigente', error };
}

export const MENSAJE_CIERRE_VIGENTE =
  'Tu sesión sigue abierta en este dispositivo. Revisa tu conexión e inténtalo de nuevo en un momento.';

export const PARAMETRO_CIERRE_SIN_CONFIRMAR = 'cierre-sin-confirmar';
