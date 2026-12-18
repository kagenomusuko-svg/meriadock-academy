/**
 * Clasificación del resultado de una operación académica del navegador
 * (fase 05, O-03-04): un fallo de comunicación no es un rechazo del
 * servicio, y ninguno de los dos equivale a una sesión cerrada.
 */
export type ResultadoDeOperacion = 'red' | 'sesion' | 'rechazo';

export function clasificarError(error: { code?: string | null; message?: string | null; status?: number } | null): ResultadoDeOperacion {
  if (!error) return 'rechazo';
  const codigo = String(error.code ?? '');
  // postgrest-js devuelve un error sin código cuando la solicitud no llegó
  // a completarse (red caída, solicitud interrumpida).
  if (!codigo) return 'red';
  if (codigo === 'PGRST301' || codigo === 'PGRST302' || error.status === 401) return 'sesion';
  return 'rechazo';
}
