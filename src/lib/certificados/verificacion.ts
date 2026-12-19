/**
 * Clasificación de la respuesta de `verify_certificate` (fase 06, INC-01).
 *
 * El servicio real no devuelve una lista vacía ante un token inexistente:
 * lanza la excepción `P0001` «Certificate not found or invalid verification
 * token» (comprobado contra producción, 2026-12-19). Esa excepción significa
 * «no hay certificado verificable». Cualquier otro error es un fallo de la
 * consulta y, conforme a O-03-04, no debe presentarse como certificado no
 * válido.
 */
export const CODIGO_CERTIFICADO_INEXISTENTE = 'P0001';

export type VerificacionDeCertificado<T> =
  | { estado: 'encontrado'; certificado: T }
  | { estado: 'inexistente' }
  | { estado: 'fallo' };

export function clasificarVerificacion<T>(
  data: unknown,
  error: { code?: string | null } | null,
): VerificacionDeCertificado<T> {
  if (error) return error.code === CODIGO_CERTIFICADO_INEXISTENTE ? { estado: 'inexistente' } : { estado: 'fallo' };
  const certificado = Array.isArray(data) ? (data[0] as T | undefined) : undefined;
  return certificado ? { estado: 'encontrado', certificado } : { estado: 'inexistente' };
}

/** Textos comunes del fallo de consulta en las vistas de verificación. */
export const FALLO_DE_VERIFICACION = {
  titulo: 'No se pudo verificar el certificado',
  etiqueta: 'Consulta no disponible',
  descripcion:
    'Ocurrió un error al consultar el registro de certificados. Esto no significa que el certificado no sea válido: inténtalo de nuevo en un momento.',
} as const;
