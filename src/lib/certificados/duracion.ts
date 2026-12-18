/**
 * Duración académica de un certificado (fase 06, ampliación correctiva 01,
 * apartado IV; V-06 y V-11). Criterio único para el documento del
 * certificado, la consulta general (/verificar-certificado) y la
 * verificación mediante token (/verificar):
 *
 * - duración válida registrada (número finito mayor que cero, o su
 *   representación decimal) → se muestra la cifra;
 * - duración ausente, nula, cero o inválida → se omite toda mención a las
 *   horas. Nunca se sustituye por una cifra sin respaldo en el registro
 *   académico (antes, el documento mostraba 120 horas por omisión).
 */
export function horasAcademicas(valor: unknown): number | null {
  let numero: number;
  if (typeof valor === 'number') numero = valor;
  else if (typeof valor === 'string' && /^\s*\d+(?:\.\d+)?\s*$/.test(valor)) numero = Number(valor);
  else return null;
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

/** Cifra de horas en el formato del documento (es-MX). */
export function cifraDeHoras(horas: number): string {
  return new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(horas);
}
