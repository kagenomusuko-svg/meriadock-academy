import 'server-only';
import type { createClient } from '@/lib/supabase/server';
import { COLUMNAS_DE_PROMETEO, TABLA_DE_PROMETEO, type AccesoAPrometeo } from './contrato';

type Cliente = ReturnType<typeof createClient>;

export type LecturaDePrometeo = { estado: 'ok'; fila: AccesoAPrometeo | null } | { estado: 'error' };

/**
 * Acceso propio a Prometeo (lectura propia de las políticas vigentes). Un
 * fallo se informa como tal y nunca como «sin acceso» (O-03-04).
 */
export async function leerMiAccesoAPrometeo(supabase: Cliente, userId: string): Promise<LecturaDePrometeo> {
  try {
    const { data, error } = await supabase.from(TABLA_DE_PROMETEO).select(COLUMNAS_DE_PROMETEO).eq('user_id', userId).limit(1);
    if (error || !Array.isArray(data)) return { estado: 'error' };
    return { estado: 'ok', fila: (data[0] as AccesoAPrometeo | undefined) ?? null };
  } catch {
    return { estado: 'error' };
  }
}
