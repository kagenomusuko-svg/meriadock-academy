/**
 * URL base que usan los correos de Supabase (recuperación de contraseña).
 * Conserva /academia a propósito: es la dirección autorizada en Supabase y el
 * sitio la desvía a /instituto-politecnico-meriadock. Cambiarla sólo después de
 * autorizar la nueva en Supabase › Authentication › URL Configuration.
 * - Desarrollo: http://localhost:3000/academia
 * - Producción: https://www.meriadock.org.mx/academia
 */
export function getSiteUrl(): string {
  if (typeof window === 'undefined') {
    // Server-side
    return process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000/academia';
  }
  // Client-side
  return process.env.NEXT_PUBLIC_SITE_URL || `${window.location.origin}/academia`;
}
