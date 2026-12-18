/**
 * Avisos entre componentes del portal (fase 04). Tras guardar el perfil se
 * anuncia el cambio para que el encabezado vuelva a leer la identidad
 * mostrada (nombre e iniciales) sin recargar la página.
 */
export const EVENTO_PERFIL_ACTUALIZADO = 'meriadock:perfil-actualizado';

export function anunciarPerfilActualizado() {
  window.dispatchEvent(new Event(EVENTO_PERFIL_ACTUALIZADO));
}
