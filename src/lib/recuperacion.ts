import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import type { Session } from '@supabase/supabase-js';
import type { createClient } from '@/lib/supabase/client';

/**
 * Validación del enlace de recuperación de contraseña (ampliación
 * correctiva 01 de la fase 03).
 *
 * Se distinguen cuatro situaciones, según el comportamiento comprobado en
 * @supabase/auth-js 2.112.3 con el cliente de @supabase/ssr 0.0.10
 * (flujo PKCE y detección de sesión en la URL):
 *
 * - `recuperacion`: la sesión actual se obtuvo con el enlace de
 *   recuperación. Prueba principal: el evento PASSWORD_RECOVERY que
 *   auth-js emite al canjear el código del enlace (la marca `/recovery`
 *   del verificador PKCE guardado al solicitarlo). Se conserva en esta
 *   pestaña (sessionStorage) asociada al identificador de la sesión, para
 *   que una recarga no la pierda. Prueba secundaria: el método `recovery`
 *   en la reclamación `amr` del token (pendiente de comprobar con el
 *   servicio real).
 * - `sesion-ordinaria`: hay una sesión válida sin prueba de recuperación.
 *   Autorizar a una persona a cambiar su contraseña no equivale a validar
 *   un enlace de recuperación: esta página no ofrece el formulario.
 * - `invalido`: el enlace trae un error (p. ej. `otp_expired`), el código
 *   no pudo canjearse (vencido, ya usado o abierto en otro navegador) o
 *   no hay sesión.
 * - fallo transitorio de comunicación, en dos variantes operativas:
 *   - `fallo-transitorio`: falló la consulta al servicio con una sesión ya
 *     guardada; reintentar tiene sentido.
 *   - `fallo-en-canje`: falló la comunicación al canjear el código del
 *     enlace. auth-js descarta el verificador PKCE en ese caso y conserva
 *     el resultado de la inicialización, así que el mismo enlace ya no
 *     puede canjearse en este navegador: se ofrece solicitar otro. No se
 *     afirma que el enlace haya vencido.
 */
export type EstadoEnlace = 'recuperacion' | 'sesion-ordinaria' | 'invalido' | 'fallo-transitorio' | 'fallo-en-canje';

type Cliente = ReturnType<typeof createClient>;

const MARCA = 'meriadock:sesion-de-recuperacion';
const CONCLUIDA = 'meriadock:recuperacion-concluida';
// Respaldo en memoria si el almacenamiento de sesión no está disponible.
let concluidaEnMemoria: string | null = null;

/** Identificador de la sesión de Supabase (reclamación `session_id`). */
export function identificadorDeSesion(session: Session | null): string | null {
  const reclamaciones = leerReclamaciones(session);
  return typeof reclamaciones?.session_id === 'string' ? reclamaciones.session_id : null;
}

function leerReclamaciones(session: Session | null): Record<string, unknown> | null {
  const partes = session?.access_token?.split('.') ?? [];
  if (partes.length !== 3) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const texto = decodeURIComponent(
      Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(texto) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function autenticadaPorRecuperacion(session: Session | null): boolean {
  const amr = leerReclamaciones(session)?.amr;
  return Array.isArray(amr) && amr.some((entrada) => (entrada as { method?: unknown })?.method === 'recovery');
}

export function recordarRecuperacion(session: Session | null) {
  const id = identificadorDeSesion(session);
  if (!id) return;
  try {
    sessionStorage.setItem(MARCA, id);
  } catch {
    // Sin almacenamiento de sesión: se conserva sólo en memoria.
  }
}

export function olvidarRecuperacion() {
  try {
    sessionStorage.removeItem(MARCA);
  } catch {
    // Nada que retirar.
  }
}

/**
 * Concluye el proceso de recuperación (fase 04, ajuste de integración):
 * retira la prueba de recuperación y registra la sesión como concluida,
 * de modo que ni el aviso PASSWORD_RECOVERY ni la reclamación `amr`
 * vuelvan a habilitar el formulario para esa sesión si el cierre de
 * sesión posterior no pudiera completarse. Recibe el identificador de la
 * sesión verificada: tras el cambio, la sesión podría no poder leerse (p.
 * ej. un token caducado cuya renovación falla).
 */
export function concluirRecuperacion(id: string | null) {
  olvidarRecuperacion();
  if (!id) return;
  concluidaEnMemoria = id;
  try {
    sessionStorage.setItem(CONCLUIDA, id);
  } catch {
    // Se conserva en memoria.
  }
}

function recuperacionConcluida(): string | null {
  try {
    return sessionStorage.getItem(CONCLUIDA) ?? concluidaEnMemoria;
  } catch {
    return concluidaEnMemoria;
  }
}

function recuperacionRecordada(): string | null {
  try {
    return sessionStorage.getItem(MARCA);
  } catch {
    return null;
  }
}

/** Parámetros de error que Supabase agrega a la redirección (consulta o fragmento). */
export function enlaceConError(href: string): boolean {
  const url = new URL(href);
  const fragmento = new URLSearchParams(url.hash.replace(/^#/, ''));
  return ['error', 'error_code', 'error_description'].some(
    (clave) => url.searchParams.has(clave) || fragmento.has(clave),
  );
}

/**
 * Determina el estado del enlace. `eventoRecuperacion` devuelve el
 * identificador de la sesión anunciada por PASSWORD_RECOVERY, si llegó.
 */
export async function verificarEnlace(
  supabase: Cliente,
  { conError, eventoRecuperacion }: { conError: boolean; eventoRecuperacion: () => string | null },
): Promise<EstadoEnlace> {
  // initialize() devuelve el resultado del canje del código de la URL.
  const { error: errorInicial } = await supabase.auth.initialize();
  // auth-js anuncia PASSWORD_RECOVERY en un temporizador posterior al canje.
  await new Promise((resolver) => setTimeout(resolver, 0));

  if (conError) return 'invalido';
  if (errorInicial) return isAuthRetryableFetchError(errorInicial) ? 'fallo-en-canje' : 'invalido';

  // Validación con el servidor: la sesión guardada debe seguir vigente.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error && isAuthRetryableFetchError(error)) return 'fallo-transitorio';
  if (!user) return 'invalido';

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const id = identificadorDeSesion(session);
  // Una recuperación ya concluida no vuelve a habilitar el formulario.
  if (id && recuperacionConcluida() === id) {
    olvidarRecuperacion();
    return 'sesion-ordinaria';
  }
  if (id && (eventoRecuperacion() === id || recuperacionRecordada() === id)) return 'recuperacion';
  if (autenticadaPorRecuperacion(session)) return 'recuperacion';

  // Marca de otra sesión (otra cuenta o un acceso posterior): se descarta.
  olvidarRecuperacion();
  return 'sesion-ordinaria';
}
