import { SITE_URL } from '@/lib/institucional';

/**
 * F07-05 (D-47): acceso a Prometeo desde Academia, sin migraciones.
 *
 * Prometeo es una isla institucional propia (`/tecnologia/Prometeo`): usa
 * las cuentas de Academia, ejecuta el cálculo en su servidor y comprueba un
 * acceso propio en `public.prometeo_access` (`user_id`, `enabled`,
 * `granted_at`, `granted_by`; inventario del informe 20, §2). Academia no
 * ejecuta ni descarga el motor: muestra el acceso y, con el permiso de las
 * políticas vigentes, lo habilita o lo retira.
 *
 * Confirmado con la consulta de sólo lectura Q7 sobre producción
 * (2026-12-20; documento 21, §5): clave primaria `user_id`; `enabled` y
 * `granted_at` con valor por omisión; sin disparadores; lectura y escritura
 * con `prometeo.access.manage`, y lectura propia con la cuenta activa.
 */
export const TABLA_DE_PROMETEO = 'prometeo_access';
export const PERMISO_DE_PROMETEO = 'prometeo.access.manage';
export const COLUMNAS_DE_PROMETEO = 'user_id,enabled,granted_at,granted_by';
export const URL_DE_PROMETEO = `${SITE_URL}/tecnologia/Prometeo`;

export interface AccesoAPrometeo {
  user_id: string;
  enabled: boolean | null;
  granted_at: string | null;
  granted_by: string | null;
}

/** Sólo `enabled === true` habilita; cualquier otro valor no lo hace. */
export function estaHabilitado(fila: Pick<AccesoAPrometeo, 'enabled'> | null | undefined): boolean {
  return fila?.enabled === true;
}
