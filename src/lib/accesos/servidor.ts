import 'server-only';
import type { createClient } from '@/lib/supabase/server';
import { COLUMNAS_DE_CONCESION, TABLA_DE_CONCESIONES, concesionQueDecide, situacionDe, type Concesion, type Situacion } from './contrato';

type Cliente = ReturnType<typeof createClient>;

/** Concesión propia legible, o null si no hay ninguna o no pudo leerse. */
export type MiConcesion = (Concesion & { situacion: Situacion }) | null;

/**
 * F07-02: concesión propia para un programa. Puede haber varias (de origen
 * free, admin…): decide una vigente si la hay. Un fallo de la consulta se
 * trata como «sin información» (null): la página no afirma ni niega el
 * acceso y `start_course` sigue decidiendo (O-03-04).
 */
export async function leerMiConcesion(supabase: Cliente, userId: string, courseId: string): Promise<MiConcesion> {
  try {
    const { data, error } = await supabase
      .from(TABLA_DE_CONCESIONES)
      .select(COLUMNAS_DE_CONCESION)
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .order('granted_at', { ascending: false });
    if (error || !data?.length) return null;
    const fila = concesionQueDecide(data as unknown as Concesion[]);
    return fila ? { ...fila, situacion: situacionDe(fila) } : null;
  } catch {
    return null;
  }
}
