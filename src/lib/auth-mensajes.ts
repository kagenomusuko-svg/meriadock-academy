/**
 * Presentación en español de los mensajes más frecuentes de Supabase Auth.
 * Sólo traduce el texto mostrado: no altera las llamadas ni los contratos.
 * Si el mensaje no está registrado, se muestra el original.
 */
const MENSAJES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, 'El correo o la contraseña no son correctos.'],
  [/email not confirmed/i, 'Tu correo todavía no está confirmado. Revisa tu bandeja de entrada antes de iniciar sesión.'],
  [/user already registered/i, 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.'],
  [/password should be at least/i, 'La contraseña no cumple la longitud mínima requerida.'],
  [/unable to validate email address|invalid email/i, 'El correo electrónico no es válido.'],
  [/rate limit|too many requests|security purposes/i, 'Se realizaron demasiados intentos. Espera unos minutos e inténtalo de nuevo.'],
  [/new password should be different/i, 'La nueva contraseña debe ser distinta de la anterior.'],
  [/auth session missing|session.*expired|jwt expired/i, 'La sesión de recuperación no es válida o ha expirado. Solicita un nuevo enlace.'],
  [/failed to fetch|network/i, 'No fue posible conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.'],
];

export function mensajeAuth(message: string | undefined | null, fallback: string): string {
  if (!message) return fallback;
  for (const [patron, texto] of MENSAJES) {
    if (patron.test(message)) return texto;
  }
  return message;
}
