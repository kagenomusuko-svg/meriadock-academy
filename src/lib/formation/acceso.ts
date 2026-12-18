import 'server-only';
import { comprobarAccesoDeServidor, type AccesoDeServidor } from '@/lib/acceso-de-servidor';

/**
 * Acceso a Formación (fase 05, O-03-04). Comprobación de servidor común a
 * todas las rutas de Formación; desde la ampliación correctiva 01 de la
 * fase 06 es la comprobación común del portal (`@/lib/acceso-de-servidor`),
 * ejecutada una vez por solicitud y adelantada por el layout de Formación
 * para que las redirecciones de acceso precedan a la transmisión.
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
export type AccesoAFormacion = AccesoDeServidor;

export const comprobarAccesoAFormacion = comprobarAccesoDeServidor;
