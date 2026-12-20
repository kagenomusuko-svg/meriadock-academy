/**
 * F07-02 — Contrato de las concesiones de acceso a programas
 * (`public.course_access_grants`).
 *
 * Todo lo que depende de la base real está aquí. Confirmado con la consulta
 * de sólo lectura Q5 sobre producción (2026-12-20; documento 21, §5):
 *
 * - `status`: active, suspended, revoked, expired (check); por omisión active.
 * - `source_type` (obligatorio, sin valor por omisión): free, payment, admin,
 *   institutional. `start_course` crea las de tipo free; las concesiones de
 *   esta administración son de tipo admin, sin `source_reference`.
 * - Unicidad: (user_id, course_id, source_type, source_reference), con NULLS
 *   NOT DISTINCT: una concesión admin por persona y programa.
 * - Políticas: escritura y lectura completa con `formation.manage_access`;
 *   lectura propia con la cuenta activa.
 * - `private.has_course_access`: basta una concesión active sin vencer, de
 *   cualquier origen.
 *
 * La interfaz nunca presume el resultado: el acceso efectivo lo decide
 * `start_course` con las reglas de la base.
 */
export const TABLA_DE_CONCESIONES = 'course_access_grants';

/** Permiso que exigen las políticas de la tabla (Q5.3 y Q5.5). */
export const PERMISO_DE_CONCESIONES = 'formation.manage_access';

/** Valores de `status` (Q5.2). */
export const ESTADO_VIGENTE = 'active';
export const ESTADO_SUSPENDIDO = 'suspended';
export const ESTADO_REVOCADO = 'revoked';
export const ESTADO_VENCIDO = 'expired';

/** Origen de las concesiones de esta administración (Q5.2). */
export const ORIGEN_ADMINISTRATIVO = 'admin';

export const COLUMNAS_DE_CONCESION =
  'id,user_id,course_id,source_type,source_reference,status,granted_at,expires_at,revoked_at,created_at,updated_at';

export interface Concesion {
  id: string;
  user_id: string;
  course_id: string;
  source_type?: string | null;
  source_reference?: string | null;
  status: string | null;
  granted_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export type Situacion = 'vigente' | 'vencida' | 'suspendida' | 'revocada' | 'otra';

/** Situación presentable de una concesión en un instante dado. */
export function situacionDe(c: Pick<Concesion, 'status' | 'expires_at' | 'revoked_at'>, ahora = new Date()): Situacion {
  if (c.revoked_at || c.status === ESTADO_REVOCADO) return 'revocada';
  if (c.status === ESTADO_SUSPENDIDO) return 'suspendida';
  if (c.status === ESTADO_VENCIDO) return 'vencida';
  if (c.status !== ESTADO_VIGENTE) return 'otra';
  if (c.expires_at && new Date(c.expires_at).getTime() <= ahora.getTime()) return 'vencida';
  return 'vigente';
}

export const TEXTO_DE_SITUACION: Record<Situacion, string> = {
  vigente: 'Vigente',
  vencida: 'Vencida',
  suspendida: 'Suspendida',
  revocada: 'Revocada',
  otra: 'Sin vigencia',
};

/** Concesión de esta administración: origen admin y sin referencia. */
export function esAdministrativa(c: Pick<Concesion, 'source_type' | 'source_reference'>): boolean {
  return c.source_type === ORIGEN_ADMINISTRATIVO && !c.source_reference;
}

/**
 * Entre varias concesiones de una persona para un programa, la que decide:
 * una vigente si la hay (como `has_course_access`); si no, la más reciente.
 */
export function concesionQueDecide<T extends Pick<Concesion, 'status' | 'expires_at' | 'revoked_at' | 'granted_at'>>(
  filas: T[],
  ahora = new Date(),
): T | null {
  if (!filas.length) return null;
  const recientes = [...filas].sort((a, b) => String(b.granted_at ?? '').localeCompare(String(a.granted_at ?? '')));
  return recientes.find((c) => situacionDe(c, ahora) === 'vigente') ?? recientes[0];
}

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
