import { isAuthApiError, isAuthRetryableFetchError } from '@supabase/supabase-js';

/**
 * Fase 04 (O-03-04): un error de Supabase Auth que no prueba la ausencia
 * de sesión. Un fallo de comunicación (AuthRetryableFetchError, que
 * incluye 502, 503 y 504) o un error del servicio (5xx, 429) no autoriza a
 * tratar a la persona como desconectada. AuthSessionMissingError y los
 * rechazos de sesión (401, 403) sí indican que no hay sesión válida.
 */
export function esFalloTransitorio(error: unknown): boolean {
  if (!error) return false;
  if (isAuthRetryableFetchError(error)) return true;
  if (isAuthApiError(error)) return error.status >= 500 || error.status === 429;
  const nombre = (error as { name?: string }).name ?? '';
  if (/SessionMissing|InvalidJwt|InvalidToken/i.test(nombre)) return false;
  return true;
}
