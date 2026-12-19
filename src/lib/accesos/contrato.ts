/**
 * F07-02 — Contrato de las concesiones de acceso a programas
 * (`public.course_access_grants`).
 *
 * Todo lo que depende de la base real está aquí, para ajustarlo en un solo
 * lugar con el resultado de la consulta de sólo lectura Q5 (informe 17, §3):
 *
 * - Columnas: comprobadas en producción por sondeo anónimo no destructivo
 *   (2026-12-19): id, user_id, course_id, status, granted_at, expires_at,
 *   revoked_at, created_at, updated_at.
 * - PROVISIONAL hasta Q5: los valores de `status`, el permiso que exigen
 *   las políticas y la restricción de unicidad por persona y programa.
 *
 * La interfaz nunca presume el resultado: el acceso efectivo lo decide
 * `start_course` con las reglas de la base.
 */
export const TABLA_DE_CONCESIONES = 'course_access_grants';

/** PROVISIONAL (Q5, 5c y 5e): permiso que exigen las políticas de la tabla. */
export const PERMISO_DE_CONCESIONES = 'courses.access.manage';

/** PROVISIONAL (Q5, 5a y 5b): valores de `status`. */
export const ESTADO_VIGENTE = 'active';
export const ESTADO_REVOCADO = 'revoked';

export const COLUMNAS_DE_CONCESION = 'id,user_id,course_id,status,granted_at,expires_at,revoked_at,created_at,updated_at';

export interface Concesion {
  id: string;
  user_id: string;
  course_id: string;
  status: string | null;
  granted_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export type Situacion = 'vigente' | 'vencida' | 'revocada' | 'otra';

/** Situación presentable de una concesión en un instante dado. */
export function situacionDe(c: Pick<Concesion, 'status' | 'expires_at' | 'revoked_at'>, ahora = new Date()): Situacion {
  if (c.revoked_at || c.status === ESTADO_REVOCADO) return 'revocada';
  if (c.status !== ESTADO_VIGENTE) return 'otra';
  if (c.expires_at && new Date(c.expires_at).getTime() <= ahora.getTime()) return 'vencida';
  return 'vigente';
}

export const TEXTO_DE_SITUACION: Record<Situacion, string> = {
  vigente: 'Vigente',
  vencida: 'Vencida',
  revocada: 'Revocada',
  otra: 'Sin vigencia',
};

/** Fecha legible (zona de la Ciudad de México), o null. */
export function fechaLegible(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Mexico_City' });
}

/**
 * Fin de vigencia a partir de una fecha `AAAA-MM-DD` del formulario: el
 * final de ese día en la Ciudad de México (UTC−6, sin horario de verano).
 * Devuelve null si la fecha falta; lanza si es inválida o ya pasó.
 */
export function finDeVigencia(fecha: string, ahora = new Date()): string | null {
  if (!fecha) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error('fecha-invalida');
  const fin = new Date(`${fecha}T23:59:59.999-06:00`);
  if (Number.isNaN(fin.getTime())) throw new Error('fecha-invalida');
  if (fin.getTime() <= ahora.getTime()) throw new Error('fecha-pasada');
  return fin.toISOString();
}

/** Mensaje para el error de una escritura (sin detalles técnicos). */
export function mensajeDeError(error: { code?: string } | null | undefined): string {
  if (error?.code === '42501') return 'Tu cuenta no tiene permiso para modificar los accesos a programas.';
  if (error?.code === '23505') return 'Ya existe una concesión para esa persona y ese programa.';
  return 'No se pudo confirmar la operación. Actualiza la lista para comprobar su estado antes de repetirla.';
}
